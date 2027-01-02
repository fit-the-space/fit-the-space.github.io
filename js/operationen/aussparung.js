/* ---------- Aussparung ändern (Prompt 118) ----------
   Eine einfache Aussparung in einem fremden Modell größer oder kleiner machen: Loch, Tasche oder Fach mit geraden Wänden, deren
   Querschnitt ringsum geschlossen ist. Man klickt in der Vorschau hinein.
   Erkennen: Schnitte durch das Netz quer zu x, y und z. Liegt der Klick an einem Innenumriss (Loch in der Schnittfläche), ist das
   der Querschnitt; von dort wird entlang der Achse gesucht, wie weit er gleich bleibt und ob das Ende offen ist oder ein Boden.
   Ändern: über das Abstandsfeld (netzSdfOps). Größer = ausschneiden, kleiner = Wand von innen auffüllen. Außen bleibt alles gleich.
   Eintrag in x.p.aussparungen: {ax, m, g, pts, L, B, rund, lo, hi, offen:[unten,oben], ende:[…], T, nL, nB, nT, netz}; pts liegen gedreht um g
   und mit der Mitte bei 0/0, lange Seite zuerst. nL, nB, nT = neue Maße. */
const AUSSPARUNG_MAX=6;
const flaecheAbs=l=>Math.abs(flaeche2(l));
// Doppelte Punkte weglassen: eine Kante der Länge 0 ergibt in poly2 eine Teilung durch null
const ohneDoppelte=l=>l.filter((p,i)=>{ const q=l[(i+1)%l.length]; return Math.hypot(p[0]-q[0],p[1]-q[1])>1e-4; });
function innenUmrisse(m,ax,pos){ const alle=umrisse(schnittStrecken(m,ax,pos),.01).map(ohneDoppelte).filter(l=>l.length>2).filter(l=>flaecheAbs(l)>1.5);
  return {alle,innen:alle.filter(l=>alle.filter(o=>o!==l&&punktInUmriss(l[0],o)).length%2===1)}; }
const imMaterial=(S,pt)=>S.alle.filter(l=>punktInUmriss(pt,l)).length%2===1;

