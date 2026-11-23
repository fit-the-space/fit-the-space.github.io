/* ---------- Abstandsfeld eines geladenen Netzes ----------
   Rechnet im Hintergrund (feld-worker.js) und liefert danach eine Funktion f(x,y,z) in mm (negativ = innen), die sich mit
   den Formen aus formen.js verrechnen lässt (Grundlage für Gegenstück, Vereinigen, Strecken in Etappe 3).
   Rasterweite: höchstens 160 Zellen über die größte Seite, mindestens 0,5 mm. Abfrage trilinear; außerhalb des Rasters
   der Abstand zur Rasterbox plus Band. Werte über dem Band sind auf das Band begrenzt (reicht für Spiel und Wandstärke). */
function feldRasterweite(m){ const b=netzBox(m); return Math.max(0.5,Math.max(b[1]-b[0],b[3]-b[2],b[5]-b[4])/160); }
function feldBerechnen(m){
  return new Promise((ok,fehler)=>{ let w;
    try{ w=new Worker("js/netz/feld-worker.js?v=11"); }catch(e){ fehler(new Error("Hintergrund-Rechnung nicht möglich (Seite über einen Webserver öffnen).")); return; }
    w.onmessage=e=>{ w.terminate(); ok(e.data); };
    w.onerror=e=>{ w.terminate(); fehler(new Error(e.message||"Abstandsfeld fehlgeschlagen")); };
    w.postMessage({pos:m.pos, idx:m.idx, h:feldRasterweite(m)}); });
}
function feldFunktion(F){
  const {feld,o,h,nx,ny,nz,band}=F, sxy=nx*ny;
  return (x,y,z)=>{
    const fx=(x-o[0])/h, fy=(y-o[1])/h, fz=(z-o[2])/h;
    if(fx<0||fy<0||fz<0||fx>nx-1||fy>ny-1||fz>nz-1){
      const dx=Math.max(-fx,0,fx-(nx-1)), dy=Math.max(-fy,0,fy-(ny-1)), dz=Math.max(-fz,0,fz-(nz-1)); return band+h*Math.hypot(dx,dy,dz); }
    const i=Math.min(nx-2,fx|0), j=Math.min(ny-2,fy|0), k=Math.min(nz-2,fz|0), u=fx-i, v=fy-j, w=fz-k, c=k*sxy+j*nx+i;
    const c00=feld[c]*(1-u)+feld[c+1]*u, c10=feld[c+nx]*(1-u)+feld[c+nx+1]*u, c01=feld[c+sxy]*(1-u)+feld[c+sxy+1]*u, c11=feld[c+sxy+nx]*(1-u)+feld[c+sxy+nx+1]*u;
    return (c00*(1-v)+c10*v)*(1-w)+(c01*(1-v)+c11*v)*w;
  };
}
/* Dünnste Stelle eines Netzes: an Stichproben der Eckpunkte entlang der Innennormalen laufen, bis das Feld wieder
   positiv wird. Gemessen wird nur bis zur Bandbreite; was dicker ist, zählt als „dick genug“. Liefert mm (5-%-Wert). */
function netzWandstaerke(m,F){
  const f=feldFunktion(F), p=m.pos, t=m.idx, nv=p.length/3, vn=new Float32Array(p.length);
  for(let q=0;q<t.length;q+=3){ const A=3*t[q],B=3*t[q+1],C=3*t[q+2];
    const ux=p[B]-p[A],uy=p[B+1]-p[A+1],uz=p[B+2]-p[A+2],vx=p[C]-p[A],vy=p[C+1]-p[A+1],vz=p[C+2]-p[A+2];
    const nx=uy*vz-uz*vy, ny=uz*vx-ux*vz, nz=ux*vy-uy*vx; for(const s of [A,B,C]){ vn[s]+=nx; vn[s+1]+=ny; vn[s+2]+=nz; } }
  const schritt=Math.max(1,Math.floor(nv/1500)), werte=[], st=F.h/3;
  for(let i=0;i<nv;i+=schritt){ const L=Math.hypot(vn[3*i],vn[3*i+1],vn[3*i+2]); if(L<1e-12) continue;
    const n=[vn[3*i]/L,vn[3*i+1]/L,vn[3*i+2]/L]; let dick=Infinity;
    for(let s=st;s<=F.band;s+=st){ if(f(p[3*i]-n[0]*s,p[3*i+1]-n[1]*s,p[3*i+2]-n[2]*s)>0){ dick=s; break; } }
    werte.push(dick); }
  werte.sort((a,b)=>a-b); const v=werte[Math.floor(werte.length*0.05)];
  return {mm:v, grenze:F.band};
}
