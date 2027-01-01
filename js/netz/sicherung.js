/* ---------- Sicherung im Browser (Prompt 181) ----------
   Vorher lagen geladene STL und gemerkte Bauteile nur im Arbeitsspeicher: Nach dem Neuladen der Seite waren sie weg, die App
   stand aber noch bei Export. Jetzt bleibt beides auf dem Gerät – nichts davon geht ins Netz:
   - STL: das aufbereitete Netz (basis, wie beim Projekt im Konto) liegt in IndexedDB „fit-the-space-dateien“ unter der
     Nummer des Ladens (e.nv). Beim Start wird es mit netzLaden neu aufbereitet.
   - Gemerkte Bauteile: Gespeichert wird nicht das fertige Modell (es enthält Rechenvorschriften, die sich nicht speichern
     lassen), sondern der Bauplan, aus dem es entstand („Rezept“: Kette, Bauteilart, Werte, Anordnung) mit Anzahl.
     Beim Start rechnet die App jedes Rezept einmal nach und merkt die Teile wieder – danach kommt der eigene Bauplan zurück.
   Alte Dateien, die kein Bauplan mehr braucht, löscht die App nach dem Wiederherstellen. */
const SICHER_DB="fit-the-space-dateien", GEMERKT_STORE="fit-the-space-gemerkt";
const GEMERKT_REZEPTE=new Map();   // Nummer → Rezept (gemerkt in bauteilMerken)
let sicherungLaeuft=false;          // solange wiederhergestellt wird: nichts speichern, keinen Verlauf schreiben

function sicherDb(){ return new Promise((ok,nein)=>{ if(!window.indexedDB) return nein(new Error("kein IndexedDB"));
  const r=indexedDB.open(SICHER_DB,1); r.onupgradeneeded=()=>r.result.createObjectStore("netze"); r.onsuccess=()=>ok(r.result); r.onerror=()=>nein(r.error); }); }
async function sicherTun(modus,fn){ const db=await sicherDb();
  return new Promise((ok,nein)=>{ const tx=db.transaction("netze",modus); let erg; const r=fn(tx.objectStore("netze")); if(r) r.onsuccess=()=>{ erg=r.result; };
    tx.oncomplete=()=>{ db.close(); ok(erg); }; tx.onerror=tx.onabort=()=>{ db.close(); nein(tx.error); }; }); }
// Aus netzLaden: das eben aufbereitete Netz sichern
function netzSichern(d,immer){ if(sicherungLaeuft&&!immer||!d||!d.nv||!d.basis) return; sicherTun("readwrite",st=>st.put({name:d.name,daten:stl(d.basis)},d.nv)).catch(()=>{}); }

/* Alle Netze der aktuellen Kette, die noch nicht im Speicher sind, aus der Sicherung neu laden.
   feldAbwarten: Gegenstände brauchen ihr Abstandsfeld (Mulde, Einlegen), bevor ein gemerktes Teil gerechnet wird. */
async function netzeWiederherstellen(feldAbwarten){
  const offen=state.kette.eingaben.filter(e=>e.art==="netz"&&e.nv&&e.name&&!e.umriss&&(NETZE.get(e.id)||{}).nv!==e.nv);
  for(const e of offen){ const da=NETZ_STAENDE.get(e.nv)&&netzStand(e); if(da){ NETZE.set(e.id,da); continue; }   // Prompt 265: schon für ein anderes Teil geladen
    NETZE.delete(e.id); let s=null; try{ s=await sicherTun("readonly",st=>st.get(e.nv)); }catch(err){} if(!s) continue;
    // Die Nummer bleibt die alte: Sie steht in der Kette (und im Rezept) und ist der Schlüssel der gesicherten Datei
    try{ const alt=e.nv; netzMeldung=`„${e.name}“ wird wiederhergestellt …`; await netzLaden(e,new File([s.daten],s.name||e.name),()=>{});
      const d=NETZE.get(e.id); if(d&&d.nv!==alt){ NETZ_STAENDE.delete(d.nv); d.nv=alt; NETZ_STAENDE.set(alt,d); } e.nv=alt; }catch(err){} }
  netzMeldung="";
  if(offen.length) standAbgleichen();
  if(feldAbwarten){ const bis=Date.now()+60000;
    while(Date.now()<bis&&state.kette.eingaben.some(e=>{ const d=e.art==="netz"&&e.rolle==="gegenstand"&&NETZE.get(e.id); return d&&!d.feld&&!d.feldFehler; })) await new Promise(r=>setTimeout(r,100)); }
}

