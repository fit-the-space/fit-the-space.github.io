/* ---------- Mehrere Boxen (Prompt 262) ----------
   „Box für Gegenstände“ gibt es in zwei Aufbauten: Eine Box (Glied „einlegen“ oder „fach“, wie bisher) oder mehrere Boxen, die
   zusammen eine Schachtel füllen, z. B. für ein Brettspiel. Mehrere Boxen sind ein einziges Glied:
   {op:"boxen", p:{nx, ny, fuge, art:["einlegen"|"fach", …], groesse:"eigen", dazu Rand, Spiel, Tiefe … für alle Boxen}}
   Der Gegenstand merkt sich seine Box (e.box, ab 0). Gezählt wird wie gelesen: Box 1 ist hinten links, Box 2 rechts daneben.
   Jede Box wird für sich gebaut (eigene Wände, auf Wunsch Deckel und Stapelrand) und mit denselben Rechnungen gefüllt wie die
   einzelne Box. In der Vorschau stehen sie etwas auseinander. */
const BOXEN_MAX=8;
let boxWahl=0, boxMeldung="", boxFeinOffen=false;   // gewählte Box, Hinweis unter dem Plan – beides nur Anzeige, nicht gespeichert
const boxenGlied=k=>k.glieder.find(x=>x.op==="boxen")||null;
const boxenZahl=x=>{ const w=opWerte(x); return Math.round(w.nx)*Math.round(w.ny); };
const boxVon=e=>Math.max(0,Math.round(e.box||0));
const boxArt=(x,i)=>((x.p&&x.p.art)||[])[i]==="fach"?"fach":"einlegen";
const boxInhalt=(k,i)=>gegenstaende(k).filter(e=>boxVon(e)===i);
const boxAktiv=()=>{ const x=boxenGlied(state.kette); return x?Math.min(boxWahl,boxenZahl(x)-1):0; };
// Name eines Gegenstands ohne Dateiendung und Unterstriche: „gegenstand_spielkarten_poker.stl“ → „Spielkarten poker“
const dingName=e=>{ const n=(e.name||"").replace(/\.stl$/i,"").replace(/^gegenstand_/i,"").replace(/_/g," ").trim(); return n?n[0].toUpperCase()+n.slice(1):"Gegenstand"; };
const dingZahl=e=>Math.max(1,Math.round(e.anzahl||1));
const dingListe=G=>G.map(e=>(dingZahl(e)>1?dingZahl(e)+" × ":"")+dingName(e)).join(", ");
/* Schein-Glied „einlegen“ oder „fach“ für eine Box: So rechnen und zeichnen die vorhandenen Funktionen damit. p ist dasselbe Objekt wie
   im echten Glied. frei: Felder auch zeigen, die sonst an „Mehrere Stücke“ hängen – hier verteilt die App die Stücke selbst. */
const boxGlied=(x,i)=>({id:x.id,op:boxArt(x,i),p:x.p,frei:true});
const boxGliedVon=(x,e)=>({...fachGliedVon(boxGlied(x,boxVon(e)),e),frei:true});

