/* ---------- Vier kurze Comic-Filme (Prompt 42) ----------
   Boxen (= „So geht’s“, großes Bild im Startbild), Wandhalter, Adapter, Modell ändern (Prompt 194, früher „STL ändern“). Aufbau der Szenen wie in film.js.
   Beschriftungen (Maße · Köcher, Außen drüber, Strecken …) stehen so auch in der App; ändern sie sich dort, hier mitziehen. */
{
  const grund=f=>`<rect width="960" height="540" fill="${f}"/>`;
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
    <path d="M4 ${-h/2-34}V${-h/2}H-84V${-h/2-9}Z" fill="${CF.grau}" ${cStrich(5)}/><path d="M4 ${h/2+34}V${h/2}H-84V${h/2+9}Z" fill="${CF.gelb}" ${cStrich(5)}/><rect x="-8" y="${h/2-4}" width="46" height="46" rx="6" fill="${CF.gelb}" ${cStrich(5)}/>`;
  const datei=`<path d="M-56 -74H24L56 -42V74H-56Z" fill="${CF.weiss}" ${cStrich(6)}/><path d="M24 -74V-42H56" fill="none" ${cStrich(5)}/>${cText(0,24,"STL",36,{titel:true,mitte:true})}`;

  /* Planen im Kasten und an der Wand (Prompt 44): erst der Umschalter über der Vorschau, dann Teile hinzufügen und verschieben */
  const umschalten=(knopf,text,einzeln,plan)=>({name:knopf==="IM KASTEN"?"Zum Kasten wechseln":"Zur Wand wechseln", dauer:8, text,
    bild:()=>grund(CF.grau)+cRaster(480,540,420,.12)+cAn("rein",.1,.5,cKarte(130,146,700,356)+cSchalter(130,40,640,78,27,knopf,0)+cAn("fort",2.5,.2,einzeln))
      +cAn("da",2.5,.01,cSchalter(130,40,640,78,27,knopf,1))+cAn("da",2.6,.3,plan)+cAn("pop",4.2,.4,cKnall(866,90,88,58,"HIER!",25))+cTipp(1.5,610,92,3.2)});
  const anordnen=(titel,namen,werte,text,ort,teile,letztes,[fx,fy],danach="")=>({name:titel==="KASTEN"?"Boxen anordnen":"Halter anordnen", dauer:10, text,
    bild:()=>grund(CF.gruen)+cRaster(900,60,300)+cAn("rein",.1,.5,cKarte(30,34,340,466)+cText(60,88,titel,28,{titel:true})+feld(60,134,280,namen[0])+feld(60,250,280,namen[1]))
      +wert(.9,60,134,werte[0])+wert(1.5,60,250,werte[1])+cAn("pop",.3,.4,cAn("druck",2.9,.4,cAn("druck",3.7,.4,cKnopf(52,384,294,76,"TEIL HINZUFÜGEN",20))))
      +cAn("pop",.3,.5,ort)+danach+teile.map((k,i)=>cAn("da",[3.1,3.9,4.5,4.8,5.1][i],.15,k)).join("")+cTipp(2,250,426,4.1)
      +cVon(5.4,1.5,240,190,0,0,cAn("da",5.4,.1,letztes)+cVon(7.1,.7,0,0,320,420,cHand(fx,fy,"zeigen",{s:.85,dreh:-32})))+cAn("pop",7.3,.4,cKnall(820,84,124,62,"PASST!",32))});
  const reihe=[520,664,808], halterAn=x=>cGruppe(x,300,.98,cHalterTeil());

  /* ---------- Boxen ---------- */
  const EXTRA={x:690,L:190,B:140,H:84};
  // Seit Prompt 115 zugleich der Film „So geht’s“; die erste Szene stammt aus dem früheren Hauptfilm
  FILME.box={name:"So geht’s", szenen:[
    {name:"Das Problem", dauer:6, text:"Alles durcheinander? Druck dir Boxen, die genau in deine Schublade passen. So geht’s.",
      bild:()=>grund(CF.gelb)+cRaster(860,60,260)
        +cAn("pop",.1,.5,cGruppe(310,262,1.22,cSchubladeRahmen()+cDinge(false),-3))
        +cVon(.7,.7,-60,420,0,0,cVon(1.6,.5,0,0,90,-30,cVon(2.4,.5,0,0,-150,20,cVon(3.3,.5,0,0,110,0,cHand(330,330,"offen",{s:1.05,dreh:8,links:true})))))
        +cVon(2,.6,120,420,0,0,cHand(800,400,"offen",{s:1.1,dreh:10}))+cAn("pop",2.3,.4,cNotiz(632,60,290,116,["So finde ich","doch nie was!"],34))},
    {name:"Platz ausmessen", dauer:6.5, text:"Miss zuerst den Platz aus, in den die Box passen soll. Zum Beispiel ein Fach in deiner Schublade.",
      bild:()=>grund(CF.gelb)+cRaster(90,470,280)
        +cGruppe(100,0,1,cAn("pop",.1,.5,cGruppe(330,262,1.3,cSchubladeRahmen()))
        +cVon(.7,.9,700,90,0,0,`<rect x="80" y="340" width="500" height="60" fill="${CF.weiss}" ${cStrich(6)}/><path d="${Array.from({length:24},(_,i)=>`M${100+i*20} 340v${i%5===4?32:18}`).join("")}" ${cStrich(4)}/>`+cVon(3.4,.7,0,0,420,240,cHand(570,392,"halten",{s:1.05,dreh:-38})))
        +cAn("pop",1.9,.4,`<rect x="350" y="262" width="180" height="60" rx="30" fill="${CF.gruen}" ${cStrich(5)}/>${cText(440,302,"160 mm",32,{mitte:true})}`)+cAn("da",3.9,.3,mass(190,112,190,412,"110 mm",170)))},
    {name:"Maße eintragen", dauer:8.5, text:"Wähle „Neu bauen“ und dann „Box“. Trag Länge, Breite und Höhe ein.",
      bild:()=>grund(CF.grau)+cRaster(720,270,350,.12)
        +cAn("rein",.1,.5,cKarte(50,40,370,450)+cText(84,94,"Maße · Box",27,{titel:true})+feld(84,146,300,"Länge")+feld(84,262,300,"Breite")+feld(84,378,300,"Höhe"))
        +wert(1.2,84,146,"160")+wert(2.8,84,262,"110")+wert(4.4,84,378,"80")+`<g id="cfWachs"></g>`+cAn("pop",6.1,.4,cKnall(800,92,124,64,"GENAU!",32)),
      lauf:(t,svg)=>{ const L=70+150*cfStufe(t,1.3,2.4), B=70+90*cfStufe(t,2.9,4), H=20+95*cfStufe(t,4.5,5.6); cfSetz(svg,"cfWachs",t<.6?"":cBox({x:690,y:360,L,B,H,w:9})); }},
    {name:"Zusätze", dauer:8.5, text:"Tippe unter „Zusätze“ an, was du noch brauchst: Stapelrand, Deckel oder Beschriftung.",
      bild:()=>{ const E=EXTRA, box=y=>cBox({x:E.x,y,L:E.L,B:E.B,H:E.H,w:9}); return grund(CF.gruen)+cRaster(90,70,260)
        +cAn("rein",.1,.5,cKarte(50,90,400,350)+cText(84,146,"Zusätze",27,{titel:true})+pille(84,176,240,"Stapelrand")+pille(84,256,240,"Deckel")+pille(84,336,240,"Beschriftung"))
        +cAn("da",1.6,.1,pille(84,176,240,"✓ Stapelrand",true))+cAn("da",3.9,.1,pille(84,256,240,"✓ Deckel",true))
        +cAn("pop",.4,.5,box(430))+cVon(1.8,.7,0,-520,0,0,cAn("da",1.7,.1,box(430-E.H)))
        +cVon(4.1,.7,0,-520,0,0,cAn("da",4,.1,quader({x:E.x,y:430-2*E.H,L:E.L+8,B:E.B+8,H:16})))
        +cAn("pop",5.2,.4,cKnall(840,88,104,60,"ZACK!",30))+cVon(3,.7,0,0,0,80,cTipp(.7,300,212,4.6)); }},
    umschalten("IM KASTEN","Viele Boxen planen? Tippe über der Vorschau auf „Im Kasten“. Mit „Einzelteil“ kommst du zurück.",cBox({x:480,y:390,L:230,B:160,H:110,w:10}),
      cGruppe(480,312,.98,cSchubladeRahmen()+cPlatz(-190,5,150,110))),
    anordnen("KASTEN",["Länge","Breite"],["400","250"],"Trag die Innenmaße deiner Schublade ein. „Teil hinzufügen“ legt eine Box hinein, mit dem Finger schiebst du sie zurecht.",
      cGruppe(664,262,1.2,cSchubladeRahmen()),C_KASTEN.slice(0,5).map(k=>cGruppe(664,262,1.2,cKaestchen(k))),cGruppe(664,262,1.2,cKaestchen(C_KASTEN[5])),[780,360]),
    cfDruckSzene("box")
  ]};

  /* ---------- Wandhalter ---------- */
  const hx=690, hy=330, hs=1.75;
  FILME.halter={name:"Halter", szenen:[
    {name:"Gegenstand messen", dauer:7, text:"Die Fernbedienung braucht einen festen Platz? Miss sie aus: Breite, Tiefe und Höhe.",
      bild:()=>grund(CF.gelb)+cRaster(860,60,260)
        +cAn("pop",.1,.5,cGruppe(300,330,2.5,cFernbedienung()))
        +cAn("da",1.5,.3,mass(225,462,375,462,"45 mm",134,42))+cAn("da",2.4,.3,mass(486,52,486,424,"170 mm",160))
        +cAn("pop",3.6,.4,cNotiz(596,46,320,116,["Und du gehst nie","wieder verloren!"],32))+cAn("huepf",3.8,.5,cVon(2.9,.7,120,420,0,0,cHand(740,214,"zeigen",{s:1.15,dreh:-12})),"animation-iteration-count:3")},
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
        +karte(352,"Türhaken",cGruppe(480,220,1,`<rect x="-22" y="-84" width="44" height="236" fill="${CF.gelb}" ${cStrich(6)}/><path d="M-48 10V-112H60V130H30V-92H-30V10Z" fill="${CF.gruen}" ${cStrich(6)}/>`),.5)
        +karte(658,"SKÅDIS",cGruppe(786,220,1,`<rect x="-98" y="-126" width="196" height="262" rx="12" fill="${CF.weiss}" ${cStrich(5)}/>`+[-60,0,60].map(x=>[-88,-18,52].map(y=>`<rect x="${x-7}" y="${y}" width="14" height="42" rx="7" fill="${CF.schwarz}"/>`).join("")).join("")+`<path d="M-76 2H76V84H-76Z" fill="${CF.gruen}" ${cStrich(6)}/><path d="M-60 2V-18M60 2V-18" ${cStrich(16)}/><path d="M-60 2V-18M60 2V-18" stroke="${CF.gruen}" stroke-width="7"/>`),.8)
        +an(46,1.8,3.6)+an(352,3.7,5.5)+an(658,5.6,20); }},
    umschalten("AN DER WAND","Mehrere Halter planen? Tippe über der Vorschau auf „An der Wand“. Mit „Einzelteil“ kommst du zurück.",cGruppe(480,300,1.6,cHalterTeil()),
      cMauer(160,174,640,300)+cPlatz(200,220,120,150)),
    anordnen("WAND",["Breite","Höhe"],["1000","600"],"Trag ein, wie groß deine Wand ist. „Teil hinzufügen“ hängt einen Halter auf, mit dem Finger schiebst du ihn zurecht.",
      cMauer(404,34,520,466),reihe.slice(0,2).map(halterAn),halterAn(reihe[2]),[830,340],cAn("da",6.6,.2,`<path d="M424 386H904" stroke="${CF.gelb}" stroke-width="6" stroke-dasharray="16 12"/>`)),
    cfDruckSzene("halter"),
    {name:"Aufhängen", dauer:6.5, text:"Jetzt nur noch aufhängen. Schon hat die Fernbedienung ihren festen Platz.",
      bild:()=>grund(CF.papier)+wand()+cVon(1.2,1,260,-420,0,0,cVon(2.6,.7,0,0,640,0,cHand(392,150,"griff",{s:1.1,dreh:-6,teil:"hinten"}))+cGruppe(320,300,2,cFernbedienung())+cVon(2.6,.7,0,0,640,0,cHand(392,150,"griff",{s:1.1,dreh:-6,teil:"vorn"})))+cAn("pop",.2,.5,cGruppe(320,300,2,cHalterTeil()))
        +cAn("pop",3.4,.4,cKnall(720,118,180,78,"HÄNGT!",40))+cDaumen(3.7,740,390)}
  ]};

  /* ---------- Adapter ---------- */
  FILME.adapter={name:"Adapter", szenen:[
    {name:"Passt nicht zusammen", dauer:6, text:"Staubsauger und Düse passen nicht zusammen? Ein Adapter verbindet sie.",
      bild:()=>grund(CF.gelb)+cRaster(90,80,280)
        +cVon(.3,.9,-560,60,0,0,cGruppe(556,260,1.9,cRohrL())+cHand(270,296,"halten",{s:1.1,dreh:20,links:true}))+cVon(.3,.9,560,60,0,0,cGruppe(380,260,1.9,cRohrR())+cHand(660,290,"halten",{s:1.1,dreh:-20}))
        +cAn("pop",1.3,.35,cKnall(480,96,140,70,"HMPF!",36,CF.weiss))},
    {name:"Anschlüsse messen", dauer:8, text:"Miss beide Anschlüsse mit dem Messschieber. Wenn du Scans davon hast, kannst du auch die nehmen.",
      bild:()=>grund(CF.papier)+cRaster(480,540,380)
        +cAn("rein",.1,.5,cGruppe(440,200,1.7,cRohrL()))+cAn("rein",.3,.5,cGruppe(540,200,1.7,cRohrR()))
        +cVon(1,.8,60,420,0,0,cGruppe(344,200,1,schieber(155))+cHand(370,392,"halten",{s:.8,dreh:-10}))+cAn("pop",2,.4,`<rect x="116" y="356" width="184" height="78" rx="39" fill="${CF.gruen}" ${cStrich(6)}/>${cText(208,408,"Ø 35",38,{mitte:true})}`)
        +cVon(3,.8,60,420,0,0,cGruppe(734,200,1,schieber(94))+cHand(760,362,"halten",{s:.8,dreh:-10}))+cAn("pop",4,.4,`<rect x="506" y="356" width="184" height="78" rx="39" fill="${CF.gruen}" ${cStrich(6)}/>${cText(598,408,"Ø 32",38,{mitte:true})}`)},
    {name:"Maße eintragen", dauer:9, text:"Wähle „Neu bauen“ und dann „Adapter“. Trag beide Maße ein und sag, ob er außen drüber oder innen hinein steckt.",
      bild:()=>grund(CF.grau)+cRaster(760,270,300,.12)
        +cAn("rein",.1,.5,cKarte(40,34,470,220)+cText(70,84,"Querschnitt A",26,{titel:true})+feld(70,116,200,""))
        +cAn("rein",.3,.5,cKarte(40,284,470,220)+cText(70,334,"Querschnitt B",26,{titel:true})+feld(70,366,200,""))
        +cAn("da",.7,.3,cText(290,172,"Durchmesser",28)+cText(290,422,"Durchmesser",28))
        +wert(1.2,70,116,"35")+wert(2.4,70,366,"32")
        +cAn("pop",3.4,.35,cText(70,232,"✓ Außen drüber",28))+cAn("pop",4.2,.35,cText(70,482,"✓ Außen drüber",28))
        +cAn("pop",5,.5,cGruppe(740,290,1.75,cAdapter(),-90))+cAn("pop",6.4,.4,cKnall(840,84,104,60,"ZACK!",30))},
    cfDruckSzene("adapter"),
    {name:"Zusammenstecken", dauer:7, text:"Jetzt zusammenstecken. Ist es zu eng oder zu locker, änderst du das Spiel und druckst neu.",
      bild:()=>grund(CF.gruen)+cStrahlen(480,280,900,"#b6e056",18)
        +cVon(.9,1,-560,40,0,0,cGruppe(480,280,1.9,cRohrL()))+cVon(1.9,1,560,40,0,0,cGruppe(480,280,1.9,cRohrR()))+cAn("pop",.2,.5,cGruppe(480,280,1.9,cAdapter()))
        +cVon(.9,1,-560,40,0,0,cHand(214,316,"halten",{s:1.1,dreh:20,links:true}))+cVon(1.9,1,560,40,0,0,cHand(744,310,"halten",{s:1.1,dreh:-20}))+cAn("pop",3,.4,cKnall(480,94,160,76,"PASST!",40))}
  ]};

  /* ---------- STL ändern ---------- */
  const HELL=[CF.weiss,CF.grau,CF.grau2];
  // Kasten mit zwei runden Löchern vorn; die Löcher bleiben beim Strecken rund
  const lochkasten=(x,y,L,farben,B=120,inhalt="")=>{ const H=86; return cBox({x,y,L,B,H,w:9,farben,inhalt})+[34,L-34].map(a=>`<g transform="matrix(.866 .5 0 -1 ${(x+(a-L/2-B/2)*.866).toFixed(1)} ${(y+(a-L/2+B/2)*.5-H/2).toFixed(1)})"><circle r="15" fill="${CF.schwarz}"/></g>`).join(""); };
  FILME.stl={name:"Modell ändern", szenen:[
    {name:"Fast passend", dauer:6.5, text:"Du hast ein fertiges Modell aus dem Internet, aber es ist zu kurz?",
      bild:()=>grund(CF.gelb)+cRaster(90,80,280)+cAn("pop",.1,.5,lochkasten(310,400,190,HELL))
        +cVon(.9,.9,620,-60,0,0,cGruppe(330,262,1.5,cWerkzeug(CF.gruen),30)+cHand(482,346,"halten",{s:1.05,dreh:-58}))+cAn("pop",1.9,.4,cKnall(650,110,180,78,"ZU KURZ!",34,CF.weiss))},
    {name:"Datei laden", dauer:7.5, text:"Wähle „Modell ändern“ und lade deine STL-Datei. Sie bleibt in deinem Browser und wird nicht hochgeladen.",
      bild:()=>grund(CF.papier)+cRaster(880,480,300)
        +cAn("rein",.1,.5,cKarte(60,44,560,96,CF.gruen)+cText(94,104,"MODELL ÄNDERN",32,{titel:true}))
        +cAn("pop",1.3,.45,`<rect x="60" y="184" width="560" height="300" rx="20" fill="${CF.weiss}" stroke="${CF.schwarz}" stroke-width="6" stroke-dasharray="22 16"/>`+cAn("fort",3,.2,cText(340,344,"STL hier ablegen",32,{mitte:true})))
        +cVon(2.1,1,420,-60,0,0,cAn("fort",3.9,.25,cAn("da",1.9,.2,cGruppe(340,334,1,datei)+cHand(372,370,"zeigen",{s:.85,dreh:-40}))))
        +cAn("pop",4.1,.5,lochkasten(340,390,170,[CF.gruen,CF.gruen2,CF.gruen3]))+cDaumen(5,790,380)},
    {name:"Strecken", dauer:8.5, text:"Tippe auf „Strecken“ und stell das neue Maß ein. Das Modell wird länger, Bohrungen bleiben rund.",
      bild:()=>grund(CF.grau)+cRaster(700,270,350,.12)
        +cAn("rein",.1,.5,cKarte(50,90,390,340)+cText(84,146,"Strecken",27,{titel:true})+cText(84,226,"Neues Maß",30)+`<rect x="84" y="290" width="320" height="14" rx="7" fill="${CF.schwarz}"/>`+cText(84,382,"Richtung: Länge",28,{fett:false}))
        +`<g id="cfWerte"></g><g id="cfWachs"></g>`+cAn("pop",5.9,.4,cKnall(810,94,124,64,"LÄNGER!",28)),
      lauf:(t,svg)=>{ const u=cfStufe(t,1.8,5), x=120+190*u; cfSetz(svg,"cfWerte",t<.5?"":cText(404,226,Math.round(120+80*u)+" mm",32,{rechts:true})+`<rect x="87" y="293" width="${x-87}" height="8" rx="4" fill="${CF.gruen}"/><circle cx="${x}" cy="297" r="22" fill="${CF.gruen}" ${cStrich(5)}/>`+(t>1?cHand(x,304,"zeigen",{s:.75,dreh:-34}):""));
        cfSetz(svg,"cfWachs",t<.5?"":lochkasten(700,340,170+120*u,[CF.gruen,CF.gruen2,CF.gruen3])); }},
    cfDruckSzene("stl"),
    {name:"Passt", dauer:7, text:"Passt! Je nach Modell gehen auch Stapelrand, Deckel oder größere Bohrungen.",
      bild:()=>grund(CF.gruen)+cStrahlen(330,300,900,"#b6e056",18)
        +cAn("pop",.1,.5,lochkasten(320,340,350,[CF.gruen,CF.gruen2,CF.gruen3],150,cVon(1.2,.9,0,-460,0,0,`<g transform="matrix(.866 .5 -.866 .5 320 306)">${cGruppe(0,0,1.22,cWerkzeug(CF.gelb))}</g>`)))
        +cDaumen(2.8,790,390)+cAn("pop",2.3,.4,cKnall(650,110,160,76,"PASST!",40))}
  ]};

  /* ---------- Foto und Kamera (Prompt 165) ----------
     Ein Weg ohne Messschieber: Gegenstand auf einem Blatt fotografieren, Umriss übernehmen, Halter darum, dann mit der
     Handy-Kamera in echter Größe an der Wand ansehen. Texte wie in foto.js und wandansicht.js; ändern sie sich, hier mitziehen. */
  const ROT="#e5484d", TISCH="#5b5b55";
  // Handy von vorn, Mitte im Ursprung; inhalt wird auf den Bildschirm (b × h) zugeschnitten
  const handy=(b,h,inhalt)=>{ const id="cfh"+(++cNr), r=b*.13;
    return `<rect x="${-b/2-14+8}" y="${-h/2-14+9}" width="${b+28}" height="${h+28}" rx="${r+12}" fill="${CF.schwarz}"/><rect x="${-b/2-14}" y="${-h/2-14}" width="${b+28}" height="${h+28}" rx="${r+12}" fill="${CF.schwarz}" ${cStrich(5)}/>
      <clipPath id="${id}"><rect x="${-b/2}" y="${-h/2}" width="${b}" height="${h}" rx="${r}"/></clipPath><g clip-path="url(#${id})"><rect x="${-b/2}" y="${-h/2}" width="${b}" height="${h}" fill="${CF.weiss}"/>${inhalt}</g>
      <rect x="-22" y="${-h/2-6}" width="44" height="8" rx="4" fill="#333"/>`; };
  // Blatt mit Fernbedienung von oben; (0,0) = Mitte des Blatts, A4 hochkant
  const blatt=(s=1,umriss=0)=>cGruppe(0,0,s,`<rect x="-105" y="-148" width="210" height="297" fill="${CF.weiss}" ${cStrich(4)}/>`+cGruppe(0,10,.9,cFernbedienung())
    +(umriss?cAn("da",umriss,.4,`<rect x="-32" y="-96" width="64" height="150" rx="16" fill="none" stroke="${ROT}" stroke-width="7"/>`):""));
  // Wand mit Bild und Steckdose: die Kamera braucht etwas, woran sie die Wand erkennt
  const wandMitBild=(x,y,b,h)=>cMauer(x,y,b,h)+`<rect x="${x+b*.62}" y="${y+h*.16}" width="${b*.22}" height="${b*.16}" fill="${CF.gelb}" ${cStrich(6)}/><path d="M${x+b*.65} ${y+h*.16+b*.13}L${x+b*.7} ${y+h*.16+b*.07}L${x+b*.74} ${y+h*.16+b*.11}L${x+b*.78} ${y+h*.16+b*.05}L${x+b*.82} ${y+h*.16+b*.13}" fill="none" ${cStrich(5)}/>`
    +`<rect x="${x+b*.12}" y="${y+h*.78}" width="44" height="44" rx="8" fill="${CF.weiss}" ${cStrich(5)}/><circle cx="${x+b*.12+15}" cy="${y+h*.78+22}" r="4" fill="${CF.schwarz}"/><circle cx="${x+b*.12+29}" cy="${y+h*.78+22}" r="4" fill="${CF.schwarz}"/>`;
  FILME.foto={name:"Foto und Kamera", szenen:[
    {name:"Ohne Messschieber", dauer:6, text:"Keinen Messschieber zur Hand? Ein Foto vom Gegenstand reicht.",
      bild:()=>grund(CF.gelb)+cRaster(860,60,260)
        +cAn("pop",.1,.5,cGruppe(300,330,1.9,cFernbedienung(),-8))
        +cAn("pop",1,.4,cNotiz(560,60,340,116,["Wie groß ist","die eigentlich?"],32))
        +cVon(2.2,.8,460,120,0,0,cGruppe(700,360,1,handy(150,250,`<rect x="-75" y="-125" width="150" height="250" fill="${TISCH}"/>`+cGruppe(0,0,.62,`<rect x="-105" y="-148" width="210" height="297" fill="${CF.weiss}" ${cStrich(4)}/>`))+cHand(84,50,"griff",{s:.9,dreh:-4})))
        +cAn("pop",3.4,.4,cKnall(470,470,130,62,"FOTO!",34,CF.weiss))},
    {name:"Aufs Papier legen", dauer:8, text:"Wähle „Gegenstand fotografieren“. Leg ein weißes Blatt auf einen dunkleren Tisch und den Gegenstand ganz darauf.",
      bild:()=>grund(TISCH)+cAn("rein",.1,.5,cKarte(40,40,330,120,CF.gruen)+cText(205,94,"GEGENSTAND",24,{titel:true,mitte:true})+cText(205,128,"FOTOGRAFIEREN",24,{titel:true,mitte:true}))
        +cTipp(.9,300,130,2)
        +cAn("pop",2.2,.45,cGruppe(640,280,1.55,`<rect x="-105" y="-148" width="210" height="297" fill="${CF.weiss}" ${cStrich(4)}/>`))
        +cVon(3.3,1.1,380,-460,0,0,cGruppe(640,295,1.4,cFernbedienung()))+cVon(3.3,1.1,380,-460,0,0,cVon(4.8,.7,0,0,380,-460,cHand(640,330,"halten",{s:1.1,dreh:180})))
        +cAn("pop",5.3,.4,cKnall(250,400,170,70,"GANZ DRAUF!",26,CF.weiss))},
    {name:"Fotografieren", dauer:8.5, text:"Fotografiere gerade von oben, aus etwa einem Meter. Alle vier Ecken des Blatts müssen im Bild sein, ohne Blitz.",
      bild:()=>grund(CF.papier)+cRaster(200,300,260)
        // von der Seite: Handy über dem Blatt, Blick nach unten
        +`<rect x="40" y="440" width="420" height="40" rx="6" fill="${TISCH}" ${cStrich(5)}/><rect x="100" y="430" width="300" height="10" fill="${CF.weiss}" ${cStrich(4)}/><rect x="190" y="410" width="120" height="20" rx="8" fill="${CF.schwarz}"/>`
        +cAn("da",1,.4,`<path d="M250 150L100 430H400Z" fill="${CF.gelb}" fill-opacity=".45" stroke="${CF.schwarz}" stroke-width="4" stroke-dasharray="14 10"/>`)
        +cVon(.2,.8,0,-300,0,0,`<rect x="170" y="128" width="160" height="22" rx="8" fill="${CF.schwarz}"/>`+cHand(170,124,"griff",{s:.75,dreh:-4,links:true}))
        +cText(250,520,"etwa 1 m",28,{mitte:true})
        // Bildschirm: Blatt mit vier Ecken
        +cAn("rein",.3,.5,cGruppe(720,270,1,handy(260,440,`<rect x="-130" y="-220" width="260" height="440" fill="${TISCH}"/>`+blatt(.95)
          +[[-100,-141],[100,-141],[100,141],[-100,141]].map(([x,y],i)=>cAn("pop",2.2+i*.45,.35,`<circle cx="${x}" cy="${y}" r="15" fill="${CF.gelb}" ${cStrich(4)}/>`)).join("")
          +`<circle cx="0" cy="186" r="24" fill="${CF.weiss}" ${cStrich(5)}/>`+cAn("da",5.2,.05,cAn("fort",5.35,.5,`<rect x="-130" y="-220" width="260" height="440" fill="${CF.weiss}"/>`)))))
        +cTipp(4.4,720,456,6.2)+cAn("pop",5.4,.4,cKnall(470,90,140,66,"KLICK!",34))},
    {name:"Umriss prüfen", dauer:9.5, text:"Die App findet den Umriss. Prüf die rote Linie, wähl „Halterung“, trag ein, wie hoch der Gegenstand ist, und tipp auf „Übernehmen“.",
      bild:()=>grund(CF.grau)+cRaster(760,270,300,.12)
        +cAn("rein",.1,.5,cKarte(40,40,330,460,TISCH)+cGruppe(205,270,1.32,blatt(1,1.2)))
        +cAn("pop",1.6,.4,`<rect x="60" y="56" width="290" height="50" rx="12" fill="${CF.weiss}" ${cStrich(4)}/>`+cText(205,90,"Erkannt: 45 × 170 mm",24,{mitte:true}))
        +cAn("rein",.3,.5,cKarte(410,40,510,460)+cText(440,94,"Was soll daraus werden?",26)
          +`<rect x="440" y="116" width="450" height="60" rx="30" fill="${CF.weiss}" ${cStrich(5)}/><path d="M590 116V176M740 116V176" ${cStrich(4)}/>`
          +cText(515,155,"Halterung",24,{mitte:true})+cText(665,155,"Box",24,{mitte:true})+cText(815,155,"Schublade",24,{mitte:true})+feld(440,214,240,"Tiefe"))
        +cAn("da",2.6,.2,`<path d="M470 116H590V176H470A30 30 0 0 1 470 116Z" fill="${CF.gruen}" ${cStrich(5)}/>`+cText(515,155,"Halterung",24,{mitte:true}))+cTipp(2.2,560,150,3.3)
        +wert(4,440,214,"20")
        +cAn("pop",4.8,.45,cAn("druck",6,.4,cKnopf(440,364,330,76,"ÜBERNEHMEN",26)))+cTipp(5.4,640,402,6.8)
        +cAn("pop",7,.4,cKnall(800,330,100,62,"OK!",34))},
    {name:"Halter darum", dauer:7, text:"Daraus wird ein Halter, der genau um die Fernbedienung passt. Befestigung und Maße änderst du wie gewohnt.",
      bild:()=>grund(CF.gruen)+cStrahlen(660,290,900,"#b6e056",18)
        +cAn("rein",.1,.5,cKarte(40,110,400,300)+cText(70,168,"Dein Bauplan",26,{titel:true})
          +cAn("da",.8,.3,cText(70,232,"Gegenstand vom Foto",26))+cAn("da",1.4,.3,cText(70,284,"45 × 170 × 20 mm",24,{fett:false}))
          +cAn("da",2,.3,cText(70,356,"Halter um den Gegenstand",26)))
        +cAn("pop",2.6,.5,cGruppe(670,300,1.8,cHalter()))+cAn("pop",4,.4,cKnall(820,96,124,64,"GENAU!",31))},
    {name:"Mit der Kamera ansehen", dauer:10, text:"Tipp auf „Mit der Kamera ansehen“ und richte das Handy auf deine Wand, etwa einen Meter entfernt. Der Halter erscheint in echter Größe.",
      bild:()=>grund(CF.papier)+wandMitBild(0,0,960,540)
        +cAn("pop",.2,.45,cAn("druck",1.3,.4,cKnopf(36,36,520,76,"MIT DER KAMERA ANSEHEN",22)))+cTipp(.8,300,76,2)
        +cVon(2.2,.9,0,560,0,0,cAn("huepf",3.3,1.4,cGruppe(560,300,1,handy(230,380,
          `<g transform="translate(-560 -300)">${wandMitBild(0,0,960,540)}</g><rect x="-115" y="-190" width="230" height="380" fill="${CF.gelb}" fill-opacity=".12"/>`
          +cAn("pop",4.8,.5,cGruppe(-10,20,.9,cHalterTeil())))+cHand(124,70,"griff",{s:1,dreh:-4})),"animation-iteration-count:2"))
        +cAn("pop",6.2,.4,cKnall(250,330,190,74,"ECHTE GRÖSSE!",24,CF.gelb))+cAn("pop",7.2,.4,cNotiz(40,420,330,80,["Langsam bewegen"],28))},
    cfDruckSzene("halter")
  ]};
}
