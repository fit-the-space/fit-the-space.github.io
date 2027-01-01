/* ---------- Mehrere Boxen (Prompt 262) ----------
   „Box für Gegenstände“ gibt es in zwei Aufbauten: Eine Box (Glied „einlegen“ oder „fach“, wie bisher) oder mehrere Boxen, die
   zusammen eine Schachtel füllen, z. B. für ein Brettspiel. Mehrere Boxen sind ein einziges Glied:
   {op:"boxen", p:{nx, ny, fuge, art:["einlegen"|"fach", …], groesse:"eigen", dazu Rand, Spiel, Tiefe … für alle Boxen}}
   Eigene Maße einzelner Boxen (Prompt 266) stehen in p.groessen, siehe boxenMasse.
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
   im echten Glied. frei: „Mehrere Stücke“ kennt hier auch „Automatisch“ (Prompt 267) – dann verteilt die App die Stücke selbst. */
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
  const G=gegenstaende(k), lose=G.filter(e=>boxArt(x,boxVon(e))==="fach").length, {nx,ny,fuge,art,war,groessen,...p}=x.p;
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
  const x=boxenGlied(k); if(!x) return; k.glieder=k.glieder.filter(y=>y===x||!SAMMEL_OPS.includes(y.op));   // Prompt 271: kein „Einlegen“ daneben
  x.p={...(x.p||{}),groesse:"eigen"}; const n=boxenZahl(x); if(n<2) return boxenAus();   // z. B. im Chat auf 1 × 1 gestellt
  groessenOrdnen(x);
  x.p.art=Array.from({length:n},(_,i)=>boxArt(x,i));
  for(const e of gegenstaende(k)) if(boxVon(e)>=n) e.box=n-1; }
// Anzahl der Boxen ändern. Werden es weniger, wandern Gegenstände in die letzte Box; die App sagt, welche.
function boxenAnzahl(achse,d){
  const k=state.kette, x=boxenGlied(k), w=opWerte(x), neu={nx:Math.round(w.nx),ny:Math.round(w.ny)}; neu[achse]+=d; const n=neu.nx*neu.ny;
  if(neu[achse]<1||neu[achse]>BOXEN_MAX||n<2) return;
  verlaufMerken(true); const weg=gegenstaende(k).filter(e=>boxVon(e)>=n); const eigen=groessenOrdnen(x); Object.assign(x.p,neu); const jetzt=groessenOrdnen(x); x.h="du"; for(const e of weg) e.box=n-1;
  boxMeldung=weg.length?`${weg.map(e=>`„${dingName(e)}“`).join(", ").replace(/, ([^,]*)$/," und $1")} ${weg.length>1?"liegen":"liegt"} jetzt in Box ${n}.`:"";
  if(eigen!==jetzt) boxMeldung=(boxMeldung?boxMeldung+" ":"")+(achse==="nx"?"Die Boxen einer Reihe sind wieder gleich lang.":"Die Reihen sind wieder gleich breit.");
  if(weg.length) boxWahl=n-1; renderAll(); verlaufMerken(true);
}

/* ---------- Rechnen ---------- */
/* Prompt 266: Länge und Breite je Box. p.groessen = {nx, ny, l:{Reihe:[[Spalte,mm], …]}, b:[[Reihe,mm], …]}, Reihe 0 ist hinten, zuletzt
   Geändertes steht hinten. nx und ny sagen, zu welcher Aufteilung die Maße gehören. Was nicht eingetragen ist, teilt sich den Rest;
   die Schachtel bleibt also immer genau gefüllt. Die Breite gilt für die ganze Reihe, sonst blieben Lücken. */
const boxMin=v=>Math.max(10,Math.ceil(2*v.t+6));
// Gesamtmaß auf n Boxen verteilen: feste Maße bleiben, solange für die übrigen genug übrig ist; wird es eng, gilt das zuletzt geänderte zuerst
function boxenVerteilen(gesamt,n,fuge,fest,min){ const rest=gesamt-(n-1)*fuge, F=new Map((fest||[]).filter(([i])=>i>=0&&i<n).slice(-Math.max(1,n-1))), frei=n-F.size;
  if(!F.size||n<2||rest<=n*min) return Array(n).fill(rest/n);
  let platz=rest-n*min; for(const [i,z] of [...F].reverse()){ const mehr=Math.min(platz,Math.max(0,z-min)); F.set(i,min+mehr); platz-=mehr; }
  const r=(rest-[...F.values()].reduce((s,z)=>s+z,0))/frei; return Array.from({length:n},(_,i)=>F.has(i)?F.get(i):r); }
