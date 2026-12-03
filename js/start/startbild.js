/* ---------- Startbild (Prompt 41) ----------
   Comic-Seite, die zeigt, was die App kann. Jedes Bild startet seinen Film (Prompt 42), „Direkt loslegen“
   führt in die App. Erscheint beim Öffnen, solange noch kein Teil angefangen ist; wer mitten in der Arbeit neu lädt, landet
   gleich wieder bei seinem Teil. Über „▶ So geht’s“ im Kopf lässt sich der Film jederzeit ansehen. */
const START_BILDER=[
  {film:"alles", gross:true, text:"Druck dir, was dir fehlt!", vb:"0 0 500 480", bild:()=>`<rect x="-800" y="-800" width="2100" height="2100" fill="${CF.gruen}"/>${cStrahlen(250,300,1300,"#b6e056",18)}
    ${cGruppe(338,452,1.05,cDrucker(`<rect x="-62" y="-136" width="124" height="60" fill="${CF.gruen}" ${cStrich(5)}/><path d="M-58 -92H58M-58 -108H58M-58 -122H58" stroke="${CF.gruen3}" stroke-width="3"/>`))}
    ${cGruppe(120,462,.92,cFigur({links:[-96,-172],rechts:[122,-62],blick:[4,0]}))}`},
  {film:"box", text:"Boxen nach Maß", vb:"0 0 400 260", bild:()=>`<rect x="-400" y="-400" width="1200" height="1060" fill="${CF.rot}"/>${cRaster(350,30,170)}${cGruppe(206,152,.68,cSchubladeRahmen()+C_KASTEN.map(cKaestchen).join("")+cDinge(true),-3)}`},
  {film:"halter", text:"Wandhalter", vb:"0 0 400 260", bild:()=>`<rect x="-400" y="-400" width="1200" height="1060" fill="${CF.papier}"/>${Array.from({length:9},(_,i)=>`<path d="M-400 ${i*70-210}H800${Array.from({length:9},(_,j)=>`M${j*140-400+(i%2)*70} ${i*70-210}v70`).join("")}" stroke="${CF.grau}" stroke-width="5"/>`).join("")}${cGruppe(206,146,1.12,cHalter())}`},
  {film:"adapter", text:"Adapter für Rohre", vb:"0 0 400 260", bild:()=>`<rect x="-400" y="-400" width="1200" height="1060" fill="${CF.grau}"/>${cRaster(60,230,190)}${cGruppe(200,150,1,cRohrL()+cRohrR()+cAdapter(),-5)}`},
  {film:"stl", text:"STL ändern", vb:"0 0 400 260", bild:()=>`<rect x="-400" y="-400" width="1200" height="1060" fill="${CF.gruen}"/>${cRaster(360,230,190)}${cBox({x:218,y:138,L:200,B:88,H:52,w:8,farben:[CF.weiss,CF.grau,CF.grau2]})}${cGruppe(140,214,1,`<path d="M-92 0L-62 -24V-9H62V-24L92 0L62 24V9H-62V24Z" fill="${CF.rot}" ${cStrich(5)}/>`,30)}`}
];
const startOffen=()=>!$("startbild").hidden;
const nochLeer=()=>!state.kette.glieder.length&&!state.kette.eingaben.length;
function startOeffnen(filmId){
  const s=$("startbild"); s.hidden=false; document.documentElement.classList.add("start-offen"); document.querySelector(".wrap").inert=true;
  s.dataset.ansicht="bild"; s.setAttribute("aria-label","Willkommen bei Fit the Space");
  if(filmId) filmZeigen(filmId); else $("startLos").focus({preventScroll:true});
  s.scrollTop=0;
}
function filmZeigen(id){
  const s=$("startbild"), F=FILME[id], warFilm=s.dataset.ansicht==="film"; s.dataset.ansicht="film"; s.setAttribute("aria-label","Film: "+F.name);
  for(const b of $("filmWahl").children) b.setAttribute("aria-pressed",String(b.dataset.film===id));
  // Nach einem kurzen Film geht es gleich mit diesem Teil los – aber nie über ein angefangenes Teil hinweg
  $("filmLos").textContent=!nochLeer()?"Zurück zum Teil":F.knopf||"Loslegen";
  film.waehle(id); film.start(0); if(!warFilm){ s.scrollTop=0; $("filmPause").focus({preventScroll:true}); }
}
function startSchliessen(){
  film.halt(); $("startbild").hidden=true; document.documentElement.classList.remove("start-offen"); document.querySelector(".wrap").inert=false;
  // Am Handy nicht ins Textfeld springen, sonst klappt gleich die Tastatur auf
  const ziel=state.schritt==="wunsch"&&matchMedia("(min-width:821px)").matches?$("chatFeldWunsch"):$("soGehts"); ziel.focus({preventScroll:true});
}
{ const s=$("startbild");
  const bildKnopf=(b,klasse,innen)=>{ const k=document.createElement("button"); k.type="button"; k.className=klasse; k.dataset.film=b.film;
    k.innerHTML=`<svg viewBox="${b.vb}" preserveAspectRatio="xMidY${b.gross?"Max":"Mid"} meet" aria-hidden="true">${b.bild()}</svg>${innen}`; k.addEventListener("click",()=>filmZeigen(b.film)); return k; };
  for(const b of START_BILDER){
    const gross=bildKnopf(b,"comic-feld"+(b.gross?" gross":""),`<span class="comic-text">${b.text}</span><span class="comic-play" aria-hidden="true">▶</span>`); gross.setAttribute("aria-label",`${b.text} – Film ansehen`);
    $("startComic").appendChild(gross); $("filmWahl").appendChild(bildKnopf(b,"film-bild",`<span>${FILME[b.film].name}</span>`)); }
  $("startFilm").addEventListener("click",()=>filmZeigen("alles"));
  $("startLos").addEventListener("click",startSchliessen);
  $("filmLos").addEventListener("click",()=>{ const bauen=nochLeer()&&FILME[film.id].bauen; startSchliessen(); if(bauen) bauen(); });
  $("filmPause").addEventListener("click",film.umschalten); $("filmBild").addEventListener("click",film.umschalten);
  $("soGehts").addEventListener("click",()=>startOeffnen("alles"));
  // Tasten gelten nur für das Startbild; Strg+Z soll dahinter nichts verändern
  document.addEventListener("keydown",e=>{ if(!startOffen()) return; e.stopImmediatePropagation();
    if(e.key==="Escape"){ e.preventDefault(); startSchliessen(); }
    else if(s.dataset.ansicht==="film"&&e.key==="ArrowRight"){ e.preventDefault(); film.springe(film.szene+1); }
    else if(s.dataset.ansicht==="film"&&e.key==="ArrowLeft"){ e.preventDefault(); film.springe(film.szene-1); } },true);
  document.addEventListener("visibilitychange",()=>{ if(document.hidden&&film.laeuft) film.halt(); });
  if(state.schritt==="wunsch"&&nochLeer()) startOeffnen();
}