/* ---------- Umschalten ---------- */
function boxenAn(nx,ny,fuge){
  const k=state.kette, alt=k.glieder.find(x=>x.op==="einlegen"||x.op==="fach"), n=nx*ny, war=alt?opWerte(alt).groesse:"eigen";
  gegenstaende(k).forEach((e,i)=>{ e.box=i%n; });
  const x={id:"g"+(++k.n),op:"boxen",h:"du",p:{...(alt?alt.p:{}),groesse:"eigen",war,nx,ny,fuge,art:Array(n).fill(alt?alt.op:"einlegen")}};
  k.glieder=k.glieder.filter(y=>!SAMMEL_OPS.includes(y.op)&&y.op!=="unterteilen"); k.glieder.push(x);
  boxWahl=0; k.wahl=null; return x;
}
function boxenAus(){
  const k=state.kette, x=boxenGlied(k); if(!x) return;
  const G=gegenstaende(k), lose=G.filter(e=>boxArt(x,boxVon(e))==="fach").length, {nx,ny,fuge,art,war,...p}=x.p;
  k.glieder=k.glieder.filter(y=>y!==x); k.glieder.push({id:"g"+(++k.n),op:lose*2>G.length?"fach":"einlegen",h:"du",p:{...p,groesse:war||"eigen"}});
  for(const e of G) delete e.box; if(!G.length) netzHinzufuegen("gegenstand").rolle="gegenstand";
}
function aufbauWaehlen(art){
  const k=state.kette, x=boxenGlied(k); if((art==="mehrere")===!!x) return;
  verlaufMerken(true); boxMeldung="";
  if(x) boxenAus();
  else { const y=boxenAn(2,2,0.5); if(y.p.war!=="eigen") boxenVorschlag(y); }
  renderAll(); verlaufMerken(true);
}
/* Kommt ein Gegenstand in eine schon unterteilte Box, werden daraus mehrere Boxen zum Füllen (bis Prompt 261 fiel „Unterteilen“ weg).
   Dazu Ordnung halten: gültige Aufteilung, und kein Gegenstand in einer Box, die es nicht gibt. Aus renderAll. */
function boxenAbgleichen(){
  const k=state.kette; if(typeof sicherungLaeuft!=="undefined"&&sicherungLaeuft||lageVon(k)!=="gegenstand") return;
  const g=grundVon(k), u=k.glieder.find(x=>x.op==="unterteilen");
  if(u&&g&&g.b==="box"){ const w=opWerte(u), nx=Math.round(w.nx), ny=Math.round(w.ny);
    if(nx*ny>1&&!boxenGlied(k)){ boxenAn(nx,ny,w.fuge); boxMeldung="Die Box ist unterteilt. Du kannst jetzt jede Box einzeln füllen."; } }
  k.glieder=k.glieder.filter(x=>x.op!=="unterteilen");
  const x=boxenGlied(k); if(!x) return; x.p={...(x.p||{}),groesse:"eigen"}; const n=boxenZahl(x); if(n<2) return boxenAus();   // z. B. im Chat auf 1 × 1 gestellt
  x.p.art=Array.from({length:n},(_,i)=>boxArt(x,i));
  for(const e of gegenstaende(k)) if(boxVon(e)>=n) e.box=n-1; }
// Anzahl der Boxen ändern. Werden es weniger, wandern Gegenstände in die letzte Box; die App sagt, welche.
function boxenAnzahl(achse,d){
  const k=state.kette, x=boxenGlied(k), w=opWerte(x), neu={nx:Math.round(w.nx),ny:Math.round(w.ny)}; neu[achse]+=d; const n=neu.nx*neu.ny;
  if(neu[achse]<1||neu[achse]>BOXEN_MAX||n<2) return;
  verlaufMerken(true); const weg=gegenstaende(k).filter(e=>boxVon(e)>=n); Object.assign(x.p,neu); x.h="du"; for(const e of weg) e.box=n-1;
  boxMeldung=weg.length?`${weg.map(e=>`„${dingName(e)}“`).join(", ").replace(/, ([^,]*)$/," und $1")} ${weg.length>1?"liegen":"liegt"} jetzt in Box ${n}.`:"";
  if(weg.length) boxWahl=n-1; renderAll(); verlaufMerken(true);
}