function boxenMasse(x,v){ const w=opWerte(x), nx=Math.round(w.nx), ny=Math.round(w.ny), fuge=w.fuge, g=x.p&&x.p.groessen||{}, min=boxMin(v), box=[];
  const B=boxenVerteilen(v.B,ny,fuge,g.ny===ny?g.b:null,min); let oben=v.B;
  for(let r=0;r<ny;r++){ oben-=B[r]; let l=0; for(const L of boxenVerteilen(v.L,nx,fuge,g.nx===nx?(g.l||{})[r]:null,min)){ box.push({l:L,b:B[r],x:l,y:oben}); l+=L+fuge; } oben-=fuge; }
  const lx=Math.max(...box.map(q=>q.l)), ly=Math.max(...box.map(q=>q.b)); return {nx,ny,fuge,n:nx*ny,lx,ly,min,box,gleich:box.every(q=>lx-q.l<0.01&&ly-q.b<0.01)}; }
// Maße, die zu einer anderen Aufteilung gehören, vergessen. Gibt den Stand als Text zurück.
function groessenOrdnen(x){ const g=x.p&&x.p.groessen; if(!g) return ""; const w=opWerte(x), nx=Math.round(w.nx), ny=Math.round(w.ny);
  const l=g.nx===nx?Object.fromEntries(Object.entries(g.l||{}).filter(([r,z])=>+r<ny&&z.length)):{}, b=g.ny===ny?g.b||[]:[];
  if(!Object.keys(l).length&&!b.length){ delete x.p.groessen; return ""; } x.p.groessen={nx,ny,l,b}; return JSON.stringify([l,b]); }
// Ein Maß einer Box setzen: seite "l" (Länge) oder "b" (Breite der Reihe). Sind alle fest, gibt das am längsten nicht geänderte nach.
function boxMassSetzen(x,i,seite,mm){ const w=opWerte(x), nx=Math.round(w.nx), ny=Math.round(w.ny), r=Math.floor(i/nx), g=x.p.groessen||{}, l={...(g.nx===nx?g.l:{})}, b=g.ny===ny?g.b||[]:[];
  const dazu=(A,nr,n)=>[...(A||[]).filter(([q])=>q!==nr),[nr,mm]].slice(-(n-1));
  if(seite==="l"){ if(nx<2) return; l[r]=dazu(l[r],i%nx,nx); } else if(ny<2) return;
  x.p.groessen={nx,ny,l,b:seite==="b"?dazu(b,r,ny):b}; x.h="du"; }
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
  const packen=wahl=>{ const pos=[], weg=[]; let x=a, y=a, zeile=0, nicht=0, bx=0, by=0;
    for(const it of items){ const d=wahl(it.d), [fx,fy]=mass(d); if(x+fx>IL-a+1e-6){ x=a; y+=zeile+(zeile?a:0); zeile=0; }
      if(x+fx>IL-a+1e-6||y+fy>IB-a+1e-6){ nicht++; weg.push(it.d); continue; }
      pos.push({e:it.e,d,x:x+sp,y:y+sp}); bx=Math.max(bx,x+fx); by=Math.max(by,y+fy); x+=fx+a; zeile=Math.max(zeile,fy); }
    const dx=(IL-bx-a)/2, dy=(IB-by-a)/2; for(const q of pos){ q.x+=dx; q.y+=dy; } return {pos,nicht,weg}; };
  let best=null; for(const wahl of [d=>d,d=>passt(d)||!passt(querVon(d))?d:querVon(d),querVon]){ const r=packen(wahl); if(!best||r.nicht<best.nicht) best=r; if(!best.nicht) break; }
  for(const q of best.pos){ const we=fachWerteVon(ps,q.e); q.finger=we.griff?{...fingerPunkt(q.d,we.griffLage,sp),r:we.griffGroesse/2}:null; }
  return {pos:best.pos,innenL:IL,innenB:IB,maxH:Math.max(0,...items.map(it=>it.d.dims[2])),nicht:best.nicht,weg:best.weg,n:items.length};
}
/* Lose: Jede Sorte bekommt einen Streifen (Trennwand dazwischen); darin stehen stapel viele Stapel in Spalten (sp) und Reihen.
   „Automatisch“: so viele Stapel, wie Platz haben. Sonst wie gewählt: ein Stapel, alle nebeneinander oder „Beides“ (Prompt 267). */
