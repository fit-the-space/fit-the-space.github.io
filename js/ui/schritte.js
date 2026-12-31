/* ---------- Schrittleiste: Wunsch, Anpassen, Export ----------
   Ersetzt die Werkzeugleiste von Fill the Space. Teile der Seite tragen data-schritt und sind nur im passenden Schritt zu
   sehen (am Computer und am Handy). Jeder Schritt lässt sich jederzeit wieder öffnen; ohne Grundkörper nur „Wunsch“.
   Am Handy steht statt der Leiste „Schritt n von 3“, ein Antippen klappt die Schritte auf.
   Prompt 40: Abweichung vom Lastenheft (dort vier Schritte) – „Eingaben“ und „Anpassen“ waren beim Testen kaum zu
   unterscheiden. Die Eingaben stehen jetzt oben in der Kette im Schritt Anpassen; die Kette selbst bleibt unverändert. */
let werkzeug="masse";   // wird von anordnung.js („Teil bearbeiten“) gesetzt; hier ohne Bedeutung
const SCHRITTE=[
  {id:"wunsch",   name:"Wunsch",   hint:"Wähle, womit du anfängst – oder beschreib deinen Wunsch."},
  {id:"anpassen", name:"Anpassen", hint:"Oben die Maße oder die STL, darunter die Bauschritte mit ihren Reglern. „+ Bauschritt hinzufügen“ zeigt, was zu deinem Teil passt, die Prüfung läuft mit."},
  {id:"export",   name:"Export",   hint:"Klick ein Bauteil an, um es herunterzuladen – oder speichere das ganze Druckbett."}
];
/* Prompt 89: Gemerkte Bauteile – fertig gerechnete Bauteile aus früheren Arbeitsschritten (export.js, bauteilMerken).
   Prompt 181: Die Liste übersteht das Neuladen (Rezepte in sicherung.js). Mit gemerkten Bauteilen ist Export immer erreichbar. */
const GEMERKT=[]; let zuletztGemerkt="";   // Name für die Zeile im Schritt Wunsch (renderStart)
/* Prompt 200: Export nur, wenn es etwas zu speichern gibt. Beim Weg „Modell ändern“ also erst, wenn das Modell geladen ist
   (vorher führte der grüne Knopf in einen leeren Export). */
const modellGeladen=()=>{ const e=netzEingabe(state.kette); return !!e&&e.rolle==="modell"&&NETZE.has(e.id); };
const schrittErreichbar=id=>id==="wunsch"||!!grundVon(state.kette)||(id==="export"?modellGeladen()||GEMERKT.length>0||Object.values(state.plan).some(P=>P.items.length):!!netzEingabe(state.kette));
const schrittFehlt=id=>id==="export"&&netzEingabe(state.kette)&&lageVon(state.kette)==="modell"?"Erst das Modell laden":"Erst einen Grundkörper wählen";
function schrittWechseln(id){
  if(!schrittErreichbar(id)||id===state.schritt) return;
  const vorher=state.schritt; state.schritt=id; $("schrittMobil").open=false; if(typeof druckerZu==="function") druckerZu();   // Prompt 186
  // Anordnung gibt es nur in Anpassen; im Export ist sie ausgeblendet und beim Zurückgehen wieder da (planAn)
  if(id==="wunsch") plan().on=false;
  if(id==="export") $("status").textContent="";
  if(id==="export"||vorher==="export"||id==="wunsch") planCamera();
  renderAll(); window.scrollTo({top:0,behavior:"smooth"});
}
/* Prompt 202: Am Handy steht „So geht’s“ unter den Schritten in der aufgeklappten Liste statt in der unteren Leiste. Es löst den
   Knopf der Leiste aus, der am Handy ausgeblendet ist (style.css, bis 680 px). „Neu beginnen“ ist seit Prompt 205 wieder unten. */
