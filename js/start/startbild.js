/* ---------- Startbild (Prompt 41) ----------
   Comic-Seite, die zeigt, was die App kann. Jedes Bild startet seinen Film (Prompt 42), „Direkt loslegen“
   führt in die App. Erscheint beim Öffnen, solange noch kein Teil angefangen ist; wer mitten in der Arbeit neu lädt, landet
   gleich wieder bei seinem Teil. Über „▶ So geht’s“ in der unteren Leiste (am Handy in der Schrittliste) lassen sich die Filme jederzeit ansehen. */
const START_BILDER=[
  {film:"box", gross:true, text:"Ordnung nach Maß", vb:"0 0 500 480", bild:()=>`<rect x="-800" y="-800" width="2100" height="2100" fill="${CF.gelb}"/>${cRaster(440,120,260)}
    ${cGruppe(250,306,1.06,cSchubladeRahmen()+C_KASTEN.map(cKaestchen).join("")+cDinge(true),-3)}`},
  {film:"chat", text:"Mit dem Chat", vb:"0 0 400 260", bild:()=>`<rect x="-400" y="-400" width="1200" height="1060" fill="${CF.gruen}"/>${cStrahlen(200,170,900,"#b6e056",18)}
    ${cBlase(34,52,300,70,["Türschild für Mia"],84,146,30)}${cGruppe(206,196,1,cSchild(190,84,42),-3)}`},
  {film:"halter", text:"Wandhalter", vb:"0 0 400 260", bild:()=>`<rect x="-400" y="-400" width="1200" height="1060" fill="${CF.papier}"/>${Array.from({length:9},(_,i)=>`<path d="M-400 ${i*70-210}H800${Array.from({length:9},(_,j)=>`M${j*140-400+(i%2)*70} ${i*70-210}v70`).join("")}" stroke="${CF.grau}" stroke-width="5"/>`).join("")}${cGruppe(206,146,1.12,cHalter())}`},
  {film:"adapter", text:"Adapter für Rohre", vb:"0 0 400 260", bild:()=>`<rect x="-400" y="-400" width="1200" height="1060" fill="${CF.grau}"/>${cRaster(60,230,190)}${cGruppe(200,150,1,cRohrL()+cRohrR()+cAdapter(),-5)}`},
  {film:"stl", text:"Modell ändern", vb:"0 0 400 260", bild:()=>`<rect x="-400" y="-400" width="1200" height="1060" fill="${CF.gruen}"/>${cRaster(360,230,190)}${cBox({x:218,y:138,L:200,B:88,H:52,w:8,farben:[CF.weiss,CF.grau,CF.grau2]})}${cGruppe(140,214,1,`<path d="M-92 0L-62 -24V-9H62V-24L92 0L62 24V9H-62V24Z" fill="${CF.gelb}" ${cStrich(5)}/>`,30)}`},
  /* Prompt 165: Handy vor der Wand, auf dem Bildschirm hängt der Halter */
  {film:"foto", text:"Foto und Kamera", vb:"0 0 400 260", bild:()=>`<rect x="-400" y="-400" width="1200" height="1060" fill="${CF.gelb}"/>${cMauer(-420,-40,1240,360,56)}
    <rect x="246" y="40" width="96" height="70" fill="${CF.weiss}" ${cStrich(5)}/><path d="M258 100L278 70L296 90L312 60L330 100" fill="none" ${cStrich(5)}/>
    ${cGruppe(200,150,1,`<rect x="-62" y="-98" width="124" height="196" rx="20" fill="${CF.schwarz}" ${cStrich(5)}/><rect x="-50" y="-84" width="100" height="168" rx="12" fill="${CF.weiss}"/><rect x="-50" y="-84" width="100" height="168" rx="12" fill="${CF.gelb}" fill-opacity=".25"/>${cGruppe(0,6,.62,cHalterTeil())}`,-4)}`}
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
  $("filmLos").textContent=probierbar(id)?"Selbst ausprobieren":"Los geht’s";
  film.waehle(id); film.start(0); if(!warFilm){ s.scrollTop=0; $("filmPause").focus({preventScroll:true}); }
}
function startSchliessen(){
  film.halt(); $("startbild").hidden=true; document.documentElement.classList.remove("start-offen"); document.querySelector(".wrap").inert=false;
  // Am Handy nicht ins Textfeld springen, sonst klappt gleich die Tastatur auf
  const ziel=state.schritt==="wunsch"&&matchMedia("(min-width:821px)").matches?$("chatFeldWunsch"):$("soGehts").checkVisibility&&!$("soGehts").checkVisibility()?$("schrittMobilText"):$("soGehts"); ziel.focus({preventScroll:true});
}
/* Chat-Film (Prompt 114): „Selbst ausprobieren“ öffnet den Chat mit dem Satz aus dem Film, gesendet wird er erst von Hand.
   Wer schon an einem Teil arbeitet, bekommt wie bei den anderen Filmen nur „Los geht’s“ und bleibt bei seinem Teil. */