function aussparungFinden(mesh,P){
  const bb=netzBox(mesh), zwei=ax=>[0,1,2].filter(i=>i!==ax); let K=null;
  // ±0,6 mm neben dem Klick: dann wurde auf den Boden der Aussparung geklickt und der Schnitt liegt knapp darüber
  for(const ax of [2,1,0]) for(const ab of [0,.6,-.6]){ const pos=P[ax]+ab+1.3e-4, S=innenUmrisse(mesh,ax,pos), p=zwei(ax).map(i=>P[i]);
    for(const l of S.innen){ const d=poly2(...p,l); if(ab?d>0||imMaterial(S,p):Math.abs(d)>.6) continue; const fl=flaecheAbs(l); if(K&&fl>=K.fl*.98) continue;
      // Der Umriss muss ein Stück daneben genauso aussehen – sonst ist es nur eine Unebenheit in einer ebenen Fläche
      if([.4,-.4].some(z=>innenUmrisse(mesh,ax,pos+z).innen.some(q=>Math.abs(flaecheAbs(q)/fl-1)<.04&&Math.abs(poly2(...q[0],l))<.4))) K={ax,pos,l,fl}; } }
  if(!K) return {fehler:"Hier wurde keine Aussparung erkannt. Klick auf die Innenwand oder den Boden eines Lochs oder Fachs, das ringsum Wände hat."};
  const {ax,pos,l,fl}=K, b0=polyBox(l,0,0);
  let c=null, tief=0; for(let i=1;i<16;i++) for(let j=1;j<16;j++){ const p=[b0[0]+(b0[1]-b0[0])*i/16,b0[2]+(b0[3]-b0[2])*j/16], d=poly2(...p,l); if(d<tief){ tief=d; c=p; } }
  if(!c) return {fehler:"Die Aussparung ist zu klein."};
  const um=S=>S.innen.filter(q=>punktInUmriss(c,q)).sort((p,q)=>flaecheAbs(p)-flaecheAbs(q))[0]||null;   // innerster Umriss um die Mitte
  const gleich=z=>{ const q=um(innenUmrisse(mesh,ax,z)); if(!q||Math.abs(flaecheAbs(q)/fl-1)>.04) return false; const b=polyBox(q,0,0); return [0,1,2,3].every(i=>Math.abs(b[i]-b0[i])<.4); };
  const st=Math.max(.25,(bb[2*ax+1]-bb[2*ax])/150), enden=[], offen=[], ende=[]; let schraeg=0;
  for(const r of [-1,1]){ let z=pos; while(gleich(z+r*st)) z+=r*st; let a=0, e=st; for(let i=0;i<7;i++){ const h=(a+e)/2; if(gleich(z+r*h)) a=h; else e=h; } z+=r*a;
    // Wie geht es danach weiter? Boden, offen oder langsam enger/weiter (Rundung, Fase)
    let q=z+r*.15, S=innenUmrisse(mesh,ax,q), n=um(S), auf;
    if(!n) auf=!imMaterial(S,c); else if(flaecheAbs(n)<.8*fl) auf=false; else if(flaecheAbs(n)>1.25*fl) auf=true;
    else { for(let i=0;i<300&&n;i++){ q+=r*.1; S=innenUmrisse(mesh,ax,q); n=um(S); } auf=!imMaterial(S,c); schraeg=Math.max(schraeg,Math.abs(q-z)); z=q-r*.05; }
    enden.push(z); offen.push(auf); ende.push(auf?z+r*.4:z); }
  const T=enden[1]-enden[0]; if(T<.8||schraeg>.35*T+1) return {fehler:"Diese Aussparung hat schräge oder stark gerundete Wände. Ändern lassen sich bisher nur gerade."};
  if(!offen[0]&&!offen[1]) return {fehler:"Das ist ein geschlossener Hohlraum, keine Aussparung."};
  // Eigene Richtung des Querschnitts (kleinstes Rechteck), lange Seite zuerst
  const dreh=(g,p)=>{ const a=g*Math.PI/180; return [Math.cos(a)*p[0]+Math.sin(a)*p[1],-Math.sin(a)*p[0]+Math.cos(a)*p[1]]; }; let W=null;
  for(let g=0;g<90;g+=.5){ const [a,b]=polyMasse(l.map(p=>dreh(g,p))); if(!W||a*b<W.f-1e-4) W={f:a*b,g:g+(a<b-.05?90:0)}; }
  const Q=umrissVereinfachen(l.map(p=>dreh(W.g,p)),.02), b=polyBox(Q,0,0), mq=[(b[0]+b[1])/2,(b[2]+b[3])/2], L=b[1]-b[0], B=b[3]-b[2], r1=v=>Math.round(v*10)/10, r3=v=>Math.round(v*1e3)/1e3;
  const A={ax,m:mq.map(r3),g:W.g,pts:Q.map(p=>[r3(p[0]-mq[0]),r3(p[1]-mq[1])]),L:r1(L),B:r1(B),rund:Math.abs(L/B-1)<.04&&Math.abs(fl/(L*B)-Math.PI/4)<.03,lo:r3(enden[0]),hi:r3(enden[1]),offen,ende:ende.map(r3),T:offen[0]&&offen[1]?0:r1(T)};
  return {...A,nL:A.L,nB:A.B,nT:A.T}; }

