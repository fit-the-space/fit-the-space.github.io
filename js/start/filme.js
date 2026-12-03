/* ---------- Vier kurze Comic-Filme (Prompt 42) ----------
   Zu jedem kleinen Bild des Startbilds einer: Boxen, Wandhalter, Adapter, STL ändern. Aufbau der Szenen wie in film.js.
   Beschriftungen (Maße · Köcher, Außen drüber, Strecken …) stehen so auch in der App; ändern sie sich dort, hier mitziehen.
   bauen/knopf: Wohin der Knopf unter dem Film führt, solange noch kein Teil angefangen ist. */
{
  const grund=f=>`<rect width="960" height="540" fill="${f}"/>`;
  const figur=(x,y,s,o,ab=.5)=>cAn("rein",ab,.5,cGruppe(x,y,s,cFigur(o)));
  const feld=(x,y,b,name)=>cText(x,y,name,28)+`<rect x="${x}" y="${y+14}" width="${b}" height="64" rx="16" fill="${CF.weiss}" ${cStrich(5)}/>`+cText(x+b-20,y+56,"mm",26,{rechts:true,fett:false});
  const wert=(ab,x,y,t)=>cAn("da",ab,.15,cText(x+20,y+58,t,34));
  const pille=(x,y,b,t,an)=>`<rect x="${x}" y="${y}" width="${b}" height="60" rx="30" fill="${an?CF.gruen:CF.weiss}" ${cStrich(an?7:5)}/>${cText(x+b/2,y+40,t,28,{mitte:true})}`;
  // Maßlinie mit zwei Pfeilen und Schild in der Mitte
  const mass=(x1,y1,x2,y2,t,b=150,tiefer=0)=>{ const w=Math.atan2(y2-y1,x2-x1)*180/Math.PI, l=Math.hypot(x2-x1,y2-y1), mx=(x1+x2)/2, my=(y1+y2)/2+tiefer;
    return cGruppe(x1,y1,1,`<path d="M4 0H${l-4}M22 -13L2 0L22 13M${l-22} -13L${l-2} 0L${l-22} 13" fill="none" ${cStrich(6)}/>`,w)+`<rect x="${mx-b/2}" y="${my-27}" width="${b}" height="54" rx="27" fill="${CF.weiss}" ${cStrich(5)}/>${cText(mx,my+10,t,28,{mitte:true})}`; };
  const wand=()=>Array.from({length:8},(_,i)=>`<path d="M0 ${i*76}H960${Array.from({length:9},(_,j)=>`M${j*152-((i%2)*76)} ${i*76}v76`).join("")}" fill="none" stroke="${CF.grau}" stroke-width="6"/>`).join("");
  // Kasten mit geschlossener Oberseite (Deckel), gleiche Lage wie cBox
  const quader=({x,y,L,B,H,farben=["#c6ec72",CF.gruen2,CF.gruen3]})=>{ const P=(a,b,c)=>`${(x+((a-L/2)-(b-B/2))*.866).toFixed(1)},${(y+((a-L/2)+(b-B/2))*.5-c).toFixed(1)}`;
    return `<polygon points="${P(0,B,0)} ${P(L,B,0)} ${P(L,B,H)} ${P(0,B,H)}" fill="${farben[1]}" ${cStrich(5)}/><polygon points="${P(L,0,0)} ${P(L,B,0)} ${P(L,B,H)} ${P(L,0,H)}" fill="${farben[2]}" ${cStrich(5)}/><polygon points="${P(0,0,H)} ${P(L,0,H)} ${P(L,B,H)} ${P(0,B,H)}" fill="${farben[0]}" ${cStrich(6)}/>`; };
  // Messschieber: misst die Höhe h links von sich
  const schieber=h=>`<rect x="0" y="${-h/2-40}" width="30" height="${h+170}" rx="5" fill="${CF.grau}" ${cStrich(5)}/>${[0,1,2,3,4].map(i=>`<path d="M16 ${h/2+50+i*14}H28" ${cStrich(3)}/>`).join("")}
    <path d="M4 ${-h/2-34}V${-h/2}H-84V${-h/2-9}Z" fill="${CF.grau}" ${cStrich(5)}/><path d="M4 ${h/2+34}V${h/2}H-84V${h/2+9}Z" fill="${CF.rot}" ${cStrich(5)}/><rect x="-8" y="${h/2-4}" width="46" height="46" rx="6" fill="${CF.rot}" ${cStrich(5)}/>`;
  const datei=`<path d="M-56 -74H24L56 -42V74H-56Z" fill="${CF.weiss}" ${cStrich(6)}/><path d="M24 -74V-42H56" fill="none" ${cStrich(5)}/>${cText(0,24,"STL",36,{titel:true,mitte:true})}`;

  /* ---------- Boxen ---------- */
  const EXTRA={x:690,L:190,B:140,H:84};
  FILME.box={name:"Boxen", knopf:"Box bauen", bauen:()=>grundAusStart("box"), szenen:[
    {name:"Platz ausmessen", dauer:6.5, text:"Miss zuerst den Platz aus, in den die Box passen soll. Zum Beispiel ein Fach in deiner Schublade.",
      bild:()=>grund(CF.rot)+cRaster(90,470,280)
        +cAn("pop",.1,.5,cGruppe(330,262,1.3,cSchubladeRahmen()))
        +cAn("da",1.4,.3,mass(84,330,576,330,"160 mm",170))+cAn("da",2.3,.3,mass(470,112,470,412,"110 mm",170))
        +figur(800,508,1.1,{links:[-104,-150],rechts:[100,-80],blick:[-6,0]})},
    {name:"Maße eintragen", dauer:8.5, text:"Wähle „Neu bauen“ und dann „Box“. Trag Länge, Breite und Höhe ein.",
      bild:()=>grund(CF.grau)+cRaster(720,270,350,.12)
        +cAn("rein",.1,.5,cKarte(50,40,370,450)+cText(84,94,"Maße · Box",27,{titel:true})+feld(84,146,300,"Länge")+feld(84,262,300,"Breite")+feld(84,378,300,"Höhe"))
        +wert(1.2,84,146,"160")+wert(2.8,84,262,"110")+wert(4.4,84,378,"80")+`<g id="cfWachs"></g>`+cAn("pop",6.1,.4,cKnall(800,92,124,64,"GENAU!",32)),
      lauf:(t,svg)=>{ const L=70+150*cfStufe(t,1.3,2.4), B=70+90*cfStufe(t,2.9,4), H=20+95*cfStufe(t,4.5,5.6); cfSetz(svg,"cfWachs",t<.6?"":cBox({x:690,y:360,L,B,H,w:9})); }},
    {name:"Zusätze", dauer:8.5, text:"Tippe an, was du noch brauchst: stapelbar, mit Deckel oder mit Beschriftung.",
      bild:()=>{ const E=EXTRA, box=y=>cBox({x:E.x,y,L:E.L,B:E.B,H:E.H,w:9}); return grund(CF.gruen)+cRaster(90,70,260)
        +cAn("rein",.1,.5,cKarte(50,90,400,350)+cText(84,146,"Zusätze",27,{titel:true})+pille(84,176,240,"Stapelbar")+pille(84,256,240,"Mit Deckel")+pille(84,336,240,"Beschriftung"))
        +cAn("da",1.6,.1,pille(84,176,240,"✓ Stapelbar",true))+cAn("da",3.9,.1,pille(84,256,240,"✓ Mit Deckel",true))
        +cAn("pop",.4,.5,box(430))+cVon(1.8,.7,0,-520,0,0,cAn("da",1.7,.1,box(430-E.H)))
        +cVon(4.1,.7,0,-520,0,0,cAn("da",4,.1,quader({x:E.x,y:430-2*E.H,L:E.L+8,B:E.B+8,H:16})))
        +cVon(.7,.8,160,220,0,0,cVon(3,.7,0,0,0,80,cGruppe(290,206,1.2,cZeiger())))+cAn("pop",5.2,.4,cKnall(840,88,104,60,"ZACK!",30)); }},
    {name:"Im Kasten planen", dauer:8.5, text:"Unter „Im Kasten“ siehst du, ob alle Boxen in die Schublade passen. Dann speichern und drucken.",
      bild:()=>grund(CF.gruen)+cStrahlen(340,270,900,"#b6e056",18)
        +cAn("pop",.1,.5,cGruppe(330,262,1.3,cSchubladeRahmen()))
        +C_KASTEN.map((k,i)=>cVon(.9+i*.45,.5,0,-560,0,0,cGruppe(330,262,1.3,cKaestchen(k)))).join("")
        +cAn("pop",4.2,.5,cGruppe(330,262,1.3,cDinge(true)))
        +figur(800,508,1.05,{links:[-104,-186],rechts:[104,-190],blick:[-5,0]})+cAn("pop",5,.4,cKnall(772,116,160,76,"PASST!",40))}
  ]};

  /* ---------- Wandhalter ---------- */
  const hx=690, hy=330, hs=1.75;
  FILME.halter={name:"Halter", knopf:"Halter bauen", bauen:()=>grundAusStart("koecher"), szenen:[
    {name:"Gegenstand messen", dauer:7, text:"Die Fernbedienung braucht einen festen Platz? Miss sie aus: Breite, Tiefe und Höhe.",
      bild:()=>grund(CF.rot)+cRaster(860,60,260)
        +cAn("pop",.1,.5,cGruppe(300,330,2.5,cFernbedienung()))
        +cAn("da",1.5,.3,mass(225,462,375,462,"45 mm",134,42))+cAn("da",2.4,.3,mass(486,52,486,424,"170 mm",160))
        +figur(770,506,1.12,{links:[-104,-150],rechts:[104,-70],blick:[-6,0]})+cAn("pop",3.2,.4,cBlase(590,50,310,104,["Und du gehst nie","wieder verloren!"],770,232,30))},
    {name:"Köcher einstellen", dauer:8, text:"Wähle „Neu bauen“ und dann „Köcher“. Trag Breite und Tiefe ein. Die Höhe darf kleiner sein, dann schaut die Fernbedienung oben heraus.",
      bild:()=>grund(CF.grau)+cRaster(700,270,340,.12)
        +cAn("rein",.1,.5,cKarte(50,40,370,450)+cText(84,94,"Maße · Köcher",27,{titel:true})+feld(84,146,300,"Breite")+feld(84,262,300,"Tiefe")+feld(84,378,300,"Höhe"))
        +wert(1.2,84,146,"45")+wert(2.3,84,262,"20")+wert(3.4,84,378,"80")
        +cAn("pop",4,.5,cGruppe(hx,hy-30,hs,cHalterTeil()))
        +cAn("pop",5.5,.4,cKnall(820,96,122,64,"GENAU!",31))},
    {name:"Befestigung wählen", dauer:8.5, text:"Such dir die Befestigung aus: Schrauben, Türhaken oder Haken für die IKEA-Lochplatte SKÅDIS.",
      bild:()=>{ const karte=(x,t,bild,ab)=>cAn("pop",ab,.45,cKarte(x,50,256,420)+bild)+cAn("pop",ab,.45,cText(x+128,436,t,30,{mitte:true}));
        const an=(x,ab,bis)=>cAn("da",ab,.15,cAn("fort",bis,.15,`<rect x="${x}" y="50" width="256" height="420" rx="20" fill="none" stroke="${CF.gruen}" stroke-width="18"/><rect x="${x-9}" y="41" width="274" height="438" rx="27" fill="none" ${cStrich(5)}/><rect x="${x+9}" y="59" width="238" height="402" rx="12" fill="none" ${cStrich(5)}/>`));
        return grund(CF.gruen)+cRaster(480,540,420)
        +karte(46,"Schrauben",cGruppe(174,220,1,`<rect x="-62" y="-110" width="124" height="220" rx="16" fill="${CF.gruen}" ${cStrich(6)}/>`+[-62,62].map(y=>`<circle cx="0" cy="${y}" r="26" fill="${CF.grau2}" ${cStrich(6)}/><path d="M-12 ${y}H12M0 ${y-12}V${y+12}" ${cStrich(7)}/>`).join("")),.2)
        +karte(352,"Türhaken",cGruppe(480,220,1,`<rect x="-22" y="-84" width="44" height="236" fill="${CF.rot}" ${cStrich(6)}/><path d="M-48 10V-112H60V130H30V-92H-30V10Z" fill="${CF.gruen}" ${cStrich(6)}/>`),.5)
        +karte(658,"SKÅDIS",cGruppe(786,220,1,`<rect x="-98" y="-126" width="196" height="262" rx="12" fill="${CF.weiss}" ${cStrich(5)}/>`+[-60,0,60].map(x=>[-88,-18,52].map(y=>`<rect x="${x-7}" y="${y}" width="14" height="42" rx="7" fill="${CF.schwarz}"/>`).join("")).join("")+`<path d="M-76 2H76V84H-76Z" fill="${CF.gruen}" ${cStrich(6)}/><path d="M-60 2V-18M60 2V-18" ${cStrich(16)}/><path d="M-60 2V-18M60 2V-18" stroke="${CF.gruen}" stroke-width="7"/>`),.8)
        +an(46,1.8,3.6)+an(352,3.7,5.5)+an(658,5.6,20); }},
    {name:"Aufhängen", dauer:7, text:"Speichern, drucken, aufhängen. Schon hat die Fernbedienung ihren Platz.",
      bild:()=>grund(CF.papier)+wand()+cVon(1.5,.8,0,-560,0,0,cGruppe(320,300,2,cFernbedienung()))+cAn("pop",.2,.5,cGruppe(320,300,2,cHalterTeil()))
        +figur(760,506,1.15,{links:[-106,-196],rechts:[108,-198],blick:[-6,0]})+cAn("pop",2.5,.4,cKnall(720,118,180,78,"HÄNGT!",40))}
  ]};

  /* ---------- Adapter ---------- */
  const rohrL=(dx)=>cGruppe(330+dx,290,1.7,cRohrL()), rohrR=(dx)=>cGruppe(330+dx,290,1.7,cRohrR());
  FILME.adapter={name:"Adapter", knopf:"Adapter bauen", bauen:()=>grundAusStart("uebergang"), szenen:[
    {name:"Passt nicht zusammen", dauer:6, text:"Staubsauger und Düse passen nicht zusammen? Ein Adapter verbindet sie.",
      bild:()=>grund(CF.rot)+cRaster(90,80,280)
        +cVon(.3,.9,-340,0,0,0,cGruppe(330,300,1.7,cRohrL()))+cVon(.3,.9,340,0,-120,0,cGruppe(330,300,1.7,cRohrR()))
        +cAn("pop",1.3,.35,cKnall(320,120,120,64,"HMPF!",32,CF.weiss))
        +figur(800,508,1.1,{links:[-100,-90],rechts:[104,-100],mund:"schief",blick:[-7,2]})},
    {name:"Anschlüsse messen", dauer:8, text:"Miss beide Anschlüsse mit dem Messschieber. Wenn du Scans davon hast, kannst du auch die nehmen.",
      bild:()=>grund(CF.papier)+cRaster(480,540,380)
        +cAn("rein",.1,.5,cGruppe(440,200,1.7,cRohrL()))+cAn("rein",.3,.5,cGruppe(540,200,1.7,cRohrR()))
        +cVon(1,.8,0,420,0,0,cGruppe(344,200,1,schieber(155)))+cAn("pop",2,.4,`<rect x="116" y="356" width="184" height="78" rx="39" fill="${CF.gruen}" ${cStrich(6)}/>${cText(208,408,"Ø 35",38,{mitte:true})}`)
        +cVon(3,.8,0,420,0,0,cGruppe(734,200,1,schieber(94)))+cAn("pop",4,.4,`<rect x="506" y="356" width="184" height="78" rx="39" fill="${CF.gruen}" ${cStrich(6)}/>${cText(598,408,"Ø 32",38,{mitte:true})}`)},
    {name:"Maße eintragen", dauer:9, text:"Wähle „Neu bauen“ und dann „Adapter“. Trag beide Maße ein und sag, ob er außen drüber oder innen hinein steckt.",
      bild:()=>grund(CF.grau)+cRaster(760,270,300,.12)
        +cAn("rein",.1,.5,cKarte(40,34,470,220)+cText(70,84,"Querschnitt A",26,{titel:true})+feld(70,116,200,""))
        +cAn("rein",.3,.5,cKarte(40,284,470,220)+cText(70,334,"Querschnitt B",26,{titel:true})+feld(70,366,200,""))
        +cAn("da",.7,.3,cText(290,172,"Durchmesser",28)+cText(290,422,"Durchmesser",28))
        +wert(1.2,70,116,"35")+wert(2.4,70,366,"32")
        +cAn("pop",3.4,.35,cText(70,232,"✓ Außen drüber",28))+cAn("pop",4.2,.35,cText(70,482,"✓ Außen drüber",28))
        +cAn("pop",5,.5,cGruppe(740,290,1.75,cAdapter(),-90))+cAn("pop",6.4,.4,cKnall(840,84,104,60,"ZACK!",30))},
    {name:"Zusammenstecken", dauer:7, text:"Drucken und zusammenstecken. Ist es zu eng oder zu locker, änderst du das Spiel und druckst neu.",
      bild:()=>grund(CF.gruen)+cStrahlen(330,290,900,"#b6e056",18)
        +cVon(1,.8,-300,0,0,0,rohrL(0))+cVon(1.7,.8,900,0,0,0,rohrR(0))+cAn("pop",.2,.5,cGruppe(330,290,1.7,cAdapter()))
        +figur(800,508,1.1,{links:[-104,-190],rechts:[106,-194],blick:[-6,0]})+cAn("pop",2.6,.4,cKnall(560,108,160,76,"PASST!",40))}
  ]};

  /* ---------- STL ändern ---------- */
  const HELL=[CF.weiss,CF.grau,CF.grau2];
  // Kasten mit zwei runden Löchern vorn; die Löcher bleiben beim Strecken rund
  const lochkasten=(x,y,L,farben,B=120,inhalt="")=>{ const H=86; return cBox({x,y,L,B,H,w:9,farben,inhalt})+[34,L-34].map(a=>`<g transform="matrix(.866 .5 0 -1 ${(x+(a-L/2-B/2)*.866).toFixed(1)} ${(y+(a-L/2+B/2)*.5-H/2).toFixed(1)})"><circle r="15" fill="${CF.schwarz}"/></g>`).join(""); };
  FILME.stl={name:"STL ändern", knopf:"STL laden", bauen:()=>lageWaehlen("modell"), szenen:[
    {name:"Fast passend", dauer:6.5, text:"Du hast ein fertiges Modell aus dem Internet, aber es ist zu kurz?",
      bild:()=>grund(CF.rot)+cRaster(90,80,280)+cAn("pop",.1,.5,lochkasten(310,400,190,HELL))
        +cVon(.9,.8,0,-420,0,0,cGruppe(330,262,1.5,cWerkzeug(CF.gruen),30))+cAn("pop",1.9,.4,cKnall(500,96,150,66,"ZU KURZ!",28,CF.weiss))
        +figur(800,508,1.1,{links:[-96,-170],rechts:[104,-172],mund:"oh",blick:[-6,0]})},
    {name:"Datei laden", dauer:7.5, text:"Wähle „Modell ändern“ und lade deine STL-Datei. Sie bleibt in deinem Browser und wird nicht hochgeladen.",
      bild:()=>grund(CF.papier)+cRaster(880,480,300)
        +cAn("rein",.1,.5,cKarte(60,44,560,96,CF.gruen)+cText(94,104,"MODELL ÄNDERN",32,{titel:true}))
        +cAn("pop",1.3,.45,`<rect x="60" y="184" width="560" height="300" rx="20" fill="${CF.weiss}" stroke="${CF.schwarz}" stroke-width="6" stroke-dasharray="22 16"/>`+cAn("fort",3,.2,cText(340,344,"STL hier ablegen",32,{mitte:true})))
        +cVon(2.1,1,420,-60,0,0,cAn("fort",3.9,.25,cAn("da",1.9,.2,cGruppe(340,334,1,datei)+cGruppe(380,380,1.2,cZeiger()))))
        +cAn("pop",4.1,.5,lochkasten(340,390,170,[CF.gruen,CF.gruen2,CF.gruen3]))+figur(800,508,1.1,{links:[-104,-130],rechts:[100,-70],blick:[-6,0]})},
    {name:"Strecken", dauer:8.5, text:"Tippe auf „Strecken“ und stell das neue Maß ein. Das Modell wird länger, Bohrungen bleiben rund.",
      bild:()=>grund(CF.grau)+cRaster(700,270,350,.12)
        +cAn("rein",.1,.5,cKarte(50,90,390,340)+cText(84,146,"Strecken",27,{titel:true})+cText(84,226,"Neues Maß",30)+`<rect x="84" y="290" width="320" height="14" rx="7" fill="${CF.schwarz}"/>`+cText(84,382,"Richtung: Länge",28,{fett:false}))
        +`<g id="cfWerte"></g><g id="cfWachs"></g>`+cAn("pop",5.9,.4,cKnall(810,94,124,64,"LÄNGER!",28)),
      lauf:(t,svg)=>{ const u=cfStufe(t,1.8,5), x=120+190*u; cfSetz(svg,"cfWerte",t<.5?"":cText(404,226,Math.round(120+80*u)+" mm",32,{rechts:true})+`<rect x="87" y="293" width="${x-87}" height="8" rx="4" fill="${CF.gruen}"/><circle cx="${x}" cy="297" r="22" fill="${CF.gruen}" ${cStrich(5)}/>`+(t>1?cGruppe(x+2,304,1.2,cZeiger()):""));
        cfSetz(svg,"cfWachs",t<.5?"":lochkasten(700,340,170+120*u,[CF.gruen,CF.gruen2,CF.gruen3])); }},
    {name:"Passt", dauer:7, text:"Passt! Je nach Modell gehen auch Stapelrand, Deckel oder größere Bohrungen. Dann speichern und drucken.",
      bild:()=>grund(CF.gruen)+cStrahlen(330,300,900,"#b6e056",18)
        +cAn("pop",.1,.5,lochkasten(320,340,350,[CF.gruen,CF.gruen2,CF.gruen3],150,cVon(1.2,.9,0,-460,0,0,`<g transform="matrix(.866 .5 -.866 .5 320 306)">${cGruppe(0,0,1.22,cWerkzeug(CF.rot))}</g>`)))
        +figur(800,508,1.1,{links:[-104,-190],rechts:[106,-194],blick:[-6,0]})+cAn("pop",2.3,.4,cKnall(650,110,160,76,"PASST!",40))}
  ]};
}
