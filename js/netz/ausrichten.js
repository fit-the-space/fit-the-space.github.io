/* ---------- Ausrichten und kleine Löcher schließen (F6) ----------
   Ausrichten: Die ebene Fläche, auf der das Teil stehen kann (alle anderen Punkte liegen darüber), kommt nach unten
   auf z = 0 – die, bei der Auflage minus Überhang am größten ist (Prompt 91). Danach wird um die senkrechte Achse so gedreht, dass die Grundfläche möglichst klein ist, und das Teil in die
   Ecke x = 0, y = 0 geschoben (Koordinaten wie in Fill the Space).
   Löcher: Ränder (Kanten mit nur einem Dreieck) werden zu Schleifen verbunden. Schleifen bis LOCH_MAX mm Umfang werden mit
   einem Fächer geschlossen; größere bleiben offen und gelten als unsicher gescannt. */
const LOCH_MAX=30;

function netzNormalen(m){ const p=m.pos, t=m.idx, n=new Float32Array(t.length), fl=new Float32Array(t.length/3);
  for(let q=0;q<t.length;q+=3){ const A=3*t[q],B=3*t[q+1],C=3*t[q+2];
    const ux=p[B]-p[A],uy=p[B+1]-p[A+1],uz=p[B+2]-p[A+2],vx=p[C]-p[A],vy=p[C+1]-p[A+1],vz=p[C+2]-p[A+2];
    const nx=uy*vz-uz*vy, ny=uz*vx-ux*vz, nz=ux*vy-uy*vx, L=Math.hypot(nx,ny,nz)||1;
    n[q]=nx/L; n[q+1]=ny/L; n[q+2]=nz/L; fl[q/3]=L/2; }
  return {n,fl}; }

/* Drehung als 3×3-Matrix (Zeilen), die Vektor a auf Vektor b dreht (Rodrigues) */
function drehungVonNach(a,b){
  const v=[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]], c=a[0]*b[0]+a[1]*b[1]+a[2]*b[2], s=Math.hypot(...v);
  if(s<1e-9) return c>0?[[1,0,0],[0,1,0],[0,0,1]]:[[1,0,0],[0,-1,0],[0,0,-1]];
  const k=v.map(x=>x/s), K=[[0,-k[2],k[1]],[k[2],0,-k[0]],[-k[1],k[0],0]], KK=K.map(r=>[0,1,2].map(j=>r[0]*K[0][j]+r[1]*K[1][j]+r[2]*K[2][j]));
  return [0,1,2].map(i=>[0,1,2].map(j=>(i===j?1:0)+s*K[i][j]+(1-c)*KK[i][j])); }
function drehen(m,R){ const p=m.pos; for(let i=0;i<p.length;i+=3){ const x=p[i],y=p[i+1],z=p[i+2];
  p[i]=R[0][0]*x+R[0][1]*y+R[0][2]*z; p[i+1]=R[1][0]*x+R[1][1]*y+R[1][2]*z; p[i+2]=R[2][0]*x+R[2][1]*y+R[2][2]*z; } }