// Punkt (x,y,z) → Lage im Querschnitt und Höhe entlang der Achse
function aussparungLage(A){ const [u,w]=[0,1,2].filter(i=>i!==A.ax), a=A.g*Math.PI/180, c=Math.cos(a), s=Math.sin(a); return P=>[c*P[u]+s*P[w]-A.m[0],-s*P[u]+c*P[w]-A.m[1],P[A.ax]]; }
const aussparungNeu=A=>{ const a=A.nL/A.L, b=A.nB/A.B; return A.pts.map(([x,y])=>[x*a,y*b]); };
/* Neue Form: {f, rest} – rest = dünnste Wand rund um die neue Aussparung und unter ihrem Boden in mm (höchstens 8) */
function aussparungAnwenden(f,A,h){
  const neu=aussparungNeu(A), alt=polyRaster(A.pts), q=polyRaster(neu), lage=aussparungLage(A), [uO,oO]=A.offen, dT=A.T?A.nT-A.T:0;
  // Boden unten: tiefer heißt kleineres z; Boden oben (Öffnung unten): größeres
  const bu=A.lo-(uO?0:dT), bo=A.hi+(oO?0:dT), su=uO?A.ende[0]:bu, so=oO?A.ende[1]:bo, fu=uO?A.lo:Math.min(A.lo,bu)-.3, fo=oO?A.hi:Math.max(A.hi,bo)+.3, weit=[Math.max(A.L,A.nL)/2+3,Math.max(A.B,A.nB)/2+3];
  const enger=A.nL<A.L-1e-6||A.nB<A.B-1e-6, g=(X,Y,Z)=>{ let v=f(X,Y,Z); const p=lage([X,Y,Z]); if(Math.abs(p[0])>weit[0]||Math.abs(p[1])>weit[1]||p[2]<fu-3||p[2]>so+3&&p[2]>fo+3) return v;
    const da=alt(p[0],p[1]), dn=q(p[0],p[1]);
    if(enger) v=Math.min(v,ext(Math.max(da-.3,-dn),p[2],fu,fo));                      // Wand von innen auffüllen
    if(dT<0) v=Math.min(v,uO?ext(da-.3,p[2],bo,A.hi+.3):ext(da-.3,p[2],A.lo-.3,bu));   // Boden anheben
    return Math.max(v,-ext(dn,p[2],su,so)); };
  // Restwand: von der neuen Wand nach außen gehen, bis das Material aufhört
  const a=A.g*Math.PI/180, [u,w]=[0,1,2].filter(i=>i!==A.ax), welt=(x,y,z)=>{ const P=[0,0,0], X=x+A.m[0], Y=y+A.m[1]; P[u]=Math.cos(a)*X-Math.sin(a)*Y; P[w]=Math.sin(a)*X+Math.cos(a)*Y; P[A.ax]=z; return P; };
  const start=Math.max(.3,h*.8), gehe=(p,d)=>{ for(let s=start;s<8;s+=.1) if(g(...p(s*d))>0) return s<=start+.05?0:s; return 8; }; let rest=8;
  const umfang=neu.reduce((s,p,i)=>{ const n=neu[(i+1)%neu.length]; return s+Math.hypot(n[0]-p[0],n[1]-p[1]); },0), ccw=flaeche2(neu)<0?1:-1; let bis=0;
  neu.forEach((p,i)=>{ const n=neu[(i+1)%neu.length], l=Math.hypot(n[0]-p[0],n[1]-p[1]); if(l<1e-6) return; const nx=ccw*(n[1]-p[1])/l, ny=-ccw*(n[0]-p[0])/l;
    for(;bis<l;bis+=umfang/60){ const x=p[0]+(n[0]-p[0])*bis/l, y=p[1]+(n[1]-p[1])*bis/l; for(const t of [.15,.5,.85]) rest=Math.min(rest,gehe(s=>welt(x+nx*s,y+ny*s,bu+(bo-bu)*t),1)); } bis-=l; });
  if(A.T) for(const [x,y] of [[0,0],[.25,.25],[-.25,.25],[.25,-.25],[-.25,-.25]]) if(q(x*A.nL,y*A.nB)<-.5) rest=Math.min(rest,gehe(s=>welt(x*A.nL,y*A.nB,uO?bo+s:bu-s),1));
  return {f:g,rest}; }

