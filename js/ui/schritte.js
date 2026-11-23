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
  renderStart();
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
/* Schritt Wunsch ohne Chat: erst die Ausgangslage (Lastenheft 1.3), dann – falls nötig – der Grundkörper.
   1 Neues nach Maß: nur Maße und Grundkörper.
   2 Bauteil für einen Gegenstand: STL/Scan des Gegenstands (grau) und ein Grundkörper, der ihn aufnimmt (Köcher, Box, Schale).
   3 Modell ändern: die STL selbst ist das Bauteil (grün), ohne Grundkörper.
   Die Wahl steht in der Kette (state.kette.lage) und bestimmt, was in den Eingaben und in der Vorschau zu sehen ist. */
const AUSGANGSLAGEN=[
  {id:"mass", name:"Neues nach Maß", text:"Box, Schale oder Halter aus Maßen, ohne Scan.", sym:"masse"},
  {id:"gegenstand", name:"Bauteil für einen Gegenstand", text:"Du hast einen Scan oder eine STL deines Gegenstands und brauchst einen Köcher oder eine Box dafür. Beides ist zu sehen: Bauteil grün, Gegenstand grau.", sym:"koecher"},
  {id:"modell", name:"Modell ändern", text:"Eine STL aus dem Internet oder dein Scan passt fast. Die STL selbst wird zum Bauteil.", sym:"netz"}
];
const LAGE_GRUND={mass:["box","schale","koecher","konsole","leiste"], gegenstand:["koecher","box","schale"]};
function lageVon(k){ if(k.lage) return k.lage; const ne=netzEingabe(k); return ne?(ne.rolle==="modell"?"modell":"gegenstand"):grundVon(k)?"mass":null; }
function lageWaehlen(id){
  const k=state.kette; k.lage=id; ketteMeldung="";
  if(id==="modell"){ netzAlsBauteil(); state.schritt="eingaben"; renderAll(); window.scrollTo({top:0,behavior:"smooth"}); return; }
  const ne=netzEingabe(k);
  if(id==="mass"&&ne) k.eingaben=k.eingaben.filter(e=>e!==ne);           // ohne Scan
  if(id==="gegenstand"){ const e=netzHinzufuegen("gegenstand"); e.rolle="gegenstand"; }
  const g=grundVon(k); if(g&&!LAGE_GRUND[id].includes(g.b)) k.glieder=[];   // z. B. Leiste passt nicht zu einem Gegenstand
  renderAll();
}
function grundAusStart(b){ grundWaehlen(b); const k=state.kette; if(k.lage==="gegenstand"){ const e=netzHinzufuegen("gegenstand"); e.rolle="gegenstand"; k.wahl=e.id; }
  state.schritt="eingaben"; renderAll(); window.scrollTo({top:0,behavior:"smooth"}); }
function renderStart(){
  const box=$("startChips"); if(!box) return; box.innerHTML="";
  const k=state.kette, lage=lageVon(k), g=grundVon(k);
  const karten=document.createElement("div"); karten.className="lagen";
  for(const L of AUSGANGSLAGEN){ const b=document.createElement("button"); b.type="button"; b.className="lage"; b.setAttribute("aria-pressed",String(lage===L.id));
    b.innerHTML=symbol(L.sym); const s=document.createElement("span"); const h=document.createElement("b"); h.textContent=L.name; const p=document.createElement("small"); p.textContent=L.text; s.append(h,p); b.appendChild(s);
    b.addEventListener("click",()=>lageWaehlen(L.id)); karten.appendChild(b); }
  box.appendChild(karten);
  if(lage==="mass"||lage==="gegenstand"){
    const f=document.createElement("p"); f.className="start-frage"; f.textContent=lage==="gegenstand"?"Welches Bauteil soll den Gegenstand aufnehmen?":"Welcher Grundkörper?"; box.appendChild(f);
    const chips=document.createElement("div"); chips.className="chips";
    for(const id of LAGE_GRUND[lage]){ const B=KAT_B[id], c=document.createElement("button"); c.type="button"; c.className="chip"; c.setAttribute("aria-pressed",String(!!g&&g.b===id));
      c.innerHTML=symbol(id); const t=document.createElement("span"); t.textContent=B.name; c.appendChild(t); c.title=B.hint; c.addEventListener("click",()=>grundAusStart(id)); chips.appendChild(c); }
    box.appendChild(chips); }
}
// Kurzliste „Was kann Fit the Space?“ aus dem Katalog
{ const kann=Object.values(KAT_B).filter(B=>B.bereit).map(B=>B.name).join(", "), spaeter=[...Object.values(KATALOG.operationen),...Object.values(KAT_B)].filter(B=>!B.bereit).map(B=>B.name).join(", ");
  $("kannListe").textContent=`Jetzt schon: ${kann}, eigene Scans und Online-Modelle (STL). In den nächsten Etappen: ${spaeter}. Nicht möglich: bewegliche Teile, freies Modellieren; Festigkeit wird nicht geprüft.`; }
/* Neu beginnen: Kette, geladene Netze (STL), Werte, Anordnung und Export-Auswahl leeren, zurück zu Schritt 1.
   Der gewählte Drucker bleibt (gilt für alle Projekte). „↶ Rückgängig“ holt die letzte Kette zurück; eine STL muss dann neu
   geladen werden. Die Anordnung lässt sich nicht zurückholen – deshalb fragt die App vorher nach, wenn dort Teile stehen. */
function neuBeginnen(){
  const n=state.plan.box.items.length+state.plan.halterung.items.length;
  if(n&&!confirm(`Neu beginnen? Die Kette wird geleert und ${n===1?"das Teil":`alle ${n} Teile`} in der Anordnung entfernt. Die Kette lässt sich mit „Rückgängig“ zurückholen, die Anordnung nicht.`)) return;
  // Geladene Netze aus dem Speicher löschen (auch die Vorschau-Geometrie)
  for(const d of NETZE.values()){ for(const g of [d.geo,d.erg&&d.erg.d&&d.erg.d.geo]) if(g) g.dispose(); }
  NETZE.clear(); netzMeldung="";
  verlaufMerken(true);
  state.kette=ketteLeer(); state.v=JSON.parse(JSON.stringify(DEFAULTS)); state.type="sortierkasten"; state.page="box";
  for(const P of Object.values(state.plan)){ P.items=[]; P.sel=null; P.edit=null; P.on=false; }
  state.schritt="wunsch"; ketteMeldung=""; katalogOffen=false; zeigen="beides";
  exportWahl.clear(); exportAngefasst=false; $("status").textContent="";
  planCamera(); renderAll(); verlaufMerken(true); window.scrollTo({top:0,behavior:"smooth"});
}
$("neuBeginnen").addEventListener("click",neuBeginnen);
