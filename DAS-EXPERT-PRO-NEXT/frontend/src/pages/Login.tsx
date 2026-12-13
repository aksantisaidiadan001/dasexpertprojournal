import { useState, FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { AlertCircle } from 'lucide-react';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSigningUp, setIsSigningUp] = useState(false);
  const [showPasswordReset, setShowPasswordReset] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [resetMessage, setResetMessage] = useState<string | null>(null);

  const { login, loginWithGoogle, signUp, sendPasswordReset } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!email || !password) {
      setError('Veuillez saisir votre e-mail et mot de passe.');
      return;
    }

    if (password.length < 8) {
      setError('Le mot de passe doit contenir au moins 8 caractères.');
      return;
    }

    try {
      if (isSigningUp) {
        await signUp(email, password);
        setError('Un e-mail de vérification a été envoyé. Vérifiez votre boîte de réception.');
      } else {
        await login(email, password);
      }
      navigate('/dashboard');
    } catch (err: any) {
      setError(err.message || 'Erreur de connexion');
    }
  };

  const handleGoogleLogin = async () => {
    setError(null);
    try {
      await loginWithGoogle();
      navigate('/dashboard');
    } catch (err: any) {
      if (err.code === 'auth/account-exists-with-different-credential') {
        setError('Un compte existe déjà avec cette adresse e-mail. Connectez-vous avec votre méthode habituelle.');
      } else if (err.code === 'auth/popup-closed-by-user') {
        setError('Connexion annulée. Veuillez réessayer.');
      } else {
        setError('Erreur lors de la connexion Google');
      }
    }
  };

  const handleResetPassword = async () => {
    if (!resetEmail) {
      setResetMessage('Veuillez saisir votre adresse e-mail.');
      return;
    }

    try {
      await sendPasswordReset(resetEmail);
      setResetMessage('Un e-mail de réinitialisation a été envoyé.');
      setResetEmail('');
    } catch (err: any) {
      setResetMessage('Erreur lors de l\'envoi de l\'e-mail.');
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="bg-white dark:bg-gray-900 rounded-xl shadow-lg p-8">
          <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100 mb-2">
            Journal de Trading Pro
          </h1>
          <p className="text-gray-600 dark:text-gray-400 mb-6">
            Connexion à votre espace sécurisé
          </p>

          {error && (
            <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-3 mb-4 flex items-center gap-2">
              <AlertCircle className="h-5 w-5 text-red-500" />
              <span className="text-red-700 dark:text-red-300 text-sm">{error}</span>
            </div>
          )}

          {showPasswordReset ? (
            <div className="space-y-4">
              <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
                Réinitialiser le mot de passe
              </h2>
              <Input
                type="email"
                placeholder="E-mail"
                value={resetEmail}
                onChange={(e) => setResetEmail(e.target.value)}
              />
              {resetMessage && (
                <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg p-3">
                  <span className="text-green-700 dark:text-green-300 text-sm">{resetMessage}</span>
                </div>
              )}
              <Button onClick={handleResetPassword} className="w-full">
                Envoyer le lien
              </Button>
              <Button
                variant="ghost"
                onClick={() => setShowPasswordReset(false)}
                className="w-full"
              >
                Retour
              </Button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <Input
                  type="email"
                  placeholder="E-mail"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
              <div>
                <Input
                  type="password"
                  placeholder="Mot de passe"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
                <button
                  type="button"
                  className="mt-2 text-xs text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200"
                  onClick={() => setShowPasswordReset(true)}
                >
                  Mot de passe oublié ?
                </button>
              </div>

              <Button type="submit" className="w-full" variant={isSigningUp ? "secondary" : "default"}>
                {isSigningUp ? 'Créer un compte' : 'Se connecter'}
              </Button>

              <div className="relative my-4">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-gray-200 dark:border-gray-700"></div>
                </div>
                <div className="relative flex justify-center text-sm">
                  <span className="px-2 bg-white dark:bg-gray-900 text-gray-500">OU</span>
                </div>
              </div>

              <Button
                type="button"
                onClick={handleGoogleLogin}
                className="w-full flex items-center justify-center gap-2"
                variant="outline"
              >
                <img
                  src="https://www.gstatic.com/firebasejs/10.8.0/firebase-app-small.png"
                  alt="Google"
                  className="h-5 w-5"
                />
                Continuer avec Google
              </Button>

              <label className="flex items-center justify-center gap-2 text-xs text-gray-500 dark:text-gray-400">
                <input
                  type="checkbox"
                  checked={isSigningUp}
                  onChange={(e) => setIsSigningUp(e.target.checked)}
                />
                <span>Créer un nouveau compte</span>
              </label>
            </form>
          )}

          <p className="mt-6 text-xs text-gray-500 dark:text-gray-400 text-center">
            Chaque espace (trader, apprenant, portefeuille client) est privé. Les investisseurs ont un accès en lecture seule à leur portefeuille.
          </p>
        </div>
      </div>
    </div>
  );
}