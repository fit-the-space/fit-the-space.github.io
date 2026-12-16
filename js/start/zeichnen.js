/* ---------- Comic-Zeichnungen für Startbild und Film (Prompt 41) ----------
   Alles ist selbst gezeichnetes SVG: keine Bilddateien, überall scharf. Die Bilder haben feste Farben (Papier, Schwarz,
   Limettengrün, Koralle) wie gedruckte Comics; nur der Rahmen darum folgt hell und dunkel.
   Jede Funktion liefert SVG-Text. Maße in Einheiten des jeweiligen viewBox. */
const CF={papier:"#efefea",schwarz:"#111111",gruen:"#a4d63a",gruen2:"#86b428",gruen3:"#6d9420",gelb:"#ffcf33",grau:"#d3d3ca",grau2:"#a9a9a0",weiss:"#ffffff"};
const cStrich=(b=5)=>`stroke="${CF.schwarz}" stroke-width="${b}" stroke-linejoin="round" stroke-linecap="round"`;
const cGruppe=(x,y,s,inhalt,dreh=0)=>`<g transform="translate(${x} ${y}) rotate(${dreh}) scale(${s})">${inhalt}</g>`;
/* Bewegung: CSS-Animation, die immer angehalten ist. Der Film stellt ihre Zeit selbst (film.js) – so klappen Pause und
   Springen. ab und dauer in Sekunden ab Beginn der Szene. Im Startbild laufen dieselben Bewegungen nicht. */
const cAn=(art,ab,dauer,inhalt,stil="")=>`<g class="cf-an" style="animation:cf-${art} ${dauer}s ${ab}s both paused;${stil}">${inhalt}</g>`;
const cVon=(ab,dauer,x0,y0,x1,y1,inhalt)=>cAn("weg",ab,dauer,inhalt,`--x0:${x0}px;--y0:${y0}px;--x1:${x1}px;--y1:${y1}px`);

