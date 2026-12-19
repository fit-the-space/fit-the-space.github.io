/* ---------- Abstandsfeld eines geladenen Netzes ----------
   Rechnet im Hintergrund (feld-worker.js) und liefert danach eine Funktion f(x,y,z) in mm (negativ = innen), die sich mit
   den Formen aus formen.js verrechnen lässt (Grundlage für Gegenstück, Vereinigen, Strecken in Etappe 3).
   Rasterweite: höchstens 160 Zellen über die größte Seite, mindestens 0,5 mm. Abfrage trilinear; außerhalb des Rasters
   der Abstand zur Rasterbox plus Band. Werte über dem Band sind auf das Band begrenzt (reicht für Spiel und Wandstärke). */
function feldRasterweite(m){ const b=netzBox(m); return Math.max(0.5,Math.max(b[1]-b[0],b[3]-b[2],b[5]-b[4])/160); }
function feldBerechnen(m,h,umriss){   // h: Rasterweite (sonst feldRasterweite); umriss: auch den feinen Umriss von oben rechnen
  return new Promise((ok,fehler)=>{ let w;
    try{ w=new Worker("js/netz/feld-worker.js?v=241"); }catch(e){ fehler(new Error("Hintergrund-Rechnung nicht möglich (Seite über einen Webserver öffnen).")); return; }
    w.onmessage=e=>{ w.terminate(); ok(e.data); };
    w.onerror=e=>{ w.terminate(); fehler(new Error(e.message||"Abstandsfeld fehlgeschlagen")); };
    w.postMessage({pos:m.pos, idx:m.idx, h:h||feldRasterweite(m), umriss:!!umriss}); });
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
  // Stichproben gleichmäßig auf der Oberfläche (nach Fläche verteilt, innerhalb der Dreiecke, nicht an Ecken und Kanten –
  // dort würde der Weg nach innen sofort wieder hinausführen und eine zu dünne Wand vortäuschen)
  const f=feldFunktion(F), p=m.pos, t=m.idx, werte=[], st=F.h/3, nt=t.length/3, fl=new Float64Array(nt); let summe=0;
  for(let i=0;i<nt;i++){ const A=3*t[3*i],B=3*t[3*i+1],C=3*t[3*i+2]; const ux=p[B]-p[A],uy=p[B+1]-p[A+1],uz=p[B+2]-p[A+2],vx=p[C]-p[A],vy=p[C+1]-p[A+1],vz=p[C+2]-p[A+2];
    fl[i]=Math.hypot(uy*vz-uz*vy,uz*vx-ux*vz,ux*vy-uy*vx)/2; summe+=fl[i]; }
  let zufall=12345; const rnd=()=>((zufall=(zufall*1103515245+12345)&0x7fffffff)/0x7fffffff);
  const ziel=1500, rand=Math.min(0.25,F.h);
  for(let i=0;i<nt;i++){ let n=fl[i]/summe*ziel; const anz=Math.floor(n)+(rnd()<n-Math.floor(n)?1:0); if(!anz) continue;
    const A=3*t[3*i],B=3*t[3*i+1],C=3*t[3*i+2]; const ux=p[B]-p[A],uy=p[B+1]-p[A+1],uz=p[B+2]-p[A+2],vx=p[C]-p[A],vy=p[C+1]-p[A+1],vz=p[C+2]-p[A+2];
    let nx=uy*vz-uz*vy, ny=uz*vx-ux*vz, nz=ux*vy-uy*vx; const L=Math.hypot(nx,ny,nz)||1; nx/=L; ny/=L; nz/=L;
    for(let k=0;k<anz;k++){ let a=rnd(), b=rnd(); if(a+b>1){ a=1-a; b=1-b; } a=0.1+0.8*a; b=0.1+0.8*b*(1-a)/(1-a||1);
      const px=p[A]+a*ux+b*vx, py=p[A+1]+a*uy+b*vy, pz=p[A+2]+a*uz+b*vz; let dick=Infinity;
      for(let s=st;s<=F.band;s+=st){ if(s>rand&&f(px-nx*s,py-ny*s,pz-nz*s)>0){ dick=s; break; } }
      werte.push(dick); } }
  werte.sort((a,b)=>a-b); const v=werte[Math.floor(werte.length*0.05)];
  return {mm:v, grenze:F.band};
}