function listeMehr(){
  const d=document.createElement("div"); d.className="liste-mehr";
  for(const [id,name,bild] of [["soGehts","So geht’s",`fill="currentColor"><path d="M7 4.5v15l12-7.5z"/>`]]){
    const b=document.createElement("button"); b.type="button"; b.title=$(id).title;
    b.innerHTML=`<svg class="sym" viewBox="0 0 24 24" aria-hidden="true" ${bild}</svg>${name}`;
    b.addEventListener("click",()=>{ $("schrittMobil").open=false; $(id).click(); }); d.appendChild(b); }
  $("schritteListe").appendChild(d);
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
      if(!schrittErreichbar(s.id)){ b.setAttribute("aria-disabled","true"); b.title=schrittFehlt(s.id); }
      b.addEventListener("click",()=>schrittWechseln(s.id)); nav.appendChild(b); }); }
  listeMehr();
  // Prompt 201: im flachen Kopf (Anpassen, Export) kurz; vorgelesen wird immer die lange Form
  const wo=`Schritt ${idx+1} von ${SCHRITTE.length} · ${SCHRITTE[idx].name}`; $("schrittMobilText").setAttribute("aria-label",wo);
  $("schrittMobilText").textContent=idx?`${idx+1}/${SCHRITTE.length} · ${SCHRITTE[idx].name}`:wo;
  renderStart(); zurueckWacheSetzen();
  // Sichtbarkeit der Bereiche
  for(const el of document.querySelectorAll("[data-schritt]")) if(el!==document.body) el.classList.toggle("aus",!el.dataset.schritt.split(" ").includes(state.schritt));
  /* Fußleiste. Prompt 253: „Zurück“ und „Weiter“ sahen neben ↶ ↷ doppelt aus, der grüne Knopf nennt jetzt sein Ziel.
     Prompt 254: Es gibt ihn nur noch in Anpassen. Im Wunsch springt jede Auswahl von selbst weiter, mit Bauplan steht dort „Bearbeiten“. */
  const w=$("fussWeiter"); w.hidden=state.schritt!=="anpassen"; w.disabled=!schrittErreichbar("export"); w.title=w.disabled?schrittFehlt("export"):"";
}
$("fussWeiter").addEventListener("click",()=>schrittWechseln("export"));

/* Prompt 162: Zurück-Taste des Browsers und Wischgeste am Handy. Vorher verließen sie die App, geladene STL waren weg.
   Ab Anpassen liegt ein Wächter-Eintrag im Verlauf. Wird er verbraucht, schließt die App ein offenes Fenster (Kamera,
   Foto, Filme …) oder geht einen Schritt zurück und legt den Wächter neu. Im Schritt Wunsch verlässt Zurück die App. */
let zurueckWache=false;
function zurueckWacheSetzen(){
  if(state.schritt!=="wunsch"&&!zurueckWache){ history.pushState({fitWache:1},""); zurueckWache=true; }
}
window.addEventListener("popstate",()=>{
  if(!zurueckWache) return;
  zurueckWache=false;
  const offen=document.querySelector("dialog[open]");
  if(offen) offen.close();
  else if(state.schritt==="wunsch"){ history.back(); return; }   /* mit dem Knopf schon zurück: gleich weiter hinaus */
  else { const i=SCHRITTE.findIndex(s=>s.id===state.schritt); schrittWechseln(SCHRITTE[Math.max(0,i-1)].id); }
  zurueckWacheSetzen();
});

/* Schritt Wunsch: Start ohne Chat – Grundkörper wählen, dann weiter zu den Eingaben */
/* Schritt Wunsch ohne Chat: erst die Ausgangslage (Lastenheft 1.3), dann – falls nötig – der Grundkörper.
   1 Neues nach Maß: nur Maße und Grundkörper.
   2 Bauteil für einen Gegenstand: STL/Scan des Gegenstands (grau) und ein Grundkörper, der ihn aufnimmt (Köcher, Box, Schale).
   3 Modell ändern: die STL selbst ist das Bauteil (grün), ohne Grundkörper.
   Die Wahl steht in der Kette (state.kette.lage) und bestimmt, was in den Eingaben und in der Vorschau zu sehen ist. */
