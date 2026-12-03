/* ---------- Comic-Zeichnungen für Startbild und Film (Prompt 41) ----------
   Alles ist selbst gezeichnetes SVG: keine Bilddateien, überall scharf. Die Bilder haben feste Farben (Papier, Schwarz,
   Limettengrün, Koralle) wie gedruckte Comics; nur der Rahmen darum folgt hell und dunkel.
   Jede Funktion liefert SVG-Text. Maße in Einheiten des jeweiligen viewBox. */
const CF={papier:"#efefea",schwarz:"#111111",gruen:"#a4d63a",gruen2:"#86b428",gruen3:"#6d9420",rot:"#ff7a59",grau:"#d3d3ca",grau2:"#a9a9a0",weiss:"#ffffff"};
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
function cKnall(x,y,rx,ry,t,gr,farbe=CF.rot,dreh=-6){ let p=[]; const n=14; for(let i=0;i<n*2;i++){ const a=i/(n*2)*Math.PI*2, f=i%2?.78:1; p.push(`${(rx*f*Math.cos(a)).toFixed(1)},${(ry*f*Math.sin(a)).toFixed(1)}`); }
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
/* Figur: ein Würfel mit Gesicht, Armen und Beinen. Ursprung = Mitte zwischen den Füßen, etwa 170 breit und 230 hoch.
   links/rechts = Endpunkt der Hand, mund: froh | oh | schief */
function cFigur({links=[-105,-70],rechts=[105,-70],mund="froh",blick=[0,0]}={}){
  const arm=(x,[hx,hy])=>`<path d="M${x} -105Q${(x+hx)/2+(x<0?-16:16)} ${(hy-105)/2+22} ${hx} ${hy}" fill="none" ${cStrich(9)}/><circle cx="${hx}" cy="${hy}" r="13" fill="${CF.rot}" ${cStrich(5)}/>`;
  const auge=x=>`<ellipse cx="${x}" cy="-138" rx="17" ry="21" fill="${CF.weiss}" ${cStrich(5)}/><circle cx="${x+3+blick[0]}" cy="${-134+blick[1]}" r="8" fill="${CF.schwarz}"/>`;
  const m={froh:`<path d="M-26 -104Q0 -70 26 -104Z" fill="${CF.schwarz}" ${cStrich(5)}/><path d="M-11 -88Q0 -80 11 -88" fill="none" stroke="${CF.rot}" stroke-width="7" stroke-linecap="round"/>`,
    oh:`<ellipse cx="0" cy="-92" rx="11" ry="14" fill="${CF.schwarz}"/>`, schief:`<path d="M-22 -88Q-6 -102 6 -90T24 -94" fill="none" ${cStrich(6)}/>`}[mund];
  return `<ellipse cx="4" cy="3" rx="92" ry="13" fill="${CF.schwarz}" opacity=".18"/>
    <path d="M-30 -52V-12M30 -52V-12" ${cStrich(9)}/><path d="M-58 0Q-56 -22 -28 -18L-18 0Z M18 0L22 -18Q54 -24 58 0Z" fill="${CF.schwarz}" ${cStrich(5)}/>
    <path d="M-62 -182L-40 -206H84L62 -182Z" fill="#c6ec72" ${cStrich(6)}/><path d="M62 -182L84 -206V-74L62 -50Z" fill="${CF.gruen3}" ${cStrich(6)}/>
    <rect x="-62" y="-182" width="124" height="132" fill="${CF.gruen}" ${cStrich(6)}/>${auge(-24)}${auge(24)}${m}${arm(-62,links)}${arm(70,rechts)}`;
}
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
const cDrucker=(druck="",duese="")=>`<rect x="-130" y="-270" width="260" height="270" rx="18" fill="${CF.schwarz}" transform="translate(8 8)"/><rect x="-130" y="-270" width="260" height="270" rx="18" fill="${CF.grau}" ${cStrich(6)}/>
  <rect x="-102" y="-240" width="204" height="184" rx="8" fill="${CF.papier}" ${cStrich(5)}/><path d="M-102 -206H102" ${cStrich(7)}/>${druck}<rect x="-84" y="-76" width="168" height="10" rx="3" fill="${CF.schwarz}"/>
  ${duese||cDuese()}<rect x="-100" y="-40" width="76" height="24" rx="5" fill="${CF.gruen}" ${cStrich(4)}/><circle cx="86" cy="-28" r="13" fill="${CF.rot}" ${cStrich(4)}/>`;
const cDuese=()=>`<path d="M-22 -222H22V-186L8 -172H-8L-22 -186Z" fill="${CF.rot}" ${cStrich(5)}/>`;
// Dinge aus der Schublade (Ursprung = Mitte, etwa 80 groß)
const C_DINGE={
  schluessel:`<path d="M-4 0H40V14M28 0V11" fill="none" ${cStrich(17)}/><circle cx="-18" cy="0" r="18" fill="none" ${cStrich(18)}/><path d="M-4 0H40V14M28 0V11" fill="none" stroke="${CF.grau2}" stroke-width="8" stroke-linecap="round"/><circle cx="-18" cy="0" r="18" fill="none" stroke="${CF.grau2}" stroke-width="9"/>`,
  batterie:`<rect x="30" y="-8" width="10" height="16" fill="${CF.grau2}" ${cStrich(4)}/><rect x="-36" y="-16" width="66" height="32" rx="4" fill="${CF.schwarz}" ${cStrich(4)}/><rect x="-36" y="-16" width="24" height="32" rx="4" fill="${CF.rot}" ${cStrich(4)}/>`,
  stift:`<path d="M-46 -9H26L46 0L26 9H-46Z" fill="${CF.rot}" ${cStrich(5)}/><path d="M26 -9L46 0L26 9Z" fill="${CF.weiss}" ${cStrich(4)}/><path d="M-30 -9V9" ${cStrich(4)}/>`,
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
const cFernbedienung=()=>`<rect x="-30" y="-112" width="60" height="150" rx="14" fill="${CF.schwarz}" ${cStrich(5)}/><circle cx="0" cy="-88" r="9" fill="${CF.rot}"/>${[-60,-38,-16].map(y=>`<circle cx="-12" cy="${y}" r="6" fill="${CF.papier}"/><circle cx="12" cy="${y}" r="6" fill="${CF.papier}"/>`).join("")}`;
const cHalterTeil=()=>`<path d="M-64 -46H-44V2H44V-46H64V78Q64 88 54 88H-54Q-64 88 -64 78Z" fill="${CF.gruen}" ${cStrich(6)}/><path d="M-44 2H44" ${cStrich(5)}/><circle cx="-54" cy="-30" r="4" fill="${CF.schwarz}"/><circle cx="54" cy="-30" r="4" fill="${CF.schwarz}"/>`;
const cHalter=()=>cFernbedienung()+cHalterTeil();
// Mauszeiger
const cZeiger=()=>`<path d="M0 0L0 46L12 36L21 56L31 51L22 32L38 31Z" fill="${CF.schwarz}" stroke="${CF.weiss}" stroke-width="4" stroke-linejoin="round"/>`;
const cHaken=(x,y,s=1)=>cGruppe(x,y,s,`<circle r="20" fill="${CF.gruen}" ${cStrich(5)}/><path d="M-9 0L-2 8L10 -8" fill="none" ${cStrich(6)}/>`);
// Knopf wie in der App
const cKnopf=(x,y,b,h,t,gr,farbe=CF.gruen)=>`<rect x="${x+5}" y="${y+6}" width="${b}" height="${h}" rx="${h/2}" fill="${CF.schwarz}"/><rect x="${x}" y="${y}" width="${b}" height="${h}" rx="${h/2}" fill="${farbe}" ${cStrich(5)}/>${cText(x+b/2,y+h/2+gr*.36,t,gr,{titel:true,mitte:true})}`;
const cKarte=(x,y,b,h,farbe=CF.papier)=>`<rect x="${x+8}" y="${y+9}" width="${b}" height="${h}" rx="20" fill="${CF.schwarz}"/><rect x="${x}" y="${y}" width="${b}" height="${h}" rx="20" fill="${farbe}" ${cStrich(6)}/>`;
