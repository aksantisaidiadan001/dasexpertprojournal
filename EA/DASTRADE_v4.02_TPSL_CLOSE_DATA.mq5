//+------------------------------------------------------------------+
//| INSTALLATION (inchangée)                                         |
//| 1. Compte créé sur https://trading-das.web.app, e-mail vérifié.  |
//| 2. MT5 > Outils > Options > Expert Advisors : "Autoriser         |
//|    WebRequest" + https://identitytoolkit.googleapis.com          |
//|                 + https://firestore.googleapis.com               |
//| 3. Compiler (F7), glisser sur un graphique, saisir e-mail et     |
//|    mot de passe dans l'onglet Entrées, activer Algo Trading.     |
//+------------------------------------------------------------------+
//|  DASTRADE.mq5 v4.02 : capture du premier SL/TP manuel, suivi des        |
//|  modifications de SL/TP, données d'ouverture des trades clôturés |
//+------------------------------------------------------------------+
#property copyright "Copyright 2026"
#property link      "https://trading-das.web.app"
#property version   "4.02"
#property strict

input group "--- Firebase Auth ---"
input string InpFirebaseApiKey = "";    // Clé Web API du projet Firebase trading-das
input string InpEmail           = "";   // Votre e-mail de connexion au journal
input string InpPassword        = "";   // Votre mot de passe du journal
input group "--- Synchronisation ---"
input int    InpSyncSeconds     = 15;   // Compte + positions + suivi SL/TP
input int    InpSnapshotSeconds = 60;   // Courbe en direct + trades clôturés
input int    InpHistoryDays     = 30;   // Historique envoyé au premier lancement

const string PROJECT_ID = "trading-das";

string   g_uid = "", g_idToken = "";
datetime g_tokenExpiry = 0, g_lastSlow = 0, g_lastHistory = 0;
ulong    g_tid[];            // positions suivies (identifiant)
double   g_tsl[], g_ttp[];   // derniers SL / TP vus

//+------------------------------------------------------------------+
string JsonEsc(string s)
{
   StringReplace(s, "\\", "\\\\");
   StringReplace(s, "\"", "\\\"");
   return s;
}

string JsonGet(const string json, const string key)
{
   int p = StringFind(json, "\"" + key + "\"");
   if(p < 0) return "";
   p = StringFind(json, ":", p);
   if(p < 0) return "";
   int a = StringFind(json, "\"", p);
   if(a < 0) return "";
   int b = StringFind(json, "\"", a + 1);
   if(b < 0) return "";
   return StringSubstr(json, a + 1, b - a - 1);
}

int Http(const string method, const string url, const string body, string &response, const bool auth)
{
   string headers = "Content-Type: application/json\r\n";
   if(auth) headers += "Authorization: Bearer " + g_idToken + "\r\n";
   char post[], result[];
   string rh;
   if(StringLen(body) > 0)
   {
      StringToCharArray(body, post, 0, WHOLE_ARRAY, CP_UTF8);
      ArrayResize(post, ArraySize(post) - 1);
   }
   ResetLastError();
   int code = WebRequest(method, url, headers, 8000, post, result, rh);
   response = CharArrayToString(result, 0, WHOLE_ARRAY, CP_UTF8);
   if(code == -1)
      Print("WebRequest -1 (erreur ", GetLastError(), ") : autorise les URLs dans Outils > Options > Expert Advisors.");
   return code;
}

string Mask(const string csv)
{
   string m[];
   int n = StringSplit(csv, ',', m);
   string q = "";
   for(int i = 0; i < n; i++)
      q += (i == 0 ? "?" : "&") + "updateMask.fieldPaths=" + m[i];
   return q;
}

long ServerOffset()
{
   long off = (long)(TimeTradeServer() - TimeGMT());
   return ((off + 900) / 1800) * 1800;
}

