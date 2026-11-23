/* ---------- Abstandsfeld eines Netzes (läuft im Hintergrund, Web Worker) ----------
   Raster mit Weite h um das Netz. In einem schmalen Band (BAND Zellen) um die Oberfläche wird der genaue Abstand zum
   nächsten Dreieck gerechnet, das Vorzeichen kommt von der Außenseite dieses Dreiecks (negativ = innen).
   Außerhalb des Bands: Zellen, die vom Rand des Rasters aus erreichbar sind, liegen außen (+Band), alle anderen innen (−Band).
   So wird das Netz zu einer Funktion f(x,y,z) wie alle Formen in Fill the Space (Vereinigen = min, Abziehen = max). */
const BAND=3;
function punktDreieck(px,py,pz,a,b,c,out){
  // nächster Punkt auf dem Dreieck (Ericson, Real-Time Collision Detection)
  const abx=b[0]-a[0],aby=b[1]-a[1],abz=b[2]-a[2], acx=c[0]-a[0],acy=c[1]-a[1],acz=c[2]-a[2], apx=px-a[0],apy=py-a[1],apz=pz-a[2];
  const d1=abx*apx+aby*apy+abz*apz, d2=acx*apx+acy*apy+acz*apz;
  if(d1<=0&&d2<=0){ out[0]=a[0];out[1]=a[1];out[2]=a[2]; return; }
  const bpx=px-b[0],bpy=py-b[1],bpz=pz-b[2], d3=abx*bpx+aby*bpy+abz*bpz, d4=acx*bpx+acy*bpy+acz*bpz;
  if(d3>=0&&d4<=d3){ out[0]=b[0];out[1]=b[1];out[2]=b[2]; return; }
  const vc=d1*d4-d3*d2; if(vc<=0&&d1>=0&&d3<=0){ const v=d1/(d1-d3); out[0]=a[0]+v*abx;out[1]=a[1]+v*aby;out[2]=a[2]+v*abz; return; }
  const cpx=px-c[0],cpy=py-c[1],cpz=pz-c[2], d5=abx*cpx+aby*cpy+abz*cpz, d6=acx*cpx+acy*cpy+acz*cpz;
  if(d6>=0&&d5<=d6){ out[0]=c[0];out[1]=c[1];out[2]=c[2]; return; }
  const vb=d5*d2-d1*d6; if(vb<=0&&d2>=0&&d6<=0){ const w=d2/(d2-d6); out[0]=a[0]+w*acx;out[1]=a[1]+w*acy;out[2]=a[2]+w*acz; return; }
  const va=d3*d6-d5*d4; if(va<=0&&(d4-d3)>=0&&(d5-d6)>=0){ const w=(d4-d3)/((d4-d3)+(d5-d6)); out[0]=b[0]+w*(c[0]-b[0]);out[1]=b[1]+w*(c[1]-b[1]);out[2]=b[2]+w*(c[2]-b[2]); return; }
  const den=1/(va+vb+vc), v=vb*den, w=vc*den; out[0]=a[0]+abx*v+acx*w; out[1]=a[1]+aby*v+acy*w; out[2]=a[2]+abz*v+acz*w;
}
self.onmessage=e=>{
  const {pos,idx,h}=e.data, t0=Date.now();
  let b=[1e9,-1e9,1e9,-1e9,1e9,-1e9]; for(let i=0;i<pos.length;i+=3) for(let a=0;a<3;a++){ const x=pos[i+a]; if(x<b[2*a]) b[2*a]=x; if(x>b[2*a+1]) b[2*a+1]=x; }
  // Rand um das Netz: genug Platz für Hüllen um den Gegenstand (Wand + Spiel, bis etwa 10 mm)
  const rand=Math.max((BAND+2)*h,12), o=[b[0]-rand,b[2]-rand,b[4]-rand], nx=Math.ceil((b[1]-b[0]+2*rand)/h)+1, ny=Math.ceil((b[3]-b[2]+2*rand)/h)+1, nz=Math.ceil((b[5]-b[4]+2*rand)/h)+1;
  const N=nx*ny*nz, d=new Float32Array(N).fill(Infinity), sg=new Int8Array(N), band=BAND*h;
  const A=[0,0,0],B=[0,0,0],C=[0,0,0],q=[0,0,0];
  for(let k=0;k<idx.length;k+=3){
    for(let j=0;j<3;j++){ const P=j===0?A:j===1?B:C, s=3*idx[k+j]; P[0]=pos[s];P[1]=pos[s+1];P[2]=pos[s+2]; }
    const ux=B[0]-A[0],uy=B[1]-A[1],uz=B[2]-A[2],vx=C[0]-A[0],vy=C[1]-A[1],vz=C[2]-A[2];
    let fx=uy*vz-uz*vy, fy=uz*vx-ux*vz, fz=ux*vy-uy*vx; const L=Math.hypot(fx,fy,fz); if(L<1e-12) continue; fx/=L; fy/=L; fz/=L;
    const i0=Math.max(0,Math.floor((Math.min(A[0],B[0],C[0])-band-o[0])/h)), i1=Math.min(nx-1,Math.ceil((Math.max(A[0],B[0],C[0])+band-o[0])/h));
    const j0=Math.max(0,Math.floor((Math.min(A[1],B[1],C[1])-band-o[1])/h)), j1=Math.min(ny-1,Math.ceil((Math.max(A[1],B[1],C[1])+band-o[1])/h));
    const k0=Math.max(0,Math.floor((Math.min(A[2],B[2],C[2])-band-o[2])/h)), k1=Math.min(nz-1,Math.ceil((Math.max(A[2],B[2],C[2])+band-o[2])/h));
    for(let kk=k0;kk<=k1;kk++){ const z=o[2]+kk*h; for(let jj=j0;jj<=j1;jj++){ const y=o[1]+jj*h, base=(kk*ny+jj)*nx; for(let ii=i0;ii<=i1;ii++){
      const x=o[0]+ii*h; punktDreieck(x,y,z,A,B,C,q); const dx=x-q[0],dy=y-q[1],dz=z-q[2], dist=Math.hypot(dx,dy,dz);
      const c=base+ii; if(dist<d[c]-1e-9){ d[c]=dist; const s=dx*fx+dy*fy+dz*fz; sg[c]=s>=0?1:-1; } } } }
  }
  // Außen: Flutfüllung vom Rand des Rasters durch alle Zellen außerhalb des Bands
  const aussen=new Uint8Array(N), stapel=[];
  const rein=c=>{ if(!aussen[c]&&!(d[c]<=band)){ aussen[c]=1; stapel.push(c); } };
  for(let kk=0;kk<nz;kk++) for(let jj=0;jj<ny;jj++) for(let ii=0;ii<nx;ii++) if(ii===0||jj===0||kk===0||ii===nx-1||jj===ny-1||kk===nz-1) rein((kk*ny+jj)*nx+ii);
  while(stapel.length){ const c=stapel.pop(), ii=c%nx, jj=((c/nx)|0)%ny, kk=(c/(nx*ny))|0;
    if(ii>0) rein(c-1); if(ii<nx-1) rein(c+1); if(jj>0) rein(c-nx); if(jj<ny-1) rein(c+nx); if(kk>0) rein(c-nx*ny); if(kk<nz-1) rein(c+nx*ny); }
  // Abstand außerhalb des Bands: Chamfer-Abstandstransformation (zwei Durchläufe über die 26 Nachbarn, Gewichte h, h√2, h√3).
  // Damit lassen sich auch Hüllen um den Gegenstand rechnen, die dicker als das Band sind (Halter um den Gegenstand).
  const s2=h*Math.SQRT2, s3=h*Math.sqrt(3), sxy=nx*ny, nb=[];
  for(let dk=-1;dk<=1;dk++) for(let dj=-1;dj<=1;dj++) for(let di=-1;di<=1;di++){ const n=Math.abs(di)+Math.abs(dj)+Math.abs(dk); if(n) nb.push([di,dj,dk,n===1?h:n===2?s2:s3]); }
  const vor=nb.filter(([di,dj,dk])=>dk<0||(dk===0&&(dj<0||(dj===0&&di<0)))), rueck=nb.filter(x=>!vor.includes(x));
  const pass=(liste,start,ende,schritt)=>{ for(let kk=start[2];kk!==ende[2];kk+=schritt) for(let jj=start[1];jj!==ende[1];jj+=schritt) for(let ii=start[0];ii!==ende[0];ii+=schritt){
    const c=kk*sxy+jj*nx+ii; let v=d[c];
    for(const [di,dj,dk,wt] of liste){ const a=ii+di,b2=jj+dj,cc=kk+dk; if(a<0||b2<0||cc<0||a>=nx||b2>=ny||cc>=nz) continue; const w2=d[cc*sxy+b2*nx+a]+wt; if(w2<v) v=w2; }
    d[c]=v; } };
  pass(vor,[0,0,0],[nx,ny,nz],1); pass(rueck,[nx-1,ny-1,nz-1],[-1,-1,-1],-1);
  const feld=new Float32Array(N); let innen=0;
  for(let c=0;c<N;c++){ const dd=isFinite(d[c])?d[c]:band; if(d[c]<=band) feld[c]=sg[c]*dd; else if(aussen[c]) feld[c]=dd; else { feld[c]=-dd; innen++; } }
  self.postMessage({feld,o,h,nx,ny,nz,band,innen,ms:Date.now()-t0},[feld.buffer]);
};
