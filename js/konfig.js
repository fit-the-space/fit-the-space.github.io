/* ---------- Einstellungen der App ----------
   vermittlerUrl: Adresse des Vermittlers (Cloudflare Worker, siehe vermittler/README.md). Leer = Chat noch nicht eingerichtet;
   dann erscheint beim Senden der Ausfall-Hinweis und die Kette bleibt von Hand bedienbar.
   Zum Testen auf dem eigenen Rechner (nur localhost) lässt sich die Adresse im Browser hinterlegen:
   localStorage „fit-the-space-vermittler“ = "https://….workers.dev". In der App steht nie ein Schlüssel.
   datenbankUrl, datenbankSchluessel: Supabase-Projekt (datenbank/README.md). Nur der „publishable key“ (sb_publishable_…) gehört
   hierher, er ist öffentlich. Nie den „secret key“ (sb_secret_…) eintragen. Leer = Konto und Datenbank sind ausgeblendet. */
const KONFIG={vermittlerUrl:"https://fit-the-space-github-io.lioba.workers.dev", zeitlimitMs:22000, wunschMax:600, verlaufMax:6,
  datenbankUrl:"https://fvlbztaqfxwwtqnyrkom.supabase.co", datenbankSchluessel:"sb_publishable_Cd1xwNEIrtVHdB38NXGW3g_ePrMkLim"};
try{ if(/^(localhost|127\.0\.0\.1)$/.test(location.hostname)){ const u=localStorage.getItem("fit-the-space-vermittler"); if(u&&/^https:\/\/[\w.-]+(\/|$)/.test(u)) KONFIG.vermittlerUrl=u; } }catch(e){}
