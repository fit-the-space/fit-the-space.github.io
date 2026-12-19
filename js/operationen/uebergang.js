/* ---------- Übergang: Adapter zwischen zwei Anschlüssen (F23, vor der Abnahme vorgezogen) ----------
   Beispiel 3 im Lastenheft: Die alte Düse (Ø 32 mm) passt nicht an den neuen Sauger (Ø 35 mm).
   Zwei Eingaben „Querschnitt“ (A unten, B oben): Kreis, Rechteck oder Langloch mit dem gemessenen Maß – oder aus dem Scan
   (Prompt 29): Die STL des Anschlusses wird geschnitten, wo der Querschnitt gleich bleibt; der Umriss wird das Profil.
   Je Anschluss: Steckt der Adapter außen über den Anschluss (Außenmaß bzw. Außenumriss) oder in ihn hinein (Innenmaß bzw.
   Innenumriss)? Dazwischen ein Übergang, dessen Schräge höchstens 45° hat – so lässt er sich stehend ohne Stützmaterial drucken.
   Gerechnet als Abstandsfeld wie die Bauteile aus Fill the Space: 2D-Profil je Höhe, zwischen A und B gleitend.
   In der Kette ist der Übergang der Grundkörper (siehe kette.js). Das Netz des Scans wird nicht behalten, nur der Umriss. */
const UEBERGANG_FORMEN=[["kreis","Kreis"],["rechteck","Rechteck"],["langloch","Langloch"],["scan","Aus dem Scan"]];
const UEBERGANG_ART=[["ueber","Außen drüber"],["in","Innen hinein"]];
const querschnittFelder=(s,titel)=>[
  {k:s+"Form",c:"seg",l:`${titel}: Form`,o:UEBERGANG_FORMEN},
  {row:[{k:s+"B",l:"Durchmesser",lab:v=>v[s+"Form"]==="kreis"?"Durchmesser":"Breite",min:3,max:200,step:0.1},
        {k:s+"H",l:"Höhe",min:3,max:200,step:0.1,show:v=>v[s+"Form"]!=="kreis"}],l:`${titel}: gemessenes Maß`,show:v=>v[s+"Form"]!=="scan"},
  {k:s+"Art",c:"seg",l:`${titel}: Adapter steckt …`,o:UEBERGANG_ART,
   note:v=>v[s+"Form"]==="scan"?(v[s+"Art"]==="ueber"?"Aus dem Scan zählt der Außenumriss des Anschlusses; der Adapter wird innen so groß plus Spiel.":"Aus dem Scan zählt der Innenumriss des Anschlusses; der Adapter wird außen so groß minus Spiel.")
     :v[s+"Art"]==="ueber"?"Miss den Anschluss außen. Der Adapter wird innen so groß plus Spiel.":"Miss den Anschluss innen. Der Adapter wird außen so groß minus Spiel."},
  {k:s+"L",c:"range",l:`${titel}: Länge des Steckendes`,u:"mm",min:5,max:80,step:1}
];
HALTERUNGEN.adapter = {
  name:"Adapter", bereich:"box",
  hint:"Rohrstück zwischen zwei Anschlüssen mit verschiedenem Querschnitt.",
  defaults:{aForm:"kreis",aB:35,aH:20,aArt:"ueber",aL:25,aScan:null, bForm:"kreis",bB:32,bH:20,bArt:"in",bL:25,bScan:null, ue:15,t:2,s:0.2,anschlag:1.5, txt:false},
  fields:[
    ...querschnittFelder("a","Anschluss A (unten)"),
    ...querschnittFelder("b","Anschluss B (oben)"),
    {k:"ue",c:"range",l:"Länge des Übergangs",u:"mm",min:0,max:150,step:1,fmt:x=>`${mmDE(x)} mm`},
    {k:"t",c:"range",l:"Wandstärke",u:"mm",min:1.2,max:5,step:0.2},
    {k:"s",c:"range",l:"Spiel pro Seite",u:"mm",min:0,max:1,step:0.05,fmt:x=>`${mmDE(x)} mm`},
    {k:"anschlag",c:"range",l:"Anschlag (Ring, an dem die Rohre stoppen)",u:"mm",min:0,max:2,step:0.5,fmt:x=>x?`${mmDE(x)} mm breit`:"ohne"}
  ],
  build:p=>buildAdapter(p)
};