const aussparungMass=(A,neu)=>{ const n=v=>mmDE(Math.round(v*10)/10), [l,b,t]=neu?[A.nL,A.nB,A.nT]:[A.L,A.B,A.T]; return (A.rund&&Math.abs(l-b)<.05?`Ø ${n(l)} mm`:`${n(l)} × ${n(b)} mm`)+(A.T?`, ${n(t)} mm tief`:""); };   // Prompt 198: Einheit an jedem Maß („48 × 12 mm, 3,9 mm tief“)
const aussparungGeaendert=A=>Math.abs(A.nL-A.L)+Math.abs(A.nB-A.B)+Math.abs(A.nT-A.T)>.01;
// Woran man erkennt, dass das Modell noch dasselbe ist und gleich liegt (gedreht, skaliert, gestreckt, andere Datei)
const netzMarke=m=>[m.zahl||m.idx.length/3,   /* zahl: Dreiecke vor dem Strecken, damit ältere Projekte passen (Prompt 277) */ ...netzBox(m).map(v=>Math.round(v*10)/10),...[0,1,2].map(i=>Math.round(m.pos[i]*10)/10)].map(v=>v||0).join("|");
function aussparungenRechnen(f,m,x,h,info){ const marke=netzMarke(m); const L=(x.p&&x.p.aussparungen)||[];
  if(!L.length) info.push([true,"Aussparung ändern: In der Vorschau in die Aussparung klicken"]);
  L.forEach((A,i)=>{ if(A.netz!==marke){ info.push([false,`Aussparung ${i+1} passt nicht mehr zum Modell`,"Das Modell wurde gedreht, gestreckt, in der Größe geändert oder ausgetauscht. Aussparung mit ✕ entfernen und neu antippen."]); return; }
    if(!aussparungGeaendert(A)){ info.push([true,`Aussparung ${i+1}: ${aussparungMass(A)}, unverändert`]); return; }
    const r=aussparungAnwenden(f,A,h); f=r.f; info.restWand=Math.min(info.restWand==null?8:info.restWand,r.rest); const was=`Aussparung ${i+1}: ${aussparungMass(A)} → ${aussparungMass(A,true)}`;
    info.push(r.rest<=0?[false,`Aussparung ${i+1} bricht durch die Wand`,`${was}. Daneben ist nicht genug Material. Kleiner machen oder das Modell zuerst mit „Strecken“ verlängern.`]
      :r.rest<KATALOG.wandMin?[false,`Aussparung ${i+1}: Wand daneben nur etwa ${mmDE(Math.round(r.rest*10)/10)} mm`,`${was}. Mindestens ${mmDE(KATALOG.wandMin)} mm sollten stehen bleiben. Etwas kleiner machen oder das Modell zuerst mit „Strecken“ verlängern.`]
      :[true,`${was}${r.rest<8?`, dünnste Wand daneben etwa ${mmDE(Math.round(r.rest*10)/10)} mm`:""}`]); });
  return f; }

/* ---------- Bedienen ---------- */
function aussparungKlick(x,nd,P){ const mesh=nd.erg&&nd.erg.vorSdf||nd.netz; x.p=x.p||{}; const L=x.p.aussparungen=x.p.aussparungen||[];
  const marke=netzMarke(mesh), da=L.findIndex(A=>{ if(A.netz!==marke) return false; const p=aussparungLage(A)(P); return p[2]>A.lo-Math.abs(A.nT-A.T)-1&&p[2]<A.hi+Math.abs(A.nT-A.T)+1&&poly2(p[0],p[1],aussparungNeu(A))<1; });
  if(da>=0){ ketteMeldung=`Das ist Aussparung ${da+1}. Ihr Maß änderst du im Bauschritt.`; renderKette(); return; }
  if(L.length>=AUSSPARUNG_MAX){ ketteMeldung=`Höchstens ${AUSSPARUNG_MAX} Aussparungen in einem Teil.`; renderKette(); return; }
  const A=aussparungFinden(mesh,P); if(A.fehler){ ketteMeldung=A.fehler; renderKette(); return; }
  A.netz=netzMarke(mesh); verlaufMerken(true); L.push(A); x.h="du"; ketteMeldung=""; nd.ergKey=null; renderAll(); verlaufMerken(); }
