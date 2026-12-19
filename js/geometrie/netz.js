/* ---------- Surface Nets: SDF -> geschlossenes Dreiecksnetz ----------
   Prompt 242: Gerechnet wird nur in der Nähe der Oberfläche. Das Raster ist in Blöcke zu 3 × 3 × 3 Zellen geteilt; zuerst werden
   nur die Blockecken gerechnet. Liegt die Oberfläche sicher außerhalb eines Blocks (alle Ecken weit genug weg, gleiche Seite), wird er
   übersprungen. Läuft die Oberfläche aus einem gerechneten Block heraus, kommt der Nachbarblock dazu. Das Netz ist dasselbe wie vorher. */
const NETZ_BLOCK=3;
function polygonize(f,bb,h){
  const pad=2*h;
  const nx=Math.ceil((bb[1]-bb[0]+2*pad)/h)+1, ny=Math.ceil((bb[3]-bb[2]+2*pad)/h)+1, nz=Math.ceil((bb[5]-bb[4]+2*pad)/h)+1;
  // Raster mittig auf die Begrenzungsbox legen: Spiegelgleiche Stellen (z. B. linke und rechte Wand) liegen dann gleich im Raster
  const X0=(bb[0]+bb[1])/2-(nx-1)*h/2, Y0=(bb[2]+bb[3])/2-(ny-1)*h/2, Z0=(bb[4]+bb[5])/2-(nz-1)*h/2;
  const V=new Float32Array(nx*ny*nz), sxy=nx*ny;
  const cx=nx-1, cy=ny-1, cz=nz-1, cxy=cx*cy, S=NETZ_BLOCK, bx=Math.ceil(cx/S), by=Math.ceil(cy/S), bz=Math.ceil(cz/S), bxy=bx*by;
  const wert=(i,j,k)=>{ const o=k*sxy+j*nx+i; let v=V[o]; if(v===0){ v=f(X0+i*h,Y0+j*h,Z0+k*h); if(v===0) v=1e-6; V[o]=v; } return v; };   // 0 = noch nicht gerechnet
  const nah=S*h*1.3, aktiv=new Uint8Array(bx*by*bz), offen=[];
  for(let c=0,kb=0;kb<bz;kb++) for(let jb=0;jb<by;jb++) for(let ib=0;ib<bx;ib++,c++){ let plus=0, rein=false;
    for(let e=0;e<8;e++){ const v=wert(Math.min(nx-1,(ib+(e&1))*S),Math.min(ny-1,(jb+(e>>1&1))*S),Math.min(nz-1,(kb+(e>>2))*S)); if(v>=0) plus++; if(!(Math.abs(v)>=nah)) rein=true; }
    if(rein||plus%8){ aktiv[c]=1; offen.push(c); } }
  while(offen.length){ const c=offen.pop(), ib=c%bx, jb=((c/bx)|0)%by, kb=(c/bxy)|0;
    const i0=ib*S,i1=Math.min(nx-1,i0+S),j0=jb*S,j1=Math.min(ny-1,j0+S),k0=kb*S,k1=Math.min(nz-1,k0+S); let seiten=0, alle=0;   // je Seitenfläche zwei Bits: innen, außen
    for(let k=k0;k<=k1;k++) for(let j=j0;j<=j1;j++) for(let i=i0;i<=i1;i++){ const b=wert(i,j,k)<0?1:2; alle|=b;
      if(i===i0) seiten|=b; if(i===i1) seiten|=b<<2; if(j===j0) seiten|=b<<4; if(j===j1) seiten|=b<<6; if(k===k0) seiten|=b<<8; if(k===k1) seiten|=b<<10; }
    if(alle!==3) continue;
    const dazu=n=>{ if(!aktiv[n]){ aktiv[n]=1; offen.push(n); } };
    if((seiten&3)===3&&ib>0) dazu(c-1); if((seiten>>2&3)===3&&ib<bx-1) dazu(c+1); if((seiten>>4&3)===3&&jb>0) dazu(c-bx);
    if((seiten>>6&3)===3&&jb<by-1) dazu(c+bx); if((seiten>>8&3)===3&&kb>0) dazu(c-bxy); if((seiten>>10&3)===3&&kb<bz-1) dazu(c+bxy); }
  const vid=new Int32Array(cx*cy*cz).fill(-1), P=[];
  const CO=[[0,0,0],[1,0,0],[0,1,0],[1,1,0],[0,0,1],[1,0,1],[0,1,1],[1,1,1]];
  const ED=[[0,1],[2,3],[4,5],[6,7],[0,2],[1,3],[4,6],[5,7],[0,4],[1,5],[2,6],[3,7]];
  const val=new Float64Array(8);
  for(let k=0;k<cz;k++)for(let j=0;j<cy;j++)for(let i=0,reihe=((k/S)|0)*bxy+((j/S)|0)*bx;i<cx;i++){
    if(i%S===0&&!aktiv[reihe+i/S]){ i+=S-1; continue; }
    let mask=0;
    for(let c=0;c<8;c++){ const q=CO[c]; const v=V[(k+q[2])*sxy+(j+q[1])*nx+i+q[0]]; val[c]=v; if(v<0) mask|=1<<c; }
    if(mask===0||mask===255) continue;
    let sx=0,sy=0,sz=0,cnt=0;
    for(const e of ED){ const a=e[0],b=e[1]; if(((mask>>a)&1)===((mask>>b)&1)) continue;
      const t=val[a]/(val[a]-val[b]), A=CO[a], B=CO[b];
      sx+=A[0]+(B[0]-A[0])*t; sy+=A[1]+(B[1]-A[1])*t; sz+=A[2]+(B[2]-A[2])*t; cnt++; }
    vid[k*cxy+j*cx+i]=P.length/3;
    P.push(X0+(i+sx/cnt)*h, Y0+(j+sy/cnt)*h, Z0+(k+sz/cnt)*h);
  }
  const T=[];
  const cell=(i,j,k)=>vid[k*cxy+j*cx+i];
  // Prompt 242: Der Drehsinn folgt aus der Richtung der Rasterkante (innen → außen), nicht aus der Lage der Punkte – die konnte bei
  // stark verzogenen Vierecken täuschen, dann zeigte ein Dreieck in die falsche Richtung
  const quad=(a,b,c,d,um)=>{ if(um) T.push(a,c,b,a,d,c); else T.push(a,b,c,a,c,d); };
  for(let k=1;k<nz-1;k++)for(let j=1;j<ny-1;j++)for(let i=1,reihe=((k/S)|0)*bxy+((j/S)|0)*bx;i<nx-1;i++){
    if(!aktiv[reihe+((i/S)|0)]){ i+=S-1-i%S; continue; }
    const o=k*sxy+j*nx+i, v0=V[o], in0=v0<0;
    if(i<nx-1 && (V[o+1]<0)!==in0) quad(cell(i,j-1,k-1),cell(i,j,k-1),cell(i,j,k),cell(i,j-1,k),!in0);
    if(j<ny-1 && (V[o+nx]<0)!==in0) quad(cell(i-1,j,k-1),cell(i,j,k-1),cell(i,j,k),cell(i-1,j,k),in0);
    if(k<nz-1 && (V[o+sxy]<0)!==in0) quad(cell(i-1,j-1,k),cell(i,j-1,k),cell(i,j,k),cell(i-1,j,k),!in0);
  }
  return {pos:new Float32Array(P), idx:new Uint32Array(T), raster:true};   // raster: feine Kanten, siehe meshGeo (Prompt 244)
}
function meshStats(m){ let vol=0, area=0; const p=m.pos, t=m.idx;
  for(let q=0;q<t.length;q+=3){ const a=3*t[q],b=3*t[q+1],c=3*t[q+2];
    const ax=p[a],ay=p[a+1],az=p[a+2],bx=p[b],by=p[b+1],bz=p[b+2],cx=p[c],cy=p[c+1],cz=p[c+2];
    vol+=(ax*(by*cz-bz*cy)-ay*(bx*cz-bz*cx)+az*(bx*cy-by*cx))/6;
    const ux=bx-ax,uy=by-ay,uz=bz-az,vx=cx-ax,vy=cy-ay,vz=cz-az; area+=hyp(hyp(uy*vz-uz*vy,uz*vx-ux*vz),ux*vy-uy*vx)/2; }
  return {vol,area}; }