const boxStapel=(we,n)=>({stapel:1,neben:n,beides:Math.min(n,Math.round(we.stapelzahl))})[we.richtung]||0;   // 0 = Automatisch
function boxFachLayout(w,v,ps,G,boden,deckel){
  const wand=v.t, IL=v.L-2*v.t, IB=v.B-2*v.t, IH=v.H-boden-deckel;
  const F=G.map(({e,d})=>{ const n=dingZahl(e), we=opWerte({...fachGliedVon(ps,e),frei:true}), ab=we.abstand, fest=boxStapel(we,n);
    const lagig=dd=>{ const [lx,ly,lz]=dd.dims, sp=Math.max(1,Math.floor((IL-2*w.luft+ab)/(lx+ab)+1e-6)), max=Math.max(1,1+Math.floor((IH-w.oben-lz)/we.stapel+1e-6)), reihen=Math.ceil((fest||Math.ceil(n/max))/sp), lagen=fest?Math.ceil(n/fest):1;
      return {e,d:dd,n,ab,sp,fest,lagen,st:we.stapel,breite:reihen*ly+(reihen-1)*ab+2*w.luft,zuLang:lx+2*w.luft-IL,zuHoch:lz+(lagen-1)*we.stapel+w.oben-IH}; };
    const g=lagig(d), q=lagig(querVon(d)), passt=f=>f.zuLang<=0.01&&f.breite<=IB+0.01, fehlt=f=>Math.max(0,f.zuLang)+Math.max(0,f.breite-IB);
    return passt(g)&&!(passt(q)&&q.breite<g.breite-0.01)?g:passt(q)?q:fehlt(q)<fehlt(g)-0.01?q:g; });
  const summe=F.reduce((s,f)=>s+f.breite,0)+Math.max(0,F.length-1)*wand, extra=Math.max(0,IB-summe)/Math.max(1,F.length); let y=0;
  for(const f of F){ f.y0=y; f.breite+=extra; y+=f.breite+wand;   // mehr Platz: lieber nebeneinander als übereinander
    if(f.fest){ f.reihen=Math.ceil(f.fest/f.sp); f.stapel=f.fest; continue; }
    const ly=f.d.dims[1]; f.reihen=Math.max(1,Math.min(Math.ceil(f.n/f.sp),Math.floor((f.breite-2*w.luft+f.ab)/(ly+f.ab)+1e-6))); f.stapel=f.reihen*f.sp; f.lagen=Math.ceil(f.n/f.stapel); }
  return {F,IL,IB,IH,summe,wand,boden,deckel};
}
/* Vor dem Bauen: je Box ihre Werte, ihr Inhalt und was nicht passt. warn = [Überschrift, Erklärung] */
function boxenVorbereiten(x,v,k){
  const M=boxenMasse(x,v), boden=(v.stack?BOX_FUSS:0)+v.tb, deckel=hatZusatz(k,"deckel")?3:0, mm=z=>mmDE(Math.ceil(z-0.01)), boxen=[];
  for(let i=0;i<M.n;i++){ const {l:lx,b:ly}=M.box[i], G=boxInhalt(k,i).map(e=>({e,d:NETZE.get(e.id)})).filter(q=>q.d&&q.d.feld), ps=boxGlied(x,i), w={...opWerte(ps),groesse:"eigen"};
    const vb={...v,L:lx,B:ly,r:Math.max(0,Math.min(v.r,Math.min(lx,ly)/2-0.5)),holes:false,txt:false}, B={nr:i+1,sp:i%M.nx,j:M.ny-1-Math.floor(i/M.nx),mass:M.box[i],vb,G,art:ps.op,w,warn:[]};
    if(G.length){ vb.fx=1; vb.fy=1; const eins=G.length===1&&dingZahl(G[0].e)===1, was=eins?`„${dingName(G[0].e)}“ ist`:"";
      const rat="Mach diese Box größer, verteil die Gegenstände anders, nimm weniger Boxen oder trag bei „Maße“ eine größere Schachtel ein.";
      if(ps.op==="einlegen"){ const L=boxMuldenLayout(w,vb,ps,G), gz=boden+w.boden; B.vor={L:{...L,nicht:0,maxH:0},w,gz,grenze:v.H-deckel,fuellOben:gz+L.maxH*w.tiefe/100,id:x.id};
        if(L.nicht){ const zu=d=>[d.dims[0]+2*(w.spiel+w.rand)-L.innenL,d.dims[1]+2*(w.spiel+w.rand)-L.innenB], s=z=>Math.max(0,z[0])+Math.max(0,z[1]), a=zu(G[0].d), b=zu(querVon(G[0].d)), z=s(b)<s(a)?b:a;
          B.warn.push([eins?`${was} ${z[0]>0.01?mm(z[0])+" mm zu lang":mm(z[1])+" mm zu breit"}`:`${L.nicht} von ${L.n} Gegenständen ${L.nicht===1?"passt":"passen"} nicht hinein`,`Innen ist die Box ${mmDE(L.innenL)} × ${mmDE(L.innenB)} mm groß, rundum bleiben ${mmDE(w.rand)} mm Rand. ${rat} Auch weniger „Rand und Abstand“ hilft.`]); }
        const hoch=gz+L.maxH+deckel-v.H; if(hoch>0.01) B.warn.push([deckel?`Der Deckel schließt nicht, es fehlen ${mm(hoch)} mm Höhe`:`${G.length===1&&eins?`„${dingName(G[0].e)}“ ragt`:"Die Gegenstände ragen"} ${mm(hoch)} mm über den Rand`,"Soll der Deckel der Schachtel darüber zugehen, muss die Box höher sein. Die Höhe stellst du bei „Maße“ ein."]); }
      else { const A=B.fach=boxFachLayout(w,vb,ps,G,boden,deckel), lang=A.F.find(f=>f.zuLang>0.01), hoch=A.F.find(f=>f.zuHoch>0.01);
        if(lang) B.warn.push([`„${dingName(lang.e)}“ ist ${mm(lang.zuLang)} mm zu lang`,`Innen ist die Box ${mmDE(A.IL)} mm lang, rundum bleiben ${mmDE(w.luft)} mm Luft. ${rat} Auch weniger „Luft rundum“ hilft.`]);
        if(hoch) B.warn.push(hoch.fest&&hoch.lagen>1?[`Der Stapel „${dingName(hoch.e)}“ ist ${mm(hoch.zuHoch)} mm zu hoch`,"Wähle bei „Mehrere Stücke“ etwas anderes, z. B. „Beides“ oder „Automatisch“, oder stell bei „Maße“ eine größere Höhe ein."]:[`„${dingName(hoch.e)}“ ist ${mm(hoch.zuHoch)} mm zu hoch`,"Die Höhe stellst du bei „Maße“ ein."]);
        if(!lang&&A.summe>A.IB+0.01) B.warn.push([eins?`${was} ${mm(A.summe-A.IB)} mm zu breit`:"Die Stücke passen nicht alle hinein",`Es fehlen ${mm(A.summe-A.IB)} mm Breite. ${rat}`]); } }
    boxen.push(B); }
  return {boxen:{M,boxen}};
}
/* Maße vorschlagen, wenn die Box bisher „Passend“ war: so groß, dass jeder Gegenstand in seine Box passt. Danach trägt man seine Schachtel ein. */
function boxenVorschlag(x){
  const k=state.kette, v=state.v[state.type], G=gegenstaende(k); if(!G.length||G.some(e=>!(NETZE.get(e.id)||{}).feld)) return;
  const alt=[v.L,v.B,v.H], w=opWerte(x), D=G.map(e=>NETZE.get(e.id).dims), a=2*v.t+20; let l=Math.max(...D.map(d=>d[0]))+a, b=Math.max(...D.map(d=>d[1]))+a;
  const hoehe=(e,i)=>{ if(boxArt(x,boxVon(e))!=="fach") return D[i][2]; const we=opWerte(boxGliedVon(x,e)), n=dingZahl(e), s=boxStapel(we,n); return D[i][2]+(s?Math.ceil(n/s)-1:0)*we.stapel; };
  v.H=Math.ceil(Math.max(...G.map(hoehe))+(v.stack?BOX_FUSS:0)+v.tb+(hatZusatz(k,"deckel")?3:0)+3);
  for(let n=0;n<80;n++){ v.L=Math.ceil(l*w.nx+(w.nx-1)*w.fuge); v.B=Math.ceil(b*w.ny+(w.ny-1)*w.fuge); if(!boxenVorbereiten(x,v,k).boxen.boxen.some(q=>q.warn.length)){ v.r=Math.min(v.r,6); return; } l+=3; b+=3; }
  [v.L,v.B,v.H]=alt;
}
function boxFachAnwenden(m,v,B){
  const {F,IL,IB,IH,wand,boden,deckel}=B.fach, t=v.t; m.ghost=[];
  for(const f of F){ const [lx,ly]=f.d.dims, sp=Math.min(f.sp,f.n,f.stapel), x0=t+(IL-sp*lx-(sp-1)*f.ab)/2, y0=t+f.y0+(f.breite-f.reihen*ly-(f.reihen-1)*f.ab)/2;
    for(let i=0;i<Math.min(f.n,24);i++){ const q=i%f.stapel, x=x0+(q%f.sp)*(lx+f.ab), y=y0+Math.floor(q/f.sp)*(ly+f.ab), z=boden+Math.floor(i/f.stapel)*f.st; m.ghost.push({k:"netz",d:f.d,x,y,z,z0:boden,zu:fachZu(f.d,x,y,z,t,IL,IB,boden+IH,B.w)}); } }
  const W=F.slice(1).map(f=>t+f.y0-wand); if(!W.length) return; const f0=m.teile?m.teile[0].f:m.f, oben=v.H-deckel;
  const fNeu=(x,y,z)=>{ let s=f0(x,y,z); for(const yw of W) s=Math.min(s,box3(x,y,z,t-0.5,v.L-t+0.5,yw,yw+wand,boden-0.5,oben)); return s; };
  if(m.teile) m.teile[0]={...m.teile[0],f:fNeu}; else m.f=fNeu;
}
function boxenAnwenden(model,v,{M,boxen},info){
  const T=HALTERUNGEN[state.type], teile=[], ghost=[], schnitte=[]; let voll=0; model.boxWarn=[]; model.planStuecke=[];
  // Vorschau mit Abstand: in jeder Reihe der Länge nach, die Reihen nach ihrer breitesten Box
  const M1=boxen.map(B=>T.build(B.vb)), dxs=[], tief=Array(M.ny).fill(0); boxen.forEach((B,i)=>{ const b=M1[i].bb; dxs[i]=(B.sp?dxs[i-1]+Math.max(M.box[i-1].l+M.fuge,M1[i-1].bb[1]-M1[i-1].bb[0])+8:0); tief[B.j]=Math.max(tief[B.j],B.mass.b+M.fuge,b[3]-b[2]); });
  for(const [i,B] of boxen.entries()){ const m=M1[i], inf=[]; m.ghost=[]; m.schnitte=[];
    if(B.vor&&B.vor.L.pos.length) einlegenAnwenden(m,B.vb,B.vor,inf); if(B.vor) zuGrossZeigen(m,B.vb,B.vor.L.weg,(v.stack?BOX_FUSS:0)+v.tb); if(B.fach) boxFachAnwenden(m,B.vb,B); if(B.G.length) voll++;
    const dx=dxs[i], dy=tief.slice(0,B.j).reduce((s,z)=>s+z+8,0), inhalt=dingListe(B.G.map(q=>q.e));
    (m.teile||[{f:m.f,bb:m.bb}]).forEach((t,q)=>teile.push({nr:B.nr,deckel:q>0,titel:q?`Deckel für Box ${B.nr}`:`Box ${B.nr}${inhalt?" · "+inhalt:""}`,f:(x,y,z)=>t.f(x-dx,y-dy,z),bb:[t.bb[0]+dx,t.bb[1]+dx,t.bb[2]+dy,t.bb[3]+dy,t.bb[4],t.bb[5]]}));
    { const zu=(m.teile||[]).length>1; model.planStuecke.push({f:zu?m.plan.f:m.teile?m.teile[0].f:m.f,bb:zu?m.plan.bb:m.teile?m.teile[0].bb:m.bb,x:B.mass.x,y:B.mass.y,b:B.mass.l,h:B.mass.b,ghost:zu?m.ghost.filter(g=>g.zu):m.ghost,gleich:zu||!B.G.length?`leer ${B.mass.l.toFixed(2)} ${B.mass.b.toFixed(2)}`:null}); }   // Kasten (Prompt 264): dicht nebeneinander, Deckel zu
    ghost.push(...m.ghost.map(g=>({...g,x:g.x+dx,y:g.y+dy}))); schnitte.push(...m.schnitte.map(g=>schnittRuecken(g,dx,dy)));
    for(const [t,l] of B.warn) info.push([false,`Box ${B.nr}: ${t}`,l]); for(const [ok,t,l] of inf) if(!ok) info.push([false,`Box ${B.nr}: ${t}`,l]);
    model.boxWarn.push(B.warn.length>0||inf.some(z=>!z[0])); }
  const zu=(i,f)=>f(...teile.map(t=>t.bb[i]));
  model.teile=teile; model.f=(x,y,z)=>Math.min(...teile.map(t=>t.f(x,y,z))); model.bb=[zu(0,Math.min),zu(1,Math.max),zu(2,Math.min),zu(3,Math.max),zu(4,Math.min),zu(5,Math.max)];
  model.ghost=ghost; model.schnitte=schnitte; model.gegenstueck={}; model.printDims=[M.lx,M.ly,model.dims[2]]; model.unterteilt={nx:M.nx,ny:M.ny,lx:M.lx,ly:M.ly};
  if(model.text||v.txt) info.push([false,"Mehrere Boxen ohne Beschriftung","Die einzelnen Boxen bekommen keine Schrift. Den Bauschritt „Beschriftung“ entfernen."]);
  model.text=null; model.textPreview=null;
  info.push([true,`${M.n} Boxen (${M.nx} × ${M.ny}) ${M.gleich?`zu je ${mmDE(M.lx)} × ${mmDE(M.ly)} mm`:"in verschiedenen Größen"}, ${voll} davon gefüllt – zusammen ${mmDE(v.L)} × ${mmDE(v.B)} mm`]);
}