function cText(x,y,t,gr=30,opt={}){ return `<text x="${x}" y="${y}" font-size="${gr}" font-family="${opt.titel?"Unbounded,Arial Black,sans-serif":"Space Grotesk,Arial,sans-serif"}" font-weight="${opt.titel?800:opt.fett===false?500:700}" fill="${opt.farbe||CF.schwarz}" text-anchor="${opt.mitte?"middle":opt.rechts?"end":"start"}">${t}</text>`; }
// Raster aus Punkten wie im Druck; das Muster steht einmal in index.html (#cfPunkte)
const cRaster=(x,y,r,deck=.16)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="url(#cfPunkte)" opacity="${deck}"/>`;
// Strahlen hinter einer wichtigen Stelle
function cStrahlen(x,y,r,farbe,n=14){ let d=""; for(let i=0;i<n;i++){ const a=i/n*Math.PI*2, b=a+Math.PI/n; d+=`M${x} ${y}L${(x+r*Math.cos(a)).toFixed(1)} ${(y+r*Math.sin(a)).toFixed(1)}L${(x+r*Math.cos(b)).toFixed(1)} ${(y+r*Math.sin(b)).toFixed(1)}Z`; } return `<path d="${d}" fill="${farbe}"/>`; }
// Zackiger Stern mit Ausruf
function cKnall(x,y,rx,ry,t,gr,farbe=CF.gelb,dreh=-6){ let p=[]; const n=14; for(let i=0;i<n*2;i++){ const a=i/(n*2)*Math.PI*2, f=i%2?.78:1; p.push(`${(rx*f*Math.cos(a)).toFixed(1)},${(ry*f*Math.sin(a)).toFixed(1)}`); }
  return cGruppe(x,y,1,`<polygon points="${p.join(" ")}" fill="${CF.schwarz}" transform="translate(6 7)"/><polygon points="${p.join(" ")}" fill="${farbe}" ${cStrich(5)}/>${cText(0,gr*.36,t,gr,{titel:true,mitte:true})}`,dreh); }
// Sprechblase; (sx,sy) = Spitze, kommt unten, oben oder (wenn sy neben der Blase liegt) rechts heraus
function cBlase(x,y,b,h,zeilen,sx,sy,gr=28,farbe=CF.weiss){
  const unten=sy>y+h, rechts=!unten&&sy>=y, yk=unten?y+h:y, m=Math.max(x+40,Math.min(x+b-40,sx)), r=22;
  const spitze=`L${unten?m+18:m-18} ${yk}L${sx} ${sy}L${unten?m-18:m+18} ${yk}`;
  const d=rechts?`M${x+r} ${y}H${x+b-r}Q${x+b} ${y} ${x+b} ${y+r}V${sy-16}L${sx} ${sy}L${x+b} ${sy+16}V${y+h-r}Q${x+b} ${y+h} ${x+b-r} ${y+h}H${x+r}Q${x} ${y+h} ${x} ${y+h-r}V${y+r}Q${x} ${y} ${x+r} ${y}Z`:unten?`M${x+r} ${y}H${x+b-r}Q${x+b} ${y} ${x+b} ${y+r}V${y+h-r}Q${x+b} ${y+h} ${x+b-r} ${y+h}${spitze}H${x+r}Q${x} ${y+h} ${x} ${y+h-r}V${y+r}Q${x} ${y} ${x+r} ${y}Z`
    :`M${x+r} ${y}${spitze}H${x+b-r}Q${x+b} ${y} ${x+b} ${y+r}V${y+h-r}Q${x+b} ${y+h} ${x+b-r} ${y+h}H${x+r}Q${x} ${y+h} ${x} ${y+h-r}V${y+r}Q${x} ${y} ${x+r} ${y}Z`;
  const y0=y+h/2-(zeilen.length-1)*gr*.62+gr*.34;
  return `<path d="${d}" fill="${farbe}" ${cStrich(5)}/>`+zeilen.map((z,i)=>cText(x+b/2,y0+i*gr*1.24,z,gr,{mitte:true})).join("");
}
// Kasten für Gedanken (die Person ist nicht im Bild, nur ihre Hände)
const cNotiz=(x,y,b,h,zeilen,gr=30,dreh=-2)=>cGruppe(x+b/2,y+h/2,1,`<rect x="${-b/2+6}" y="${-h/2+7}" width="${b}" height="${h}" fill="${CF.schwarz}"/><rect x="${-b/2}" y="${-h/2}" width="${b}" height="${h}" fill="${CF.weiss}" ${cStrich(5)}/>`+zeilen.map((z,i)=>cText(0,(i-(zeilen.length-1)/2)*gr*1.24+gr*.34,z,gr,{mitte:true})).join(""),dreh);
/* Hände (Prompt 43): Statt einer Figur spielen zwei große Hände mit. Der Arm ist so lang, dass er immer aus dem Bild läuft.
   haltung: offen | halten (Finger geschlossen, liegt auf etwas) | zeigen | daumen | griff (Faust um etwas).
   (x,y) = Stelle, die die Hand berührt, bei „zeigen“ die Fingerspitze. Der Arm kommt von unten, bei daumen und griff von rechts;
   dreh kippt ihn, links:true spiegelt (linke Hand). teil: nur „hinten“ oder „vorn“, damit etwas in der Faust stecken kann. */
const C_HAUT="#f0b48c";
const cAermel=(x,y,w)=>cGruppe(x,y,1,`<path d="M${-w-5} 20L${-w-30} 720H${w+30}L${w+5} 20Z" fill="${CF.weiss}" ${cStrich(6)}/>${Array.from({length:14},(_,i)=>{ const q=62+i*46, h=w+5+q*.035; return `<path d="M${-h} ${q}Q0 ${q+9} ${h} ${q}" fill="none" stroke="${CF.schwarz}" stroke-width="15"/>`; }).join("")}<rect x="${-w-9}" y="-4" width="${2*w+18}" height="28" rx="9" fill="${CF.gruen}" ${cStrich(6)}/>`);
const C_HAND={
  offen:{arm:[0,66,42], hinten:`<path d="M-34 78Q-44 30 -46 4Q-74 -16 -84 -40Q-84 -58 -66 -54L-40 -30L-44 -96Q-42 -112 -28 -110Q-17 -108 -16 -96L-12 -50L-8 -112Q-5 -126 8 -124Q20 -121 18 -108L14 -50L28 -98Q34 -110 46 -105Q56 -99 52 -88L38 -38L54 -64Q62 -74 72 -67Q80 -60 74 -48Q58 -10 50 14Q44 40 42 78Z" fill="${C_HAUT}" ${cStrich(6)}/><path d="M-12 -50V-36M14 -50L12 -36M38 -38L33 -28" ${cStrich(5)}/>`},
  halten:{arm:[2,104,32], hinten:`<path d="M-42 36V-50Q-42 -62 -31 -62Q-21 -62 -21 -52V-64Q-21 -76 -10 -76Q0 -76 0 -66V-62Q0 -72 11 -72Q21 -72 21 -62V-46Q21 -56 32 -56Q42 -56 42 -44V60Q42 90 34 114H-28Q-34 96 -46 84L-74 52Q-88 34 -76 25Q-64 18 -42 36Z" fill="${C_HAUT}" ${cStrich(6)}/><path d="M-21 -52V8M0 -64V12M21 -48V8" fill="none" ${cStrich(5)}/><path d="M-42 36V48" ${cStrich(5)}/>`},
  zeigen:{arm:[20,160,32], hinten:`<path d="M-14 92V14Q-14 0 0 0Q14 0 14 14V66Q16 54 26 54Q37 54 38 68Q42 58 51 60Q61 62 61 76Q66 70 73 75Q80 80 79 92V118Q78 146 54 170H-14Q-30 146 -44 116Q-52 98 -40 92Q-28 88 -14 104Z" fill="${C_HAUT}" ${cStrich(6)}/><path d="M14 66V98M38 70V100M61 78V102M-14 92V106" ${cStrich(5)}/><path d="M-6 10Q0 5 6 10V20H-6Z" fill="${CF.weiss}" opacity=".6"/>`},
  daumen:{arm:[62,14,36,-90], hinten:`<path d="M-32 -20C-32 -44 -36 -62 -36 -86C-36 -105 -29 -115 -18 -115C-6 -115 0 -105 0 -90C0 -75 1 -64 9 -55C21 -42 46 -37 72 -32V60Q24 78 -10 74H-40Z" fill="${C_HAUT}" ${cStrich(6)}/>`, vorn:1},
  griff:{arm:[62,14,36,-90], hinten:`<path d="M-30 -36Q10 -60 72 -32V60Q24 78 -10 74H-30Z" fill="${C_HAUT}" ${cStrich(6)}/>`, vorn:1}
};
const cHand=(x,y,haltung,{s=1,dreh=0,links=false,teil=""}={})=>{ const H=C_HAND[haltung], [ax,ay,aw,ad=0]=H.arm;
  const hinten=H.hinten+cGruppe(ax,ay,1,cAermel(0,0,aw),ad), vorn=H.vorn?[-34,-7,20,47].map((q,i)=>`<rect x="${[-58,-64,-62,-54][i]}" y="${q}" width="${[70,74,72,62][i]}" height="27" rx="13.5" fill="${C_HAUT}" ${cStrich(6)}/>`).join(""):"";
  return `<g transform="translate(${x} ${y}) rotate(${dreh}) scale(${links?-s:s} ${s})">${teil==="vorn"?"":hinten}${teil==="hinten"?"":vorn}</g>`; };
// Finger kommt ins Bild, tippt auf (x,y) und geht bei „bis“ wieder
const cTipp=(ab,x,y,bis=0,von=[300,520])=>cVon(ab,.8,von[0],von[1],0,0,bis?cVon(bis,.7,0,0,300,520,cHand(x,y,"zeigen",{s:.85,dreh:-32})):cHand(x,y,"zeigen",{s:.85,dreh:-32}));
// Daumen hoch von rechts
const cDaumen=(ab,x=780,y=370,s=1.25)=>cVon(ab,.6,480,60,0,0,cHand(x,y,"daumen",{s,dreh:8}));
/* Offene Box schräg von oben. (x,y) = Mitte des Bodens, L nach rechts unten, B nach links unten, H nach oben (gleiche Einheit),
   w = Wand. inhalt wird in die Box gezeichnet und vorn vom Rand verdeckt. */
let cNr=0;
function cBox({x,y,L,B,H,w=8,s=1,inhalt="",farben=[CF.gruen,CF.gruen2,CF.gruen3]}){
  const P=(a,b,c)=>[x+((a-L/2)-(b-B/2))*.866*s, y+((a-L/2)+(b-B/2))*.5*s-c*s], T=(...p)=>p.map(q=>q.map(v=>v.toFixed(1)).join(",")).join(" ");
  const id="cfb"+(++cNr), li=L-w, bi=B-w, ir=[P(w,w,H),P(li,w,H),P(li,bi,H),P(w,bi,H)];
  return `<clipPath id="${id}"><polygon points="${T(...ir)}"/></clipPath><clipPath id="${id}o"><polygon points="${T(ir[3],ir[2],ir[1],[ir[1][0],ir[1][1]-400],[ir[3][0],ir[3][1]-400])}"/></clipPath>
    <polygon points="${T(P(0,0,H),P(L,0,H),P(L,0,0),P(L,B,0),P(0,B,0),P(0,B,H))}" fill="${farben[0]}" ${cStrich(6)}/>
    <polygon points="${T(P(0,B,H),P(L,B,H),P(L,B,0),P(0,B,0))}" fill="${farben[1]}" ${cStrich(4)}/><polygon points="${T(P(L,0,H),P(L,B,H),P(L,B,0),P(L,0,0))}" fill="${farben[2]}" ${cStrich(4)}/>
    <polygon points="${T(P(0,0,H),P(L,0,H),P(L,B,H),P(0,B,H))}" fill="#c6ec72" ${cStrich(4)}/>
    <g clip-path="url(#${id})"><polygon points="${T(...ir)}" fill="${farben[0]}"/><polygon points="${T(P(w,w,H),P(li,w,H),P(li,w,w),P(w,w,w))}" fill="${farben[1]}" ${cStrich(3)}/><polygon points="${T(P(w,w,H),P(w,bi,H),P(w,bi,w),P(w,w,w))}" fill="${farben[2]}" ${cStrich(3)}/></g>
    ${inhalt?`<g clip-path="url(#${id}o)">${inhalt}</g>`:""}<polygon points="${T(...ir)}" fill="none" ${cStrich(4)}/>`;
}
// 3D-Drucker von vorn, Ursprung = Mitte unten, 260 breit, 270 hoch; druck = was auf dem Bett liegt
const cDrucker=(druck="",duese="",bett=-76)=>`<rect x="-130" y="-270" width="260" height="270" rx="18" fill="${CF.schwarz}" transform="translate(8 8)"/><rect x="-130" y="-270" width="260" height="270" rx="18" fill="${CF.grau}" ${cStrich(6)}/>
  <rect x="-102" y="-240" width="204" height="184" rx="8" fill="${CF.papier}" ${cStrich(5)}/><path d="M-102 -206H102" ${cStrich(7)}/>${druck}<rect x="-84" y="${bett}" width="168" height="10" rx="3" fill="${CF.schwarz}"/>
  ${duese||cDuese()}<rect x="-100" y="-40" width="76" height="24" rx="5" fill="${CF.gruen}" ${cStrich(4)}/><circle cx="86" cy="-28" r="13" fill="${CF.gelb}" ${cStrich(4)}/>`;
const cDuese=()=>`<path d="M-22 -222H22V-186L8 -172H-8L-22 -186Z" fill="${CF.gelb}" ${cStrich(5)}/>`;
// Dinge aus der Schublade (Ursprung = Mitte, etwa 80 groß)
const C_DINGE={
  schluessel:`<path d="M-4 0H40V14M28 0V11" fill="none" ${cStrich(17)}/><circle cx="-18" cy="0" r="18" fill="none" ${cStrich(18)}/><path d="M-4 0H40V14M28 0V11" fill="none" stroke="${CF.grau2}" stroke-width="8" stroke-linecap="round"/><circle cx="-18" cy="0" r="18" fill="none" stroke="${CF.grau2}" stroke-width="9"/>`,
  batterie:`<rect x="30" y="-8" width="10" height="16" fill="${CF.grau2}" ${cStrich(4)}/><rect x="-36" y="-16" width="66" height="32" rx="4" fill="${CF.schwarz}" ${cStrich(4)}/><rect x="-36" y="-16" width="24" height="32" rx="4" fill="${CF.gelb}" ${cStrich(4)}/>`,
  stift:`<path d="M-46 -9H26L46 0L26 9H-46Z" fill="${CF.gelb}" ${cStrich(5)}/><path d="M26 -9L46 0L26 9Z" fill="${CF.weiss}" ${cStrich(4)}/><path d="M-30 -9V9" ${cStrich(4)}/>`,
  schraube:`<path d="M-30 -15V15H-18V-15Z" fill="${CF.grau2}" ${cStrich(5)}/><path d="M-18 -8H30L40 0L30 8H-18Z" fill="${CF.grau}" ${cStrich(5)}/><path d="M-6 -8L0 8M8 -8L14 8M22 -8L28 8" ${cStrich(4)}/>`,
  mutter:`<path d="M-26 0L-13 -23H13L26 0L13 23H-13Z" fill="${CF.grau2}" ${cStrich(5)}/><circle r="11" fill="${CF.papier}" ${cStrich(5)}/>`,
  muenze:`<circle r="24" fill="#f3c64b" ${cStrich(5)}/><circle r="14" fill="none" ${cStrich(3)}/>`
};
// Schraubenschlüssel von oben (Ursprung = Mitte, 230 lang); als Gegenstand (Farbe) und als Mulde (dunkel)
const C_SCHLUESSEL="M-114 -32L-82 -42Q-54 -40 -42 -15H48Q60 -42 88 -38Q116 -30 116 0Q116 30 88 38Q60 42 48 15H-42Q-54 40 -82 42L-114 32L-106 14H-76V-14H-106Z";
const cWerkzeug=(farbe,strich=5)=>`<path d="${C_SCHLUESSEL}" fill="${farbe}" ${cStrich(strich)}/>`+(strich>3?`<circle cx="88" r="17" fill="${CF.papier}" ${cStrich(5)}/><path d="M-30 0H36" ${cStrich(4)}/>`:"");
// Schublade von oben, 400 × 250, Ursprung = Mitte; ordnung = Dinge in Kästchen statt durcheinander
const C_KASTEN=[[-190,-115,150,110],[-34,-115,224,52],[-34,-57,108,52],[80,-57,110,52],[-190,1,96,114],[-88,1,278,114]];
const cSchubladeRahmen=()=>`<rect x="-214" y="-139" width="428" height="300" rx="14" fill="${CF.schwarz}" transform="translate(8 8)"/><rect x="-214" y="-139" width="428" height="300" rx="14" fill="${CF.grau2}" ${cStrich(6)}/><rect x="-198" y="-123" width="396" height="246" rx="6" fill="${CF.papier}" ${cStrich(5)}/><rect x="-50" y="134" width="100" height="16" rx="8" fill="${CF.schwarz}"/>`;
const cKaestchen=([x,y,b,h])=>`<rect x="${x}" y="${y}" width="${b}" height="${h}" rx="8" fill="${CF.gruen}" ${cStrich(5)}/><rect x="${x+9}" y="${y+9}" width="${b-18}" height="${h-18}" rx="4" fill="${CF.gruen3}" ${cStrich(3)}/>`;
// [Ding, x, y, Drehung durcheinander, x, y, Drehung geordnet]
const C_LAGE=[["schluessel",-120,-70,35,-115,-60,0],["stift",-10,-40,-50,70,-89,0],["batterie",110,-70,70,20,-31,0],["schraube",60,50,-25,135,-31,0],["muenze",-60,60,0,-142,32,0],["mutter",130,40,20,-142,84,0],["stift",-130,30,15,10,32,0],["batterie",20,85,-12,-20,84,0],["schluessel",40,-5,120,112,58,0]];
const cDinge=geordnet=>C_LAGE.map(([d,x,y,r,x2,y2,r2])=>geordnet?cGruppe(x2,y2,.86,C_DINGE[d],r2):cGruppe(x,y,1,C_DINGE[d],r)).join("");
// Adapter von vorn: dickes Rohr links, dünnes rechts, Ursprung = Mitte
const cRohrL=()=>`<rect x="-190" y="-44" width="130" height="88" fill="${CF.grau2}" ${cStrich(6)}/><path d="M-170 -44V44M-146 -44V44" ${cStrich(4)}/>`;
const cRohrR=()=>`<rect x="60" y="-26" width="130" height="52" fill="${CF.grau}" ${cStrich(6)}/><path d="M166 -26V26M146 -26V26" ${cStrich(4)}/>`;
const cAdapter=()=>`<path d="M-76 -56H-34L34 -38H76V38H34L-34 56H-76Z" fill="${CF.gruen}" ${cStrich(6)}/><path d="M-34 -56V56M34 -38V38" ${cStrich(4)}/>`;
// Fernbedienung und Halter an der Wand, einzeln und zusammen
const cFernbedienung=()=>`<rect x="-30" y="-112" width="60" height="150" rx="14" fill="${CF.schwarz}" ${cStrich(5)}/><circle cx="0" cy="-88" r="9" fill="${CF.gelb}"/>${[-60,-38,-16].map(y=>`<circle cx="-12" cy="${y}" r="6" fill="${CF.papier}"/><circle cx="12" cy="${y}" r="6" fill="${CF.papier}"/>`).join("")}`;
const cHalterTeil=()=>`<path d="M-64 -46H-44V2H44V-46H64V78Q64 88 54 88H-54Q-64 88 -64 78Z" fill="${CF.gruen}" ${cStrich(6)}/><path d="M-44 2H44" ${cStrich(5)}/><circle cx="-54" cy="-30" r="4" fill="${CF.schwarz}"/><circle cx="54" cy="-30" r="4" fill="${CF.schwarz}"/>`;
const cHalter=()=>cFernbedienung()+cHalterTeil();
// Schild mit Schraublöchern (Prompt 114), Ursprung = Mitte
const cSchild=(b,h,gr=54,text="Mia")=>`<rect x="${-b/2+6}" y="${-h/2+7}" width="${b}" height="${h}" rx="12" fill="${CF.schwarz}"/><rect x="${-b/2}" y="${-h/2}" width="${b}" height="${h}" rx="12" fill="${CF.gruen}" ${cStrich(5)}/>${[[-1,-1],[1,-1],[-1,1],[1,1]].map(([i,j])=>`<circle cx="${i*(b/2-14)}" cy="${j*(h/2-14)}" r="5" fill="${CF.schwarz}"/>`).join("")}${cText(0,gr*.36,text,gr,{titel:true,mitte:true})}`;
// Knopf wie in der App
const cKnopf=(x,y,b,h,t,gr,farbe=CF.gruen)=>`<rect x="${x+5}" y="${y+6}" width="${b}" height="${h}" rx="${h/2}" fill="${CF.schwarz}"/><rect x="${x}" y="${y}" width="${b}" height="${h}" rx="${h/2}" fill="${farbe}" ${cStrich(5)}/>${cText(x+b/2,y+h/2+gr*.36,t,gr,{titel:true,mitte:true})}`;
const cKarte=(x,y,b,h,farbe=CF.papier)=>`<rect x="${x+8}" y="${y+9}" width="${b}" height="${h}" rx="20" fill="${CF.schwarz}"/><rect x="${x}" y="${y}" width="${b}" height="${h}" rx="20" fill="${farbe}" ${cStrich(6)}/>`;
// Umschalter über der Vorschau (Einzelteil | Im Kasten / An der Wand); an: welche Hälfte grün ist (0 oder 1)
const cSchalter=(x,y,b,h,gr,rechts,an)=>`<rect x="${x}" y="${y}" width="${b}" height="${h}" rx="${h/2}" fill="${CF.papier}"/><path d="${an?`M${x+b/2} ${y}H${x+b-h/2}A${h/2} ${h/2} 0 0 1 ${x+b-h/2} ${y+h}H${x+b/2}Z`:`M${x+b/2} ${y}H${x+h/2}A${h/2} ${h/2} 0 0 0 ${x+h/2} ${y+h}H${x+b/2}Z`}" fill="${CF.gruen}"/><rect x="${x}" y="${y}" width="${b}" height="${h}" rx="${h/2}" fill="none" ${cStrich(5)}/><path d="M${x+b/2} ${y}V${y+h}" ${cStrich(5)}/>${cText(x+b*.26,y+h/2+gr*.36,"EINZELTEIL",gr,{titel:true,mitte:true})}${cText(x+b*.74,y+h/2+gr*.36,rechts,gr,{titel:true,mitte:true})}`;
// Wand mit Ziegeln
const cMauer=(x,y,b,h,z=64)=>{ const id="cfm"+(++cNr); let d=""; for(let j=0;j*z<h;j++){ d+=`M0 ${j*z}H${b}`; for(let i=0;i*z*2-(j%2)*z<b;i++) d+=`M${i*z*2-(j%2)*z} ${j*z}v${z}`; } return cGruppe(x,y,1,`<clipPath id="${id}"><rect width="${b}" height="${h}" rx="14"/></clipPath><rect width="${b}" height="${h}" rx="14" fill="${CF.papier}"/><path d="${d}" clip-path="url(#${id})" fill="none" stroke="${CF.grau}" stroke-width="5"/><rect width="${b}" height="${h}" rx="14" fill="none" ${cStrich(6)}/>`); };
// Platz für ein neues Teil, gestrichelt mit Plus wie in der App
const cPlatz=(x,y,b,h)=>`<rect x="${x}" y="${y}" width="${b}" height="${h}" rx="8" fill="${CF.gruen}" fill-opacity=".35" stroke="${CF.schwarz}" stroke-width="5" stroke-dasharray="14 10"/><path d="M${x+b/2-13} ${y+h/2}h26M${x+b/2} ${y+h/2-13}v26" ${cStrich(6)}/>`;
