/* ---------- Rückgängig ----------
   Nach jeder Änderung (kurz gewartet, damit ein Regler-Zug ein Schritt bleibt) wird ein Schnappschuss gemerkt:
   Kette, Bauteilart und deren Werte. Rückgängig holt den vorigen zurück, Wiederholen den nächsten. Höchstens 50 Schritte. */
const verlauf={zurueck:[],vor:[],letzter:null,timer:null};
const schnappschuss=()=>JSON.stringify({kette:state.kette,type:state.type,v:state.v[state.type]});
function verlaufMerken(sofort){
  clearTimeout(verlauf.timer); if(typeof sicherungLaeuft!=="undefined"&&sicherungLaeuft) return;   // Prompt 181: Wiederherstellen ist kein Schritt
  const tun=()=>{ const s=schnappschuss(); if(s===verlauf.letzter) return;
    if(verlauf.letzter) verlauf.zurueck.push(verlauf.letzter); if(verlauf.zurueck.length>50) verlauf.zurueck.shift();
    verlauf.letzter=s; verlauf.vor=[]; verlaufKnoepfe(); };
  if(sofort) tun(); else verlauf.timer=setTimeout(tun,500);
}
function verlaufLaden(s){
  const o=JSON.parse(s); state.kette=o.kette; state.type=o.type; state.v[o.type]=o.v; state.page=bereichVon(o.type);
  verlauf.letzter=s; ketteMeldung=""; ketteHinweis="";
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
