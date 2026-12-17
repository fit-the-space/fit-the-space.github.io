/* ---------- Comic-Filme: Abspieler, Druck-Szene und Chat-Film (Prompt 41, 114) ----------
   Kein Videofile, sondern gezeichnete Szenen, die nach einer Uhr laufen: bleibt scharf, lädt sofort, und wenn sich die App
   ändert, ändert man hier Text oder Bild. Jede Szene: dauer in Sekunden, text (Untertitel unter dem Bild), bild() = SVG,
   dazu wahlweise lauf(t, svg) für Bewegungen, die sich nicht mit CSS beschreiben lassen (tippen, wachsen). */
const cfStufe=(t,a,b)=>{ const u=Math.max(0,Math.min(1,(t-a)/(b-a))); return u*u*(3-2*u); };
const cfSetz=(svg,id,html)=>{ const e=svg.querySelector("#"+id); if(e&&e.cfAlt!==html){ e.cfAlt=html; e.innerHTML=html; } };
/* Druck-Szene für jeden Film (Prompt 44), steht immer vor dem Benutzen des Teils: Datei speichern, der Drucker druckt das Teil dieses Films Schicht für Schicht.
   Die Düse bleibt oben, das Bett sinkt mit jeder Schicht. Umrisse: Boden bei y = 0, höchstens 92 hoch. */
const CF_DRUCK={box:["M-66 0V-78H66V0Z",78],halter:["M-44 -91H-30V-58H30V-91H44V-7Q44 0 37 0H-37Q-44 0 -44 -7Z",91],adapter:["M-34 0V-25L-23 -66V-91H23V-66L34 -25V0Z",91],schild:["M-76 0V-64H76V0Z",64,cText(0,-20,"Mia",36,{titel:true,mitte:true})],stl:["M-76 0V-60H76V0Z",60,`<circle cx="-52" cy="-30" r="10" fill="${CF.schwarz}"/><circle cx="52" cy="-30" r="10" fill="${CF.schwarz}"/>`]};
function cfDruckSzene(teil){ const [form,hoch,mehr=""]=CF_DRUCK[teil];
  return {name:"Speichern und drucken", dauer:10, text:"Schritt 3 · Export: Speichere die Datei, öffne sie im Programm deines Druckers und drucke los. Fertig!",
    bild:()=>`<rect width="960" height="540" fill="${CF.gelb}"/>${cRaster(90,90,300)}
      ${cAn("pop",.1,.45,cAn("druck",1.9,.4,cKnopf(60,70,400,92,"STL SPEICHERN",30)))}
      ${cVon(3.3,.9,0,0,390,-20,cAn("fort",4,.25,cAn("pop",2.4,.4,cGruppe(230,310,1,`<path d="M-56 -74H24L56 -42V74H-56Z" fill="${CF.weiss}" ${cStrich(6)}/><path d="M24 -74V-42H56" fill="none" ${cStrich(5)}/>${cText(0,24,"STL",36,{titel:true,mitte:true})}`))))}
      ${cAn("rein",.3,.5,cGruppe(720,500,1.6,`<g id="cfDruck"></g>`))}${cTipp(1,330,126,2.4)}
      ${cVon(8.2,.6,-480,60,0,0,cHand(180,400,"daumen",{s:1.15,dreh:-8,links:true}))}${cAn("pop",8.2,.4,cKnall(372,274,132,66,"FERTIG!",31,CF.weiss))}`,
    lauf:(t,svg)=>{ const u=Math.max(0,Math.min(1,(t-4.7)/3.2)), h=hoch*u, bett=u>0?-172+h+(96-hoch)*cfStufe(t,7.9,8.3):-76-96*cfStufe(t,4.1,4.7), dx=u>0&&u<1?Math.sin(t*9)*46:0;
      cfSetz(svg,"cfDruck",cDrucker(h>1?`<g transform="translate(0 ${bett.toFixed(1)})"><clipPath id="cfSchicht"><rect x="-100" y="${(-h-(u<1?0:4)).toFixed(1)}" width="200" height="120"/></clipPath><clipPath id="cfForm"><path d="${form}"/></clipPath><g clip-path="url(#cfSchicht)"><g clip-path="url(#cfForm)"><rect x="-100" y="-100" width="200" height="100" fill="${CF.gruen}"/><path d="${[1,2,3,4,5,6].map(i=>`M-100 ${-i*14}H100`).join("")}" stroke="${CF.gruen3}" stroke-width="3"/></g>${mehr}<path d="${form}" fill="none" ${cStrich(5)}/></g></g>`:"",`<g transform="translate(${dx.toFixed(1)} 0)">${cDuese()}</g>`,bett)); }}; }