/* ---------- Rechnen ---------- */
function boxenMasse(x,v){ const w=opWerte(x), nx=Math.round(w.nx), ny=Math.round(w.ny), fuge=w.fuge; return {nx,ny,fuge,n:nx*ny,lx:(v.L-(nx-1)*fuge)/nx,ly:(v.B-(ny-1)*fuge)/ny}; }
/* Gegenstand um 90° gedreht (von oben gesehen gegen den Uhrzeigersinn), falls er nur so in die Box passt */
function querVon(d){
  if(d.quer&&d.quer.feld.von===d.feld) return d.quer;
  const [L,B,H]=d.dims, b=d.bb, p=d.netz.pos, pos=new Float32Array(p.length), S=feldSilhouette(d.feld);
  for(let i=0;i<p.length;i+=3){ pos[i]=B-(p[i+1]-b[2]); pos[i+1]=p[i]-b[0]; pos[i+2]=p[i+2]; }
  return d.quer={...d,netz:{...d.netz,pos},dims:[B,L,H],bb:[0,B,0,L,b[4],b[5]],geo:null,quer:null,feld:{von:d.feld,silhouette:(x,y)=>S(y,B-x)}}; }
/* Mulden: Stücke in Reihen, bei Bedarf gedreht, das Ganze mittig in der Box. Gleiches Ergebnis wie kisteLayout (operationen.js). */
function boxMuldenLayout(w,v,ps,G){
  const sp=w.spiel, a=w.rand, IL=v.L-2*v.t, IB=v.B-2*v.t, items=G.flatMap(({e,d})=>Array(dingZahl(e)).fill({e,d}));
  const mass=d=>[d.dims[0]+2*sp,d.dims[1]+2*sp], passt=d=>mass(d)[0]+2*a<=IL+1e-6&&mass(d)[1]+2*a<=IB+1e-6;
  const packen=wahl=>{ const pos=[]; let x=a, y=a, zeile=0, nicht=0, bx=0, by=0;
    for(const it of items){ const d=wahl(it.d), [fx,fy]=mass(d); if(x+fx>IL-a+1e-6){ x=a; y+=zeile+(zeile?a:0); zeile=0; }
      if(x+fx>IL-a+1e-6||y+fy>IB-a+1e-6){ nicht++; continue; }
      pos.push({e:it.e,d,x:x+sp,y:y+sp}); bx=Math.max(bx,x+fx); by=Math.max(by,y+fy); x+=fx+a; zeile=Math.max(zeile,fy); }
    const dx=(IL-bx-a)/2, dy=(IB-by-a)/2; for(const q of pos){ q.x+=dx; q.y+=dy; } return {pos,nicht}; };
  let best=null; for(const wahl of [d=>d,d=>passt(d)||!passt(querVon(d))?d:querVon(d),querVon]){ const r=packen(wahl); if(!best||r.nicht<best.nicht) best=r; if(!best.nicht) break; }
  for(const q of best.pos){ const we=fachWerteVon(ps,q.e); q.finger=we.griff?{...fingerPunkt(q.d,we.griffLage,sp),r:we.griffGroesse/2}:null; }
  return {pos:best.pos,innenL:IL,innenB:IB,maxH:Math.max(0,...items.map(it=>it.d.dims[2])),nicht:best.nicht,n:items.length};
}
/* Lose: Jede Sorte bekommt einen Streifen (Trennwand dazwischen); darin verteilt die App die Stücke auf Spalten, Reihen und Lagen. */
function boxFachLayout(w,v,ps,G,boden,deckel){
  const wand=v.t, IL=v.L-2*v.t, IB=v.B-2*v.t, IH=v.H-boden-deckel;
  const F=G.map(({e,d})=>{ const n=dingZahl(e), we=fachWerteVon(ps,e), ab=we.abstand;
    const lagig=dd=>{ const [lx,ly,lz]=dd.dims, sp=Math.max(1,Math.floor((IL-2*w.luft+ab)/(lx+ab)+1e-6)), max=Math.max(1,1+Math.floor((IH-w.oben-lz)/we.stapel+1e-6)), reihen=Math.ceil(Math.ceil(n/max)/sp);
      return {e,d:dd,n,ab,sp,st:we.stapel,breite:reihen*ly+(reihen-1)*ab+2*w.luft,zuLang:lx+2*w.luft-IL,zuHoch:lz+w.oben-IH}; };
    const g=lagig(d), q=lagig(querVon(d)), passt=f=>f.zuLang<=0.01&&f.breite<=IB+0.01, fehlt=f=>Math.max(0,f.zuLang)+Math.max(0,f.breite-IB);
    return passt(g)&&!(passt(q)&&q.breite<g.breite-0.01)?g:passt(q)?q:fehlt(q)<fehlt(g)-0.01?q:g; });
  const summe=F.reduce((s,f)=>s+f.breite,0)+Math.max(0,F.length-1)*wand, extra=Math.max(0,IB-summe)/Math.max(1,F.length); let y=0;
  for(const f of F){ f.y0=y; f.breite+=extra; y+=f.breite+wand;   // mehr Platz: lieber nebeneinander als übereinander
    const ly=f.d.dims[1]; f.reihen=Math.max(1,Math.min(Math.ceil(f.n/f.sp),Math.floor((f.breite-2*w.luft+f.ab)/(ly+f.ab)+1e-6))); f.lagen=Math.ceil(f.n/(f.reihen*f.sp)); }
  return {F,IL,IB,IH,summe,wand,boden,deckel};
}
/* Vor dem Bauen: je Box ihre Werte, ihr Inhalt und was nicht passt. warn = [Überschrift, Erklärung] */
function boxenVorbereiten(x,v,k){
  const M=boxenMasse(x,v), boden=(v.stack?BOX_FUSS:0)+v.tb, deckel=hatZusatz(k,"deckel")?3:0, mm=z=>mmDE(Math.ceil(z-0.01)), boxen=[];
  for(let i=0;i<M.n;i++){ const G=boxInhalt(k,i).map(e=>({e,d:NETZE.get(e.id)})).filter(q=>q.d&&q.d.feld), ps=boxGlied(x,i), w={...opWerte(ps),groesse:"eigen"};
    const vb={...v,L:M.lx,B:M.ly,r:Math.max(0,Math.min(v.r,Math.min(M.lx,M.ly)/2-0.5)),holes:false,txt:false}, B={nr:i+1,sp:i%M.nx,j:M.ny-1-Math.floor(i/M.nx),vb,G,art:ps.op,w,warn:[]};
    if(G.length){ vb.fx=1; vb.fy=1; const eins=G.length===1&&dingZahl(G[0].e)===1, was=eins?`„${dingName(G[0].e)}“ ist`:"";
      const rat="Verteil die Gegenstände anders, nimm weniger Boxen oder trag bei „Maße“ eine größere Schachtel ein.";
      if(ps.op==="einlegen"){ const L=boxMuldenLayout(w,vb,ps,G), gz=boden+w.boden; B.vor={L:{...L,nicht:0,maxH:0},w,gz,fuellOben:gz+L.maxH*w.tiefe/100,id:x.id};
        if(L.nicht){ const zu=d=>[d.dims[0]+2*(w.spiel+w.rand)-L.innenL,d.dims[1]+2*(w.spiel+w.rand)-L.innenB], s=z=>Math.max(0,z[0])+Math.max(0,z[1]), a=zu(G[0].d), b=zu(querVon(G[0].d)), z=s(b)<s(a)?b:a;
          B.warn.push([eins?`${was} ${z[0]>0.01?mm(z[0])+" mm zu lang":mm(z[1])+" mm zu breit"}`:`${L.nicht} von ${L.n} Gegenständen ${L.nicht===1?"passt":"passen"} nicht hinein`,`Innen ist die Box ${mmDE(L.innenL)} × ${mmDE(L.innenB)} mm groß, rundum bleiben ${mmDE(w.rand)} mm Rand. ${rat} Auch weniger „Rand und Abstand“ hilft.`]); }
        const hoch=gz+L.maxH+deckel-v.H; if(hoch>0.01) B.warn.push([deckel?`Der Deckel schließt nicht, es fehlen ${mm(hoch)} mm Höhe`:`${G.length===1&&eins?`„${dingName(G[0].e)}“ ragt`:"Die Gegenstände ragen"} ${mm(hoch)} mm über den Rand`,"Soll der Deckel der Schachtel darüber zugehen, muss die Box höher sein. Die Höhe stellst du bei „Maße“ ein."]); }
      else { const A=B.fach=boxFachLayout(w,vb,ps,G,boden,deckel), lang=A.F.find(f=>f.zuLang>0.01), hoch=A.F.find(f=>f.zuHoch>0.01);
        if(lang) B.warn.push([`„${dingName(lang.e)}“ ist ${mm(lang.zuLang)} mm zu lang`,`Innen ist die Box ${mmDE(A.IL)} mm lang, rundum bleiben ${mmDE(w.luft)} mm Luft. ${rat} Auch weniger „Luft rundum“ hilft.`]);
        if(hoch) B.warn.push([`„${dingName(hoch.e)}“ ist ${mm(hoch.zuHoch)} mm zu hoch`,"Die Höhe stellst du bei „Maße“ ein."]);
        if(!lang&&A.summe>A.IB+0.01) B.warn.push([eins?`${was} ${mm(A.summe-A.IB)} mm zu breit`:"Die Stücke passen nicht alle hinein",`Es fehlen ${mm(A.summe-A.IB)} mm Breite. ${rat}`]); } }
    boxen.push(B); }
  return {boxen:{M,boxen}};
}
/* Maße vorschlagen, wenn die Box bisher „Passend“ war: so groß, dass jeder Gegenstand in seine Box passt. Danach trägt man seine Schachtel ein. */
function boxenVorschlag(x){
  const k=state.kette, v=state.v[state.type], G=gegenstaende(k); if(!G.length||G.some(e=>!(NETZE.get(e.id)||{}).feld)) return;
  const alt=[v.L,v.B,v.H], w=opWerte(x), D=G.map(e=>NETZE.get(e.id).dims), a=2*v.t+20; let l=Math.max(...D.map(d=>d[0]))+a, b=Math.max(...D.map(d=>d[1]))+a;
  v.H=Math.ceil(Math.max(...D.map(d=>d[2]))+(v.stack?BOX_FUSS:0)+v.tb+(hatZusatz(k,"deckel")?3:0)+3);
  for(let n=0;n<80;n++){ v.L=Math.ceil(l*w.nx+(w.nx-1)*w.fuge); v.B=Math.ceil(b*w.ny+(w.ny-1)*w.fuge); if(!boxenVorbereiten(x,v,k).boxen.boxen.some(q=>q.warn.length)){ v.r=Math.min(v.r,6); return; } l+=3; b+=3; }
  [v.L,v.B,v.H]=alt;
}
function boxFachAnwenden(m,v,B){
  const {F,IL,wand,boden,deckel}=B.fach, t=v.t; m.ghost=[];
  for(const f of F){ const [lx,ly]=f.d.dims, sp=Math.min(f.sp,f.n), x0=t+(IL-sp*lx-(sp-1)*f.ab)/2, y0=t+f.y0+(f.breite-f.reihen*ly-(f.reihen-1)*f.ab)/2;
    for(let i=0;i<Math.min(f.n,24);i++) m.ghost.push({k:"netz",d:f.d,x:x0+(i%f.sp)*(lx+f.ab),y:y0+(Math.floor(i/f.sp)%f.reihen)*(ly+f.ab),z:boden+Math.floor(i/(f.sp*f.reihen))*f.st,z0:boden}); }
  const W=F.slice(1).map(f=>t+f.y0-wand); if(!W.length) return; const f0=m.teile?m.teile[0].f:m.f, oben=v.H-deckel;
  const fNeu=(x,y,z)=>{ let s=f0(x,y,z); for(const yw of W) s=Math.min(s,box3(x,y,z,t-0.5,v.L-t+0.5,yw,yw+wand,boden-0.5,oben)); return s; };
  if(m.teile) m.teile[0]={...m.teile[0],f:fNeu}; else m.f=fNeu;
}
function boxenAnwenden(model,v,{M,boxen},info){
  const T=HALTERUNGEN[state.type], teile=[], ghost=[], schnitte=[]; let voll=0; model.boxWarn=[]; model.planStuecke=[];
  for(const B of boxen){ const m=T.build(B.vb), inf=[]; m.ghost=[]; m.schnitte=[];
    if(B.vor&&B.vor.L.pos.length) einlegenAnwenden(m,B.vb,B.vor,inf); if(B.fach) boxFachAnwenden(m,B.vb,B); if(B.G.length) voll++;
    const dx=B.sp*(Math.max(M.lx+M.fuge,m.bb[1]-m.bb[0])+8), dy=B.j*(Math.max(M.ly+M.fuge,m.bb[3]-m.bb[2])+8), inhalt=dingListe(B.G.map(q=>q.e));
    (m.teile||[{f:m.f,bb:m.bb}]).forEach((t,q)=>teile.push({nr:B.nr,deckel:q>0,titel:q?`Deckel für Box ${B.nr}`:`Box ${B.nr}${inhalt?" · "+inhalt:""}`,f:(x,y,z)=>t.f(x-dx,y-dy,z),bb:[t.bb[0]+dx,t.bb[1]+dx,t.bb[2]+dy,t.bb[3]+dy,t.bb[4],t.bb[5]]}));
    { const zu=(m.teile||[]).length>1; model.planStuecke.push({f:zu?m.plan.f:m.teile?m.teile[0].f:m.f,bb:zu?m.plan.bb:m.teile?m.teile[0].bb:m.bb,x:B.sp*(M.lx+M.fuge),y:B.j*(M.ly+M.fuge),ghost:zu?[]:m.ghost,gleich:zu||!B.G.length?"leer":null}); }   // Kasten (Prompt 264): dicht nebeneinander, Deckel zu
    ghost.push(...m.ghost.map(g=>({...g,x:g.x+dx,y:g.y+dy}))); schnitte.push(...m.schnitte.map(g=>schnittRuecken(g,dx,dy)));
    for(const [t,l] of B.warn) info.push([false,`Box ${B.nr}: ${t}`,l]); for(const [ok,t,l] of inf) if(!ok) info.push([false,`Box ${B.nr}: ${t}`,l]);
    model.boxWarn.push(B.warn.length>0||inf.some(z=>!z[0])); }
  const zu=(i,f)=>f(...teile.map(t=>t.bb[i]));
  model.teile=teile; model.f=(x,y,z)=>Math.min(...teile.map(t=>t.f(x,y,z))); model.bb=[zu(0,Math.min),zu(1,Math.max),zu(2,Math.min),zu(3,Math.max),zu(4,Math.min),zu(5,Math.max)];
  model.ghost=ghost; model.schnitte=schnitte; model.gegenstueck={}; model.printDims=[M.lx,M.ly,model.dims[2]]; model.unterteilt={nx:M.nx,ny:M.ny,lx:M.lx,ly:M.ly};
  if(model.text||v.txt) info.push([false,"Mehrere Boxen ohne Beschriftung","Die einzelnen Boxen bekommen keine Schrift. Den Bauschritt „Beschriftung“ entfernen."]);
  model.text=null; model.textPreview=null;
  info.push([true,`${M.n} Boxen (${M.nx} × ${M.ny}) zu je ${mmDE(M.lx)} × ${mmDE(M.ly)} mm, ${voll} davon gefüllt – zusammen ${mmDE(v.L)} × ${mmDE(v.B)} mm`]);
}