/* Gemerkte Bauteile: Liste im Browser speichern (aus speichern(), also nach jeder Änderung) */
function gemerktSpeichern(){
  try{ const eintraege=GEMERKT.filter(g=>g.sicher&&GEMERKT_REZEPTE.has(g.sicher.rezept)).map(g=>({rezept:g.sicher.rezept,basisKey:g.sicher.basisKey,anzahl:g.anzahl}));
    if(!eintraege.length){ localStorage.removeItem(GEMERKT_STORE); return; }
    const rezepte={}; for(const e of eintraege) rezepte[e.rezept]=GEMERKT_REZEPTE.get(e.rezept);
    localStorage.setItem(GEMERKT_STORE,JSON.stringify({rezepte,eintraege})); }catch(e){} }

async function sicherungLaden(){
  let G=null, roh=null; try{ G=JSON.parse(localStorage.getItem(GEMERKT_STORE)||"null"); roh=JSON.parse(localStorage.getItem(STORE)||"null"); }catch(e){}
  const mitGemerkt=!!(G&&Array.isArray(G.eintraege)&&G.eintraege.length&&G.rezepte);
  const mitNetz=alleTeile(state.plan).some(it=>bauNetze(it.bau).length)||state.kette.eingaben.some(e=>e.art==="netz"&&e.nv&&e.name&&!e.umriss);
  // Prompt 200: Stand die App im Export und es gibt nichts (mehr) zu speichern, geht es in Anpassen weiter
  const erreichbar=id=>schrittErreichbar(id)?id:schrittErreichbar("anpassen")?"anpassen":"wunsch";
  if(!mitGemerkt&&!mitNetz){ const s=erreichbar(state.schritt); if(s!==state.schritt){ state.schritt=s; planCamera(); renderAll(); } return dateienAufraeumen(); }
  sicherungLaeuft=true;
  const eigen={kette:clone(state.kette),type:state.type,page:state.page,v:clone(state.v),plan:clone(state.plan),schritt:roh&&roh.schritt||state.schritt};
  try{
    if(mitGemerkt){ const fertig=new Map();
      for(const nr of [...new Set(G.eintraege.map(e=>e.rezept))]){ const R=G.rezepte[nr]; if(!R||!R.kette||!HALTERUNGEN[R.type]) continue;
        try{ if(R.plan) await teileWiederherstellen(R.plan);
          state.kette={...ketteLeer(),...clone(R.kette)}; state.type=R.type; state.page=bereichVon(R.type); state.v=clone(DEFAULTS); state.v[R.type]={...DEFAULTS[R.type],...clone(R.v)};
          if(R.plan){ state.plan=clone(R.plan); for(const P of Object.values(state.plan)) P.on=false; } state.schritt="anpassen";   // Prompt 265: nur rechnen, nicht zeichnen – mit offenem Kasten brach es hier ab
          await netzeWiederherstellen(true); update();
          const teile=merkbar();
          for(const e of G.eintraege.filter(x=>x.rezept===nr)){ const t=teile.find(x=>x.key===e.basisKey); if(t) fertig.set(e,gemerktEintrag(t,nr,e.anzahl)); }
          GEMERKT_REZEPTE.set(nr,R); }catch(err){ console.warn("Gemerktes Bauteil ließ sich nicht wiederherstellen",err); }
        for(const d of NETZE.values()){ for(const g of [d.geo,d.erg&&d.erg.d&&d.erg.d.geo]) if(g) g.dispose(); } NETZE.clear(); }
      for(const e of G.eintraege) if(fertig.has(e)) GEMERKT.push(fertig.get(e)); }
    // Der eigene Bauplan kommt zurück
    await teileWiederherstellen(eigen.plan);
    state.kette=eigen.kette; state.type=eigen.type; state.page=eigen.page; state.v=eigen.v; state.plan=eigen.plan;
    await netzeWiederherstellen(false);
    state.schritt=SCHRITT_IDS.includes(eigen.schritt)?erreichbar(eigen.schritt):"wunsch";
  } finally { sicherungLaeuft=false; netzHalten.clear(); }
  verlauf.zurueck=[]; verlauf.vor=[]; verlauf.letzter=null; current=null;
  planCamera(); renderAll(); verlaufMerken(true);
  dateienAufraeumen();
}
// Dateien löschen, die weder der Bauplan noch ein gemerktes Bauteil braucht
async function dateienAufraeumen(){
  const brauche=new Set(), dazu=k=>{ for(const e of (k&&k.eingaben)||[]) if(e.nv) brauche.add(e.nv); };
  const plan=p=>{ for(const it of alleTeile(p)) dazu(it.bau); };
  dazu(state.kette); plan(state.plan); for(const R of GEMERKT_REZEPTE.values()){ dazu(R.kette); plan(R.plan); }
  try{ const alle=await sicherTun("readonly",st=>st.getAllKeys()); const weg=(alle||[]).filter(k=>!brauche.has(k)); if(weg.length) await sicherTun("readwrite",st=>{ for(const k of weg) st.delete(k); }); }catch(e){}
}

// Start: nach main.js (erstes Zeichnen ist schon passiert)
sicherungLaden();