/* ---------- Oberfläche ---------- */
function aufbauSchalter(){
  const s=segment("Eine oder mehrere Boxen?",[["eine","Eine Box"],["mehrere","Mehrere Boxen"]],boxenGlied(state.kette)?"mehrere":"eine",aufbauWaehlen,
    "Eine Box: Alle Gegenstände liegen zusammen in einer Box, in Mulden oder in Fächern mit Wänden dazwischen. Mehrere Boxen: einzelne Boxen, die zusammen eine Schachtel füllen, z. B. die eines Spiels. Du tippst eine Box an und füllst sie.");
  s.dataset.anker="aufbau"; return s; }
const boxPlanText=(x,i)=>{ const G=boxInhalt(state.kette,i); return G.length?dingListe(G):"leer"; };
// Beschriftung einer Box im Plan; ab fünf nebeneinander ist nur Platz für die Nummer
function boxKnopfText(b,x,i,warn,M){ const inhalt=boxPlanText(x,i), q=M.box[i], mass=`${mmDE(q.l)} × ${mmDE(q.b)} mm`, schmal=M.nx>4||q.l*boxPlanF(M)<64, T=b.querySelector("b"), S=b.querySelector("small"), G=b.querySelector(".mass");
  T.textContent=(warn?"! ":"")+(schmal?i+1:`Box ${i+1}`); S.textContent=inhalt; G.textContent=schmal?"":mass; b.title=`Box ${i+1}: ${inhalt}, ${mass}`; b.setAttribute("aria-label",b.title+(warn?", passt nicht":"")); }