/* ---------- Profile: d(x,y) relativ zur Mitte (negativ = innen), halbe Breite hw und halbe Höhe hh ---------- */
const rrProfil=(hw,hh,r)=>({hw,hh,d:(x,y)=>rr2(x,y,0,0,hw,hh,r)});
/* Umriss aus dem Scan als Abstandsfeld auf einem Raster (0,25 mm), damit die Vorschau schnell bleibt; um off verschoben */
const UMRISS_RASTER=new Map();
function umrissProfil(pts,off){
  let x0=Infinity,x1=-Infinity,y0=Infinity,y1=-Infinity; for(const [x,y] of pts){ x0=Math.min(x0,x); x1=Math.max(x1,x); y0=Math.min(y0,y); y1=Math.max(y1,y); }
  const rand=8, h=0.25, key=pts.length+":"+pts[0]+":"+pts[pts.length>>1];
  let R=UMRISS_RASTER.get(key);
  if(!R){ const ox=x0-rand, oy=y0-rand, nx=Math.ceil((x1-x0+2*rand)/h)+1, ny=Math.ceil((y1-y0+2*rand)/h)+1, g=new Float32Array(nx*ny);
    for(let j=0;j<ny;j++) for(let i=0;i<nx;i++) g[j*nx+i]=poly2(ox+i*h,oy+j*h,pts);
    R={ox,oy,nx,ny,h,g}; if(UMRISS_RASTER.size>12) UMRISS_RASTER.clear(); UMRISS_RASTER.set(key,R); }
  const {ox,oy,nx,ny,g}=R;
  const d=(x,y)=>{ const fx=(x-ox)/h, fy=(y-oy)/h, cx=Math.min(nx-1.001,Math.max(0,fx)), cy=Math.min(ny-1.001,Math.max(0,fy));
    const i=Math.floor(cx), j=Math.floor(cy), u=cx-i, w=cy-j, a=g[j*nx+i], b=g[j*nx+i+1], c=g[(j+1)*nx+i], e=g[(j+1)*nx+i+1];
    const wert=(a*(1-u)+b*u)*(1-w)+(c*(1-u)+e*u)*w;
    return wert+Math.hypot((fx-cx)*h,(fy-cy)*h)-off; };   // außerhalb des Rasters: weiter weg
  return {hw:Math.max(-x0,x1)+off, hh:Math.max(-y0,y1)+off, d};
}

/* Innen- und Außenprofil eines Anschlusses */
function adapterProfil(p,s,warn){
  const name=s==="a"?"Anschluss A":"Anschluss B", sp=p.s, t=p.t, ueber=p[s+"Art"]!=="in", scan=p[s+"Scan"];
  if(p[s+"Form"]==="scan"&&scan&&scan.aussen){
    let umriss=ueber?scan.aussen:scan.innen;
    if(!umriss){ umriss=scan.aussen; warn.push(`${name}: Im Scan ist innen keine Öffnung zu sehen – der Außenumriss wird genommen. Prüfe, ob „Innen hinein“ stimmt.`); }
    // „außen drüber“: innen = Umriss + Spiel, außen = + Wand; „innen hinein“: außen = Umriss − Spiel, innen = − Wand
    const innen=ueber?umrissProfil(umriss,sp):umrissProfil(umriss,-sp-t), aussen=ueber?umrissProfil(umriss,sp+t):umrissProfil(umriss,-sp);
    if(!ueber&&(innen.hw<1||innen.hh<1)) warn.push(`${name} ist zu klein für ein Steckende mit ${mmDE(t)} mm Wand. Wandstärke verringern oder „Außen drüber“ wählen.`);
    const f=ueber?scan.fitAussen:(scan.fitInnen||scan.fitAussen);
    return {innen,aussen,ueber,text:`aus dem Scan, ca. ${f?f.text:"–"}`};
  }
  if(p[s+"Form"]==="scan") warn.push(`${name}: Noch kein Scan geladen – bis dahin gilt das gemessene Maß.`);
  const form=p[s+"Form"]==="scan"?"kreis":p[s+"Form"], w=p[s+"B"], h=form==="kreis"?w:p[s+"H"];
  const rund=form!=="rechteck";   // Kreis und Langloch: Radius = halbe kleinere Seite (rr2 begrenzt ihn)
  let iw,ih,aw,ah;
  if(ueber){ iw=w/2+sp; ih=h/2+sp; aw=iw+t; ah=ih+t; }
  else { aw=w/2-sp; ah=h/2-sp; iw=aw-t; ih=ah-t; }
  if(iw<1||ih<1){ warn.push(`${name} ist zu klein für ein Steckende mit ${mmDE(t)} mm Wand – innen bliebe kaum Platz. Wandstärke verringern oder „Außen drüber“ wählen.`); iw=Math.max(iw,1); ih=Math.max(ih,1); aw=Math.max(aw,iw+0.8); ah=Math.max(ah,ih+0.8); }
  return {innen:rrProfil(iw,ih,rund?Math.min(iw,ih):1), aussen:rrProfil(aw,ah,rund?Math.min(aw,ah):1+t), ueber,
    text:form==="kreis"?`Ø ${mmDE(w)} mm`:`${mmDE(w)} × ${mmDE(h)} mm`};
}

