/* ---------- Eigener Bauplan je Teil (Prompt 265) ----------
   Ein Teil im Kasten oder an der Wand bestand nur aus Bauteilart und Maßen. Boxen, Mulden und Gegenstände standen allein im
   Bauplan (state.kette), den sich alle Teile teilten: War ein zweites Teil anders groß, wurde es leer gezeigt und leer exportiert.
   Jetzt merkt sich jedes Teil seinen Bauplan (it.bau = {lage, vorher, glieder, eingaben}). Wählt man es aus, kommt er zurück.
   Teile aus älteren Projekten haben kein bau; sie bekommen es, sobald sie dem Bauplan gleichen oder ausgewählt werden. */
const bauVon=k=>clone({lage:k.lage,vorher:k.vorher,glieder:k.glieder,eingaben:k.eingaben});
// Gleicher Bauplan = gleicher Schlüssel; Namen, Lizenz und Herkunft („von dir“, „vom Chat“) zählen nicht
const bauKey=b=>b?JSON.stringify([b.lage||"",b.glieder.map(x=>[x.op||x.b,x.p||{}]),b.eingaben.filter(e=>e.art!=="masse").map(e=>{ const {id,h,name,lizenz,urheber,nv,...r}=e; return [nv||id,r]; })],ohneLeere):"";
const teilGleichKey=it=>teilKey(it.type,it.v)+bauKey(it.bau);
// Entspricht ein Teil genau dem, was gerade im Bauplan steht?
const wieBauplan=it=>it.type===state.type&&teilKey(it.type,it.v)===teilKey(state.type,state.v[state.type])&&(!it.bau||bauKey(it.bau)===bauKey(state.kette));
const alleTeile=plan=>Object.values(plan||{}).flatMap(P=>P.items||[]);
const bauNetze=b=>((b&&b.eingaben)||[]).filter(e=>e.art==="netz"&&e.nv&&e.name&&!e.umriss);
// Nummern der Netze, die ein Teil in Kasten oder Wand noch braucht (netze.js behält sie im Speicher)
const netzHalten=new Set();   // zusätzlich, solange wiederhergestellt wird
const netzGebraucht=()=>new Set([...netzHalten,...alleTeile(state.plan).flatMap(it=>bauNetze(it.bau).map(e=>e.nv))]);

// Teil ausgewählt: sein Bauplan kommt zurück (nur wenn er ein anderer ist)
function bauHolen(it){ if(!it.bau||bauKey(it.bau)===bauKey(state.kette)) return;
  Object.assign(state.kette,clone(it.bau),{wahl:null}); for(const f of ["lage","vorher"]) if(it.bau[f]===undefined) delete state.kette[f];
  verlaufNetze(); ketteMeldung=ketteHinweis=boxMeldung=""; }

/* Fertiges Modell eines Teils, das gerade nicht im Bauplan steht. Dafür gelten kurz sein Bauplan, seine Werte und seine Netze;
   danach ist alles wie vorher. null = nur Maße, kein eigener Bauplan nötig. */
const bauCache=new Map(), umrissStaende=new Map();
// Umriss vom Foto: wird aus seinen Punkten gebaut, einmal je Umriss
function umrissStand(e){ const k=JSON.stringify(e.umriss); let d=umrissStaende.get(k); if(!d){ umrissAbgleichen(e); d=NETZE.get(e.id); d.halten=true; umrissStaende.set(k,d); } return d; }
function bauInfo(it){
  const b=it.bau; if(!b||!b.glieder.some(x=>x.op)&&!b.eingaben.some(e=>e.art==="netz")) return null;
  const alt={kette:state.kette,type:state.type,page:state.page,v:state.v[it.type]}, netze=new Map(NETZE), v=clone(it.v);
  try{ state.kette={...ketteLeer(),...clone(b)}; state.type=it.type; state.page=bereichVon(it.type); state.v[it.type]=v;
    const da=[]; for(const e of state.kette.eingaben){ if(e.art!=="netz") continue; const d=e.umriss?umrissStand(e):e.nv?netzStand(e):NETZE.get(e.id); if(d) NETZE.set(e.id,d); else NETZE.delete(e.id); da.push(d?(d.nr||(d.nr=++bauNr))+(d.feld?"f":""):"-"); }
    const key=teilGleichKey(it)+da+JSON.stringify(state.bed); let c=bauCache.get(key); if(c) return c;
    const vor=gegenstandVorbereiten(v), ne=netzEingabe(state.kette), nd=netzDaten(ne), {model}=modellAusBauplan(v,ne,nd,vor);
    faseRechnen(model,model.teile||[{f:model.f,bb:model.bb}],vorschauRaster(model,v));
    c={model,rec:recommend(it.type,v,model)}; if(bauCache.size>40) bauCache.clear(); bauCache.set(key,c); return c; }
  finally{ state.kette=alt.kette; state.type=alt.type; state.page=alt.page; state.v[it.type]=alt.v; NETZE.clear(); for(const [k,d] of netze) NETZE.set(k,d); }
}
let bauNr=0;

/* Nach dem Neuladen und beim Öffnen eines Projekts: die Netze der Teile holen. Der Bauplan des Teils steht dabei kurz in
   state.kette, damit jedes Netz so ausgerichtet wird, wie das Teil es braucht. Aufrufer: sicherungLaeuft ist gesetzt. */
async function teileWiederherstellen(plan){
  const da=new Set(), leer=clone(plan); for(const P of Object.values(leer)) Object.assign(P,{items:[],sel:null,edit:null,on:false});
  for(const it of alleTeile(plan)){ const k=bauKey(it.bau); if(!bauNetze(it.bau).length||da.has(k)) continue; da.add(k); for(const e of bauNetze(it.bau)) netzHalten.add(e.nv);
    state.kette={...ketteLeer(),...clone(it.bau)}; state.type=it.type; state.page=bereichVon(it.type); state.v[it.type]={...DEFAULTS[it.type],...clone(it.v)}; state.plan=leer;
    await netzeWiederherstellen(true); }
}