/* ---------- Oberfläche ---------- */
function aufbauSchalter(){
  const s=segment("Eine oder mehrere Boxen?",[["eine","Eine Box"],["mehrere","Mehrere Boxen"]],boxenGlied(state.kette)?"mehrere":"eine",aufbauWaehlen,
    "Eine Box: Alle Gegenstände liegen zusammen in einer Box, in Mulden oder in Fächern mit Wänden dazwischen. Mehrere Boxen: einzelne Boxen, die zusammen eine Schachtel füllen, z. B. die eines Spiels. Du tippst eine Box an und füllst sie.");
  s.dataset.anker="aufbau"; return s; }
const boxPlanText=(x,i)=>{ const G=boxInhalt(state.kette,i); return G.length?dingListe(G):"leer"; };
// Beschriftung einer Box im Plan; ab fünf nebeneinander ist nur Platz für die Nummer
function boxKnopfText(b,x,i,warn){ const inhalt=boxPlanText(x,i), schmal=opWerte(x).nx>4, T=b.querySelector("b"), S=b.querySelector("small");
  T.textContent=(warn?"! ":"")+(schmal?i+1:`Box ${i+1}`); S.textContent=inhalt; b.title=`Box ${i+1}: ${inhalt}`; b.setAttribute("aria-label",b.title+(warn?", passt nicht":"")); }