function buildAdapter(p){
  const warn=[], A=adapterProfil(p,"a",warn), B=adapterProfil(p,"b",warn);
  // Übergang mindestens so lang wie die größte seitliche Änderung (45°), sonst bräuchte er Stützmaterial
  const delta=Math.max(Math.abs(A.aussen.hw-B.aussen.hw),Math.abs(A.aussen.hh-B.aussen.hh),Math.abs(A.innen.hw-B.innen.hw),Math.abs(A.innen.hh-B.innen.hh));
  const ueMin=Math.ceil(delta*1.05*2)/2;
  let ue=p.ue;
  if(ue<ueMin){ ue=ueMin; warn.push(`Übergang auf ${mmDE(ueMin)} mm verlängert, damit die Schräge höchstens 45° hat und ohne Stützmaterial druckbar bleibt.`); }
  // Anschlag (Prompt 30): je Steckende ein schmaler Ring, 2 mm hoch, am Anfang des Übergangs. „Außen drüber“: Ring innen,
  // das Rohr stößt von unten bzw. oben dagegen; „innen hinein“: Kragen außen, das Rohrende stößt dagegen.
  // Höchstens 2 mm breit – so schmal braucht die waagerechte Kante beim Druck keine Stütze.
  const ws=Math.min(2,Math.max(0,p.anschlag||0)), hr=2;
  if(ws>0&&ue<2*hr){ ue=2*hr; }
  const LA=p.aL, LB=p.bL, H=LA+ue+LB;
  // Kragen außen macht das Teil nur an seinem eigenen Ende breiter (Prompt 218: vorher zum größeren Ende dazugezählt, 42,4 statt 39,4 mm)
  const kante=(P,Q,k)=>{ const a=P.aussen[k]; return ws>0&&!P.ueber?Math.max(a,a+(Q.aussen[k]-a)*Math.min(1,hr/ue))+ws:a; }, halb=k=>Math.max(kante(A,B,k),kante(B,A,k));
  const W=2*halb("hw"), D=2*halb("hh"), cx=W/2, cy=D/2;
  const anteil=z=>z<=LA?0:z>=LA+ue?1:ue>0?(z-LA)/ue:0;
  const f=(x,y,z)=>{
    const a=anteil(z), u=x-cx, w=y-cy;
    const aussen=a===0?A.aussen.d(u,w):a===1?B.aussen.d(u,w):(1-a)*A.aussen.d(u,w)+a*B.aussen.d(u,w);
    let innen=a===0?A.innen.d(u,w):a===1?B.innen.d(u,w):(1-a)*A.innen.d(u,w)+a*B.innen.d(u,w), au=aussen;
    if(ws>0){ const ringA=z>=LA&&z<=LA+hr, ringB=z>=LA+ue-hr&&z<=LA+ue;
      if(ringA){ if(A.ueber) innen+=ws; else au-=ws; }
      if(ringB){ if(B.ueber) innen+=ws; else au-=ws; } }
    return ext(Math.max(au,-innen),z,0,H); };
  return {f,bb:[0,W,0,D,0,H],dims:[W,D,H],dir:"Boden unten",warn,ghost:[],minWand:p.t,
    adapter:{a:A.text,b:B.text,ue,aUeber:A.ueber,bUeber:B.ueber,anschlag:ws}};
}

/* ---------- Querschnitt aus dem Scan ----------
   1 STL lesen, bei Bedarf ausdünnen, kleine Löcher schließen, ausrichten (wie beim Netz).
   2 Achse suchen: Entlang der Rohrachse bleibt der Querschnitt über eine lange Strecke gleich (konstanterBereich aus schnitt.js);
     quer dazu ändert er sich ständig. Gewählt wird die Achse mit dem längsten gleichbleibenden Anteil.
   3 In der Mitte dieses Bereichs schneiden: größter Umriss = außen, größter Umriss darin = innen (die Öffnung).
   4 Umrisse auf ihren Mittelpunkt schieben, auf höchstens 160 Punkte vereinfachen, Form zum Anzeigen schätzen. */