// Kurze Texte (Prompt 33): eine Zeile je Karte; was genau geht, zeigen die Knöpfe, die sich darunter öffnen.
// Prompt 38: „Neues nach Maß“ und „Für einen Gegenstand“ sind auf der Startseite eine Karte „Neu bauen“. Die Lage
// „gegenstand“ bleibt intern (Kette, Chat, Prüfung); sie entsteht, wenn man bei Box, Köcher oder Fuß einen Gegenstand
// hineinlegt oder den Formhalter wählt. start:false = keine eigene Karte.
const AUSGANGSLAGEN=[
  {id:"mass", name:"Neu bauen", text:"Box, Köcher, Halter, Schild, Adapter … – auch für einen Gegenstand", sym:"masse"},
  {id:"gegenstand", name:"Neu bauen für einen Gegenstand", text:"", sym:"koecher", start:false},
  {id:"modell", name:"Modell ändern", text:"Eigene STL oder online suchen – dann strecken, Aussparung ändern …", sym:"netz"}
];
// Knöpfe unter „Neu bauen“, nach Zweck in Zeilen (Prompt 60). Der Formhalter braucht immer einen Gegenstand.
const START_ZEILEN=[
  /* Prompt 255: „kiste“ = Box für Gegenstände: dieselbe Box wie über „+ Gegenstand hineinlegen“, nur gleich fertig eingestellt */
  {name:"Boxen", grund:["box","schale","kiste"], info:"Box: leer, nach Maß. Box mit Fächern: mit Trennwänden, z. B. für Kleinteile. Box für Gegenstände: Du lädst deine Teile (Foto, Scan oder STL), auch mehrere verschiedene, z. B. Karten, Würfel und Figuren eines Spiels. Jedes liegt in seiner Mulde oder jede Sorte in einem eigenen Fach."},
  /* Prompt 171: kein eigenes Bild „Formhalter“ mehr – er ist im Köcher die Art „In seiner Form“ (braucht einen Gegenstand) */
  {name:"Wandhalter", grund:["koecher","konsole","leiste"], info:"Köcher: Der Gegenstand steht darin, nach Maß – mit einem Gegenstand auch in einer Mulde, lose oder in einer Hülle in seiner Form. Konsole: Er steckt in einem Schlitz oder Ring. Leiste: mehrere Löcher nebeneinander."},
  {name:"Beschriften", grund:["wandplatte"]},   // Schild mit Platzhaltertext (Prompt 65)
  {name:"Verbinden", grund:["uebergang"]},
  {name:"Hinstellen", grund:["fuss"]}
];
const LAGE_GRUND={mass:["box","schale","koecher","konsole","leiste","wandplatte","fuss","uebergang"], gegenstand:["box","formhalter","koecher"]};
/* Wie soll der Gegenstand gehalten werden? Jede Art ist ein eigener Weg; das Gegenstück steckt darin und ist kein Extra-Glied. */
const HALTEARTEN=[
  {id:"kiste", grund:"box", op:"einlegen", name:"In einer Box einlegen", text:"Die Box wird mit Material gefüllt, jeder Gegenstand liegt in seiner Mulde. Mehrere Gegenstände möglich, Box passend oder in eigenen Maßen.", sym:"box"},
  {id:"halter", grund:"formhalter", op:null, name:"Halter um den Gegenstand", text:"Hüllen in der Form deiner Gegenstände auf einer Rückwand für Wand, Schranktür oder SKÅDIS. Auch mehrere verschiedene Gegenstände.", sym:"befestigung"},
  {id:"koecher", grund:"koecher", op:"gegenstueck", name:"In einem Köcher stehen", text:"Ein Köcher in der Größe des Gegenstands, unten mit einer Mulde in seiner Form.", sym:"koecher"}
];   // Prompt 79: „Auf einem Fuß stehen“ (Fuß mit Mulde) entfällt – der Fuß wird jetzt mit der STL verbunden (fussUnterModell)
const FUSS_TEXT="Deine STL bekommt eine Standplatte darunter und wird mit ihr ein Teil – für alles, was sonst umkippt (Figur, Vase, Werkzeug). Die Prüfung sagt, ab welcher Neigung es kippt.";
/* Prompt 79: „Hinstellen → Fuß“: Die geladene oder noch zu ladende STL ist das Bauteil („Modell ändern“), darunter kommt
   der Arbeitsschritt „Fuß oder Wandplatte“ mit „Fuß darunter“. Ein Grundkörper geht aus der Kette (Rückgängig holt ihn zurück). */