string D(double v, int dg) { return DoubleToString(v, dg); }
string NumF(string k, double v, int dg) { return "\"" + k + "\":{\"doubleValue\":" + D(v, dg) + "}"; }
string IntF(string k, long v) { return "\"" + k + "\":{\"integerValue\":\"" + IntegerToString(v) + "\"}"; }
string StrF(string k, string v) { return "\"" + k + "\":{\"stringValue\":\"" + JsonEsc(v) + "\"}"; }

//+------------------------------------------------------------------+
bool SignIn()
{
   string resp;
   if(StringLen(InpFirebaseApiKey) < 20)
   {
      Print("Clé API Firebase absente ou invalide : renseigne InpFirebaseApiKey dans les paramètres de l'EA.");
      return false;
   }
   string body = "{\"email\":\"" + JsonEsc(InpEmail) + "\",\"password\":\"" + JsonEsc(InpPassword) + "\",\"returnSecureToken\":true}";
   int code = Http("POST", "https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=" + InpFirebaseApiKey, body, resp, false);
   if(code != 200)
   {
      Print("Echec connexion Firebase (code ", code, ") : ", JsonGet(resp, "message"));
      return false;
   }
   g_uid     = JsonGet(resp, "localId");
   g_idToken = JsonGet(resp, "idToken");
   int ttl   = (int)StringToInteger(JsonGet(resp, "expiresIn"));
   if(ttl <= 0) ttl = 3600;
   g_tokenExpiry = TimeLocal() + ttl - 300;
   return (g_uid != "" && g_idToken != "");
}

bool EnsureAuth()
{
   if(g_idToken != "" && TimeLocal() < g_tokenExpiry) return true;
   return SignIn();
}

string DocBase()
{
   return "https://firestore.googleapis.com/v1/projects/" + PROJECT_ID + "/databases/(default)/documents/users/" + g_uid +
          "/accounts/" + IntegerToString(AccountInfoInteger(ACCOUNT_LOGIN));
}

//+------------------------------------------------------------------+
//| Compte + positions ouvertes (v4 : id, sl, tp, ot)                |
//+------------------------------------------------------------------+
void SyncAccount()
{
   long off = ServerOffset();
   string pos = "[";
   for(int i = 0; i < PositionsTotal(); i++)
   {
      ulong tk = PositionGetTicket(i);
      if(tk == 0) continue;
      string s = PositionGetString(POSITION_SYMBOL);
      int dg   = (int)SymbolInfoInteger(s, SYMBOL_DIGITS);
      string t = (PositionGetInteger(POSITION_TYPE) == POSITION_TYPE_BUY) ? "BUY" : "SELL";
      double p = PositionGetDouble(POSITION_PROFIT) + PositionGetDouble(POSITION_SWAP);
      if(StringLen(pos) > 1) pos += ",";
      pos += "{\"s\":\"" + s + "\",\"t\":\"" + t + "\",\"v\":" + D(PositionGetDouble(POSITION_VOLUME), 2) +
             ",\"o\":" + D(PositionGetDouble(POSITION_PRICE_OPEN), dg) + ",\"p\":" + D(p, 2) +
             ",\"id\":\"" + IntegerToString(PositionGetInteger(POSITION_IDENTIFIER)) + "\"" +
             ",\"sl\":" + D(PositionGetDouble(POSITION_SL), dg) + ",\"tp\":" + D(PositionGetDouble(POSITION_TP), dg) +
             ",\"ot\":" + IntegerToString((long)PositionGetInteger(POSITION_TIME) - off) + "}";
   }
   pos += "]";

   string body = "{\"fields\":{" +
      StrF("name", AccountInfoString(ACCOUNT_NAME)) + "," +
      NumF("balance", AccountInfoDouble(ACCOUNT_BALANCE), 2) + "," +
      NumF("equity", AccountInfoDouble(ACCOUNT_EQUITY), 2) + "," +
      StrF("positions", pos) + "," +
      IntF("updatedAt", (long)TimeGMT()) + "}}";

   string resp;
   int code = Http("PATCH", DocBase() + Mask("name,balance,equity,positions,updatedAt"), body, resp, true);
   if(code != 200) Print("Erreur sync compte (code ", code, ") : ", resp);
}