/* ---------- Film „Mit dem Chat“ (Prompt 114, ersetzt den langen Film „So geht’s“) ----------
   Ein einziges Beispiel von der Nachricht bis zur Tür. Beide Sätze sind im echten Chat geprüft: Der erste baut ein Schild mit
   120 × 80 mm und springt zu Anpassen, der zweite macht es 200 mm breit. Ändert sich das, hier mitziehen. */
const CF_WUNSCH="Türschild mit dem Namen Mia", CF_AENDERN="Mach es 20 cm breit";
const cfTippen=(text,t,ab,dauer,bis)=>text.slice(0,Math.round(text.length*Math.max(0,Math.min(1,(t-ab)/dauer))))+(t>ab-.4&&t<bis&&Math.floor(t*2.5)%2?"|":"");
const cfSenden=(x,y,r)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${CF.gruen}" ${cStrich(5)}/><path d="M${x} ${y+r*.47}V${y-r*.42}M${x-r*.37} ${y-r*.05}L${x} ${y-r*.44}L${x+r*.37} ${y-r*.05}" fill="none" ${cStrich(7)}/>`;
// Tür, oben und unten angeschnitten, Ursprung = Stelle für das Schild
const cfTuer=()=>`<rect x="-212" y="-300" width="424" height="900" fill="${CF.schwarz}"/><rect x="-190" y="-300" width="380" height="900" fill="${CF.weiss}" ${cStrich(6)}/><rect x="-140" y="130" width="280" height="420" rx="6" fill="none" ${cStrich(5)}/><path d="M158 92H108" ${cStrich(24)}/><path d="M158 92H108" stroke="${CF.grau2}" stroke-width="12" stroke-linecap="round"/>`;
// Die drei Schritte wie in der App; an = Nummer des aktiven Schritts
const cfSchritte=an=>[[40,240,"1 · WUNSCH"],[300,290,"2 · ANPASSEN"],[610,240,"3 · EXPORT"]].map(([x,b,t],i)=>`<rect x="${x}" y="26" width="${b}" height="56" rx="28" fill="${i+1===an?CF.schwarz:i+1<an?CF.gruen:CF.weiss}" ${cStrich(5)}/>${cText(x+b/2,63,t,23,{titel:true,mitte:true,farbe:i+1===an?CF.weiss:CF.schwarz})}`).join("");
const cfFeld=(y,name,einheit)=>cText(70,y,name,26)+`<rect x="70" y="${y+12}" width="300" height="58" rx="15" fill="${CF.weiss}" ${cStrich(5)}/>`+(einheit?cText(350,y+50,"mm",25,{rechts:true,fett:false}):"");
const cfWert=(y,t)=>cText(90,y+52,t,32);
// Schritt Anpassen: links die Maße, rechts die Vorschau
const cfAnpassen=()=>cKarte(40,108,360,396)+cText(70,154,"Maße · Schild",25,{titel:true})+cfFeld(196,"Text")+cfWert(196,"Mia")+cfFeld(296,"Breite",true)+cfFeld(396,"Höhe",true)+cKarte(430,108,490,280,CF.grau);
const FILM_CHAT=[
  {name:"Da fehlt etwas", dauer:6, text:"Du weißt, was du brauchst, aber nicht, wie man es baut? Schreib es einfach in den Chat.",
    bild:()=>`<rect width="960" height="540" fill="${CF.gelb}"/>${cRaster(860,470,280)}
      ${cAn("da",.1,.3,cGruppe(320,200,1,cfTuer()))}${cAn("pop",.8,.4,`<rect x="210" y="130" width="220" height="140" rx="12" fill="${CF.gruen}" fill-opacity=".3" stroke="${CF.schwarz}" stroke-width="5" stroke-dasharray="14 10"/>${cText(320,222,"?",64,{titel:true,mitte:true})}`)}
      ${cAn("pop",1.9,.4,cNotiz(590,70,310,120,["Hier fehlt","ein Schild!"],36))}${cVon(1.3,.8,300,420,0,0,cHand(448,236,"zeigen",{s:1.05,dreh:-38}))}`},
  {name:"Wunsch schreiben", dauer:7, text:"Schritt 1 · Wunsch: Ein Satz genügt. Schreib, was du brauchst, und sende ihn ab.",
    bild:()=>`<rect width="960" height="540" fill="${CF.gruen}"/>${cRaster(80,480,300)}${cAn("da",.1,.2,cfSchritte(1))}
      ${cAn("pop",.1,.45,cKarte(80,136,800,236)+cText(120,198,"WAS BRAUCHST DU?",30,{titel:true})+`<rect x="120" y="228" width="610" height="104" rx="22" fill="${CF.weiss}" ${cStrich(5)}/>`)}
      <g id="cfTippen"></g>${cAn("pop",.4,.4,cAn("druck",4.9,.4,cfSenden(804,280,44)))}${cTipp(4.1,806,288)}`,
    lauf:(t,svg)=>cfSetz(svg,"cfTippen",t<.6?"":cText(146,292,cfTippen(CF_WUNSCH,t,1.2,2.6,4.6),36))},
  {name:"Direkt ins Tool", dauer:9, text:"Der Chat bringt dich direkt ins Tool, zu Schritt 2 · Anpassen. Dein Teil ist schon da.",
    bild:()=>`<rect width="960" height="540" fill="${CF.papier}"/>${cRaster(900,520,300)}
      ${cfSchritte(1)}${cAn("da",3.5,.01,cfSchritte(2))}
      ${cAn("fort",3.3,.2,cAn("pop",.1,.4,cBlase(370,128,530,96,[CF_WUNSCH],870,258,32,CF.gruen))+cAn("pop",1.3,.4,cBlase(60,296,480,110,["Hier ist dein Schild!"],100,448,36)))}
      ${cAn("rein",3.5,.5,cfAnpassen()+cfWert(296,"120")+cfWert(396,"80"))}
      ${cAn("pop",4.2,.45,cGruppe(675,250,1.5,cSchild(150,100)))}${cAn("pop",4.8,.4,cKnall(838,424,112,62,"ZACK!",31))}${cTipp(6,300,340)}`},
  {name:"Ändern", dauer:9.5, text:"Passt etwas nicht? Schreib es dem Chat oder stell es selbst ein. Die Vorschau ändert sich sofort mit.",
    bild:()=>`<rect width="960" height="540" fill="${CF.papier}"/>${cRaster(900,520,300)}${cfSchritte(2)}${cfAnpassen()}
      <rect x="430" y="420" width="402" height="78" rx="20" fill="${CF.weiss}" ${cStrich(5)}/>${cAn("druck",3.5,.4,cfSenden(882,459,36))}
      <g id="cfTippen"></g><g id="cfWerte"></g><g id="cfWachs"></g>${cTipp(2.7,884,466,4)}${cTipp(5.6,300,436)}`,
    lauf:(t,svg)=>{ const b=120+80*cfStufe(t,4.1,5.1), h=80+20*cfStufe(t,6.8,7.8);
      cfSetz(svg,"cfTippen",t<3.8?cText(452,470,cfTippen(CF_AENDERN,t,.7,1.7,3.1),31):"");
      cfSetz(svg,"cfWerte",cfWert(296,String(Math.round(b)))+cfWert(396,String(Math.round(h))));
      cfSetz(svg,"cfWachs",cGruppe(675,250,1,cSchild(b*1.88,h*1.88,81))); }},
  cfDruckSzene("schild"),
  {name:"Aufhängen", dauer:6, text:"Jetzt nur noch aufhängen. Und was fehlt dir? Schreib es dem Chat.",
    bild:()=>`<rect width="960" height="540" fill="${CF.gruen}"/>${cStrahlen(320,200,900,"#b6e056",18)}${cGruppe(320,200,1,cfTuer())}
      ${cVon(.4,1,520,240,0,0,cGruppe(320,200,1,cSchild(250,130,60))+cVon(1.8,.7,0,0,520,380,cHand(462,262,"halten",{s:1.05,dreh:-48})))}
      ${cAn("pop",2.3,.4,cKnall(690,112,170,78,"HÄNGT!",38))}${cDaumen(2.6,790,390)}`}
];
/* Alle Filme; filme.js ergänzt die vier anderen (Prompt 42), dort steht auch „So geht’s“ */
const FILME={chat:{name:"Chat", szenen:FILM_CHAT}};