const boxMassText=M=>{ const v=state.v[state.type]; return M.gleich?`je ${mmDE(M.lx)} × ${mmDE(M.ly)} mm`:`Schachtel ${mmDE(v.L)} × ${mmDE(v.B)} mm`; };
// Prompt 266: Der Plan ist maßstäblich (Pixel je mm), soweit Box und Schrift groß genug bleiben
const boxPlanF=M=>Math.min(290/(M.box[M.nx-1].x+M.box[M.nx-1].l),300/(M.box[0].y+M.box[0].b));
function boxPlanMasse(plan,M){ [...plan.children].forEach((z,r)=>{ const R=M.box.slice(r*M.nx,(r+1)*M.nx); z.style.gridTemplateColumns=R.map(q=>`minmax(44px,${q.l.toFixed(2)}fr)`).join(" "); z.style.minHeight=Math.round(Math.max(M.nx>4?56:78,R[0].b*boxPlanF(M)))+"px"; }); }
function boxMassHinweis(x,M,i){ const v=state.v[state.type], g=x.p.groessen||{}, r=Math.floor(i/M.nx), sp=i%M.nx, teil=[];
  if(g.nx===M.nx&&((g.l||{})[r]||[]).length) teil.push(M.nx===2?`Box ${r*2+2-sp} daneben ist ${mmDE(M.box[r*2+1-sp].l)} mm lang`:"die Boxen daneben gleichen die Länge aus");
  if(g.ny===M.ny&&(g.b||[]).length) teil.push(M.ny===2?`die Reihe ${r?"dahinter":"davor"} ist ${mmDE(M.box[(1-r)*M.nx].b)} mm breit`:"die anderen Reihen gleichen die Breite aus");
  const t=teil.join(", "), fest=M.nx<2?"Länge":M.ny<2?"Breite":"";
  return `Die Schachtel bleibt ${mmDE(v.L)} × ${mmDE(v.B)} mm groß.${t?` ${t[0].toUpperCase()+t.slice(1)}.`:""}${fest?` Die ${fest} stellst du bei „Maße“ ein.`:""}`; }