function fussUnterModell(){
  verlaufMerken(true); const k=state.kette;
  netzAlsBauteil(); ketteMeldung="";
  if(!k.glieder.some(x=>x.op==="vereinigen")) k.glieder.push({id:"g"+(++k.n),op:"vereinigen",h:"du",p:{mit:"fuss"}});
  const x=k.glieder.find(x=>x.op==="vereinigen"); x.p={...(x.p||{}),mit:"fuss"};
  // Prompt 198: Ist die STL schon geladen (Bauschritt hinzugefügt), den neuen Schritt öffnen wie alle anderen; sonst die Modell-Karte
  const e=netzEingabe(k), geladen=NETZE.has(e.id); k.wahl=geladen?x.id:e.id; eingabeZu.clear(); state.schritt="anpassen"; renderAll(); if(!geladen) window.scrollTo({top:0,behavior:"smooth"});
  // Aufrecht wie in der Datei (Ausrichten würde eine hohe Figur flach hinlegen); ein schon geladenes Netz neu aufbereiten
  const war=!!e.aufrecht; e.aufrecht=true; const d=NETZE.get(e.id);
  if(d&&d.basis){ if(!war) renderAll(); }   // Prompt 96: aufrecht neu hinstellen ohne neues Laden (standAbgleichen)
  else if(d&&!war&&d.datei){ netzMeldung=""; netzLaden(e,d.datei,t=>{ netzMeldung=t; },d.faktor).then(()=>{ netzMeldung=""; renderAll(); }).catch(err=>{ netzMeldung="Fehler: "+err.message; renderAll(); }); }
  if(!d) setTimeout(()=>{ const i=document.querySelector(".netz-datei"); if(i) i.click(); },50);
}
// Prompt 96: Fuß wieder wegnehmen (Klick auf „✓ Fuß darunter“); das Teil wird dann wieder automatisch oder auf die gewählte Fläche gestellt
function fussEntfernen(){
  verlaufMerken(true); const k=state.kette;
  k.glieder=k.glieder.filter(x=>!(x.op==="vereinigen"&&opWerte(x).mit==="fuss"));
  const e=netzEingabe(k); if(e) e.aufrecht=false; renderAll(); verlaufMerken(); }
