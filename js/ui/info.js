/* ---------- Info-Knopf (Prompt 49) ----------
   Beschreibungen stehen nicht mehr offen unter den Feldern, sondern hinter einem runden „i“ neben dem Namen des Feldes.
   Ein Klick zeigt den kurzen Text direkt darunter, ein zweiter blendet ihn aus. Die Kette wird bei jeder Änderung neu
   gezeichnet; infoOffen merkt sich deshalb, welche Texte gerade offen sind. */
const infoOffen=new Set();
let infoNr=0;
// Liefert [knopf, text]; „zu“ ist der Name für Vorleseprogramme, „key“ unterscheidet gleichnamige Felder
// Prompt 220: Zwischentitel auch für Vorleseprogramme als Überschrift
function ueberschrift(el,ebene=2){ el.setAttribute("role","heading"); el.setAttribute("aria-level",ebene); }
function infoKnopf(zu,text,key=zu){
  const p=document.createElement("p"); p.className="hint info-text"; p.id="info-"+(++infoNr); p.textContent=text;
  const b=document.createElement("button"); b.type="button"; b.className="info-knopf"; b.textContent="i"; b.setAttribute("aria-label",`Info: ${zu}`); b.setAttribute("aria-controls",p.id);
  const zeigen=()=>{ const an=infoOffen.has(key); p.hidden=!an; b.setAttribute("aria-expanded",String(an)); };
  b.addEventListener("click",()=>{ if(infoOffen.has(key)) infoOffen.delete(key); else infoOffen.add(key); zeigen(); });
  zeigen(); return [b,p];
}
// Beschriftung mit Info-Knopf daneben: [zeile, text]; ohne Text bleibt die Beschriftung allein
function mitInfo(el,zu,text,key){
  if(!text) return [el];
  const [b,p]=infoKnopf(zu,text,key), z=document.createElement("div"); z.className="info-zeile"; z.append(el,b); return [z,p];
}
