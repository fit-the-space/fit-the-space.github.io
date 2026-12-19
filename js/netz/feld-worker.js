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
/* Prompt 241: Umriss des Gegenstands von oben, fein und unabhängig vom groben Raster des Abstandsfelds (das ist Länge/160, bei
   einer Fernbedienung 1,25 mm – damit war das Spiel der Mulde stellenweise zu klein). Die Dreiecke werden auf ein Raster von
   meist 0,1 mm gezeichnet, Löcher im Umriss gefüllt, Spalte unter 1,8 mm geschlossen (dort bliebe sonst ein hauchdünner Steg
   stehen) und der Abstand zur Umrisslinie genau gerechnet. Das Raster liegt so, dass die Außenmaße getroffen werden. */
const UMRISS_SPALT=0.9;
function abstand2D(M,nx,ny,wert){   // Abstand jeder Zelle zur nächsten Zelle mit M===wert, in Zellen (Felzenszwalb/Huttenlocher)
  const N=nx*ny, G=1e12, d=new Float64Array(N), n=Math.max(nx,ny), f=new Float64Array(n), v=new Int32Array(n), z=new Float64Array(n+1);
  for(let c=0;c<N;c++) d[c]=M[c]===wert?0:G;
  const zeile=(start,schritt,len)=>{ for(let q=0;q<len;q++) f[q]=d[start+q*schritt]; let k=0; v[0]=0; z[0]=-Infinity; z[1]=Infinity;
    for(let q=1;q<len;q++){ let s; do{ const r=v[k]; s=((f[q]+q*q)-(f[r]+r*r))/(2*q-2*r); }while(s<=z[k]&&--k>=0); k++; v[k]=q; z[k]=s; z[k+1]=Infinity; }
    k=0; for(let q=0;q<len;q++){ while(z[k+1]<q) k++; d[start+q*schritt]=(q-v[k])*(q-v[k])+f[v[k]]; } };
  for(let i=0;i<nx;i++) zeile(i,nx,ny); for(let j=0;j<ny;j++) zeile(j*nx,1,nx);
  for(let c=0;c<N;c++) d[c]=Math.sqrt(d[c]); return d; }
function umrissFein(pos,idx,b){
  const L=b[1]-b[0], B=b[3]-b[2], rand=12; let h=Math.max(0.1,Math.sqrt((L+2*rand)*(B+2*rand)/2e6)); h=L/Math.max(1,Math.round(L/h));
  const m=Math.ceil(rand/h), nx=Math.round(L/h)+2*m, ny=Math.ceil(B/h)+2*m, ox=b[0]-(m-0.5)*h, oy=(b[2]+b[3])/2-(ny-1)*h/2, N=nx*ny; let M=new Uint8Array(N);
  for(let k=0;k<idx.length;k+=3){ const p=3*idx[k],q=3*idx[k+1],r=3*idx[k+2];
    const ax=(pos[p]-ox)/h,ay=(pos[p+1]-oy)/h,bx=(pos[q]-ox)/h,by=(pos[q+1]-oy)/h,cx=(pos[r]-ox)/h,cy=(pos[r+1]-oy)/h;
    const j0=Math.max(0,Math.ceil(Math.min(ay,by,cy)-1e-6)), j1=Math.min(ny-1,Math.floor(Math.max(ay,by,cy)+1e-6));
    for(let j=j0;j<=j1;j++){ let l=Infinity, g=-Infinity;   // Schnitt der Zeile mit den drei Kanten
      const kante=(x0,y0,x1,y1)=>{ if(Math.abs(y1-y0)<1e-9){ if(Math.abs(y0-j)<1e-6){ l=Math.min(l,x0,x1); g=Math.max(g,x0,x1); } return; }
        const t=(j-y0)/(y1-y0); if(t<-1e-6||t>1+1e-6) return; const x=x0+t*(x1-x0); if(x<l) l=x; if(x>g) g=x; };
      kante(ax,ay,bx,by); kante(bx,by,cx,cy); kante(cx,cy,ax,ay);
      const i1=Math.min(nx-1,Math.floor(g+1e-6)); for(let i=Math.max(0,Math.ceil(l-1e-6));i<=i1;i++) M[j*nx+i]=1; } }
  // Löcher füllen: alles, was vom Rand aus nicht erreichbar ist, gehört dazu
  const fuellen=M=>{ const a=new Uint8Array(N), st=[0]; a[0]=1; const rein=c=>{ if(!a[c]&&!M[c]){ a[c]=1; st.push(c); } };
    while(st.length){ const c=st.pop(), i=c%nx, j=(c/nx)|0; if(i>0) rein(c-1); if(i<nx-1) rein(c+1); if(j>0) rein(c-nx); if(j<ny-1) rein(c+nx); }
    const o=new Uint8Array(N); for(let c=0;c<N;c++) o[c]=a[c]?0:1; return o; };
  M=fuellen(M);
  // Schmale Spalte schließen: um UMRISS_SPALT wachsen und wieder schrumpfen; der Umriss selbst bleibt
  const r=UMRISS_SPALT/h, weg=abstand2D(M,nx,ny,1), dick=new Uint8Array(N); for(let c=0;c<N;c++) dick[c]=weg[c]<=r?1:0;
  const zu=abstand2D(dick,nx,ny,0); for(let c=0;c<N;c++) if(zu[c]>r+0.5) M[c]=1;
  M=fuellen(M);
  const aus=abstand2D(M,nx,ny,1), ein=abstand2D(M,nx,ny,0); let d=new Float32Array(N);
  for(let c=0;c<N;c++) d[c]=h*(M[c]?0.5-ein[c]:aus[c]-0.5);
  // Treppen des Rasters an schrägen Kanten glätten
  for(let k=0;k<2;k++) for(const s of [1,nx]){ const e=new Float32Array(d); for(let j=1;j<ny-1;j++) for(let i=1;i<nx-1;i++){ const c=j*nx+i; e[c]=(d[c-s]+2*d[c]+d[c+s])/4; } d=e; }
  return {d,ox,oy,h,nx,ny}; }
