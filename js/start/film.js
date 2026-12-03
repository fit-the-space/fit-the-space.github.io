/* ---------- Comic-Film „So geht’s“ (Prompt 41) ----------
   Kein Videofile, sondern gezeichnete Szenen, die nach einer Uhr laufen: bleibt scharf, lädt sofort, und wenn sich die App
   ändert, ändert man hier Text oder Bild. Jede Szene: dauer in Sekunden, text (Untertitel unter dem Bild), bild() = SVG,
   dazu wahlweise lauf(t, svg) für Bewegungen, die sich nicht mit CSS beschreiben lassen (tippen, wachsen). */
const cfStufe=(t,a,b)=>{ const u=Math.max(0,Math.min(1,(t-a)/(b-a))); return u*u*(3-2*u); };
const cfSetz=(svg,id,html)=>{ const e=svg.querySelector("#"+id); if(e&&e.cfAlt!==html){ e.cfAlt=html; e.innerHTML=html; } };
const CF_WUNSCH="Stapelbare Kiste, 20 × 15 cm";
const FILM_ALLES=[
  {name:"Das Problem", dauer:6, text:"Alles durcheinander? Du druckst dir einfach, was dir fehlt. So geht’s in drei Schritten.",
    bild:()=>`<rect width="960" height="540" fill="${CF.rot}"/>${cRaster(860,60,260)}
      ${cAn("pop",.1,.5,cGruppe(310,262,1.22,cSchubladeRahmen()+cDinge(false),-3))}
      ${cVon(.7,.7,-60,420,0,0,cVon(1.6,.5,0,0,90,-30,cVon(2.4,.5,0,0,-150,20,cVon(3.3,.5,0,0,110,0,cHand(330,330,"offen",{s:1.05,dreh:8,links:true})))))}
      ${cVon(2,.6,120,420,0,0,cHand(800,400,"offen",{s:1.1,dreh:10}))}${cAn("pop",2.3,.4,cNotiz(632,60,290,116,["So finde ich","doch nie was!"],34))}`},
  {name:"Wunsch schreiben", dauer:9, text:"Schritt 1 · Wunsch: Schreib, was du brauchst. Der Chat schlägt dir ein Teil vor.",
    bild:()=>`<rect width="960" height="540" fill="${CF.gruen}"/>${cRaster(80,470,300)}
      ${cAn("pop",.1,.45,cKarte(50,44,620,200)+cText(84,98,"WAS BRAUCHST DU?",27,{titel:true})+`<rect x="84" y="122" width="460" height="84" rx="20" fill="${CF.weiss}" ${cStrich(5)}/>`)}
      <g id="cfTippen"></g>
      ${cAn("pop",.4,.4,cAn("druck",4.1,.4,`<circle cx="604" cy="164" r="38" fill="${CF.gruen}" ${cStrich(5)}/><path d="M604 182V148M590 162L604 147L618 162" fill="none" ${cStrich(7)}/>`))}
      ${cAn("pop",5,.45,cBlase(80,312,470,150,["Ich schlage eine Box vor:","200 × 150 mm, stapelbar."],190,262,32))}
      ${cTipp(3.3,606,170,4.7)}${cDaumen(6.2,770,390)}`,
    lauf:(t,svg)=>{ const n=Math.round(CF_WUNSCH.length*Math.max(0,Math.min(1,(t-1)/2.1))); cfSetz(svg,"cfTippen",cText(106,174,CF_WUNSCH.slice(0,n)+(t>.6&&t<4.2&&Math.floor(t*2.5)%2?"|":""),29)); }},
  {name:"Oder selbst wählen", dauer:7.5, text:"Oder ohne Chat: Tippe auf „Neu bauen“ und such dir eine Form aus. Eine fertige STL-Datei kannst du auch ändern.",
    bild:()=>{ const chip=(x,y,b,t)=>`<rect x="${x}" y="${y}" width="${b}" height="62" rx="31" fill="${CF.weiss}" ${cStrich(5)}/>${cText(x+b/2,y+41,t,30,{mitte:true})}`;
      return `<rect width="960" height="540" fill="${CF.papier}"/>${cRaster(900,500,320)}
      ${cAn("rein",.1,.5,cKarte(60,50,600,100,CF.gruen)+cText(96,113,"NEU BAUEN",34,{titel:true}))}
      ${cAn("rein",.3,.5,cVon(1.7,.4,0,-212,0,0,cKarte(60,390,600,100)+cText(96,453,"MODELL ÄNDERN",34,{titel:true})))}
      ${cAn("pop",2,.35,chip(70,184,130,"Box"))}${cAn("pop",2.15,.35,chip(216,184,170,"Schale"))}${cAn("pop",2.3,.35,chip(402,184,170,"Köcher"))}
      ${cAn("pop",2.45,.35,chip(70,268,190,"Konsole"))}${cAn("pop",2.6,.35,chip(276,268,130,"Fuß"))}${cAn("pop",2.75,.35,chip(422,268,180,"Adapter"))}
      ${cAn("da",4.5,.1,`<rect x="70" y="184" width="130" height="62" rx="31" fill="${CF.gruen}" ${cStrich(7)}/>${cText(135,225,"Box",30,{mitte:true})}`)}
      ${cAn("pop",4.8,.5,cBox({x:806,y:330,L:150,B:110,H:90,w:9}))}
      ${cAn("pop",5.2,.35,cKnall(800,130,122,66,"ZACK!",34))}${cVon(3.5,.8,300,-112,0,0,cTipp(.8,160,222,5))}`; }},
  {name:"Maße anpassen", dauer:9, text:"Schritt 2 · Anpassen: Stell die Maße und die Wandstärke ein. Die Vorschau ändert sich sofort mit.",
    bild:()=>`<rect width="960" height="540" fill="${CF.grau}"/>${cRaster(720,270,360,.12)}
      ${cAn("rein",.1,.5,cKarte(40,50,400,430)+cText(74,106,"Maße · Box",27,{titel:true})+cText(74,164,"Länge",30)+`<rect x="74" y="180" width="330" height="76" rx="18" fill="${CF.weiss}" ${cStrich(5)}/>`+cText(380,230,"mm",28,{rechts:true,fett:false})+cText(74,330,"Wandstärke",30)+`<rect x="74" y="386" width="330" height="14" rx="7" fill="${CF.schwarz}"/>`)}
      <g id="cfWerte"></g><g id="cfWachs"></g>
      ${cAn("pop",7.1,.4,cKnall(800,96,128,66,"GENAU!",32))}`,
    lauf:(t,svg)=>{ const l=cfStufe(t,1.6,3.6), w=cfStufe(t,4.6,6.4), L=160+60*l, wand=1.6+2*w, x=100+170*w;
      cfSetz(svg,"cfWerte",t<.45?"":cText(98,231,String(Math.round(L)),38)+cText(404,330,wand.toLocaleString("de-DE",{minimumFractionDigits:1,maximumFractionDigits:1})+" mm",30,{rechts:true})+`<rect x="77" y="389" width="${x-77}" height="8" rx="4" fill="${CF.gruen}"/><circle cx="${x}" cy="393" r="22" fill="${CF.gruen}" ${cStrich(5)}/>`+(t>1?t<4.2?cHand(190,222,"zeigen",{s:.75,dreh:-40}):cHand(x,398,"zeigen",{s:.75,dreh:-40}):""));
      cfSetz(svg,"cfWachs",cBox({x:705,y:350,L:L*1.18,B:150,H:104,w:7+11*w})); }},
  {name:"Gegenstand einlegen", dauer:8.5, text:"Hast du einen Scan von deinem Gegenstand? Leg ihn hinein. Die Box bekommt eine Mulde in seiner Form.",
    bild:()=>`<rect width="960" height="540" fill="${CF.gruen}"/>${cStrahlen(480,290,900,"#b6e056")}<g transform="translate(120 0)">
      ${cAn("pop",.1,.5,`<rect x="128" y="168" width="480" height="260" rx="26" fill="${CF.schwarz}"/><rect x="118" y="156" width="480" height="260" rx="26" fill="#c6ec72" ${cStrich(7)}/><rect x="142" y="180" width="432" height="212" rx="12" fill="${CF.gruen2}" ${cStrich(4)}/>`)}
      ${cAn("da",3.1,.5,cGruppe(358,286,1.55,cWerkzeug("#4d6a14",3)))}
      ${cVon(3.9,.9,0,0,0,-36,cVon(5.2,.5,0,0,0,36,cVon(.9,1.6,620,60,0,0,cGruppe(358,286,1.46,cWerkzeug(CF.rot))+cVon(5.9,.7,0,0,620,160,cHand(516,300,"halten",{s:1.05,dreh:-62})))))}
      ${cAn("pop",5.8,.4,cKnall(676,104,150,72,"PASST!",38,CF.weiss))}</g>`},
  {name:"Prüfung", dauer:7, text:"Die Prüfung läuft immer mit. Sie warnt dich, wenn etwas zu dünn oder zu groß für deinen Drucker ist.",
    bild:()=>{ const z=(y,t)=>`<rect x="84" y="${y}" width="500" height="72" rx="16" fill="${CF.weiss}" ${cStrich(5)}/>${cText(158,y+47,t,30)}`;
      return `<rect width="960" height="540" fill="${CF.papier}"/>${cRaster(880,90,280)}
      ${cAn("pop",.1,.45,cKarte(50,44,570,440)+cText(84,104,"LAUFENDE PRÜFUNG",29,{titel:true}))}
      ${cAn("da",.5,.3,z(136,"Passt auf den Drucker")+z(228,"Kein Überhang"))}
      ${cAn("pop",1.1,.35,cHaken(122,172))}${cAn("pop",1.7,.35,cHaken(122,264))}
      ${cAn("pop",2.6,.45,`<rect x="84" y="320" width="500" height="126" rx="16" fill="${CF.rot}" ${cStrich(5)}/>${cText(122,386,"!",50,{titel:true,mitte:true})}${cText(158,370,"Wand zu dünn?",30)}${cText(158,412,"Die App sagt dir Bescheid.",28,{fett:false})}`)}
      ${cVon(.4,.7,420,200,0,0,cVon(1.4,.4,0,0,0,92,cVon(2.6,.5,0,0,0,96,cHand(612,290,"griff",{s:1.1,teil:"hinten"})+cGruppe(612,290,1.1,`<path d="M-27 -62V92" ${cStrich(30)}/><path d="M-27 -58V90" stroke="${CF.rot}" stroke-width="17" stroke-linecap="round"/><circle cx="-27" cy="-124" r="62" fill="${CF.weiss}" fill-opacity=".45" ${cStrich(22)}/><circle cx="-27" cy="-124" r="62" fill="none" stroke="${CF.grau}" stroke-width="9"/><path d="M-62 -136Q-56 -158 -36 -162" fill="none" stroke="${CF.weiss}" stroke-width="8" stroke-linecap="round"/>`)+cHand(612,290,"griff",{s:1.1,teil:"vorn"}))))}`; }},
  {name:"Speichern und drucken", dauer:8.5, text:"Schritt 3 · Export: Speichere die Datei, öffne sie im Programm deines Druckers und drucke los.",
    bild:()=>`<rect width="960" height="540" fill="${CF.rot}"/>${cRaster(90,90,300)}
      ${cAn("pop",.1,.45,cAn("druck",1.9,.4,cKnopf(60,120,400,92,"STL SPEICHERN",30)))}
      ${cVon(3.3,1,0,0,390,40,cAn("fort",4.1,.25,cAn("pop",2.4,.4,cGruppe(230,330,1,`<path d="M-56 -74H24L56 -42V74H-56Z" fill="${CF.weiss}" ${cStrich(6)}/><path d="M24 -74V-42H56" fill="none" ${cStrich(5)}/>${cText(0,24,"STL",36,{titel:true,mitte:true})}`))))}
      ${cAn("rein",.3,.5,cGruppe(720,500,1.6,`<g id="cfDruck"></g>`))}${cTipp(1,330,176,2.4)}`,
    lauf:(t,svg)=>{ const u=Math.max(0,Math.min(1,(t-4.5)/3)), h=76*u, dx=u>0&&u<1?Math.sin(t*9)*50:0;
      cfSetz(svg,"cfDruck",cDrucker(h>1?`<rect x="-62" y="${-76-h}" width="124" height="${h}" fill="${CF.gruen}" ${cStrich(5)}/>`+[1,2,3,4].filter(i=>i*16<h-4).map(i=>`<path d="M-58 ${-76-i*16}H58" stroke="${CF.gruen3}" stroke-width="3"/>`).join(""):"",`<g transform="translate(${dx.toFixed(1)} ${(20-Math.min(20,h*.3)).toFixed(1)})">${cDuese()}</g>`)); }},
  {name:"Fertig", dauer:6, text:"Fertig! Jetzt bist du dran.",
    bild:()=>`<rect width="960" height="540" fill="${CF.gruen}"/>${cStrahlen(480,270,900,"#b6e056",18)}
      ${cAn("pop",.1,.5,cGruppe(310,290,1.22,cSchubladeRahmen()+C_KASTEN.map(cKaestchen).join("")+cDinge(true),2))}
      ${cAn("huepf",1.4,.7,cDaumen(.6,740,390,1.4),"animation-iteration-count:5")}
      ${cAn("pop",1.2,.45,cKnall(730,120,210,88,"ORDNUNG!",40))}`}
];
/* Alle Filme; filme.js ergänzt die vier kurzen (Prompt 42) */
const FILME={alles:{name:"So geht’s", szenen:FILM_ALLES}};