function aussparungFelder(x){ const L=(x.p&&x.p.aussparungen)||[], w=document.createElement("div"); w.className="aussparungen";
  if(!L.length){ const p=document.createElement("p"); p.className="hint"; p.textContent="Tipp in der Vorschau auf die Innenwand oder den Boden der Aussparung. Sie muss ringsum gerade Wände haben."; w.appendChild(p); return w; }
  L.forEach((A,i)=>{ const k=document.createElement("div"); k.className="aussparung"; const kopf=document.createElement("div"), t=document.createElement("b"), weg=document.createElement("button"); kopf.className="aussparung-kopf"; t.textContent=`Aussparung ${i+1} · war ${aussparungMass(A)}`;
    weg.type="button"; weg.className="chip"; weg.textContent="✕"; weg.setAttribute("aria-label",`Aussparung ${i+1} zurücksetzen und entfernen`); weg.addEventListener("click",()=>{ verlaufMerken(true); L.splice(i,1); renderAll(); verlaufMerken(); }); kopf.append(t,weg);
    const setze=neu=>{ verlaufMerken(true); Object.assign(A,neu); x.h="du"; renderAll(); verlaufMerken(); }, gr=(v,alt)=>Math.round(Math.max(Math.max(1,alt*.2),Math.min(alt+200,v))*10)/10;
    /* Prompt 157: Grenzen wie gr() (ein Fünftel bis 200 mm mehr als vorher), Korrektur mit Hinweis */
    const z=document.createElement("div"), feld=(text,wert,vorher,tun)=>{ const l=document.createElement("label"), e=document.createElement("input"); l.className="num"; l.textContent=text; e.type="number"; e.step="any"; e.min="1"; e.inputMode="decimal"; e.value=String(wert);
      e.id=`aussparung-${i}-${text.replace(/\W+/g,"")}`;
      zahlFeld(e,{alt:()=>wert,min:Math.round(Math.max(1,vorher*.2)*10)/10,max:Math.round((vorher+200)*10)/10,uebernehmen:v=>{ if(v!==wert) tun(v); }}); l.appendChild(e); z.appendChild(l); };
    z.className="nums"; if(A.rund) feld("Durchmesser (mm)",A.nL,A.L,v=>setze({nL:gr(v,A.L),nB:gr(v,A.L)})); else { feld("Länge (mm)",A.nL,A.L,v=>setze({nL:gr(v,A.L)})); feld("Breite (mm)",A.nB,A.B,v=>setze({nB:gr(v,A.B)})); } if(A.T) feld("Tiefe (mm)",A.nT,A.T,v=>setze({nT:gr(v,A.T)}));
    const ch=document.createElement("div"), knopf=(text,d)=>{ const b=document.createElement("button"); b.type="button"; b.className="chip"; b.textContent=text; b.addEventListener("click",()=>setze({nL:gr(A.nL+d,A.L),nB:gr(A.nB+d,A.B)})); ch.appendChild(b); }; ch.className="chips"; knopf("1 mm enger",-1); knopf("1 mm weiter",1);
    k.append(kopf,z,ch); w.appendChild(k); });
  const p=document.createElement("p"); p.className="hint"; p.textContent="Für eine weitere Aussparung in der Vorschau hineintippen."; w.appendChild(p); return w; }
// Neue Umrisse als Linien in der Vorschau, solange der Arbeitsschritt offen ist
function aussparungZeigen(x){ if(!renderer) return; const M=new THREE.LineBasicMaterial({color:new THREE.Color(cssColor("--schnitt")),depthTest:false});
  const ne=netzEingabe(state.kette), nd=ne&&netzDaten(ne), mesh=nd&&(nd.erg&&nd.erg.vorSdf||nd.netz), marke=mesh&&netzMarke(mesh);
  for(const A of (x.p&&x.p.aussparungen)||[]){ if(A.netz!==marke) continue; const a=A.g*Math.PI/180, [u,w]=[0,1,2].filter(i=>i!==A.ax); for(const z of [A.lo,A.hi]){ const V=aussparungNeu(A).map(([px,py])=>{ const P=[0,0,0], X=px+A.m[0], Y=py+A.m[1]; P[u]=Math.cos(a)*X-Math.sin(a)*Y; P[w]=Math.sin(a)*X+Math.cos(a)*Y; P[A.ax]=z; return new THREE.Vector3(...P); }); const o=new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(V),M); o.renderOrder=5; group.add(o); } } draw(); }