function umrissMitte(l){ let A=0,cx=0,cy=0; for(let i=0,j=l.length-1;i<l.length;j=i,i++){ const c=l[j][0]*l[i][1]-l[i][0]*l[j][1]; A+=c; cx+=(l[j][0]+l[i][0])*c; cy+=(l[j][1]+l[i][1])*c; } A/=2; return [cx/(6*A),cy/(6*A)]; }
function umrissSchaetzen(l){
  const A=Math.abs(flaeche2(l)); let U=0; for(let i=0,j=l.length-1;i<l.length;j=i,i++) U+=Math.hypot(l[i][0]-l[j][0],l[i][1]-l[j][1]);
  let x0=Infinity,x1=-Infinity,y0=Infinity,y1=-Infinity; for(const [x,y] of l){ x0=Math.min(x0,x); x1=Math.max(x1,x); y0=Math.min(y0,y); y1=Math.max(y1,y); }
  const w=x1-x0, h=y1-y0, rund=4*Math.PI*A/(U*U), r=v=>Math.round(v*10)/10;
  if(rund>0.95&&Math.abs(w-h)<0.06*Math.max(w,h)) return {form:"kreis",text:`Ø ${mmDE(r(2*Math.sqrt(A/Math.PI)))} mm`,w:r(w),h:r(h)};
  const voll=A/(w*h), lang=1-(4-Math.PI)*Math.min(w,h)**2/4/(w*h);   // Füllgrad: Rechteck 1, Langloch kleiner
  const form=Math.abs(voll-lang)<Math.abs(voll-0.99)?"langloch":"rechteck";
  return {form,text:`${mmDE(r(w))} × ${mmDE(r(h))} mm (${form==="langloch"?"Langloch":"eher rechteckig"})`,w:r(w),h:r(h)};
}
function querschnittAusNetz(m){
  const b=netzBox(m); let best=null;
  for(const ax of [2,0,1]){ const kb=konstanterBereich(m,ax); if(!kb) continue; const L=b[2*ax+1]-b[2*ax];
    // Mehrere Schnittlagen im gleichbleibenden Bereich (leicht versetzt, damit der Schnitt nicht genau durch Eckpunkte läuft):
    // genommen wird die mit dem größten geschlossenen Außenumriss – ein nicht geschlossener Umriss fällt sonst weg
    let loops=null, flBest=0;
    for(const f of [0.5,0.35,0.65,0.2,0.8]){ const pos=kb.von+(kb.bis-kb.von)*f+0.0137;
      const l=umrisse(schnittStrecken(m,ax,pos),0.02).map(l=>vereinfachen2(l,400)).filter(l=>Math.abs(flaeche2(l))>1);
      const fl=l.length?Math.max(...l.map(x=>Math.abs(flaeche2(x)))):0; if(fl>flBest*1.02){ flBest=fl; loops=l; } }
    if(!loops||!loops.length) continue;
    const anteil=kb.laenge/L; if(!best||anteil>best.anteil+0.05) best={ax,kb,loops,anteil,L}; }
  if(!best) return null;
  const loops=best.loops.sort((x,y)=>Math.abs(flaeche2(y))-Math.abs(flaeche2(x)));
  const aussen=loops[0], innen=loops.slice(1).find(l=>punktInUmriss(l[0],aussen))||null;
  const fertig=l=>{ const [mx,my]=umrissMitte(l); const o=vereinfachen2(l,160).map(([x,y])=>[Math.round((x-mx)*100)/100,Math.round((y-my)*100)/100]); return flaeche2(o)<0?o.reverse():o; };
  return {achse:"xyz"[best.ax], konstant:Math.round(best.kb.laenge), laenge:Math.round(best.L),
    aussen:fertig(aussen), innen:innen?fertig(innen):null, fitAussen:umrissSchaetzen(aussen), fitInnen:innen?umrissSchaetzen(innen):null};
}
async function querschnittScanLaden(s,datei,melde){
  const zeit=()=>new Promise(r=>setTimeout(r,20));
  if(!/\.stl$/i.test(datei.name)) throw new Error("Bitte eine STL-Datei wählen.");
  melde("Scan wird gelesen …"); await zeit();
  const roh=stlLesen(await datei.arrayBuffer()); let netz;
  if(roh.length/9>AUSDUENNEN_ZIEL){ const idx=new Uint32Array(roh.length/3); for(let i=0;i<idx.length;i++) idx[i]=i; netz=ausduennen({pos:roh,idx}).netz; }
  else netz=netzSchweissen(roh);
  melde("Scan wird ausgerichtet und geschnitten …"); await zeit();
  loecherSchliessen(netz); ausrichten(netz);
  const q=querschnittAusNetz(netz);
  if(!q) throw new Error("Im Scan wurde kein Bereich mit gleichbleibendem Querschnitt gefunden. Scanne ein gerades Stück des Anschlusses, mindestens etwa 1,5-mal so lang wie breit.");
  const v=state.v[state.type]; v[s+"Scan"]={...q,datei:datei.name}; v[s+"Form"]="scan";
  // Gemessene Felder mit der Schätzung füllen (falls man später auf „Kreis“ o. Ä. zurückschaltet)
  const f=v[s+"Art"]==="in"&&q.fitInnen?q.fitInnen:q.fitAussen; v[s+"B"]=f.w; v[s+"H"]=f.h;
  feldGeaendert(s+"Form"); renderAll(); return q;
}
/* Karte „Querschnitt aus dem Scan“: Datei wählen, Ergebnis, kleiner Umriss */
function scanBlock(s){
  const v=state.v[state.type], q=v[s+"Scan"], w=document.createElement("div"); w.className="scan-block";
  const inp=document.createElement("input"); inp.type="file"; inp.accept=".stl,model/stl"; inp.id=`scan-${s}`; inp.hidden=true;
  const lab=document.createElement("label"); lab.className="btn small"+(q?"":" primary"); lab.htmlFor=inp.id; lab.textContent=q?"Anderen Scan laden":"Scan des Anschlusses laden (STL)";
  const msg=document.createElement("p"); msg.className="hint"; msg.setAttribute("role","status");
  inp.addEventListener("change",async()=>{ const d=inp.files[0]; if(!d) return;
    try{ await querschnittScanLaden(s,d,t=>{ msg.textContent=t; }); }catch(e){ msg.textContent=e.message; } });
  w.append(...mitInfo(lab,"Scan des Anschlusses",q?"":"Scanne ein gerades Stück des Anschlusses, z. B. mit dem Handy. Die Datei bleibt auf deinem Gerät, gespeichert wird nur der Umriss.","scan-"+s),inp,msg);
  if(!q) return w;
  const ueber=v[s+"Art"]!=="in", genutzt=ueber?"aussen":(q.innen?"innen":"aussen");
  const p=document.createElement("p"); p.className="netz-kurz";
  p.textContent=`${q.datei}: Achse ${q.achse}, Querschnitt gleich über ${mmDE(q.konstant)} von ${mmDE(q.laenge)} mm. Außen ca. ${q.fitAussen.text}${q.fitInnen?`, innen ca. ${q.fitInnen.text}`:", innen keine Öffnung"}. Genutzt: ${genutzt==="aussen"?"Außenumriss":"Innenumriss"}.`;
  w.appendChild(p);
  // Umriss als kleine Zeichnung: genutzter Umriss grün, der andere gestrichelt
  const alle=[q.aussen,q.innen].filter(Boolean).flat(), m=Math.max(...alle.map(([x,y])=>Math.max(Math.abs(x),Math.abs(y))))+2;
  const pfad=l=>"M"+l.map(([x,y])=>`${x.toFixed(2)} ${(-y).toFixed(2)}`).join("L")+"Z";
  const svg=document.createElementNS("http://www.w3.org/2000/svg","svg"); svg.setAttribute("viewBox",`${-m} ${-m} ${2*m} ${2*m}`); svg.setAttribute("class","umriss-mini");
  svg.setAttribute("role","img"); svg.setAttribute("aria-label",`Umriss aus dem Scan, genutzt: ${genutzt==="aussen"?"außen":"innen"}`);
  for(const [l,art] of [[q.aussen,"aussen"],[q.innen,"innen"]]){ if(!l) continue; const pa=document.createElementNS("http://www.w3.org/2000/svg","path"); pa.setAttribute("d",pfad(l));
    pa.setAttribute("class",art===genutzt?"genutzt":"anderer"); pa.setAttribute("vector-effect","non-scaling-stroke"); svg.appendChild(pa); }
  w.appendChild(svg);
  return w;
}