/* Abspieler: eine Uhr (t in Sekunden), setze(t) zeichnet genau diesen Zeitpunkt. */
const film={id:"alles",szenen:FILM_ALLES,dauer:0,t:0,szene:-1,laeuft:false,letzte:0,
  ruhig:()=>matchMedia("(prefers-reduced-motion:reduce)").matches,
  waehle(id){ film.id=id; film.szenen=FILME[id].szenen; film.dauer=film.szenen.reduce((s,f)=>s+f.dauer,0); film.t=0; film.szene=-1;
    const l=$("filmLeiste"); l.innerHTML=""; film.szenen.forEach((f,i)=>{ const b=document.createElement("button"); b.type="button"; b.title=f.name; b.setAttribute("aria-label",`Szene ${i+1}: ${f.name}`); b.addEventListener("click",()=>film.springe(i)); l.appendChild(b); }); },
  beginn:i=>film.szenen.slice(0,i).reduce((s,f)=>s+f.dauer,0),
  setze(t){
    film.t=Math.max(0,Math.min(film.dauer,t)); let i=0, r=film.t; while(i<film.szenen.length-1&&r>=film.szenen[i].dauer){ r-=film.szenen[i].dauer; i++; }
    const svg=$("filmBild"), F=film.szenen[i];
    if(i!==film.szene){ film.szene=i; svg.innerHTML=F.bild(); $("filmText").textContent=F.text; svg.setAttribute("aria-label",`Szene ${i+1} von ${film.szenen.length}: ${F.name}`); }
    const lokal=film.ruhig()?F.dauer-.05:r;   // weniger Bewegung gewünscht: jede Szene steht als fertiges Bild
    if(F.lauf) F.lauf(lokal,svg);
    for(const a of svg.getAnimations({subtree:true})) a.currentTime=lokal*1000;
    document.querySelectorAll("#filmLeiste button").forEach((b,j)=>{ b.style.setProperty("--voll",j<i?1:j>i?0:r/F.dauer); if(j===i) b.setAttribute("aria-current","true"); else b.removeAttribute("aria-current"); });
    const ende=film.t>=film.dauer; $("startbild").classList.toggle("film-ende",ende);
    $("filmPause").textContent=ende?"↻ Nochmal":film.laeuft?"❚❚ Pause":"▶ Weiter"; },
  tick(jetzt){ if(!film.laeuft) return; const dt=Math.min(.25,(jetzt-film.letzte)/1000); film.letzte=jetzt;
    if(film.t+dt>=film.dauer) film.laeuft=false; film.setze(film.t+dt); if(film.laeuft) requestAnimationFrame(film.tick); },
  start(t=film.t){ const lief=film.laeuft; film.laeuft=true; film.setze(t>=film.dauer?0:t); if(!lief){ film.letzte=performance.now(); requestAnimationFrame(film.tick); } },
  halt(){ film.laeuft=false; if(film.szene>=0) film.setze(film.t); },
  umschalten(){ film.laeuft?film.halt():film.start(); },
  springe(i){ const t=film.beginn(Math.max(0,Math.min(film.szenen.length-1,i))); film.laeuft?film.setze(t):film.start(t); }
};
