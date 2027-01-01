/* ---------- Rückgängig ----------
   Nach jeder Änderung (kurz gewartet, damit ein Regler-Zug ein Schritt bleibt) wird ein Schnappschuss gemerkt:
   Kette, Bauteilart und deren Werte. Rückgängig holt den vorigen zurück, Wiederholen den nächsten. Höchstens 50 Schritte.
   Prompt 196: Auch die Teile im Kasten und an der Wand samt deren Größe gehören zum Stand (Duplizieren, Stapeln, Ziehen,
   „Alle Teile entfernen“, „Neu beginnen“ lassen sich damit zurücknehmen). Die Auswahl gehört nicht dazu. */
const verlauf={zurueck:[],vor:[],letzter:null,timer:null,auto:false};
/* Prompt 265: Das ausgewählte Teil (bei „Alle gleich“ alle) bekommt Werte und Bauplan erst beim nächsten Rechnen. Im Stand steht es schon
   so, sonst wäre jede Änderung im Kasten zwei Schritte. */
function teileStand(seite){ const P=state.plan[seite], v=state.v[state.type]; if(seite!==state.page||!v) return P.items; const id=P.on?P.sel:P.edit, sel=id!=null&&P.items.find(i=>i.id===id);
  if(!sel||!(sel.type===state.type||v._grund&&sel.v._grund===v._grund)) return P.items; const alle=seite==="box"&&boxenSchritt==="anpassen"&&state.schritt==="anpassen"&&boxenGleich(), bau=bauVon(state.kette);
  return P.items.map(i=>i===sel||alle?{...i,type:state.type,v,bau}:i); }
// Leere Einstellungen je Gegenstand legt die App beim Zeichnen an (e.einlegen = {}) – das ist keine Änderung
const ohneLeere=(k,w)=>SAMMEL_OPS.includes(k)&&w&&typeof w==="object"&&!Object.keys(w).length?undefined:w;
const planStand=()=>{ const B=state.plan.box, W=state.plan.halterung; return {box:{items:teileStand("box"),L:B.L,B:B.B,H:B.H,gleich:B.gleich}, wand:{items:teileStand("halterung"),dims:W.dims}}; };
const schnappschuss=()=>JSON.stringify({kette:state.kette,type:state.type,v:state.v[state.type],plan:planStand()},ohneLeere);
// Prompt 215: „Neu bauen“ nur aufklappen ändert am leeren Bauplan bloß den Weg (lage) – das ist kein Schritt für „Rückgängig“
function nurAufgeklappt(a,b){ if(!a) return false; const A=JSON.parse(a), B=JSON.parse(b); if(B.kette.eingaben.length||B.kette.glieder.length) return false;
  A.kette.lage=B.kette.lage=null; return JSON.stringify(A)===JSON.stringify(B); }
/* Prompt 241: Passt die App die Maße von selbst an den Gegenstand an (gegenstandVorbereiten), ist das kein eigener Schritt. Sonst
   passte sich ein zurückgeholter Stand sofort wieder an, galt als neuer Schritt, und „Rückgängig“ kam nicht mehr voran. */
const AUTO_MASSE=["L","B","H","T","hs","r","teile"];
const autoStand=v=>JSON.stringify(AUTO_MASSE.map(k=>v[k]));
function nurAngepasst(a,b){ if(!a) return false; const A=JSON.parse(a), B=JSON.parse(b), weg=v=>{ if(v) for(const k of Object.keys(v)) if(verlauf.auto&&AUTO_MASSE.includes(k)||k[0]==="_"&&k!=="_grund") delete v[k]; };
  for(const S of [A,B]){ weg(S.v); for(const P of [S.plan.box,S.plan.wand]) for(const it of P.items||[]) weg(it.v); }
  return JSON.stringify(A)===JSON.stringify(B); }