// aufrecht (Prompt 79, Fuß darunter): nicht kippen – oben bleibt oben wie in der Datei; nur um die Hochachse drehen und in die Ecke schieben
// stand (Prompt 96): vom Nutzer gewählte Richtung in Datei-Koordinaten, die nach unten soll – geht vor allem anderen.
// Rückgabe R: gesamte Drehung (Datei → jetzt), damit sich eine Richtung aus der Vorschau in die Datei zurückrechnen lässt.
// unsicher: die ebene Auflage ist klein gegenüber der Grundfläche (z. B. Auto auf der Seitenwand) – die App fragt dann nach.
const matMal=(A,B)=>[0,1,2].map(i=>[0,1,2].map(j=>A[i][0]*B[0][j]+A[i][1]*B[1][j]+A[i][2]*B[2][j]));
// liegend (Prompt 144, Fach): so hinlegen, dass das Teil möglichst flach ist (z. B. Schraubendreher auf der Seite statt auf dem Griff)
function ausrichten(m,aufrecht=false,stand=null,liegend=false){
  // Prompt 242 (Mulde in der Box): wie sonst auf die größte ebene Fläche, aber nicht hochkant. Ist das Teil dann mehr als 2,5-mal so hoch
  // wie breit (Schraubendreher auf dem Griff), liegt es stattdessen flach; gelegt: für den Text bei „Standfläche“.
  if(liegend==="mulde"){ liegend=false; if(!aufrecht&&!stand){ const p0=Array.from(m.pos), r=ausrichten(m), b=netzBox(m);
    if(b[5]-b[4]<=2.5*Math.max(b[1]-b[0],b[3]-b[2])) return r; for(let i=0;i<p0.length;i++) m.pos[i]=p0[i];
    return {...ausrichten(m,false,null,"liegend"),gelegt:true}; } }
  // Prompt 196: Ohne sichere ebene Auflage (Löffel, Gabel …) nicht auf die Spitze stellen, sondern so flach wie möglich hinlegen.
  // Die App fragt trotzdem nach („Steht das Teil richtig?“), deshalb bleibt unsicher gesetzt.
  if(!aufrecht&&!stand&&!liegend){ const p0=Array.from(m.pos), r=ausrichten(m,false,null,"pruefen");
    if(!r.unsicher) return r; for(let i=0;i<p0.length;i++) m.pos[i]=p0[i];
    return {...ausrichten(m,false,null,"liegend"),unsicher:true}; }
  if(liegend==="pruefen") liegend=false;
  const {n,fl}=netzNormalen(m), p=m.pos, t=m.idx, b=netzBox(m), groesse=Math.hypot(b[1]-b[0],b[3]-b[2],b[5]-b[4]);
  // Normalen in Fächer (je 6°) sortieren, Fläche je Fach aufsummieren
  const faecher=new Map();
  for(let i=0;i<fl.length;i++){ const nx=n[3*i],ny=n[3*i+1],nz=n[3*i+2];
    const k=Math.round(Math.acos(Math.max(-1,Math.min(1,nz)))/0.105)+":"+Math.round((Math.atan2(ny,nx)+Math.PI)/0.105*Math.max(0.2,Math.sqrt(1-nz*nz)));
    let f=faecher.get(k); if(!f){ f={a:0,x:0,y:0,z:0}; faecher.set(k,f); } f.a+=fl[i]; f.x+=nx*fl[i]; f.y+=ny*fl[i]; f.z+=nz*fl[i]; }
  // Kandidaten: die größten Fächer und die sechs Achsrichtungen (Scans sind oft schon fast richtig gedreht).
  // Für jede Richtung zählt nur die Fläche, die ganz außen in einer Ebene liegt (Auflagefläche); Rauschen wird mit
  // Toleranz (1,5 % der Größe, Normale bis etwa 25° schief) aufgefangen. Danach wird die Richtung an dieser Fläche nachgeschärft.
  const kand=[...faecher.values()].sort((x,y)=>y.a-x.a).slice(0,12).map(f=>{ const L=Math.hypot(f.x,f.y,f.z)||1; return [f.x/L,f.y/L,f.z/L]; });
  kand.push([0,0,-1],[0,0,1],[1,0,0],[-1,0,0],[0,1,0],[0,-1,0]);
  const tol=Math.max(0.3,groesse*0.015);
  const auflage=d=>{ let max=-1e9; for(let i=0;i<p.length;i+=3) max=Math.max(max,p[i]*d[0]+p[i+1]*d[1]+p[i+2]*d[2]);
    let a=0, sx=0,sy=0,sz=0;
    for(let i=0;i<fl.length;i++){ const nd=n[3*i]*d[0]+n[3*i+1]*d[1]+n[3*i+2]*d[2]; if(nd<0.9) continue;
      let innen=true; for(let j=0;j<3;j++){ const A=3*t[3*i+j]; if(max-(p[A]*d[0]+p[A+1]*d[1]+p[A+2]*d[2])>tol){ innen=false; break; } }
      if(innen){ a+=fl[i]; sx+=n[3*i]*fl[i]; sy+=n[3*i+1]*fl[i]; sz+=n[3*i+2]*fl[i]; } }
    const L=Math.hypot(sx,sy,sz); return {a, d:L>1e-9?[sx/L,sy/L,sz/L]:d}; };
  /* Prompt 91: Nicht nur die Auflage zählt, auch der Überhang (Flächen, die steiler als 45° nach unten zeigen und nicht aufliegen).
     Sonst legt sich eine Vase mit kleinem Fuß auf ihren Bauch: Dort ist der Streifen innerhalb der Toleranz größer als der Fuß,
     aber die ganze Unterseite des Bauchs hängt in der Luft. Bewertung = Auflage − Überhang. */
  const ueberhang=d=>{ let max=-1e9; for(let i=0;i<p.length;i+=3) max=Math.max(max,p[i]*d[0]+p[i+1]*d[1]+p[i+2]*d[2]);
    let o=0; for(let i=0;i<fl.length;i++){ const nd=n[3*i]*d[0]+n[3*i+1]*d[1]+n[3*i+2]*d[2]; if(nd<0.707) continue;
      const A=3*t[3*i]; if(max-(p[A]*d[0]+p[A+1]*d[1]+p[A+2]*d[2])>tol) o+=fl[i]; }
    return o; };
  let wahl=null; const gesamt=fl.reduce((s,a)=>s+a,0);
  if(stand){ const L=Math.hypot(...stand)||1, d0=stand.map(x=>x/L), r=auflage(d0);
    // an der Auflagefläche nachschärfen, aber nur wenn sie fast in dieselbe Richtung zeigt (sonst kippt ein Rad das Teil schief)
    const nah=r.a>0&&r.d[0]*d0[0]+r.d[1]*d0[1]+r.d[2]*d0[2]>0.985; wahl={d:nah?r.d:d0,aussen:r.a,wert:0}; }
  else if(liegend){ const hoehe=d=>{ let a=1e9,z=-1e9; for(let i=0;i<p.length;i+=3){ const s=p[i]*d[0]+p[i+1]*d[1]+p[i+2]*d[2]; if(s<a)a=s; if(s>z)z=s; } return z-a; };
    // Prompt 148: „stehend“ (Köcher) – die längste Richtung senkrecht (Löffel, Kochlöffel, Pinsel); dazu die Hauptachse der Punkte,
    // weil lange, gebogene Teile keine ebene Fläche quer zur Länge haben
    // Prompt 149: „stecken“ (Lose im Köcher) – wie stehend, aber mit dem dünnen Ende nach unten (Löffel mit dem Stiel)
    // Prompt 172: „aufrecht“ (In seiner Form) – wie stehend, aber nur auf einer ebenen Fläche (ohne Hauptachse): Die Fernbedienung
    // steht auf ihrer Stirnseite, der Akkuschrauber auf dem Akku statt schief
    const hoch=liegend==="stehend"||liegend==="stecken"||liegend==="aufrecht";
    const K=kand.slice(); if(hoch&&liegend!=="aufrecht"){ const a=hauptachse(p); K.push(a,a.map(x=>-x)); }
    // Breite des unteren Fünftels in Richtung d (d zeigt nach unten): mittlerer Abstand der Punkte von ihrer Mitte quer zu d
    const breiteUnten=d=>{ let max=-1e9,min=1e9; for(let i=0;i<p.length;i+=3){ const s=p[i]*d[0]+p[i+1]*d[1]+p[i+2]*d[2]; if(s>max)max=s; if(s<min)min=s; }
      const grenze=max-(max-min)*0.2, P=[]; for(let i=0;i<p.length;i+=3){ const s=p[i]*d[0]+p[i+1]*d[1]+p[i+2]*d[2]; if(s>=grenze) P.push([p[i]-s*d[0],p[i+1]-s*d[1],p[i+2]-s*d[2]]); }
      if(!P.length) return 0; const m=[0,1,2].map(j=>P.reduce((a,q)=>a+q[j],0)/P.length); return P.reduce((a,q)=>a+Math.hypot(q[0]-m[0],q[1]-m[1],q[2]-m[2]),0)/P.length; };
    const H=K.map(d=>({d,h:hoehe(d)})), hmin=Math.min(...H.map(x=>x.h)), hmax=Math.max(...H.map(x=>x.h));
    for(const {d,h} of H){ if(hoch?h<hmax*0.97-0.5:h>hmin*1.03+0.5) continue; const r=auflage(d), nah=r.a>0&&r.d[0]*d[0]+r.d[1]*d[1]+r.d[2]*d[2]>0.985;
      const wert=liegend==="stecken"?-breiteUnten(d):r.a-ueberhang(d)+(hoch?h*1e-6:0);
      if(!wahl||wert>wahl.wert) wahl={d:liegend!=="stecken"&&nah?r.d:d,aussen:Math.max(r.a,1e-6),wert}; } }
  else{
    for(const d of kand){ let r=auflage(d); if(r.a>0){ const r2=auflage(r.d); if(r2.a>=r.a*0.9) r=r2; }
      if(!(r.a>0)) continue;
      const wert=r.a-ueberhang(r.d);
      if(!wahl||wert>wahl.wert+gesamt*0.01) wahl={d:r.d,aussen:r.a,wert}; } }
  let gedreht=false, R=[[1,0,0],[0,1,0],[0,0,1]];
  if((stand||!aufrecht)&&wahl&&(stand||wahl.aussen>0)){ R=drehungVonNach(wahl.d,[0,0,-1]); drehen(m,R); gedreht=Math.abs(wahl.d[2]+1)>1e-3; }
  // Um die Hochachse drehen: kleinste Grundfläche (Stichprobe der Punkte, 1°-Schritte)
  const schritt=Math.max(1,Math.floor(p.length/3/4000)), xs=[], ys=[];
  for(let i=0;i<p.length;i+=3*schritt){ xs.push(p[i]); ys.push(p[i+1]); }
  let best=0, bestA=Infinity;
  for(let g=0;g<90;g++){ const w=g*Math.PI/180, c=Math.cos(w), s=Math.sin(w); let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;
    for(let i=0;i<xs.length;i++){ const x=c*xs[i]-s*ys[i], y=s*xs[i]+c*ys[i]; if(x<x0)x0=x; if(x>x1)x1=x; if(y<y0)y0=y; if(y>y1)y1=y; }
    const A=(x1-x0)*(y1-y0)+((x1-x0)<(y1-y0)?1e-6:0); if(A<bestA-1e-6){ bestA=A; best=w; } }
  if(best){ const c=Math.cos(best), s=Math.sin(best), Rz=[[c,-s,0],[s,c,0],[0,0,1]]; drehen(m,Rz); R=matMal(Rz,R); gedreht=true; }
  // Längere Seite entlang x
  let bb=netzBox(m); if(bb[3]-bb[2]>bb[1]-bb[0]+1e-6){ const S=[[0,-1,0],[1,0,0],[0,0,1]]; drehen(m,S); R=matMal(S,R); bb=netzBox(m); }
  for(let i=0;i<p.length;i+=3){ p[i]-=bb[0]; p[i+1]-=bb[2]; p[i+2]-=bb[4]; }
  // Unsicher, wenn die ebene Auflage weniger als 10 % der Grundfläche ausmacht (Kart auf der Seitenwand: 5 %; Quader,
  // Winkel, Adapter, Scans der Testdaten: 16 % und mehr). Zwei gleich gute Seiten (Quader oben/unten) sind dagegen kein Problem.
  const unsicher=!wahl||(wahl.aussen||0)<0.1*(bb[1]-bb[0])*(bb[3]-bb[2]);
  // liegend/stehend: die Lage folgt aus dem Bauteil (Fach, Köcher), nicht aus einer Standfläche – dann nicht nachfragen
  return {gedreht, auflage:wahl?wahl.aussen:0, R, unsicher:!stand&&!aufrecht&&!liegend&&unsicher, selbst:!!stand};
}
// Hauptachse der Punkte (längste Ausdehnung): Kovarianz, Potenzmethode
function hauptachse(p){ const n=p.length/3, schritt=Math.max(1,Math.floor(n/4000)); let mx=0,my=0,mz=0,c=0;
  for(let i=0;i<p.length;i+=3*schritt){ mx+=p[i]; my+=p[i+1]; mz+=p[i+2]; c++; } mx/=c; my/=c; mz/=c;
  const C=[[0,0,0],[0,0,0],[0,0,0]];
  for(let i=0;i<p.length;i+=3*schritt){ const v=[p[i]-mx,p[i+1]-my,p[i+2]-mz]; for(let a=0;a<3;a++) for(let b=0;b<3;b++) C[a][b]+=v[a]*v[b]; }
  let x=[0.577,0.577,0.577]; for(let k=0;k<50;k++){ const y=[0,1,2].map(a=>C[a][0]*x[0]+C[a][1]*x[1]+C[a][2]*x[2]), L=Math.hypot(...y)||1; x=y.map(v=>v/L); }
  return x; }