const fussAn=k=>lageVon(k)==="modell"&&k.glieder.some(x=>x.op==="vereinigen"&&opWerte(x).mit==="fuss");
const halteartVon=k=>{ const g=grundVon(k); return g&&HALTEARTEN.find(h=>h.grund===g.b)||null; };
function halteartWaehlen(id){
  const H=HALTEARTEN.find(h=>h.id===id), k=state.kette, hier=state.schritt==="anpassen"; if(!hier&&k.vorher&&k.vorher.b!==H.grund) delete k.vorher; vorherMerken(k); k.lage="gegenstand";
  grundWaehlen(H.grund);
  const bx=H.id==="kiste"&&boxenGlied(k);   // Prompt 262: mehrere Boxen bleiben, der Gegenstand kommt in die gewählte
  k.glieder=k.glieder.filter(x=>!x.op||x===bx||x.op===H.op||!["einlegen","gegenstueck","fach","lose","boxen"].includes(x.op)&&!opBraucht(x,["netzModell"]));   // Prompt 88
  if(!gegenstaende(k).length){ const e=netzHinzufuegen("gegenstand"); e.rolle="gegenstand"; }
  if(H.op&&!bx&&!k.glieder.some(x=>x.op===H.op)){ const x={id:"g"+(++k.n),op:H.op,h:"du",p:{}}; k.glieder.push(x); }
  k.wahl=(gegenstaende(k)[0]||{}).id||null; if(!(hier&&breit.matches)) eingabeZu.clear();   // Gegenstand-Karte offen
  state.schritt="anpassen"; renderAll(); if(!hier) window.scrollTo({top:0,behavior:"smooth"});   // Prompt 231: im Schritt Anpassen bleibt man, wo man geklickt hat
}
function lageVon(k){ if(k.lage) return k.lage; const ne=netzEingabe(k); return ne?(ne.rolle==="modell"?"modell":"gegenstand"):grundVon(k)?"mass":null; }
let startZu=false;   // Prompt 158: Karte „Neu bauen“ auf der Startseite zugeklappt, obwohl gewählt
function lageWaehlen(id){
  const k=state.kette, vorher=lageVon(k); k.lage=id; ketteMeldung=""; startZu=false;
  // Prompt 88: Von „Modell ändern“ zu „Neu bauen“ heißt: neues Bauteil. Die Arbeitsschritte der STL (Fuß, Strecken, Versetzen …)
  // gehören nicht dazu; „Rückgängig“ holt sie zurück.
  if(vorher==="modell"&&id!=="modell"&&k.glieder.length){ verlaufMerken(true); k.glieder=[]; }
  if(id==="modell"){ netzAlsBauteil(); eingabeZu.clear(); state.schritt="anpassen"; renderAll(); window.scrollTo({top:0,behavior:"smooth"}); return; }
  if(id==="mass") ohneGegenstand(k);                                   // ohne Scan
  if(id==="gegenstand"){ const e=netzHinzufuegen("gegenstand"); e.rolle="gegenstand"; }
  const g=grundVon(k); if(g&&!LAGE_GRUND[id].includes(g.b)) k.glieder=[];   // z. B. Leiste passt nicht zu einem Gegenstand
  renderAll();
}
// Zurück zu „nach Maß“: Netze und die Glieder, die nur mit Gegenstand Sinn haben, aus der Kette nehmen
// Prompt 88: auch alles, was ein Netz braucht (Fuß darunter, Strecken …) – sonst bleiben sie von „Modell ändern“ hängen
const opBraucht=(x,was)=>{ const O=x.op&&KATALOG.operationen[x.op]; return !!O&&(O.braucht||[]).some(b=>was.includes(b)); };
// Prompt 236: Bauteil und Werte von vor dem Hineinlegen, damit ✕ am Gegenstand sie zurückholt
function vorherMerken(k){ const g=grundVon(k); if(k.vorher||!g||g.b==="formhalter"||lageVon(k)!=="mass") return;
  k.vorher={b:g.b,v:Object.fromEntries((KAT_B[g.b].masse||[]).map(m=>[m,state.v[state.type][m]]))}; }
function ohneGegenstand(k){ k.lage="mass"; delete k.vorher; k.eingaben=k.eingaben.filter(e=>e.art!=="netz");
  k.glieder=k.glieder.filter(x=>!["einlegen","gegenstueck","fach","lose","boxen"].includes(x.op)&&!opBraucht(x,["netz","netzModell","netzGegenstand"])); }
/* Knopf unter „Neu bauen“. Ist schon ein Gegenstand geladen und passt er zum neuen Grundkörper (Köcher),
   bleibt er drin; sonst geht es ohne Gegenstand weiter. „Box“ ist seit Prompt 255 immer die leere Box, mit Gegenstand gibt es „Box für Gegenstände“. Der Formhalter bringt immer einen Gegenstand mit. */
