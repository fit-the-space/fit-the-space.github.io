/* ---------- Startbild (Prompt 41) ----------
   Comic-Seite, die zeigt, was die App kann. Jedes Bild startet seinen Film (Prompt 42), „Direkt loslegen“
   führt in die App. Erscheint beim Öffnen, solange noch kein Teil angefangen ist; wer mitten in der Arbeit neu lädt, landet
   gleich wieder bei seinem Teil. Über „▶ So geht’s“ in der unteren Leiste (am Handy in der Schrittliste) lassen sich die Filme jederzeit ansehen. */
const START_BILDER=[
  {film:"halter", gross:true, text:"Wandhalter"},
  {film:"box", text:"Ordnung nach Maß"},
  {film:"adapter", text:"Adapter für Rohre"},
  {film:"aendern", text:"Modell ändern"}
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
  film.waehle(id); if(film.ruhig()) film.zeigen(); else film.start(0); if(!warFilm){ s.scrollTop=0; $("filmPause").focus({preventScroll:true}); }
}
function startSchliessen(){
  film.halt(); $("startbild").hidden=true; document.documentElement.classList.remove("start-offen"); document.querySelector(".wrap").inert=false;
  // Am Handy nicht ins Textfeld springen, sonst klappt gleich die Tastatur auf
  const ziel=state.schritt==="wunsch"&&matchMedia("(min-width:821px)").matches?$("chatFeldWunsch"):$("soGehts").checkVisibility&&!$("soGehts").checkVisibility()?$("schrittMobilText"):$("soGehts"); ziel.focus({preventScroll:true});
}
/* „Selbst ausprobieren“ öffnet den Chat mit dem Satz aus dem Film „Ordnung nach Maß“, gesendet wird er erst von Hand.
   Wer schon an einem Teil arbeitet, bekommt wie bei den anderen Filmen nur „Los geht’s“ und bleibt bei seinem Teil. */
const probierbar=id=>id==="box"&&nochLeer();
function chatAusprobieren(){
  startSchliessen(); schrittWechseln("wunsch");
  const feld=$("chatFeldWunsch"); if(!feld.value.trim()) feld.value=CF_WUNSCH; feldHoehe(feld);
  // Am Handy auf den Senden-Knopf statt ins Feld, sonst verdeckt die Tastatur den Chat
  (matchMedia("(min-width:821px)").matches?feld:document.querySelector("#chatFormWunsch .senden")).focus({preventScroll:true});
  $("chatFormWunsch").scrollIntoView({block:"center"});
}
{ const s=$("startbild");
  const bildKnopf=(b,klasse,innen)=>{ const k=document.createElement("button"); k.type="button"; k.className=klasse; k.dataset.film=b.film;
    k.innerHTML=`<img src="filme/kachel-${b.film}.webp" alt="" decoding="async" draggable="false">${innen}`; k.addEventListener("click",()=>filmZeigen(b.film)); return k; };
  for(const b of START_BILDER){
    const gross=bildKnopf(b,"comic-feld"+(b.gross?" gross":""),`<span class="comic-text">${b.text}</span><span class="comic-play" aria-hidden="true">${SYMBOL_PLAY}</span>`); gross.setAttribute("aria-label",`${b.text} – Film ansehen`);
    $("startComic").appendChild(gross); $("filmWahl").appendChild(bildKnopf(b,"film-bild",`<span>${FILME[b.film].name}</span>`)); }
  $("startFilm").addEventListener("click",()=>filmZeigen("halter"));
  $("startLos").addEventListener("click",startSchliessen);
  $("filmLos").addEventListener("click",()=>probierbar(film.id)?chatAusprobieren():startSchliessen());
  $("filmPause").addEventListener("click",film.umschalten); $("filmBild").addEventListener("click",film.umschalten);
  $("soGehts").addEventListener("click",()=>startOeffnen("halter"));
  // Tasten gelten nur für das Startbild; Strg+Z soll dahinter nichts verändern
  document.addEventListener("keydown",e=>{ if(!startOffen()) return; e.stopImmediatePropagation();
    if(e.key==="Escape"){ e.preventDefault(); startSchliessen(); }
    else if(s.dataset.ansicht==="film"&&e.key==="ArrowRight"){ e.preventDefault(); film.springe(film.szene+1); }
    else if(s.dataset.ansicht==="film"&&e.key==="ArrowLeft"){ e.preventDefault(); film.springe(film.szene-1); } },true);
  document.addEventListener("visibilitychange",()=>{ if(document.hidden&&film.laeuft) film.halt(); });
  if(state.schritt==="wunsch"&&nochLeer()) startOeffnen();
}