// Länge und Breite der angetippten Box
function boxMassFelder(c,x,M,i){ const n=document.createElement("div"); n.className="nums two"; n.dataset.anker="boxmasse"; const v=state.v[state.type];
  for(const [seite,name,zahl,ganz] of [["l","Länge",M.nx,v.L],["b","Breite",M.ny,v.B]]){ const max=Math.floor((ganz-(zahl-1)*(M.fuge+M.min))*10)/10;
    const f=numField(name,Math.round(M.box[i][seite]*10)/10,M.min,Math.max(M.min,max),mm=>{ boxMassSetzen(x,i,seite,mm); boxMeldung=""; const h=document.querySelector(".box-meldung"); if(h) h.remove(); schedule(); }), e=f.querySelector("input"); e.id=`box-mass-${seite}`; e.step="any"; e.disabled=zahl<2||max<=M.min; n.appendChild(f); }
  const p=document.createElement("p"); p.className="hint box-hinweis"; p.textContent=boxMassHinweis(x,M,i); c.append(n,p);
  const q=document.createElement("button"); q.type="button"; q.className="btn small box-gleich"; q.textContent="Alle gleich groß"; q.hidden=!x.p.groessen; q.addEventListener("click",()=>{ verlaufMerken(true); delete x.p.groessen; x.h="du"; boxMeldung=""; renderAll(); verlaufMerken(true); }); c.appendChild(q); }