function grundAusStart(b){ if(b==="fuss") return fussUnterModell();
  const k=state.kette, H=HALTEARTEN.find(h=>h.grund===b);
  if(H&&b!=="box"&&(b==="formhalter"||lageVon(k)==="gegenstand")) return halteartWaehlen(H.id);
  if(lageVon(k)==="modell") k.glieder=[];   // Prompt 88, siehe lageWaehlen
  if(lageVon(k)!=="mass") ohneGegenstand(k);
  k.lage="mass"; grundWaehlen(b); k.wahl=(k.eingaben[0]||{}).id||null; eingabeZu.clear();   // Maße-Karte offen
  state.schritt="anpassen"; renderAll(); window.scrollTo({top:0,behavior:"smooth"}); }
// Eingaben im Schritt Anpassen: „+ Gegenstand hineinlegen“ bei Box, Köcher und Fuß – die Karte bietet dann
// STL, Online-Suche und Foto an (Prompt 118: deshalb öffnet sich die Dateiauswahl nicht mehr von selbst)
/* Prompt 255: In der Box mit Fächern lag der Gegenstand quer über den Trennwänden. Jetzt wird sie zur Box für Gegenstände mit „Lose im Fach“. */
function gegenstandHineinlegen(H){ const g=grundVon(state.kette), faecher=!!g&&g.b==="schale"; verlaufMerken(true); halteartWaehlen(H.id);
  if(faecher&&boxenGlied(state.kette)&&state.kette.vorher){ Object.assign(state.v[state.type],state.kette.vorher.v); renderAll(); }   // unterteilte Box mit Fächern: Ihre Maße bleiben
  const x=faecher&&state.kette.glieder.find(x=>x.op==="einlegen"); if(x){ x.op="fach"; ketteMeldung="Die Fächer richten sich jetzt nach deinen Gegenständen: Jeder bekommt ein eigenes Fach."; renderAll(); }
  verlaufMerken(); }   // ein Schritt für „Rückgängig“
/* Start (Prompt 33): Die Möglichkeiten einer Karte öffnen sich direkt unter ihr, innerhalb derselben Umrandung – man sieht
   sofort, wie es weitergeht. Kurze Namen auf den Knöpfen; Erklärungen als Tooltip (title). */