/* Abspieler: eine Uhr (t in Sekunden), setze(t) zeichnet genau diesen Zeitpunkt. */
const film={id:"chat",szenen:FILM_CHAT,dauer:0,t:0,szene:-1,laeuft:false,letzte:0,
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
    const k=$("filmPause"), z=ende?"ende":film.laeuft?"pause":"weiter"; if(k.dataset.zustand!==z){ k.dataset.zustand=z; k.innerHTML=ende?"↻ Nochmal":film.laeuft?"❚❚ Pause":SYMBOL_PLAY+" Weiter"; } },
  tick(jetzt){ if(!film.laeuft) return; const dt=Math.min(.25,(jetzt-film.letzte)/1000); film.letzte=jetzt;
    if(film.t+dt>=film.dauer) film.laeuft=false; film.setze(film.t+dt); if(film.laeuft) requestAnimationFrame(film.tick); },
  start(t=film.t){ const lief=film.laeuft; film.laeuft=true; film.setze(t>=film.dauer?0:t); if(!lief){ film.letzte=performance.now(); requestAnimationFrame(film.tick); } },
  halt(){ film.laeuft=false; if(film.szene>=0) film.setze(film.t); },
  umschalten(){ film.laeuft?film.halt():film.start(); },
  springe(i){ const t=film.beginn(Math.max(0,Math.min(film.szenen.length-1,i))); film.laeuft?film.setze(t):film.start(t); }
};