function verlaufMerken(sofort){
  clearTimeout(verlauf.timer); if(typeof sicherungLaeuft!=="undefined"&&sicherungLaeuft) return;   // Prompt 181: Wiederherstellen ist kein Schritt
  const tun=()=>{ const s=schnappschuss(); if(s===verlauf.letzter){ verlauf.auto=false; return; }
    const angepasst=nurAngepasst(verlauf.letzter,s); verlauf.auto=false; if(angepasst){ verlauf.letzter=s; return; }
    if(nurAufgeklappt(verlauf.letzter,s)){ verlauf.letzter=s; return; }
    if(verlauf.letzter) verlauf.zurueck.push(verlauf.letzter); if(verlauf.zurueck.length>50) verlauf.zurueck.shift();
    verlauf.letzter=s; verlauf.vor=[]; verlaufKnoepfe(); };
  if(sofort) tun(); else verlauf.timer=setTimeout(tun,500);
}
function verlaufLaden(s){
  zahlHinweis=null;   // Prompt 244: gehört zum Stand davor
  const o=JSON.parse(s); state.kette=o.kette; klappWahl=state.kette.wahl;   /* Prompt 229: Rückgängig klappt nichts auf */
  state.type=o.type; state.v[o.type]=o.v; state.page=bereichVon(o.type);
  if(o.plan){ const B=state.plan.box, W=state.plan.halterung;
    Object.assign(B,{items:o.plan.box.items,L:o.plan.box.L,B:o.plan.box.B,H:o.plan.box.H,gleich:o.plan.box.gleich}); W.items=o.plan.wand.items; W.dims=o.plan.wand.dims;
    for(const P of [B,W]){ const n=Math.max(0,...P.items.map(i=>Math.max(i.id||0,i.so||0))); if(!(P.n>=n)) P.n=n;
      if(!P.items.some(i=>i.id===P.sel)) P.sel=null; if(!P.items.some(i=>i.id===P.edit)) P.edit=null; } }
  verlauf.letzter=s; verlauf.auto=false; ketteMeldung=""; ketteHinweis=""; boxMeldung=""; boxenRuhe=true;   // Prompt 213: der geholte Stand gilt, nicht auf alle Boxen übertragen
  // Prompt 265: Der geholte Bauplan gehört vielleicht zu einem anderen Teil als dem ausgewählten – dann dieses auswählen, sonst überschriebe er das falsche
  { const P=state.plan[state.page]; for(const f of ["sel","edit"]) if(P[f]!=null){ const i=P.items.find(i=>i.id===P[f]); if(i&&!wieBauplan(i)){ const n=P.items.find(wieBauplan); P[f]=n?n.id:null; } } }
  if(typeof verlaufNetze==="function") verlaufNetze();   // Prompt 139: geladenes Netz passend zum Stand
  // Prompt 76: Geändert wird nur in Wunsch und Anpassen. Aus dem Export (oder wenn Anpassen nicht mehr erreichbar ist)
  // führt Rückgängig dorthin zurück, wo man die Änderung sieht und weiterarbeiten kann.
  const ziel=state.schritt==="export"||!schrittErreichbar(state.schritt)?(schrittErreichbar("anpassen")?"anpassen":"wunsch"):state.schritt;
  if(ziel!==state.schritt) schrittWechseln(ziel); else renderAll();
  verlaufKnoepfe();
}
function rueckgaengig(){ clearTimeout(verlauf.timer); if(!verlauf.zurueck.length) return; verlauf.vor.push(verlauf.letzter); verlaufLaden(verlauf.zurueck.pop()); }
function wiederholen(){ if(!verlauf.vor.length) return; verlauf.zurueck.push(verlauf.letzter); verlaufLaden(verlauf.vor.pop()); }
function verlaufKnoepfe(){ for(const b of document.querySelectorAll(".undo")) b.disabled=!verlauf.zurueck.length; for(const b of document.querySelectorAll(".redo")) b.disabled=!verlauf.vor.length; }
for(const b of document.querySelectorAll(".undo")) b.addEventListener("click",rueckgaengig);
for(const b of document.querySelectorAll(".redo")) b.addEventListener("click",wiederholen);
document.addEventListener("keydown",e=>{
  if(!(e.ctrlKey||e.metaKey)||e.altKey) return; const t=e.target, feld=t&&(t.tagName==="INPUT"&&t.type!=="range"&&t.type!=="checkbox"||t.tagName==="TEXTAREA");
  if(feld) return;   // in Textfeldern bleibt Strg+Z das Rückgängig des Browsers
  if(e.key==="z"&&!e.shiftKey){ e.preventDefault(); rueckgaengig(); }
  else if(e.key==="y"||(e.key==="z"&&e.shiftKey)||e.key==="Z"){ e.preventDefault(); wiederholen(); }
});