self.onmessage=e=>{
  const {pos,idx,h,umriss}=e.data, t0=Date.now();
  let b=[1e9,-1e9,1e9,-1e9,1e9,-1e9]; for(let i=0;i<pos.length;i+=3) for(let a=0;a<3;a++){ const x=pos[i+a]; if(x<b[2*a]) b[2*a]=x; if(x>b[2*a+1]) b[2*a+1]=x; }
  // Rand um das Netz: genug Platz für Hüllen um den Gegenstand (Wand + Spiel, bis etwa 10 mm)
  const rand=Math.max((BAND+2)*h,12), o=[b[0]-rand,b[2]-rand,b[4]-rand], nx=Math.ceil((b[1]-b[0]+2*rand)/h)+1, ny=Math.ceil((b[3]-b[2]+2*rand)/h)+1, nz=Math.ceil((b[5]-b[4]+2*rand)/h)+1;
  const N=nx*ny*nz, d=new Float32Array(N).fill(Infinity), sg=new Int8Array(N), steil=new Float32Array(N), band=BAND*h;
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
      const c=base+ii; if(dist>d[c]+1e-5) continue; const s=dx*fx+dy*fy+dz*fz, st=dist>0?Math.abs(s)/dist:1;
      // Prompt 241: Liegt der nächste Punkt auf einer Kante, sind mehrere Dreiecke gleich nah. Dann gilt das, auf das man am
      // steilsten schaut – das zuerst gefundene konnte innen und außen vertauschen (Zapfen an scharfen Kanten).
      if(dist<d[c]-1e-5||st>steil[c]){ steil[c]=st; sg[c]=s>=0?1:-1; } if(dist<d[c]) d[c]=dist; } } }
  }
  // Einzelne Ausreißer (nadeldünne Dreiecke): Zwischen zwei Nachbarzellen liegt nur dann Oberfläche, wenn ihre Abstände zusammen
  // höchstens eine Rasterweite ergeben. Widerspricht eine Zelle so den meisten Nachbarn, ist ihr Vorzeichen falsch.
  for(let lauf=0;lauf<3;lauf++){ const falsch=[];
    for(let kk=1;kk<nz-1;kk++) for(let jj=1;jj<ny-1;jj++) for(let ii=1;ii<nx-1;ii++){ const c=(kk*ny+jj)*nx+ii; if(!(d[c]<=band)) continue; let gegen=0, mit=0;
      for(const n of [c-1,c+1,c-nx,c+nx,c-nx*ny,c+nx*ny]) if(d[n]<=band&&d[c]+d[n]>h*1.001){ if(sg[n]===sg[c]) mit++; else gegen++; }
      if(gegen>=3&&gegen>mit) falsch.push(c); }
    if(!falsch.length) break; for(const c of falsch) sg[c]=-sg[c]; }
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
  const fein=umriss?umrissFein(pos,idx,b):null;
  self.postMessage({feld,o,h,nx,ny,nz,band,innen,fein,ms:Date.now()-t0},fein?[feld.buffer,fein.d.buffer]:[feld.buffer]);
};