const HALTE_KURZ={kiste:"In einer Box",halter:"Halter darum",koecher:"Im Köcher"};
const GRUND_KURZ={uebergang:"Adapter",formhalter:"Formhalter"};
function renderStart(){
  const box=$("startChips"); if(!box) return; box.innerHTML="";
  const k=state.kette, lage=lageVon(k), g=grundVon(k);
  // Prompt 89: Hinweis auf gemerkte Bauteile, mit Weg zurück zur Liste
  const m=GEMERKT.reduce((s,t)=>s+t.anzahl,0);
  if(m){ const p=document.createElement("p"), z=document.createElement("button"); p.className="gemerkt-zeile";
    const liste=`${m} ${m>1?"Bauteile":"Bauteil"} in der Liste`;
    p.textContent=(zuletztGemerkt&&!zuletztGemerkt.startsWith(`✓ ${m} `)?zuletztGemerkt+" · "+liste:zuletztGemerkt||liste)+" ";
    z.type="button"; z.className="btn small"; z.textContent="Zur Liste"; z.addEventListener("click",()=>schrittWechseln("export")); p.appendChild(z); box.appendChild(p); }
  const knopf=(sym,text,an,titel,klick)=>{ const c=document.createElement("button"); c.type="button"; c.className="chip"; c.setAttribute("aria-pressed",String(an));
    c.innerHTML=symbol(sym); const t=document.createElement("span"); t.textContent=text; c.appendChild(t); if(titel) c.title=titel; c.addEventListener("click",klick); return c; };
  for(const L of AUSGANGSLAGEN){ if(L.start===false) continue; const gewaehlt=lage===L.id||(L.id==="mass"&&lage==="gegenstand"), offen=gewaehlt&&!startZu;
    const w=document.createElement("div"); w.className="lage-karte"+(offen?" offen":"");
    const b=document.createElement("button"); b.type="button"; b.className="lage"; b.setAttribute("aria-pressed",String(gewaehlt)); b.setAttribute("aria-expanded",String(offen));
    b.innerHTML=symbol(L.sym); const s=document.createElement("span"); const h=document.createElement("b"); h.textContent=L.name; const p=document.createElement("small"); p.textContent=L.text; s.append(h,p); b.appendChild(s);
    const pfeil=document.createElement("i"); pfeil.className="pfeil "+(L.id==="modell"?"weiter":offen?"unten":"rechts"); pfeil.setAttribute("aria-hidden","true"); b.appendChild(pfeil);
    /* Prompt 158: Ein zweiter Klick auf die offene Karte klappt sie zu (die Wahl bleibt), ein weiterer wieder auf */
    b.addEventListener("click",()=>{ if(gewaehlt&&L.id!=="modell"){ startZu=!startZu; renderStart(); } else lageWaehlen(L.id); }); w.appendChild(b);
    if(offen&&L.id==="mass"){ const zeilen=document.createElement("div"); zeilen.className="grund-zeilen";
      for(const Z of START_ZEILEN){ const z=document.createElement("div"), l=document.createElement("span"), chips=document.createElement("div"); z.className="grund-zeile"; z.setAttribute("role","group"); z.setAttribute("aria-label",Z.name);
        l.className="grund-name"; l.textContent=Z.name; chips.className="chips"; const [kopf,info]=mitInfo(l,Z.name,Z.info,"start-"+Z.name);
        for(const id of Z.grund){ const kiste=lage==="gegenstand"&&!!g&&g.b==="box";
          if(id==="kiste"){ chips.appendChild(knopf("fach","Box für Gegenstände",kiste,"Box für ein oder mehrere Teile: jedes in seiner Mulde oder in einem eigenen Fach.",()=>halteartWaehlen("kiste"))); continue; }
          const B=KAT_B[id], H=HALTEARTEN.find(h=>h.grund===id);
          chips.appendChild(knopf(id,GRUND_KURZ[id]||B.name,id==="fuss"?fussAn(k):!!g&&g.b===id&&!(id==="box"&&kiste),id==="fuss"?FUSS_TEXT:H&&id!=="box"?`${B.hint} Mit Gegenstand: ${H.text}`:B.hint,()=>grundAusStart(id))); }
        z.append(kopf,chips); if(info) z.appendChild(info); zeilen.appendChild(z); }
      w.appendChild(zeilen);
      const p=document.createElement("p"); p.className="hint lage-hinweis"; p.textContent="Einen Gegenstand (Foto, Scan oder STL) lädst du im nächsten Schritt, auch beim Köcher. „Fuß“ stellt deine STL auf eine Standplatte."; w.appendChild(p); }
    box.appendChild(w); }
  // Prompt 118: Handy-Kamera als Eingang
  const fw=document.createElement("div"), fb=document.createElement("button"); fw.className="lage-karte"; fb.type="button"; fb.className="lage"; fb.id="fotoStart";
  fb.innerHTML=symbol("kamera")+'<span><b>Gegenstand fotografieren</b><small>Auf einem Blatt Papier – wird zu Halterung, Box oder Einlage für die Schublade</small></span><i class="pfeil weiter" aria-hidden="true"></i>';
  fb.addEventListener("click",()=>fotoOeffnen()); fw.appendChild(fb); box.appendChild(fw);
}
// Kurzliste „Was kann Fit the Space?“ aus dem Katalog
{ const kann=Object.values(KAT_B).filter(B=>B.bereit).map(B=>B.name).join(", "), spaeter=[...Object.values(KATALOG.operationen),...Object.values(KAT_B)].filter(B=>!B.bereit).map(B=>B.name).join(", ");
  $("kannListe").textContent=`Jetzt schon: ${kann}, eigene Scans, Online-Modelle (STL) und Gegenstände vom Foto. Kommt später: ${spaeter}. Nicht möglich: bewegliche Teile, freies Modellieren; Festigkeit wird nicht geprüft.`; }