/* Prompt 268: Zwei Nummern auseinanderhalten – Gruppe 2 steht im Kasten, Box 1 ist eine ihrer Boxen. Ab zwei Teilen im Kasten
   steht deshalb immer dabei, was man ändert. "" = es gibt nichts zu unterscheiden. */
const kastenName=it=>`${it.bau&&it.bau.glieder.some(x=>x.op==="boxen")?"Gruppe":"Teil"} ${state.plan.box.items.indexOf(it)+1}`;
function teilWort(){ const I=state.plan.box.items, it=boxGewaehlt(); return !it||I.length<2?"":boxenGleich()?"Alle Gruppen":`Gruppe ${I.indexOf(it)+1}`; }
function boxenKarte(karte){
  const k=state.kette, x=boxenGlied(k), w=opWerte(x), nx=Math.round(w.nx), ny=Math.round(w.ny), aktiv=boxAktiv(), G=boxInhalt(k,aktiv), M=boxenMasse(x,state.v[state.type]);
  const c=document.createElement("div"); c.className="eingabe-karte boxen-karte"; c.dataset.anker="boxenplan";
  const h=document.createElement("div"); h.className="karte-kopf"; h.innerHTML=symbol("unterteilen"); const b=document.createElement("b"); b.textContent="Boxen"; const je=document.createElement("small"); je.className="box-mass"; je.textContent=boxMassText(M); h.append(b,je);
  c.append(...mitInfo(h,"Boxen","Der Plan zeigt die Boxen von oben: Die untere Reihe ist vorne. Tippe eine Box an, dann siehst du darunter ihre Größe und ihren Inhalt. Die Länge änderst du für jede Box einzeln, die Breite gilt für die ganze Reihe. Die Schachtel bleibt gleich groß, die anderen Boxen gleichen den Unterschied aus. Höhe, Wandstärke und Rundung gelten für alle Boxen."));
  const teil=teilWort(), bs=boxenSchalter(); if(bs){ const p=document.createElement("p"); p.className="hint box-teil"; p.setAttribute("role","status"); const t=document.createElement("b"); t.textContent=teil; p.append("Du änderst: ",t); bs.appendChild(p); c.appendChild(bs); }
  const zahl=document.createElement("div"); zahl.className="box-zahl";
  for(const [achse,text,wert] of [["nx","Nebeneinander",nx],["ny","Hintereinander",ny]]){ const z=document.createElement("div"); z.className="box-zaehler"; z.setAttribute("role","group"); z.setAttribute("aria-label",`Boxen ${text.toLowerCase()}`);
    const l=document.createElement("span"); l.className="seg-label"; l.textContent=text; const o=document.createElement("output"); o.textContent=wert; o.setAttribute("aria-live","polite");
    const knopf=(t,d,lab)=>{ const q=document.createElement("button"); q.type="button"; q.className="btn small"; q.textContent=t; q.setAttribute("aria-label",`${lab} ${text.toLowerCase()}`); q.disabled=d<0?wert<=1||nx*ny/wert*(wert-1)<2:wert>=BOXEN_MAX; q.addEventListener("click",()=>boxenAnzahl(achse,d)); return q; };
    z.append(l,knopf("−",-1,"Eine Box weniger"),o,knopf("+",1,"Eine Box mehr")); zahl.appendChild(z); }
  c.appendChild(zahl);
  const plan=document.createElement("div"); plan.className="box-plan"; plan.setAttribute("role","group"); plan.setAttribute("aria-label","Plan der Boxen von oben");
  for(let i=0;i<nx*ny;i++){ if(i%nx===0){ const z=document.createElement("div"); z.className="box-reihe"; plan.appendChild(z); } const q=document.createElement("button"); q.type="button"; q.dataset.box=i; q.setAttribute("aria-pressed",String(i===aktiv)); const t=document.createElement("b"), s=document.createElement("small"), g=document.createElement("small"); g.className="mass"; q.append(t,s,g); boxKnopfText(q,x,i,false,M);
    q.addEventListener("click",()=>{ boxWahl=i; boxMeldung=""; if(gegenstaende(k).some(e=>e.id===k.wahl)) k.wahl=klappWahl=null; renderKette(); }); plan.lastChild.appendChild(q); }
  boxPlanMasse(plan,M); c.appendChild(plan);
  if(boxMeldung){ const p=document.createElement("p"); p.className="hint box-meldung"; p.setAttribute("role","status"); p.textContent=boxMeldung; c.appendChild(p); }
  gegenstandTitel(c,`${teil?teil+" · ":""}Box ${aktiv+1}`); boxMassFelder(c,x,M,aktiv);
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
function boxenNachfuehren(){ const x=boxenGlied(state.kette), K=document.querySelector(".boxen-karte"); if(!x||!K) return; const M=boxenMasse(x,state.v[state.type]), i=boxAktiv(); K.querySelector(".box-mass").textContent=boxMassText(M);
  const plan=K.querySelector(".box-plan"); if(plan.children.length===M.ny) boxPlanMasse(plan,M);
  for(const s of ["l","b"]){ const e=$(`box-mass-${s}`); if(e&&e!==document.activeElement) e.value=Math.round(M.box[i][s]*10)/10; } const H=K.querySelector(".box-hinweis"), A=K.querySelector(".box-gleich"); if(H) H.textContent=boxMassHinweis(x,M,i); if(A) A.hidden=!x.p.groessen;
  const W=(current&&current.model&&current.model.boxWarn)||[]; for(const b of K.querySelectorAll(".box-plan button")){ const j=+b.dataset.box; if(!M.box[j]) continue; b.classList.toggle("warn",!!W[j]); boxKnopfText(b,x,j,!!W[j],M); } }