/* Umriss des Gegenstands von oben (Silhouette) als 2D-Abstandsfeld, für Mulden und Halter:
   Eine Spalte gehört zum Gegenstand, wenn darin irgendwo Material ist; Löcher im Umriss (Schraublöcher, Taschen) werden
   gefüllt. So entsteht eine Mulde, die senkrecht nach oben offen ist und keine Zapfen in Löchern stehen lässt – der
   Gegenstand lässt sich immer einlegen und herausnehmen. Abstand per 2D-Chamfer (Gewichte h, h√2). Liefert f(x,y) in mm. */
function feldSilhouette(F){
  if(F.silhouette) return F.silhouette;
  if(F.fein){ const {d,ox,oy,h,nx,ny}=F.fein;   // Prompt 241: genau gerechnet (feld-worker.js)
    return F.silhouette=(x,y)=>{ const fx=(x-ox)/h, fy=(y-oy)/h;
      if(fx<0||fy<0||fx>nx-1||fy>ny-1) return 11+h*Math.hypot(Math.max(-fx,0,fx-nx+1),Math.max(-fy,0,fy-ny+1));
      const i=Math.min(nx-2,fx|0), j=Math.min(ny-2,fy|0), u=fx-i, v=fy-j, c=j*nx+i;
      return (d[c]*(1-u)+d[c+1]*u)*(1-v)+(d[c+nx]*(1-u)+d[c+nx+1]*u)*v; }; }
  const {feld,nx,ny,nz,o,h}=F, sxy=nx*ny, N=nx*ny, innen=new Uint8Array(N);
  for(let j=0;j<ny;j++) for(let i=0;i<nx;i++){ for(let k=0;k<nz;k++) if(feld[k*sxy+j*nx+i]<0){ innen[j*nx+i]=1; break; } }
  // Löcher füllen: alles, was vom Rand aus nicht erreichbar ist, gehört dazu
  const aussen=new Uint8Array(N), st=[];
  const rein=c=>{ if(!aussen[c]&&!innen[c]){ aussen[c]=1; st.push(c); } };
  for(let i=0;i<nx;i++){ rein(i); rein((ny-1)*nx+i); } for(let j=0;j<ny;j++){ rein(j*nx); rein(j*nx+nx-1); }
  while(st.length){ const c=st.pop(), i=c%nx, j=(c/nx)|0; if(i>0) rein(c-1); if(i<nx-1) rein(c+1); if(j>0) rein(c-nx); if(j<ny-1) rein(c+nx); }
  // Abstand zur Grenze innen/außen (2D-Chamfer), Vorzeichen: innen negativ
  const d=new Float32Array(N).fill(1e9), s2=h*Math.SQRT2;
  for(let j=0;j<ny;j++) for(let i=0;i<nx;i++){ const c=j*nx+i, a=!aussen[c];
    const rand=(i>0&&!aussen[c-1]!==a)||(i<nx-1&&!aussen[c+1]!==a)||(j>0&&!aussen[c-nx]!==a)||(j<ny-1&&!aussen[c+nx]!==a); if(rand) d[c]=h/2; }
  const nb=[[-1,0,h],[0,-1,h],[-1,-1,s2],[1,-1,s2]];
  for(let j=0;j<ny;j++) for(let i=0;i<nx;i++){ const c=j*nx+i; for(const [di,dj,w] of nb){ const a=i+di,b=j+dj; if(a<0||b<0||a>=nx) continue; const v=d[b*nx+a]+w; if(v<d[c]) d[c]=v; } }
  for(let j=ny-1;j>=0;j--) for(let i=nx-1;i>=0;i--){ const c=j*nx+i; for(const [di,dj,w] of nb){ const a=i-di,b=j-dj; if(a<0||b>=ny||a>=nx) continue; const v=d[b*nx+a]+w; if(v<d[c]) d[c]=v; } }
  for(let c=0;c<N;c++) if(!aussen[c]) d[c]=-d[c];
  F.silhouette=(x,y)=>{ const fx=(x-o[0])/h, fy=(y-o[1])/h;
    if(fx<0||fy<0||fx>nx-1||fy>ny-1) return 20+h*Math.hypot(Math.max(-fx,0,fx-nx+1),Math.max(-fy,0,fy-ny+1));
    const i=Math.min(nx-2,fx|0), j=Math.min(ny-2,fy|0), u=fx-i, v=fy-j, c=j*nx+i;
    return (d[c]*(1-u)+d[c+1]*u)*(1-v)+(d[c+nx]*(1-u)+d[c+nx+1]*u)*v; };
  return F.silhouette;
}