/* Ränder finden und kleine Löcher schließen. Liefert {geschlossen, offen:[{umfang, mitte}]} */
function loecherSchliessen(m){
  const t=m.idx, kanten=new Map();
  for(let q=0;q<t.length;q+=3) for(let j=0;j<3;j++){ const a=t[q+j], b=t[q+(j+1)%3], k=a<b?a+","+b:b+","+a; const e=kanten.get(k); if(e) e.n++; else kanten.set(k,{a,b,n:1}); }
  // Randkante a→b (Richtung wie im Dreieck); Schleife folgt next[b]
  const next=new Map(); for(const e of kanten.values()) if(e.n===1) next.set(e.a,e.b);
  const p=m.pos, neu=[], offen=[], neuePunkte=[]; let geschlossen=0; const besucht=new Set(), nv0=p.length/3;
  for(const start of next.keys()){ if(besucht.has(start)) continue;
    const schleife=[]; let v=start;
    while(v!==undefined&&!besucht.has(v)&&schleife.length<100000){ besucht.add(v); schleife.push(v); v=next.get(v); }
    if(v!==start||schleife.length<3) continue;
    let umfang=0, mx=0,my=0,mz=0;
    for(let i=0;i<schleife.length;i++){ const A=3*schleife[i], B=3*schleife[(i+1)%schleife.length]; umfang+=Math.hypot(p[B]-p[A],p[B+1]-p[A+1],p[B+2]-p[A+2]); mx+=p[A]; my+=p[A+1]; mz+=p[A+2]; }
    const L=schleife.length, mitte=[mx/L,my/L,mz/L];
    if(umfang>LOCH_MAX){ offen.push({umfang,mitte}); continue; }
    const c=nv0+neuePunkte.length/3; neuePunkte.push(...mitte);
    // Gegenrichtung zur Randkante, damit die Außenseite stimmt
    for(let i=0;i<L;i++) neu.push(schleife[(i+1)%L],schleife[i],c);
    geschlossen++; }
  if(neu.length){ const pos=new Float32Array(p.length+neuePunkte.length); pos.set(p); pos.set(neuePunkte,p.length);
    const idx=new Uint32Array(t.length+neu.length); idx.set(t); idx.set(neu,t.length); m.pos=pos; m.idx=idx; }
  return {geschlossen, offen};
}
