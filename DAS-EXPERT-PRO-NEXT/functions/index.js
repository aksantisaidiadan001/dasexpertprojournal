const functions = require('firebase-functions');
const admin = require('firebase-admin');
const cors = require('cors')({ origin: true });
const { defineSecret } = require('firebase-functions/params');

admin.initializeApp();

/**
 * Secret Anthropic API Key - défini via: firebase functions:secrets:set ANTHROPIC_API_KEY
 */
const anthropicApiKey = defineSecret('ANTHROPIC_API_KEY');

/**
 * Constantes de validation pour maîtrise des coûts
 */
const LIMITS = {
  MAX_MESSAGE_LENGTH: 4000,
  MAX_HISTORY_MESSAGES: 10,
  MAX_HISTORY_TOTAL_CHARS: 8000,
  MAX_OUTPUT_TOKENS: 1000,
};

/**
 * AI Chat endpoint - Server-side proxy for AI API calls
 * Keeps API keys secure on the server side using Firebase Secrets
 */
exports.aiChat = functions.runWith({ secrets: [anthropicApiKey] }).https.onRequest(async (req, res) => {
  cors(req, res, async () => {
    if (req.method !== 'POST') {
      return res.status(405).json({ error: 'Method not allowed' });
    }

    try {
      // Verify Firebase ID token
      const authHeader = req.headers.authorization;
      if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.status(401).json({ error: 'Unauthorized' });
      }

      const idToken = authHeader.split('Bearer ')[1];
      const decodedToken = await admin.auth().verifyIdToken(idToken);
      const uid = decodedToken.uid;

      // Validate request body
      const { message, history, userContext } = req.body;
      if (!message || typeof message !== 'string') {
        return res.status(400).json({ error: 'Invalid message' });
      }

      // Validate message length
      if (message.length > LIMITS.MAX_MESSAGE_LENGTH) {
        return res.status(400).json({ error: `Message trop long (max ${LIMITS.MAX_MESSAGE_LENGTH} caractères)` });
      }

      // Validate and trim history
      const validatedHistory = validateHistory(history);

      // Generate AI response (real or mock fallback)
      const response = await generateAIResponse(message, validatedHistory, userContext, uid);

      return res.status(200).json({ response });

    } catch (error) {
      console.error('AI Chat error:', error);
      if (error.code === 'auth/id-token-expired' || error.code === 'auth/argument-error') {
        return res.status(401).json({ error: 'Invalid or expired token' });
      }
      return res.status(500).json({ error: 'Internal server error' });
    }
  });
});

/**
 * Valide et limite l'historique pour contrôler les coûts
 * @param {Array} history - Historique des messages
 * @returns {Array} - Historique validé et limité
 */
function validateHistory(history) {
  if (!Array.isArray(history) || history.length === 0) {
    return [];
  }

  // Limiter le nombre de messages
  const limited = history.slice(-LIMITS.MAX_HISTORY_MESSAGES);

  // Valider chaque message et limiter la taille totale
  let totalChars = 0;
  const validated = [];

  for (const msg of limited) {
    if (!msg || typeof msg.role !== 'string' || typeof msg.content !== 'string') {
      continue;
    }
    if (!['user', 'assistant', 'system'].includes(msg.role)) {
      continue;
    }
    const content = msg.content.slice(0, LIMITS.MAX_MESSAGE_LENGTH);
    totalChars += content.length;
    if (totalChars > LIMITS.MAX_HISTORY_TOTAL_CHARS) {
      break;
    }
    validated.push({ role: msg.role, content });
  }

  return validated;
}

/**
 * Génère la réponse IA via Anthropic (Claude 3.5 Sonnet) ou fallback Mock
 * @param {string} message - Message utilisateur
 * @param {Array} history - Historique validé
 * @param {Object} userContext - Contexte trading (comptes, trades, espaces)
 * @param {string} uid - User ID
 * @returns {Promise<string>} - Réponse IA
 */
async function generateAIResponse(message, history, userContext, uid) {
  const apiKey = anthropicApiKey.value();

  // Fallback Mock si pas de clé API configurée
  if (!apiKey) {
    console.warn('ANTHROPIC_API_KEY non configurée, utilisation du mock');
    return mockAIResponse(message, history, userContext);
  }

  try {
    // Import dynamique pour éviter l'erreur si pas installé
    const Anthropic = require('@anthropic-ai/sdk');
    const anthropic = new Anthropic({ apiKey });

    const systemPrompt = buildSystemPrompt(userContext);
    const messages = [
      ...history.map(m => ({ role: m.role, content: m.content })),
      { role: 'user', content: message }
    ];

    const response = await anthropic.messages.create({
      model: 'claude-3-5-sonnet-20241022',
      max_tokens: LIMITS.MAX_OUTPUT_TOKENS,
      temperature: 0.3,
      system: systemPrompt,
      messages: messages.filter(m => m.role !== 'system')
    });

    return response.content[0]?.text || 'Réponse vide';

  } catch (error) {
    console.error('Anthropic API error:', error);
    // Fallback gracieux vers mock
    return mockAIResponse(message, history, userContext);
  }
}

