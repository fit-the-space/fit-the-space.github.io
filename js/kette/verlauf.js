/* ---------- Rückgängig ----------
   Nach jeder Änderung (kurz gewartet, damit ein Regler-Zug ein Schritt bleibt) wird ein Schnappschuss gemerkt:
   Kette, Bauteilart und deren Werte. Rückgängig holt den vorigen zurück, Wiederholen den nächsten. Höchstens 50 Schritte.
   Prompt 196: Auch die Teile im Kasten und an der Wand samt deren Größe gehören zum Stand (Duplizieren, Stapeln, Ziehen,
   „Alle Teile entfernen“, „Neu beginnen“ lassen sich damit zurücknehmen). Die Auswahl gehört nicht dazu. */
const verlauf={zurueck:[],vor:[],letzter:null,timer:null};
const planStand=()=>{ const B=state.plan.box, W=state.plan.halterung; return {box:{items:B.items,L:B.L,B:B.B,H:B.H,gleich:B.gleich}, wand:{items:W.items,dims:W.dims}}; };
const schnappschuss=()=>JSON.stringify({kette:state.kette,type:state.type,v:state.v[state.type],plan:planStand()});
// Prompt 215: „Neu bauen“ nur aufklappen ändert am leeren Bauplan bloß den Weg (lage) – das ist kein Schritt für „Rückgängig“
function nurAufgeklappt(a,b){ if(!a) return false; const A=JSON.parse(a), B=JSON.parse(b); if(B.kette.eingaben.length||B.kette.glieder.length) return false;
  A.kette.lage=B.kette.lage=null; return JSON.stringify(A)===JSON.stringify(B); }
function verlaufMerken(sofort){
  clearTimeout(verlauf.timer); if(typeof sicherungLaeuft!=="undefined"&&sicherungLaeuft) return;   // Prompt 181: Wiederherstellen ist kein Schritt
  const tun=()=>{ const s=schnappschuss(); if(s===verlauf.letzter) return;
    if(nurAufgeklappt(verlauf.letzter,s)){ verlauf.letzter=s; return; }
    if(verlauf.letzter) verlauf.zurueck.push(verlauf.letzter); if(verlauf.zurueck.length>50) verlauf.zurueck.shift();
    verlauf.letzter=s; verlauf.vor=[]; verlaufKnoepfe(); };
  if(sofort) tun(); else verlauf.timer=setTimeout(tun,500);
}
function verlaufLaden(s){
  const o=JSON.parse(s); state.kette=o.kette; klappWahl=state.kette.wahl;   /* Prompt 229: Rückgängig klappt nichts auf */
  state.type=o.type; state.v[o.type]=o.v; state.page=bereichVon(o.type);
  if(o.plan){ const B=state.plan.box, W=state.plan.halterung;
    Object.assign(B,{items:o.plan.box.items,L:o.plan.box.L,B:o.plan.box.B,H:o.plan.box.H,gleich:o.plan.box.gleich}); W.items=o.plan.wand.items; W.dims=o.plan.wand.dims;
    for(const P of [B,W]){ const n=Math.max(0,...P.items.map(i=>Math.max(i.id||0,i.so||0))); if(!(P.n>=n)) P.n=n;
      if(!P.items.some(i=>i.id===P.sel)) P.sel=null; if(!P.items.some(i=>i.id===P.edit)) P.edit=null; } }
  verlauf.letzter=s; ketteMeldung=""; ketteHinweis=""; boxenRuhe=true;   // Prompt 213: der geholte Stand gilt, nicht auf alle Boxen übertragen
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