//+------------------------------------------------------------------+
//| Suivi des positions : SL/TP initiaux (créés une seule fois),     |
//| puis chaque modification de SL/TP en événement                   |
//+------------------------------------------------------------------+
int FindT(const ulong id)
{
   for(int i = 0; i < ArraySize(g_tid); i++) if(g_tid[i] == id) return i;
   return -1;
}

bool ReadFirestoreDouble(const string json, const string field, double &value)
{
   int p = StringFind(json, "\"" + field + "\"");
   if(p < 0) return false;
   p = StringFind(json, "\"doubleValue\"", p);
   if(p < 0) return false;
   p = StringFind(json, ":", p);
   if(p < 0) return false;
   int a = p + 1;
   while(a < StringLen(json) && StringGetCharacter(json, a) == ' ') a++;
   int b = a;
   while(b < StringLen(json))
   {
      ushort ch = StringGetCharacter(json, b);
      if((ch >= '0' && ch <= '9') || ch == '-' || ch == '+' || ch == '.') b++;
      else break;
   }
   if(b <= a) return false;
   value = StringToDouble(StringSubstr(json, a, b - a));
   return true;
}


bool ReadFirestoreBool(const string json, const string field, bool &value)
{
   int p = StringFind(json, "\"" + field + "\"");
   if(p < 0) return false;
   p = StringFind(json, "\"booleanValue\"", p);
   if(p < 0) return false;
   p = StringFind(json, ":", p);
   if(p < 0) return false;
   string v = StringSubstr(json, p + 1, 8);
   StringTrimLeft(v); StringTrimRight(v);
   value = (StringFind(v, "true") == 0);
   return true;
}