const boxMassText=x=>{ const M=boxenMasse(x,state.v[state.type]); return `je ${mmDE(M.lx)} × ${mmDE(M.ly)} mm`; };
function boxenKarte(karte){
  const k=state.kette, x=boxenGlied(k), w=opWerte(x), nx=Math.round(w.nx), ny=Math.round(w.ny), aktiv=boxAktiv(), G=boxInhalt(k,aktiv);
  const c=document.createElement("div"); c.className="eingabe-karte boxen-karte"; c.dataset.anker="boxenplan";
  const h=document.createElement("div"); h.className="karte-kopf"; h.innerHTML=symbol("unterteilen"); const b=document.createElement("b"); b.textContent="Boxen"; const je=document.createElement("small"); je.className="box-mass"; je.textContent=boxMassText(x); h.append(b,je);
  c.append(...mitInfo(h,"Boxen","Alle Boxen sind gleich groß. Der Plan zeigt sie von oben: Die untere Reihe ist vorne. Tippe eine Box an, dann siehst du darunter, was darin liegt."));
  const zahl=document.createElement("div"); zahl.className="box-zahl";
  for(const [achse,text,wert] of [["nx","Nebeneinander",nx],["ny","Hintereinander",ny]]){ const z=document.createElement("div"); z.className="box-zaehler"; z.setAttribute("role","group"); z.setAttribute("aria-label",`Boxen ${text.toLowerCase()}`);
    const l=document.createElement("span"); l.className="seg-label"; l.textContent=text; const o=document.createElement("output"); o.textContent=wert; o.setAttribute("aria-live","polite");
    const knopf=(t,d,lab)=>{ const q=document.createElement("button"); q.type="button"; q.className="btn small"; q.textContent=t; q.setAttribute("aria-label",`${lab} ${text.toLowerCase()}`); q.disabled=d<0?wert<=1||nx*ny/wert*(wert-1)<2:wert>=BOXEN_MAX; q.addEventListener("click",()=>boxenAnzahl(achse,d)); return q; };
    z.append(l,knopf("−",-1,"Eine Box weniger"),o,knopf("+",1,"Eine Box mehr")); zahl.appendChild(z); }
  c.appendChild(zahl);
  const plan=document.createElement("div"); plan.className="box-plan"; plan.style.setProperty("--spalten",nx); plan.setAttribute("role","group"); plan.setAttribute("aria-label","Plan der Boxen von oben");
  for(let i=0;i<nx*ny;i++){ const q=document.createElement("button"); q.type="button"; q.dataset.box=i; q.setAttribute("aria-pressed",String(i===aktiv)); const t=document.createElement("b"), s=document.createElement("small"); q.append(t,s); boxKnopfText(q,x,i,false);
    q.addEventListener("click",()=>{ boxWahl=i; boxMeldung=""; if(gegenstaende(k).some(e=>e.id===k.wahl)) k.wahl=klappWahl=null; renderKette(); }); plan.appendChild(q); }
  c.appendChild(plan);
  if(boxMeldung){ const p=document.createElement("p"); p.className="hint"; p.setAttribute("role","status"); p.textContent=boxMeldung; c.appendChild(p); }
  gegenstandTitel(c,`Box ${aktiv+1}`);
  if(G.length){ const s=segment(G.length>1||dingZahl(G[0])>1?"Wie liegen die Gegenstände darin?":"Wie liegt der Gegenstand darin?",[["einlegen","In einer Mulde"],["fach","Lose im Fach"]],boxArt(x,aktiv),val=>{ x.p.art[aktiv]=val; x.h="du"; renderAll(); },
      "In einer Mulde: Die Box wird aufgefüllt, jedes Stück liegt passgenau in seiner Mulde. Lose im Fach: eine leere Box, jede Sorte bekommt ein eigenes Fach. Das gilt nur für diese Box."); s.dataset.anker="kisteart"; c.appendChild(s); }
  for(const e of G) c.appendChild(karte(e));
  if(!G.some(e=>!NETZE.has(e.id))){ const n=document.createElement("button"); n.type="button"; n.className="eingabe-karte neu"; n.dataset.anker="gegenstand-neu"; n.innerHTML=symbol("netz"); const s=document.createElement("span"); s.textContent=`+ Gegenstand in Box ${aktiv+1}`; n.appendChild(s);
    n.addEventListener("click",()=>{ const e=netzHinzufuegen("gegenstand","du",true); e.rolle="gegenstand"; k.wahl=e.id; boxMeldung=""; renderAll(); }); c.appendChild(n); }
  const f=document.createElement("details"); f.className="stand-block fein-block"; f.open=boxFeinOffen; f.addEventListener("toggle",ev=>{ if(ev.target===f) boxFeinOffen=f.open; });
  const su=document.createElement("summary"); su.textContent="Feineinstellungen für alle Boxen"; const ff=document.createElement("div"); ff.className="fach-felder"; f.append(su,ff);
  const arten=new Set(gegenstaende(k).map(e=>boxArt(x,boxVon(e)))); if(!arten.size) arten.add("einlegen");
  for(const op of ["einlegen","fach"]) if(arten.has(op)){ if(arten.size>1) gegenstandTitel(ff,op==="fach"?"Boxen mit Fach":"Boxen mit Mulden"); opFelderZeichnen(ff,{id:x.id+op,op,p:x.p},d=>!d.je&&d.typ==="range"); }
  if(arten.size>1) gegenstandTitel(ff,"Alle Boxen"); opFelderZeichnen(ff,x,d=>d===KATALOG.operationen.boxen.p.fuge); c.appendChild(f);
  return c;
}
// In der Karte des Gegenstands: in eine andere Box legen
function boxWahlFeld(e){ const x=boxenGlied(state.kette);
  return segment("In welche Box?",Array.from({length:boxenZahl(x)},(_,i)=>[i,String(i+1)]),boxVon(e),i=>{ verlaufMerken(true); e.box=boxWahl=i; e.h="du"; boxMeldung=""; state.kette.wahl=e.id; renderAll(); verlaufMerken(true); }); }
// Nach jedem Rechnen: Größe je Box, Inhalt und Warnzeichen im Plan
function boxenNachfuehren(){ const x=boxenGlied(state.kette), K=document.querySelector(".boxen-karte"); if(!x||!K) return; K.querySelector(".box-mass").textContent=boxMassText(x);
  const W=(current&&current.model&&current.model.boxWarn)||[]; for(const b of K.querySelectorAll(".box-plan button")){ const i=+b.dataset.box; b.classList.toggle("warn",!!W[i]); boxKnopfText(b,x,i,!!W[i]); } }