const probierbar=id=>id==="chat"&&nochLeer();
function chatAusprobieren(){
  startSchliessen(); schrittWechseln("wunsch");
  const feld=$("chatFeldWunsch"); if(!feld.value.trim()) feld.value=CF_WUNSCH; feldHoehe(feld);
  // Am Handy auf den Senden-Knopf statt ins Feld, sonst verdeckt die Tastatur den Chat
  (matchMedia("(min-width:821px)").matches?feld:document.querySelector("#chatFormWunsch .senden")).focus({preventScroll:true});
  $("chatFormWunsch").scrollIntoView({block:"center"});
}
{ const s=$("startbild");
  const bildKnopf=(b,klasse,innen)=>{ const k=document.createElement("button"); k.type="button"; k.className=klasse; k.dataset.film=b.film;
    k.innerHTML=`<svg viewBox="${b.vb}" preserveAspectRatio="xMidY${b.gross?"Max":"Mid"} meet" aria-hidden="true">${b.bild()}</svg>${innen}`; k.addEventListener("click",()=>filmZeigen(b.film)); return k; };
  for(const b of START_BILDER){
    const gross=bildKnopf(b,"comic-feld"+(b.gross?" gross":""),`<span class="comic-text">${b.text}</span><span class="comic-play" aria-hidden="true">${SYMBOL_PLAY}</span>`); gross.setAttribute("aria-label",`${b.text} – Film ansehen`);
    $("startComic").appendChild(gross); $("filmWahl").appendChild(bildKnopf(b,"film-bild",`<span>${FILME[b.film].name}</span>`)); }
  $("startFilm").addEventListener("click",()=>filmZeigen("box"));
  $("startLos").addEventListener("click",startSchliessen);
  $("filmLos").addEventListener("click",()=>probierbar(film.id)?chatAusprobieren():startSchliessen());
  $("filmPause").addEventListener("click",film.umschalten); $("filmBild").addEventListener("click",film.umschalten);
  $("soGehts").addEventListener("click",()=>startOeffnen("box"));
  // Tasten gelten nur für das Startbild; Strg+Z soll dahinter nichts verändern
  document.addEventListener("keydown",e=>{ if(!startOffen()) return; e.stopImmediatePropagation();
    if(e.key==="Escape"){ e.preventDefault(); startSchliessen(); }
    else if(s.dataset.ansicht==="film"&&e.key==="ArrowRight"){ e.preventDefault(); film.springe(film.szene+1); }
    else if(s.dataset.ansicht==="film"&&e.key==="ArrowLeft"){ e.preventDefault(); film.springe(film.szene-1); } },true);
  document.addEventListener("visibilitychange",()=>{ if(document.hidden&&film.laeuft) film.halt(); });
  if(state.schritt==="wunsch"&&nochLeer()) startOeffnen();
}