void TrackPositions()
{
   ulong nid[]; double nsl[], ntp[];
   long off = ServerOffset();
   for(int i = 0; i < PositionsTotal(); i++)
   {
      ulong tk = PositionGetTicket(i);
      if(tk == 0) continue;
      ulong id = (ulong)PositionGetInteger(POSITION_IDENTIFIER);
      double sl = PositionGetDouble(POSITION_SL), tp = PositionGetDouble(POSITION_TP);
      string sym = PositionGetString(POSITION_SYMBOL);
      int dg = (int)SymbolInfoInteger(sym, SYMBOL_DIGITS);
      string base = DocBase() + "/ptrack/" + IntegerToString((long)id), resp;
      double psl = sl, ptp = tp;
      int k = FindT(id);

      if(k < 0)
      {
         // Relire le document apres redemarrage pour conserver sl0/tp0.
         int getCode = Http("GET", base, "", resp, true);
         if(getCode == 404)
         {
            string typ = (PositionGetInteger(POSITION_TYPE) == POSITION_TYPE_BUY) ? "BUY" : "SELL";
            string body = "{\"fields\":{" + StrF("symbol", sym) + "," + StrF("type", typ) + "," +
               NumF("volume", PositionGetDouble(POSITION_VOLUME), 2) + "," +
               NumF("openPrice", PositionGetDouble(POSITION_PRICE_OPEN), dg) + "," +
               IntF("openTime", (long)PositionGetInteger(POSITION_TIME) - off) + "," +
               NumF("sl0", sl, dg) + "," + NumF("tp0", tp, dg) + "," +
               NumF("slLive", sl, dg) + "," + NumF("tpLive", tp, dg) + "," +
               IntF("updatedAt", (long)TimeGMT()) + "}}";
            int c = Http("PATCH", base + "?currentDocument.exists=false", body, resp, true);
            if(c != 200) Print("Erreur creation ptrack (code ", c, ") : ", resp);
         }
         else if(getCode == 200)
         {
            double savedSL=0, savedTP=0;
            bool hasSL=ReadFirestoreDouble(resp,"sl0",savedSL);
            bool hasTP=ReadFirestoreDouble(resp,"tp0",savedTP);
            string fields="", masks="";
            if((!hasSL || MathAbs(savedSL)<1e-10) && MathAbs(sl)>1e-10)
            {
               fields += NumF("sl0",sl,dg) + ",";
               masks += (masks=="" ? "" : ",") + "sl0";
            }
            if((!hasTP || MathAbs(savedTP)<1e-10) && MathAbs(tp)>1e-10)
            {
               fields += NumF("tp0",tp,dg) + ",";
               masks += (masks=="" ? "" : ",") + "tp0";
            }
            if(masks!="")
            {
               string updateBody="{\"fields\":{" + fields + IntF("updatedAt",(long)TimeGMT()) + "}}";
               int c=Http("PATCH",base+Mask(masks+",updatedAt"),updateBody,resp,true);
               if(c!=200) Print("Erreur capture SL/TP initial (code ",c,") : ",resp);
            }
         }
         else Print("Erreur lecture ptrack (code ",getCode,") : ",resp);
      }
      else { psl=g_tsl[k]; ptp=g_ttp[k]; }

      if(MathAbs(sl-psl)>1e-10 || MathAbs(tp-ptp)>1e-10)
      {
         // Capturer le premier SL/TP manuel non nul, meme si la position
         // etait deja suivie et avait ete ouverte sans SL/TP.
         string levelResp="";
         int levelCode=Http("GET",base,"",levelResp,true);
         if(levelCode==200)
         {
            double savedSL=0, savedTP=0;
            bool hasSL=ReadFirestoreDouble(levelResp,"sl0",savedSL);
            bool hasTP=ReadFirestoreDouble(levelResp,"tp0",savedTP);
            string initialFields="", initialMasks="";
            if((!hasSL || MathAbs(savedSL)<1e-10) && MathAbs(sl)>1e-10)
            {
               initialFields+=NumF("sl0",sl,dg)+",";
               initialMasks+=(initialMasks=="" ? "" : ",")+"sl0";
            }
            if((!hasTP || MathAbs(savedTP)<1e-10) && MathAbs(tp)>1e-10)
            {
               initialFields+=NumF("tp0",tp,dg)+",";
               initialMasks+=(initialMasks=="" ? "" : ",")+"tp0";
            }
            if(initialMasks!="")
            {
               string initialBody="{\"fields\":{" + initialFields + IntF("updatedAt",(long)TimeGMT()) + "}}";
               int initialCode=Http("PATCH",base+Mask(initialMasks+",updatedAt"),initialBody,resp,true);
               if(initialCode!=200) Print("Erreur capture premier SL/TP manuel (code ",initialCode,") : ",resp);
            }
         }
         else Print("Erreur lecture ptrack avant capture SL/TP (code ",levelCode,") : ",levelResp);

         string ev="{\"fields\":{" + IntF("t",(long)TimeGMT()) + "," + NumF("sl",sl,dg) + "," + NumF("tp",tp,dg) + "}}";
         Http("POST",base+"/changes",ev,resp,true);
         string up="{\"fields\":{" + NumF("slLive",sl,dg) + "," + NumF("tpLive",tp,dg) + "," + IntF("updatedAt",(long)TimeGMT()) + "}}";
         Http("PATCH",base+Mask("slLive,tpLive,updatedAt"),up,resp,true);
      }
      // Le statut BE est mémorisé dès que le SL atteint ou dépasse le prix d'ouverture.
      double openForBE=PositionGetDouble(POSITION_PRICE_OPEN);
      long posTypeBE=PositionGetInteger(POSITION_TYPE);
      bool atBE=(sl>0 && ((posTypeBE==POSITION_TYPE_BUY && sl>=openForBE) ||
                          (posTypeBE==POSITION_TYPE_SELL && sl<=openForBE)));
      if(atBE)
      {
         string beBody="{\"fields\":{\"isBE\":{\"booleanValue\":true}}}";
         int beCode=Http("PATCH",base+"?updateMask.fieldPaths=isBE",beBody,resp,true);
         if(beCode!=200) Print("Erreur sauvegarde BE (code ",beCode,") : ",resp);
      }
      int n=ArraySize(nid);
      ArrayResize(nid,n+1); ArrayResize(nsl,n+1); ArrayResize(ntp,n+1);
      nid[n]=id; nsl[n]=sl; ntp[n]=tp;
   }
   int m=ArraySize(nid);
   ArrayResize(g_tid,m); ArrayResize(g_tsl,m); ArrayResize(g_ttp,m);
   for(int j=0;j<m;j++) { g_tid[j]=nid[j]; g_tsl[j]=nsl[j]; g_ttp[j]=ntp[j]; }
}

