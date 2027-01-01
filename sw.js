/* ---------- Offline-Speicher der Web-App ----------
   Die Startseite kommt zuerst aus dem Netz (damit neue Versionen sofort ankommen). Antwortet das Netz nicht innerhalb von
   WARTEN Millisekunden (Prompt 252: schlechter Empfang am Handy, vorher blieb die Seite so lange weiß), öffnet die App mit dem
   gespeicherten Stand; die neue Version wird im Hintergrund geholt und gilt beim nächsten Öffnen.
   Alle anderen Dateien (Skripte mit ?v=…, Schriften, three.js, Symbole) kommen aus dem Speicher und werden beim ersten
   Laden dort abgelegt. Neue Versionen haben durch ?v=… eine neue Adresse und werden deshalb neu geladen.
   Prompt 265: „no-cache“ fragt immer beim Server nach; sonst gab der Browser bis zu zehn Minuten lang die alte Seite zurück.
   Prompt 252: Dateien alter Versionen werden danach gelöscht, vorher sammelten sie sich mit jedem Update an. */
const SPEICHER="fit-the-space-13", WARTEN=2500;   // Anfragen an den Vermittler (anderer Server) werden nie zwischengespeichert
self.addEventListener("install",e=>{ self.skipWaiting(); e.waitUntil(caches.open(SPEICHER).then(c=>c.addAll(["./","manifest.webmanifest","icons/icon-192.png"]))); });
self.addEventListener("activate",e=>{ e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith("fit-the-space-")&&k!==SPEICHER).map(k=>caches.delete(k)))).then(()=>self.clients.claim())); });

/* Neue Startseite ablegen: erst alle Dateien dieser Version holen, dann die Seite selbst, dann alte Versionen löschen.
   So passt die gespeicherte Seite immer zu den gespeicherten Dateien, auch wenn die Verbindung zwischendurch abbricht. */
async function versionAblegen(antwort){
  const c=await caches.open(SPEICHER), text=await antwort.clone().text(), basis=self.registration.scope;
  const neu=new Set([...text.matchAll(/(?:src|href)="([^":]+\?v=[^"]+)"/g)].map(m=>new URL(m[1],basis).href)); if(!neu.size) return;
  await Promise.all([...neu].map(async u=>{ if(await c.match(u)) return; const a=await fetch(u); if(!a.ok) throw new Error(u); await c.put(u,a); }));
  await c.put("./",antwort);
  // Nur ältere Fassungen dieser Dateien; nachgeladene (Hintergrund-Rechnung) stehen nicht in der Seite und bleiben
  const pfade=new Set([...neu].map(u=>new URL(u).pathname));
  for(const r of await c.keys()) if(!neu.has(r.url)&&r.url.startsWith(basis)&&pfade.has(new URL(r.url).pathname)) await c.delete(r);
}async function startseite(netz){
  const alt=await (await caches.open(SPEICHER)).match("./"); if(!alt) return netz;
  const uhr=new Promise(ok=>setTimeout(()=>ok(null),WARTEN));
  return (await Promise.race([netz.catch(()=>null),uhr]))||alt;
}
self.addEventListener("fetch",e=>{
  const r=e.request; if(r.method!=="GET") return;
  if(/\/filme\/[^/]+\.mp4$/.test(new URL(r.url).pathname)) return;   // Filme nie ablegen: groß, und Safari holt sie in Teilstücken (Status 206)
  const url=new URL(r.url), seite=r.mode==="navigate";
  if(seite){ if(!/\/(index\.html)?$/.test(url.pathname)) return;   // andere Seiten (Datenschutz) nie als Startseite ablegen
    const netz=fetch(r.url,{cache:"no-cache"}), kopie=netz.then(a=>a.ok?a.clone():null);
    e.waitUntil(kopie.then(k=>k&&versionAblegen(k)).catch(()=>{})); e.respondWith(startseite(netz)); return; }
  const erlaubt=url.origin===location.origin||/(cdnjs\.cloudflare\.com|fonts\.googleapis\.com|fonts\.gstatic\.com)$/.test(url.hostname);
  if(!erlaubt) return;
  e.respondWith(caches.match(r).then(t=>t||fetch(r).then(a=>{ if(a.ok||a.type==="opaque"){ const k=a.clone(); caches.open(SPEICHER).then(c=>c.put(r,k)); } return a; })));
});