/* ---------- Schrittleiste: Wunsch, Eingaben, Anpassen, Export ----------
   Ersetzt die Werkzeugleiste von Fill the Space. Teile der Seite tragen data-schritt und sind nur im passenden Schritt zu
   sehen (am Computer und am Handy). Jeder Schritt lässt sich jederzeit wieder öffnen; ohne Grundkörper nur „Wunsch“.
   Am Handy steht statt der Leiste „Schritt n von 4“, ein Antippen klappt die vier Schritte auf. */
let werkzeug="masse";   // wird von anordnung.js („Teil bearbeiten“) gesetzt; hier ohne Bedeutung
const SCHRITTE=[
  {id:"wunsch",   name:"Wunsch",   hint:"Beschreibe, was du brauchst – oder wähle selbst, womit du anfängst. Die Kette zeigt, was dabei entsteht."},
  {id:"eingaben", name:"Eingaben", hint:"Lege die Maße fest (beim Halter die des Gegenstands, bei Box und Schale die Außenmaße) oder lade ein Netz als STL."},
  {id:"anpassen", name:"Anpassen", hint:"Tippe ein Glied der Kette an und stelle es mit den Reglern ein. „+ Operation“ ergänzt die Kette, die Prüfung läuft mit."},
  {id:"export",   name:"Export",   hint:"Speichere die Druckdatei als STL oder 3MF oder gib sie an die App deines Druckers weiter."}
];
const schrittErreichbar=id=>id==="wunsch"||!!grundVon(state.kette)||!!netzEingabe(state.kette);
function schrittWechseln(id){
  if(!schrittErreichbar(id)||id===state.schritt) return;
  state.schritt=id; $("schrittMobil").open=false;
  // Anordnung gibt es nur in Anpassen und Export
  if(id!=="anpassen"&&id!=="export"&&plan().on){ plan().on=false; planCamera(); }
  renderAll(); window.scrollTo({top:0,behavior:"smooth"});
}
function renderSchritte(){
  const idx=SCHRITTE.findIndex(s=>s.id===state.schritt);
  document.body.dataset.schritt=state.schritt;
  for(const nav of [$("schritte"),$("schritteListe")]){ nav.innerHTML="";
    SCHRITTE.forEach((s,i)=>{ const b=document.createElement("button"); b.type="button"; b.className="schritt";
      const fertig=i<idx&&schrittErreichbar(s.id);
      b.classList.add(i===idx?"aktiv":fertig?"erledigt":"offen");
      b.textContent=(fertig?"✓ ":`${i+1} · `)+s.name; b.title=s.hint;
      if(i===idx) b.setAttribute("aria-current","step");
      if(!schrittErreichbar(s.id)){ b.setAttribute("aria-disabled","true"); b.title="Erst einen Grundkörper wählen"; }
      b.addEventListener("click",()=>schrittWechseln(s.id)); nav.appendChild(b); }); }
  $("schrittMobilText").textContent=`Schritt ${idx+1} von 4 · ${SCHRITTE[idx].name}`;
  $("schrittHint").textContent=SCHRITTE[idx].hint;
  // Sichtbarkeit der Bereiche
  for(const el of document.querySelectorAll("[data-schritt]")) if(el!==document.body) el.classList.toggle("aus",!el.dataset.schritt.split(" ").includes(state.schritt));
  // Fußleiste
  const z=$("fussZurueck"), w=$("fussWeiter"), naechster=SCHRITTE[idx+1];
  z.hidden=idx===0; if(idx>0) z.textContent="Zurück";
  w.hidden=!naechster; if(naechster){ w.textContent=`Weiter zu ${naechster.name}`; w.disabled=!schrittErreichbar(naechster.id); w.title=w.disabled?"Erst einen Grundkörper wählen":""; }
}
$("fussZurueck").addEventListener("click",()=>{ const i=SCHRITTE.findIndex(s=>s.id===state.schritt); if(i>0) schrittWechseln(SCHRITTE[i-1].id); });
$("fussWeiter").addEventListener("click",()=>{ const i=SCHRITTE.findIndex(s=>s.id===state.schritt); if(i<SCHRITTE.length-1) schrittWechseln(SCHRITTE[i+1].id); });

/* Schritt Wunsch: Start ohne Chat – Grundkörper wählen, dann weiter zu den Eingaben */
(()=>{ const box=$("startChips");
  for(const [id,B] of Object.entries(KAT_B)) if(B.art==="grundkoerper"&&B.bereit){ const b=document.createElement("button"); b.type="button"; b.className="chip";
    b.innerHTML=symbol(id); const t=document.createElement("span"); t.textContent=B.name; b.appendChild(t); b.title=B.hint;
    b.addEventListener("click",()=>{ grundWaehlen(id); state.schritt="eingaben"; renderAll(); window.scrollTo({top:0,behavior:"smooth"}); }); box.appendChild(b); }
  // Eigenes Modell oder Scan als STL: die Kette beginnt mit der Eingabe „Netz“, die verändert wird
  { const b=document.createElement("button"); b.type="button"; b.className="chip"; b.innerHTML=symbol("netz"); const t=document.createElement("span"); t.textContent="Eigenes Modell (STL)"; b.appendChild(t);
    b.title="Scan oder Online-Modell laden, ausdünnen, ausrichten und als Druckdatei speichern";
    b.addEventListener("click",()=>{ netzHinzufuegen("modell"); state.schritt="eingaben"; renderAll(); window.scrollTo({top:0,behavior:"smooth"}); }); box.appendChild(b); }
  // Kurzliste „Was kann Fit the Space?“ aus dem Katalog
  const kann=Object.values(KAT_B).filter(B=>B.bereit).map(B=>B.name).join(", "), spaeter=[...Object.values(KATALOG.operationen),...Object.values(KAT_B)].filter(B=>!B.bereit).map(B=>B.name).join(", ");
  $("kannListe").textContent=`Jetzt schon: ${kann}. In den nächsten Etappen: ${spaeter}, dazu eigene Scans und Online-Modelle (STL). Nicht möglich: bewegliche Teile, freies Modellieren; Festigkeit wird nicht geprüft.`;
})();
