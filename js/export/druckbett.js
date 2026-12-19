/* ---------- Druckbett: mehrere Teile zusammen drucken (Prompt 50) ----------
   Die Teile werden in ihre Druckrichtung gedreht, nebeneinander aufs Druckbett gelegt (auch um 90° gedreht) und, wenn eines nicht
   reicht, auf weitere Druckbetten verteilt. Ein Teil, das größer als der Drucker ist, liegt allein auf seinem Bett (gross). */
const BETT_ABSTAND=5, BETT_RAND=5;   // mm zwischen den Teilen und zum Rand (Platz für den Rand, den viele Slicer dazudrucken)

// Netz so drehen, dass die Druckseite unten liegt: {w,d,h} und drehen(netz) → Netz mit der Ecke bei 0,0,0.
// drehen gilt auch für die Beschriftung, sie bleibt an ihrem Platz auf dem Teil.
function druckNetz(mesh,dir){
  const dreh=dir==="Rückwand unten"?(x,y,z)=>[x,-z,y]:dir==="Seitlich liegend"?(x,y,z)=>[y,z,x]:dir==="Oberseite unten"?(x,y,z)=>[x,-y,-z]:(x,y,z)=>[x,y,z];
  const min=[1e9,1e9,1e9], max=[-1e9,-1e9,-1e9], p=mesh.pos;
  for(let i=0;i<p.length;i+=3){ const q=dreh(p[i],p[i+1],p[i+2]); for(let a=0;a<3;a++){ if(q[a]<min[a]) min[a]=q[a]; if(q[a]>max[a]) max[a]=q[a]; } }
  const drehen=m=>{ const o=new Float32Array(m.pos.length); for(let i=0;i<o.length;i+=3){ const q=dreh(m.pos[i],m.pos[i+1],m.pos[i+2]); for(let a=0;a<3;a++) o[i+a]=q[a]-min[a]; } return {pos:o,idx:m.idx}; };
  return {w:max[0]-min[0],d:max[1]-min[1],h:max[2]-min[2],drehen};
}
// Gedrehtes Netz an seinen Platz p={x,y,rot} auf dem Bett legen; rot = 1 dreht um 90°
function aufsBett(m,lage,p){
  const o=new Float32Array(m.pos.length);
  for(let i=0;i<o.length;i+=3){ const x=m.pos[i], y=m.pos[i+1]; o[i]=p.x+(p.rot?lage.d-y:x); o[i+1]=p.y+(p.rot?x:y); o[i+2]=m.pos[i+2]; }
  return {pos:o,idx:m.idx};
}
/* Stücke [{t,i,w,d,h}] auf Druckbetten verteilen, große zuerst. Jedes kommt so weit nach vorne und links wie möglich; am Ende rückt
   alles in die Mitte des Betts. Liefert [{teile:[{t,i,x,y,w,d,rot}], gross}] */
function bettenPacken(stuecke,bett){
  const TOL=0.3, betten=[], frei=(b,x,y,w,d)=>!b.teile.some(o=>x<o.x+o.w+BETT_ABSTAND-0.01&&o.x<x+w+BETT_ABSTAND-0.01&&y<o.y+o.d+BETT_ABSTAND-0.01&&o.y<y+d+BETT_ABSTAND-0.01);
  const platz=(b,s)=>{ let best=null;
    const xs=[BETT_RAND,...b.teile.map(o=>o.x+o.w+BETT_ABSTAND)], ys=[BETT_RAND,...b.teile.map(o=>o.y+o.d+BETT_ABSTAND)];
    for(const rot of [0,1]){ const w=rot?s.d:s.w, d=rot?s.w:s.d;
      for(const y of ys) for(const x of xs){ if(x+w>bett.x-BETT_RAND+TOL||y+d>bett.y-BETT_RAND+TOL||!frei(b,x,y,w,d)) continue;
        if(!best||y+d<best.y+best.d-0.01||(Math.abs(y+d-best.y-best.d)<=0.01&&x<best.x)) best={t:s.t,i:s.i,x,y,w,d,rot,h:s.h}; } }
    return best; };
  for(const s of [...stuecke].sort((a,b)=>Math.max(b.w,b.d)-Math.max(a.w,a.d)||b.w*b.d-a.w*a.d)){
    let p=null; if(s.h<=bett.z+TOL) for(const b of betten){ if(b.voll) continue; p=platz(b,s); if(p){ b.teile.push(p); break; } }
    if(p) continue;
    const neu={teile:[]}; betten.push(neu); if(s.h<=bett.z+TOL) p=platz(neu,s);
    // Ohne Rand: passt es genau aufs Bett, sonst ist es zu groß
    if(!p){ const gerade=s.w<=bett.x+TOL&&s.d<=bett.y+TOL, quer=s.d<=bett.x+TOL&&s.w<=bett.y+TOL, rot=!gerade&&quer?1:0; neu.voll=true; neu.gross=!(gerade||quer)||s.h>bett.z+TOL; p={t:s.t,i:s.i,x:0,y:0,w:rot?s.d:s.w,d:rot?s.w:s.d,rot,h:s.h}; }
    neu.teile.push(p); }
  for(const b of betten){ const x0=Math.min(...b.teile.map(p=>p.x)), x1=Math.max(...b.teile.map(p=>p.x+p.w)), y0=Math.min(...b.teile.map(p=>p.y)), y1=Math.max(...b.teile.map(p=>p.y+p.d));
    for(const p of b.teile){ p.x+=(bett.x-x0-x1)/2; p.y+=(bett.y-y0-y1)/2; } }
  /* Prompt 188: Die Vorschau schaut von vorne. Stehen hohe Teile vorne (das große Teil kommt beim Packen zuerst nach vorne),
     verdecken sie die kleinen dahinter (Winkel hinter der Box). Dann wird das Bett von vorne nach hinten (und von links nach rechts) gespiegelt –
     gedruckt wird genauso, nur hohe Teile stehen hinten. */
  for(const b of betten){ if(b.teile.length<2) continue; const n=b.teile.length, my=b.teile.reduce((s,p)=>s+p.y+p.d/2,0)/n, mh=b.teile.reduce((s,p)=>s+(p.h||0),0)/n;
    if(b.teile.reduce((s,p)=>s+(p.y+p.d/2-my)*((p.h||0)-mh),0)<0) for(const p of b.teile) p.y=bett.y-p.y-p.d;
    // Ebenso von links nach rechts: Die Kamera steht vorne links, hohe Teile kommen nach rechts
    const mx=b.teile.reduce((s,p)=>s+p.x+p.w/2,0)/n; if(b.teile.reduce((s,p)=>s+(p.x+p.w/2-mx)*((p.h||0)-mh),0)<0) for(const p of b.teile) p.x=bett.x-p.x-p.w; }
  return betten;
}