/* Neu beginnen: Kette, geladene Netze (STL), Werte, Anordnung und Export-Auswahl leeren, zurück zu Schritt 1.
   Der gewählte Drucker bleibt (gilt für alle Projekte). „↶ Rückgängig“ holt die letzte Kette zurück; eine STL muss dann neu
   geladen werden. Seit Prompt 196 kommen auch Kasten und Wand mit zurück, gemerkte Bauteile nicht. */
function neuBeginnen(){
  const nk=state.plan.box.items.length, nw=state.plan.halterung.items.length, n=nk+nw, m=GEMERKT.reduce((s,t)=>s+t.anzahl,0);
  // Prompt 196: Kasten und Wand gehören jetzt zum Verlauf; nur die gemerkten Bauteile kommen nicht zurück. Statt „Anordnung“ der Ort.
  const teile=(x,ort)=>x?(x===1?`das Teil ${ort}`:`alle ${x} Teile ${ort}`):"", wo=WAND_ART[wandArt()].ort;
  const weg=[teile(nk,"im Kasten"),teile(nw,wo),m?(m===1?"das gemerkte Bauteil":`alle ${m} gemerkten Bauteile`):""].filter(Boolean).join(" und ");
  /* Prompt 193: Auch ein Bauplan allein ist Arbeit – die App fragt jetzt immer, sobald etwas darin steht. Geladene Dateien
     gehen mit; „Rückgängig“ holt den Bauplan, aber nicht die Datei zurück. Ein leerer Bauplan geht ohne Frage. */
  const k=state.kette, netze=NETZE.size, voll=k.eingaben.length||k.glieder.length;
  const datei=netze?` ${netze===1?"Eine geladene Datei (Scan oder STL) musst":"Geladene Dateien (Scan oder STL) musst"} du danach neu laden.`:"";
  if(weg&&!confirm(`Neu beginnen? Der Bauplan wird geleert und ${weg} entfernt. ${m?`Mit „Rückgängig“ holst du ${n?"Bauplan und Teile":"den Bauplan"} zurück, gemerkte Bauteile nicht.`:"Mit „Rückgängig“ holst du alles zurück."}${datei}`)) return;
  if(!weg&&voll&&!confirm(`Neu beginnen? Der Bauplan wird geleert. Mit „Rückgängig“ holst du ihn zurück.${datei}`)) return;
  chatAbbrechen();   // Prompt 217: eine Antwort, die noch unterwegs ist, gilt nicht mehr
  GEMERKT.length=0; zuletztGemerkt=""; zahlHinweis=null;   // Prompt 244: alter Hinweis am Maß
  // Geladene Netze aus dem Speicher löschen (auch die Vorschau-Geometrie)
  for(const d of NETZE.values()){ for(const g of [d.geo,d.erg&&d.erg.d&&d.erg.d.geo]) if(g) g.dispose(); }
  NETZE.clear(); netzMeldung="";
  verlaufMerken(true);
  state.projekt=null; state.kette=ketteLeer(); state.v=JSON.parse(JSON.stringify(DEFAULTS)); state.type="sortierkasten"; state.page="box";
  for(const P of Object.values(state.plan)){ P.items=[]; P.sel=null; P.edit=null; P.on=false; }
  state.schritt="wunsch"; ketteMeldung=""; ketteHinweis=""; katalogOffen=false; zeigen="beides"; teilAus.clear(); state.chat=[];
  exportFertig.clear(); infoOffen.clear(); pruefGutOffen=null; $("status").textContent="";
  planCamera(); renderAll(); verlaufMerken(true); window.scrollTo({top:0,behavior:"smooth"});
}
$("neuBeginnen").addEventListener("click",neuBeginnen);