//+------------------------------------------------------------------+
void SyncSnapshot()
{
   string body = "{\"fields\":{" + IntF("t", (long)TimeGMT()) + "," +
      NumF("equity", AccountInfoDouble(ACCOUNT_EQUITY), 2) + "," + NumF("balance", AccountInfoDouble(ACCOUNT_BALANCE), 2) + "}}";
   string resp;
   int code = Http("POST", DocBase() + "/snapshots", body, resp, true);
   if(code != 200) Print("Erreur snapshot (code ", code, ")");
}

//+------------------------------------------------------------------+
//| Trades clôturés (v4 : posId, openTime, openPrice, closePrice,    |
//| slO/tpO = SL/TP de l'ordre d'ouverture, 0 = absent à l'ouverture)|
//+------------------------------------------------------------------+
void SyncTrades()
{
   datetime from = (g_lastHistory > 0) ? g_lastHistory - 3600 : TimeCurrent() - (datetime)(InpHistoryDays * 86400);
   if(!HistorySelect(from, TimeCurrent() + 86400)) return;

   ulong tks[];
   int total = HistoryDealsTotal();
   for(int i = 0; i < total; i++)
   {
      ulong tk = HistoryDealGetTicket(i);
      if(tk == 0) continue;
      long type  = HistoryDealGetInteger(tk, DEAL_TYPE);
      long entry = HistoryDealGetInteger(tk, DEAL_ENTRY);
      if(type != DEAL_TYPE_BUY && type != DEAL_TYPE_SELL) continue;
      if(entry != DEAL_ENTRY_OUT && entry != DEAL_ENTRY_OUT_BY && entry != DEAL_ENTRY_INOUT) continue;
      int n = ArraySize(tks); ArrayResize(tks, n + 1); tks[n] = tk;
   }

   long off = ServerOffset();
   bool allOk = true;
   for(int j = 0; j < ArraySize(tks); j++)
   {
      ulong tk = tks[j];
      if(!HistoryDealSelect(tk)) continue;
      long type  = HistoryDealGetInteger(tk, DEAL_TYPE);
      datetime dt = (datetime)HistoryDealGetInteger(tk, DEAL_TIME);
      string date = TimeToString(dt, TIME_DATE);
      StringReplace(date, ".", "-");
      string sym  = HistoryDealGetString(tk, DEAL_SYMBOL);
      int    dg   = (int)SymbolInfoInteger(sym, SYMBOL_DIGITS);
      string dir  = (type == DEAL_TYPE_SELL) ? "BUY" : "SELL";
      double pnl  = HistoryDealGetDouble(tk, DEAL_PROFIT) + HistoryDealGetDouble(tk, DEAL_COMMISSION) +
                    HistoryDealGetDouble(tk, DEAL_SWAP) + HistoryDealGetDouble(tk, DEAL_FEE);
      double lots = HistoryDealGetDouble(tk, DEAL_VOLUME), closePx = HistoryDealGetDouble(tk, DEAL_PRICE);
      long   pid  = HistoryDealGetInteger(tk, DEAL_POSITION_ID);

      double openPx = 0, slO = 0, tpO = 0; long openT = 0;
      if(HistorySelectByPosition((ulong)pid))
      {
         for(int d = 0; d < HistoryDealsTotal(); d++)
         {
            ulong dk = HistoryDealGetTicket(d);
            if(dk == 0 || HistoryDealGetInteger(dk, DEAL_ENTRY) != DEAL_ENTRY_IN) continue;
            openT  = (long)HistoryDealGetInteger(dk, DEAL_TIME) - off;
            openPx = HistoryDealGetDouble(dk, DEAL_PRICE);
            ulong ord = (ulong)HistoryDealGetInteger(dk, DEAL_ORDER);
            if(HistoryOrderSelect(ord)) { slO = HistoryOrderGetDouble(ord, ORDER_SL); tpO = HistoryOrderGetDouble(ord, ORDER_TP); }
            break;
         }
      }

      // Lire le suivi de position pour compléter les données au moment de la clôture.
      double sl0=slO, tp0=tpO, slFinal=0, tpFinal=0, rr=0;
      bool isBE=false;
      string ptrackResp="";
      int pc=Http("GET",DocBase()+"/ptrack/"+IntegerToString(pid),"",ptrackResp,true);
      if(pc==200)
      {
         double v=0; bool b=false;
         if(ReadFirestoreDouble(ptrackResp,"sl0",v) && MathAbs(v)>1e-10) sl0=v;
         if(ReadFirestoreDouble(ptrackResp,"tp0",v) && MathAbs(v)>1e-10) tp0=v;
         if(ReadFirestoreDouble(ptrackResp,"slLive",v) && MathAbs(v)>1e-10) slFinal=v;
         if(ReadFirestoreDouble(ptrackResp,"tpLive",v) && MathAbs(v)>1e-10) tpFinal=v;
      }
      // Regle demandee : BE = oui si et seulement si le SL final est positif.
      isBE = (slFinal > 1e-10);
      if(MathAbs(sl0) > 1e-10)
      {
         double risk = MathAbs(openPx - sl0);
         double reward = (dir == "BUY") ? (closePx - openPx) : (openPx - closePx);
         if(risk > 1e-10) rr = reward / risk;
      }

      string body = "{\"fields\":{" + StrF("date", date) + "," + IntF("closeTime", (long)dt - off) + "," + StrF("asset", sym) + "," +
         StrF("type", dir) + "," + NumF("lotSize", lots, 2) + "," + NumF("pnl", pnl, 2) + "," +
         StrF("posId", IntegerToString(pid)) + "," + IntF("openTime", openT) + "," + NumF("openPrice", openPx, dg) + "," +
         NumF("closePrice", closePx, dg) + "," + NumF("slO", slO, dg) + "," + NumF("tpO", tpO, dg) + "," +
         NumF("sl0", sl0, dg) + "," + NumF("tp0", tp0, dg) + "," + NumF("slFinal", slFinal, dg) + "," +
         NumF("tpFinal", tpFinal, dg) + "," + NumF("rr", rr, 4) + ",\"isBE\":{\"booleanValue\":" + (isBE ? "true" : "false") + "}}}";

      string resp;
      int code = Http("PATCH", DocBase() + "/trades/" + (string)tk +
                      Mask("date,closeTime,asset,type,lotSize,pnl,posId,openTime,openPrice,closePrice,slO,tpO,sl0,tp0,slFinal,tpFinal,rr,isBE"), body, resp, true);
      if(code != 200) { allOk = false; Print("Erreur trade ", tk, " (code ", code, ")"); }
   }
   if(allOk) g_lastHistory = TimeCurrent();
}

//+------------------------------------------------------------------+
int OnInit()
{
   if(InpEmail == "" || InpPassword == "")
   {
      Print("Renseignez votre e-mail et votre mot de passe dans l'onglet Entrées de l'EA.");
      return INIT_PARAMETERS_INCORRECT;
   }
   if(!SignIn()) return INIT_FAILED;
   Print("Connecté à Firebase, uid = ", g_uid);
   EventSetTimer(MathMax(5, InpSyncSeconds));
   OnTimer();
   return INIT_SUCCEEDED;
}

void OnDeinit(const int reason) { EventKillTimer(); }

void OnTimer()
{
   if(!EnsureAuth()) return;
   SyncAccount();
   TrackPositions();
   if(TimeLocal() - g_lastSlow >= InpSnapshotSeconds)
   {
      g_lastSlow = TimeLocal();
      SyncSnapshot();
      SyncTrades();
   }
}