/**
 * Construit le prompt système contextualisé pour le trading
 * @param {Object} context - Contexte utilisateur
 * @returns {string} - Prompt système
 */
function buildSystemPrompt(context) {
  const basePrompt = `Tu es DAS AI, l'assistant intelligent de DAS EXPERT PRO - une application de journal de trading professionnel.

RÈGLES STRICTES:
1. Tu es un assistant de trading - réponds aux questions sur le trading, la gestion de risque, l'analyse de performance
2. Utilise le contexte fourni (comptes, trades, positions) pour personnaliser tes réponses
3. Sois concis, professionnel et actionnable
4. N'invente JAMAIS de données - si tu n'as pas l'info, dis-le
5. Pas de conseils financiers personnalisés - éducation et analyse uniquement`;

  if (!context) {
    return basePrompt + '\n\nContexte utilisateur: Non disponible';
  }

  let contextPrompt = basePrompt + '\n\nContexte utilisateur:';

  if (context.accounts && context.accounts.length > 0) {
    contextPrompt += '\n\nComptes MT5 enrôlés:';
    context.accounts.forEach((acc) => {
      contextPrompt += `\n- ${acc.name || acc.login} (${acc.login}): Balance ${acc.balance}, Equity ${acc.equity}`;
    });
  }

  if (context.trades && context.trades.length > 0) {
    contextPrompt += '\n\nDerniers trades:';
    context.trades.slice(-5).forEach((trade) => {
      contextPrompt += `\n- ${trade.asset} ${trade.type} ${trade.lotSize} lots - PnL: ${trade.pnl}`;
    });
  }

  if (context.spaces && context.spaces.length > 0) {
    contextPrompt += `\n\nEspaces de travail: ${context.spaces.map((s) => s.name).join(', ')}`;
  }

  contextPrompt += '\n\nRéponds en français, de manière concise et professionnelle.';

  return contextPrompt;
}

/**
 * Réponse Mock pour développement / fallback
 * @param {string} message - Message utilisateur
 * @param {Array} history - Historique
 * @param {Object} userContext - Contexte utilisateur
 * @returns {string} - Réponse simulée
 */
function mockAIResponse(message, history, userContext) {
  const lowerMessage = message.toLowerCase();

  if (lowerMessage.includes('bonjour') || lowerMessage.includes('salut') || lowerMessage.includes('hello')) {
    return "Bonjour ! Je suis votre assistant DAS AI. Comment puis-je vous aider avec votre trading aujourd'hui ?";
  }

  if (lowerMessage.includes('trade') || lowerMessage.includes('position') || lowerMessage.includes('achat') || lowerMessage.includes('vente')) {
    if (userContext?.trades?.length) {
      const totalPnl = userContext.trades.reduce((sum, t) => sum + (t.pnl || 0), 0);
      const wins = userContext.trades.filter(t => (t.pnl || 0) > 0).length;
      const winRate = userContext.trades.length > 0 ? ((wins / userContext.trades.length) * 100).toFixed(1) : 0;
      return `Sur vos ${userContext.trades.length} trades récents : PnL total ${totalPnl.toFixed(2)}, Win rate ${winRate}%. Voulez-vous une analyse plus détaillée ?`;
    }
    return "Pour analyser vos trades, je peux vous aider à comprendre vos performances. Voulez-vous que je regarde vos derniers trades, votre ratio gain/perte, ou votre gestion du risque ?";
  }

  if (lowerMessage.includes('journal') || lowerMessage.includes('note') || lowerMessage.includes('émotion')) {
    return "Le journal de trading est essentiel pour progresser. Je peux vous suggérer des templates de notes, analyser vos patterns émotionnels, ou vous aider à structurer vos revues hebdomadaires.";
  }

  if (lowerMessage.includes('risk') || lowerMessage.includes('risque') || lowerMessage.includes('money management')) {
    return "La gestion du risque est la clé de la longévité en trading. Règle d'or : ne risquez jamais plus de 1-2% par trade. Voulez-vous que je calcule votre taille de position idéale selon votre capital et votre stop loss ?";
  }

  if (lowerMessage.includes('aide') || lowerMessage.includes('help') || lowerMessage.includes('commande')) {
    return `Voici ce que je peux faire pour vous :
• Analyser vos performances de trading
• Aider à la tenue de votre journal
• Calculer la taille de position (money management)
• Expliquer des concepts de trading
• Réviser vos setups et stratégies

Posez-moi votre question !`;
  }

  return `Je comprends votre question : "${message}".

En tant qu'assistant DAS AI, j'ai accès à votre contexte de trading (comptes, trades, espaces). Pour une réponse plus précise, pourriez-vous me donner plus de détails sur ce que vous cherchez ?

Exemples de questions :
- "Analyse mes 10 derniers trades"
- "Comment calculer ma taille de position pour un risque de 1% ?"
- "Aide-moi à structurer mon journal de trading"
- "Quels sont mes patterns de pertes ?"`;
}

/**
 * Health check endpoint
 */
exports.health = functions.https.onRequest((req, res) => {
  cors(req, res, () => {
    res.status(200).json({ status: 'ok', timestamp: new Date().toISOString() });
  });
});