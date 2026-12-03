/* ---------- Startbild (Prompt 41) ----------
   Comic-Seite, die zeigt, was die App kann. Klick auf das Bild (oder „Film ansehen“) startet den Film, „Direkt loslegen“
   führt in die App. Erscheint beim Öffnen, solange noch kein Teil angefangen ist; wer mitten in der Arbeit neu lädt, landet
   gleich wieder bei seinem Teil. Über „▶ So geht’s“ im Kopf lässt sich der Film jederzeit ansehen. */
const START_BILDER=[
  {gross:true, text:"Druck dir, was dir fehlt!", vb:"0 0 500 480", bild:()=>`<rect x="-800" y="-800" width="2100" height="2100" fill="${CF.gruen}"/>${cStrahlen(250,300,1300,"#b6e056",18)}
    ${cGruppe(338,452,1.05,cDrucker(`<rect x="-62" y="-136" width="124" height="60" fill="${CF.gruen}" ${cStrich(5)}/><path d="M-58 -92H58M-58 -108H58M-58 -122H58" stroke="${CF.gruen3}" stroke-width="3"/>`))}
    ${cGruppe(120,462,.92,cFigur({links:[-96,-172],rechts:[122,-62],blick:[4,0]}))}`},
  {text:"Boxen nach Maß", vb:"0 0 400 260", bild:()=>`<rect x="-400" y="-400" width="1200" height="1060" fill="${CF.rot}"/>${cRaster(350,30,170)}${cGruppe(206,152,.68,cSchubladeRahmen()+C_KASTEN.map(cKaestchen).join("")+cDinge(true),-3)}`},
  {text:"Wandhalter", vb:"0 0 400 260", bild:()=>`<rect x="-400" y="-400" width="1200" height="1060" fill="${CF.papier}"/>${Array.from({length:9},(_,i)=>`<path d="M-400 ${i*70-210}H800${Array.from({length:9},(_,j)=>`M${j*140-400+(i%2)*70} ${i*70-210}v70`).join("")}" stroke="${CF.grau}" stroke-width="5"/>`).join("")}${cGruppe(206,146,1.12,cHalter())}`},
  {text:"Adapter für Rohre", vb:"0 0 400 260", bild:()=>`<rect x="-400" y="-400" width="1200" height="1060" fill="${CF.grau}"/>${cRaster(60,230,190)}${cGruppe(200,150,1,cRohrL()+cRohrR()+cAdapter(),-5)}`},
  {text:"STL ändern", vb:"0 0 400 260", bild:()=>`<rect x="-400" y="-400" width="1200" height="1060" fill="${CF.gruen}"/>${cRaster(360,230,190)}${cBox({x:218,y:138,L:200,B:88,H:52,w:8,farben:[CF.weiss,CF.grau,CF.grau2]})}${cGruppe(140,214,1,`<path d="M-92 0L-62 -24V-9H62V-24L92 0L62 24V9H-62V24Z" fill="${CF.rot}" ${cStrich(5)}/>`,30)}`}
];
const startOffen=()=>!$("startbild").hidden;
function startZeigen(mitFilm){
  const s=$("startbild"); s.hidden=false; document.documentElement.classList.add("start-offen"); document.querySelector(".wrap").inert=true;
  startAnsicht(mitFilm?"film":"bild"); s.scrollTop=0;
}
function startAnsicht(a){
  const s=$("startbild"); s.dataset.ansicht=a; s.setAttribute("aria-label",a==="film"?"Film: So geht’s":"Willkommen bei Fit the Space");
  if(a==="film"){ film.start(0); $("filmPause").focus({preventScroll:true}); } else { film.halt(); $("startLos").focus({preventScroll:true}); }
}
function startSchliessen(){
  film.halt(); $("startbild").hidden=true; document.documentElement.classList.remove("start-offen"); document.querySelector(".wrap").inert=false;
  // Am Handy nicht ins Textfeld springen, sonst klappt gleich die Tastatur auf
  const ziel=state.schritt==="wunsch"&&matchMedia("(min-width:821px)").matches?$("chatFeldWunsch"):$("soGehts"); ziel.focus({preventScroll:true});
}
{ const s=$("startbild");
  $("startComic").innerHTML=START_BILDER.map(b=>`<span class="comic-feld${b.gross?" gross":""}"><svg viewBox="${b.vb}" preserveAspectRatio="xMidY${b.gross?"Max":"Mid"} meet" aria-hidden="true">${b.bild()}</svg><span class="comic-text">${b.text}</span>${b.gross?`<span class="comic-play" aria-hidden="true">▶</span>`:""}</span>`).join("");
  FILM.forEach((f,i)=>{ const b=document.createElement("button"); b.type="button"; b.title=f.name; b.setAttribute("aria-label",`Szene ${i+1}: ${f.name}`); b.addEventListener("click",()=>film.springe(i)); $("filmLeiste").appendChild(b); });
  $("startComic").addEventListener("click",()=>startAnsicht("film")); $("startFilm").addEventListener("click",()=>startAnsicht("film"));
  for(const id of ["startLos","filmLos"]) $(id).addEventListener("click",startSchliessen);
  $("filmPause").addEventListener("click",film.umschalten); $("filmBild").addEventListener("click",film.umschalten);
  $("soGehts").addEventListener("click",()=>startZeigen(true));
  // Tasten gelten nur für das Startbild; Strg+Z soll dahinter nichts verändern
  document.addEventListener("keydown",e=>{ if(!startOffen()) return; e.stopImmediatePropagation();
    if(e.key==="Escape"){ e.preventDefault(); startSchliessen(); }
    else if(s.dataset.ansicht==="film"&&e.key==="ArrowRight"){ e.preventDefault(); film.springe(film.szene+1); }
    else if(s.dataset.ansicht==="film"&&e.key==="ArrowLeft"){ e.preventDefault(); film.springe(film.szene-1); } },true);
  document.addEventListener("visibilitychange",()=>{ if(document.hidden&&film.laeuft) film.halt(); });
  if(state.schritt==="wunsch"&&!state.kette.glieder.length&&!state.kette.eingaben.length) startZeigen(false);
}
