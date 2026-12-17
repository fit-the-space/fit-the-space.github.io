/* ---------- Umriss vom Foto (Prompt 118): rechnen, ohne Oberfläche ----------
   Der Gegenstand liegt auf einem Blatt Papier bekannter Größe. Schritte:
   1 blattFinden: die vier Ecken des Blatts im Foto (hellste große viereckige Fläche).
   2 homographie: Abbildung Blatt (mm) → Foto (Pixel). Damit sind schräge Fotos gerade und der Maßstab ist bekannt.
   3 blattEntzerren: das Blatt von oben, FOTO_RASTER Pixel je mm.
   4 blattAbweichung: wie stark jeder Punkt vom Papier abweicht (das Papier darf ungleich beleuchtet sein).
   5 blattKanten: wie scharf sich das Bild an jedem Punkt ändert (Prompt 119: ein Schatten ist weich, ein Gegenstand scharf).
   6 umrissWaehlen: probiert Abweichung und Kanten und nimmt den größten Umriss, der auf scharfen Kanten liegt.
   7 umrissFinden: geschlossener Umriss in mm.
   Alles läuft im Gerät, das Foto wird weder gespeichert noch hochgeladen. Bild = {data (RGBA), w, h}. */
const BLAETTER={a4:["A4",297,210],a5:["A5",210,148],a3:["A3",420,297]};
const FOTO_RASTER=3, FOTO_RAND=2.5;   // Pixel je mm; so viele mm am Blattrand zählen nicht (Papierkante, kleine Fehler der Ecken)

// Gleichungssystem lösen (Gauß mit Zeilentausch); A wird verändert, rechte Seite steht in der letzten Spalte
function gleichungenLoesen(A){ const n=A.length;
  for(let i=0;i<n;i++){ let p=i; for(let r=i+1;r<n;r++) if(Math.abs(A[r][i])>Math.abs(A[p][i])) p=r; [A[i],A[p]]=[A[p],A[i]]; if(Math.abs(A[i][i])<1e-12) return null;
    for(let r=0;r<n;r++){ if(r===i) continue; const f=A[r][i]/A[i][i]; for(let c=i;c<=n;c++) A[r][c]-=f*A[i][c]; } }
  return A.map((z,i)=>z[n]/z[i]); }
// Abbildung, die die vier Punkte von[i] auf nach[i] legt: 8 Zahlen, die neunte ist 1
function homographie(von,nach){ const A=[];
  von.forEach(([x,y],i)=>{ const [u,v]=nach[i]; A.push([x,y,1,0,0,0,-u*x,-u*y,u],[0,0,0,x,y,1,-v*x,-v*y,v]); }); return gleichungenLoesen(A); }
const abbilden=(H,x,y)=>{ const w=H[6]*x+H[7]*y+1; return [(H[0]*x+H[1]*y+H[2])/w,(H[3]*x+H[4]*y+H[5])/w]; };

/* Zusammenhängende Flächen einer Maske; liefert {marke, groesse[], rand[]} (rand = berührt den Bildrand) */
function maskeFlaechen(m,w,h){ const marke=new Int32Array(w*h), st=new Int32Array(w*h), groesse=[0], rand=[false]; let n=0;
  for(let i=0;i<w*h;i++){ if(!m[i]||marke[i]) continue; n++; let sp=0, g=0, r=false; st[sp++]=i; marke[i]=n;
    while(sp){ const p=st[--sp], x=p%w, y=(p/w)|0; g++; if(x===0||y===0||x===w-1||y===h-1) r=true;
      if(x>0&&m[p-1]&&!marke[p-1]){ marke[p-1]=n; st[sp++]=p-1; } if(x<w-1&&m[p+1]&&!marke[p+1]){ marke[p+1]=n; st[sp++]=p+1; }
      if(y>0&&m[p-w]&&!marke[p-w]){ marke[p-w]=n; st[sp++]=p-w; } if(y<h-1&&m[p+w]&&!marke[p+w]){ marke[p+w]=n; st[sp++]=p+w; } }
    groesse.push(g); rand.push(r); }
  return {marke,groesse,rand}; }
// Eine Fläche ohne Löcher: alles, was vom Bildrand aus nicht erreichbar ist, gehört dazu
function flaecheGefuellt(marke,nr,w,h){ const aussen=new Uint8Array(w*h), st=new Int32Array(w*h); let sp=0;
  const rein=p=>{ if(marke[p]!==nr&&!aussen[p]){ aussen[p]=1; st[sp++]=p; } };
  for(let x=0;x<w;x++){ rein(x); rein((h-1)*w+x); } for(let y=0;y<h;y++){ rein(y*w); rein(y*w+w-1); }
  while(sp){ const p=st[--sp], x=p%w, y=(p/w)|0; if(x>0) rein(p-1); if(x<w-1) rein(p+1); if(y>0) rein(p-w); if(y<h-1) rein(p+w); }
  for(let i=0;i<w*h;i++) aussen[i]^=1; return aussen; }
function huelle(P){ const p=P.slice().sort((a,b)=>a[0]-b[0]||a[1]-b[1]), kr=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]);
  const halb=l=>{ const h=[]; for(const q of l){ while(h.length>1&&kr(h[h.length-2],h[h.length-1],q)<=0) h.pop(); h.push(q); } h.pop(); return h; };
  return [...halb(p),...halb(p.slice().reverse())]; }

/* Ecken des Blatts. Das Papier ist hell und farblos, also ist sein dunkelster Farbkanal hoch. Mehrere Schwellen werden probiert;
   es gewinnt die Fläche, die ihr größtes eingeschriebenes Viereck am besten ausfüllt. null = nicht sicher gefunden. */
function blattFinden(bild){
  const f=Math.max(1,Math.max(bild.w,bild.h)/360), w=Math.floor(bild.w/f), h=Math.floor(bild.h/f), hell=new Uint8Array(w*h), hist=new Uint32Array(256);
  for(let y=0;y<h;y++) for(let x=0;x<w;x++){ let s=[0,0,0], n=0; const x0=Math.floor(x*f), y0=Math.floor(y*f), x1=Math.max(x0+1,Math.floor((x+1)*f)), y1=Math.max(y0+1,Math.floor((y+1)*f));
    for(let b=y0;b<y1;b++) for(let a=x0;a<x1;a++){ const q=4*(b*bild.w+a); s[0]+=bild.data[q]; s[1]+=bild.data[q+1]; s[2]+=bild.data[q+2]; n++; }
    const v=Math.min(255,Math.round(Math.min(...s)/n)); hell[y*w+x]=v; hist[v]++; }
  const stufe=a=>{ let s=0; for(let i=0;i<256;i++){ s+=hist[i]; if(s>=a*w*h) return i; } return 255; }, schwellen=new Set([.15,.25,.35,.45,.55,.65,.72,.79,.85,.9].map(stufe));
  // Liegen zwei Schwellen weit auseinander (dunkler Tisch, helles Blatt), trennt die Mitte dazwischen am saubersten
  { const S=[...schwellen].sort((x,y)=>x-y); S.forEach((t,i)=>{ if(i&&t-S[i-1]>20) schwellen.add((t+S[i-1])>>1); }); }
  let best=null;
  for(const t of schwellen){ const m=hell.map(v=>v>t?1:0), F=maskeFlaechen(m,w,h);
    let nr=0; for(let i=1;i<F.groesse.length;i++) if(!nr||F.groesse[i]>F.groesse[nr]) nr=i; if(!nr||F.groesse[nr]<0.05*w*h) continue;
    const voll=flaecheGefuellt(F.marke,nr,w,h), P=[]; let fl=0;
    for(let y=0;y<h;y++){ let a=-1,b=-1; for(let x=0;x<w;x++) if(voll[y*w+x]){ fl++; if(a<0) a=x; b=x; } if(a>=0) P.push([a,y],[b+1,y],[a,y+1],[b+1,y+1]); }
    let H=huelle(P); for(let tol=.5;H.length>22;tol*=1.5) H=H.filter((q,i)=>{ const a=H[(i+H.length-1)%H.length], b=H[(i+1)%H.length]; return i%2||Math.abs((b[0]-a[0])*(a[1]-q[1])-(a[0]-q[0])*(b[1]-a[1]))/(Math.hypot(b[0]-a[0],b[1]-a[1])||1)>tol; });
    const dr=(a,b,c)=>Math.abs((b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]))/2, n=H.length; let V=null, A=0;
    for(let i=0;i<n;i++) for(let j=i+2;j<n;j++){ let a=0,ka=-1,b=0,kb=-1; for(let k=i+1;k<j;k++){ const d=dr(H[i],H[j],H[k]); if(d>a){ a=d; ka=k; } } for(let k=j+1;k<n+i;k++){ const d=dr(H[i],H[j],H[k%n]); if(d>b){ b=d; kb=k%n; } }
      if(ka>=0&&kb>=0&&a+b>A){ A=a+b; V=[H[i],H[ka],H[j],H[kb]]; } }
    if(!V||V.some(([x,y])=>x<2||y<2||x>w-2||y>h-2)||!eckenGueltig(V)) continue; const fuell=Math.min(fl/A,A/fl); if(fuell<0.9) continue;
    // Entlang jeder Seite muss es vom Blatt zum Tisch dunkler werden – sonst hängt ein heller Fleck des Tisches mit daran
    const mx=V.reduce((s,p)=>s+p[0],0)/4, my=V.reduce((s,p)=>s+p[1],0)/4; let kante=1;
    for(let i=0;i<4;i++){ const a=V[i], b=V[(i+1)%4], l=Math.hypot(b[0]-a[0],b[1]-a[1]); let nx=(a[1]-b[1])/l, ny=(b[0]-a[0])/l, gut=0; if((a[0]-mx)*nx+(a[1]-my)*ny<0){ nx=-nx; ny=-ny; }
      const an=(x,y)=>hell[Math.max(0,Math.min(h-1,Math.round(y)))*w+Math.max(0,Math.min(w-1,Math.round(x)))]; for(let s=1;s<30;s++){ const x=a[0]+(b[0]-a[0])*s/30, y=a[1]+(b[1]-a[1])*s/30; if(an(x-nx*4,y-ny*4)-an(x+nx*4,y+ny*4)>12) gut++; } kante=Math.min(kante,gut/29); }
    if(kante<0.6) continue;
    const wert=kante**2*fuell**6*Math.sqrt(A/(w*h));if(!best||wert>best.wert) best={wert,V}; }
  if(!best) return null;
  return eckenOrdnen(eckenSchaerfen(bild,best.V.map(([x,y])=>[x*f,y*f]))); }
// Viereck ohne Einbuchtung, keine Ecke spitzer als etwa 40°
function eckenGueltig(V){ let v=0; for(let i=0;i<4;i++){ const a=V[(i+3)%4], b=V[i], c=V[(i+1)%4], ux=a[0]-b[0],uy=a[1]-b[1],wx=c[0]-b[0],wy=c[1]-b[1], k=ux*wy-uy*wx, l=Math.hypot(ux,uy)*Math.hypot(wx,wy);
    if(!l||Math.abs(k)/l<0.64) return false; if(v&&Math.sign(k)!==v) return false; v=Math.sign(k); } return true; }
// Reihenfolge: im Uhrzeigersinn (im Bild), beginnend oben links
function eckenOrdnen(V){ const mx=V.reduce((s,p)=>s+p[0],0)/4, my=V.reduce((s,p)=>s+p[1],0)/4, o=V.slice().sort((a,b)=>Math.atan2(a[1]-my,a[0]-mx)-Math.atan2(b[1]-my,b[0]-mx));
  let k=0; for(let i=1;i<4;i++) if(o[i][0]+o[i][1]<o[k][0]+o[k][1]) k=i; return [0,1,2,3].map(i=>o[(k+i)%4]); }
/* Ecken genauer: an jeder Seite viele Stellen quer abtasten, wo es vom Papier zum Tisch am stärksten dunkler wird, eine Gerade
   hindurchlegen (Ausreißer raus) und die Geraden schneiden. */
function eckenSchaerfen(bild,V){
  const L=(x,y)=>{ const i=Math.round(x), j=Math.round(y); if(i<0||j<0||i>=bild.w||j>=bild.h) return null; const q=4*(j*bild.w+i); return Math.min(bild.data[q],bild.data[q+1],bild.data[q+2]); };
  const mx=V.reduce((s,p)=>s+p[0],0)/4, my=V.reduce((s,p)=>s+p[1],0)/4, geraden=[];
  for(let i=0;i<4;i++){ const a=V[i], b=V[(i+1)%4], l=Math.hypot(b[0]-a[0],b[1]-a[1]), tx=(b[0]-a[0])/l, ty=(b[1]-a[1])/l; let nx=-ty, ny=tx; if((a[0]-mx)*nx+(a[1]-my)*ny<0){ nx=-nx; ny=-ny; }
    const weit=Math.max(8,Math.round(l*0.015)); let P=[];
    for(let s=0.06;s<=0.941;s+=0.011){ const x=a[0]+tx*l*s, y=a[1]+ty*l*s, r=[]; for(let d=-weit-3;d<=weit+3;d++) r.push(L(x+nx*d,y+ny*d)); if(r.includes(null)) continue;
      let gut=0, wo=0; for(let k=3;k<r.length-3;k++){ const d=(r[k-1]+r[k-2]+r[k-3]-r[k]-r[k+1]-r[k+2])/3; if(d>gut){ gut=d; wo=k; } }
      if(gut>12) P.push([l*s,wo-weit-3.5]); }
    let g=[0,0]; for(let r=0;r<6&&P.length>=12;r++){ const n=P.length, sx=P.reduce((q,p)=>q+p[0],0)/n, sy=P.reduce((q,p)=>q+p[1],0)/n, k=P.reduce((q,p)=>q+(p[0]-sx)*(p[1]-sy),0)/(P.reduce((q,p)=>q+(p[0]-sx)**2,0)||1); g=[k,sy-k*sx];
      const ab=P.map(p=>Math.abs(p[1]-g[0]*p[0]-g[1])), med=ab.slice().sort((x,y)=>x-y)[n>>1], Q=P.filter((p,j)=>ab[j]<=Math.max(1,2.5*med)); if(Q.length===n) break; P=Q; }
    const pt=s=>[a[0]+tx*s+nx*(g[0]*s+g[1]),a[1]+ty*s+ny*(g[0]*s+g[1])]; geraden.push([pt(0),pt(l)]); }
  return V.map((v,i)=>{ const [p,q]=geraden[(i+3)%4], [r,s]=geraden[i], dx=q[0]-p[0],dy=q[1]-p[1],ex=s[0]-r[0],ey=s[1]-r[1], n=dx*ey-dy*ex; if(Math.abs(n)<1e-6) return v;
    const t=((r[0]-p[0])*ey-(r[1]-p[1])*ex)/n, x=[p[0]+t*dx,p[1]+t*dy]; return Math.hypot(x[0]-v[0],x[1]-v[1])<0.04*Math.max(bild.w,bild.h)?x:v; }); }

/* Blatt von oben. Ob es quer oder hoch liegt, sagt das Verhältnis der Seiten im Foto. */
function blattEntzerren(bild,ecken,format){
  const [,lang,kurz]=BLAETTER[format], d=(i,j)=>Math.hypot(ecken[i][0]-ecken[j][0],ecken[i][1]-ecken[j][1]), quer=d(0,1)+d(3,2)>=d(0,3)+d(1,2), W=quer?lang:kurz, B=quer?kurz:lang;
  const H=homographie([[0,0],[W,0],[W,B],[0,B]],ecken); if(!H) return null;
  const w=Math.round(W*FOTO_RASTER), h=Math.round(B*FOTO_RASTER), rgb=new Float32Array(3*w*h), D=bild.data;
  for(let y=0;y<h;y++) for(let x=0;x<w;x++){ let [u,v]=abbilden(H,(x+.5)/FOTO_RASTER,(y+.5)/FOTO_RASTER); u=Math.max(0,Math.min(bild.w-1.001,u-.5)); v=Math.max(0,Math.min(bild.h-1.001,v-.5));
    const i=u|0, j=v|0, a=u-i, b=v-j, q=4*(j*bild.w+i), z=4*bild.w;
    for(let c=0;c<3;c++) rgb[3*(y*w+x)+c]=(D[q+c]*(1-a)+D[q+4+c]*a)*(1-b)+(D[q+z+c]*(1-a)+D[q+z+4+c]*a)*b; }
  return {w,h,W,B,H,rgb}; }

/* Abweichung vom Papier je Punkt (0 = Papier). Das Papier wird je Farbe als sanft gewölbte Fläche angepasst (Licht vom Fenster,
   Schatten der Hand); was dunkler ist, fällt dabei heraus. Ein Farbunterschied zählt mehr als Dunkelheit, weil Schatten grau sind. */
function blattAbweichung(b){
  const K=8*FOTO_RASTER, {w,h,rgb}=b, felder=[], grund=(x,y)=>[1,x,y,x*x,x*y,y*y];
  for(let y=K;y+K<=h-K/2;y+=K) for(let x=K;x+K<=w-K/2;x+=K){ const P=[]; for(let j=y;j<y+K;j+=2) for(let i=x;i<x+K;i+=2){ const q=3*(j*w+i); P.push([rgb[q]+rgb[q+1]+rgb[q+2],q]); }
    P.sort((p,q)=>p[0]-q[0]); const T=P.slice(P.length*0.5|0,P.length*0.9|0), s=[0,0,0]; for(const [,q] of T) for(let c=0;c<3;c++) s[c]+=rgb[q+c]/T.length; felder.push({g:grund((x+K/2)/w-.5,(y+K/2)/h-.5),s,l:s[0]+s[1]+s[2]}); }
  const passe=(F,wert,n)=>{ const A=Array.from({length:n},()=>new Array(n+1).fill(0)); for(const f of F) for(let i=0;i<n;i++){ for(let j=0;j<n;j++) A[i][j]+=f.g[i]*f.g[j]; A[i][n]+=f.g[i]*wert(f); } for(let i=0;i<n;i++) A[i][i]+=1e-6; return gleichungenLoesen(A); };
  const hell=felder.map(f=>f.l).sort((x,y)=>x-y), oben=hell[hell.length*0.85|0]; let F=felder.filter(f=>f.l>0.7*oben); if(F.length<12) F=felder;
  const glied=()=>F.length>=0.45*felder.length?6:3;   // wenig freies Papier: nur eine schiefe Ebene, sonst wölbt sich die Fläche unter dem Gegenstand
  for(let r=0;r<8;r++){ const n=glied(), k=passe(F,f=>f.l,n); if(!k) break; const ab=F.map(f=>f.l-k.reduce((s,a,i)=>s+a*f.g[i],0)), med=ab.map(Math.abs).sort((x,y)=>x-y)[ab.length>>1], Q=F.filter((f,i)=>ab[i]>-Math.max(9,2.5*med)); if(Q.length===F.length||Q.length<12) break; F=Q; }
  const n=glied(), k=[0,1,2].map(c=>passe(F,f=>f.s[c],n)), roh=new Float32Array(w*h);
  for(let y=0;y<h;y++) for(let x=0;x<w;x++){ const g=grund((x+.5)/w-.5,(y+.5)/h-.5), p=y*w+x; let mn=9, mx=-9, s=0;
    for(let c=0;c<3;c++){ let z=0; for(let i=0;i<n;i++) z+=k[c][i]*g[i]; const q=rgb[3*p+c]/Math.max(20,z); s+=q/3; if(q<mn) mn=q; if(q>mx) mx=q; }
    roh[p]=Math.min(1,Math.max(Math.abs(1-s),1.6*(mx-mn))); }
  return weich(roh,w,h,1); }
// Mittelwert über (2r+1)², getrennt nach Zeilen und Spalten
function weich(a,w,h,r){ const t=new Float32Array(w*h), o=new Float32Array(w*h), n=2*r+1, g=(v,m)=>v<0?0:v>m?m:v;
  for(let y=0;y<h;y++){ let s=0; for(let i=-r;i<=r;i++) s+=a[y*w+g(i,w-1)]; for(let x=0;x<w;x++){ t[y*w+x]=s/n; s+=a[y*w+g(x+r+1,w-1)]-a[y*w+g(x-r,w-1)]; } }
  for(let x=0;x<w;x++){ let s=0; for(let i=-r;i<=r;i++) s+=t[g(i,h-1)*w+x]; for(let y=0;y<h;y++){ o[y*w+x]=s/n; s+=t[g(y+r+1,h-1)*w+x]-t[g(y-r,h-1)*w+x]; } }
  return o; }
// Schwelle zwischen Papier und Gegenstand nach Otsu, in sinnvollen Grenzen
function schwelleFinden(ab){ const N=100, H=new Float64Array(N); for(const v of ab) H[Math.min(N-1,v*N|0)]++; let W=0,S=0,w0=0,s0=0,best=0,t=20; for(let i=0;i<N;i++){ W+=H[i]; S+=i*H[i]; }
  for(let i=0;i<N;i++){ w0+=H[i]; s0+=i*H[i]; const w1=W-w0; if(!w0||!w1) continue; const d=s0/w0-(S-s0)/w1, v=w0*w1*d*d; if(v>best){ best=v; t=i+1; } } return Math.max(.12,Math.min(.4,t/N)); }

/* ---------- Kanten (Prompt 119) ----------
   Ein Schatten läuft weich aus, die Kante eines Gegenstands ist scharf. blattKanten misst deshalb je Punkt, wie stark sich das Bild
   auf 1 mm ändert (k: Anteil der Papierhelligkeit, stärkster Farbkanal) und in welche Richtung (rx, ry). */
function blattKanten(b){ const {w,h,rgb}=b, o=new Float32Array(w*h), rx=new Float32Array(w*h), ry=new Float32Array(w*h), hell=[]; for(let i=0;i<w*h;i+=37) hell.push((rgb[3*i]+rgb[3*i+1]+rgb[3*i+2])/3); hell.sort((x,y)=>x-y); const papier=Math.max(40,hell[hell.length*.8|0]);
  for(let c=0;c<3;c++){ const a=new Float32Array(w*h); for(let i=0;i<w*h;i++) a[i]=rgb[3*i+c]/papier; const g=weich(weich(a,w,h,1),w,h,1), d=2, f=FOTO_RASTER/(2*d);
    for(let y=d;y<h-d;y++) for(let x=d;x<w-d;x++){ const p=y*w+x, X=g[p+d]-g[p-d], Y=g[p+d*w]-g[p-d*w], v=f*Math.sqrt(X*X+Y*Y); if(v>o[p]){ o[p]=v; rx[p]=X*f/v; ry[p]=Y*f/v; } } }
  return {k:o,rx,ry}; }
// Fläche, die von Kanten über der Schwelle eingeschlossen ist. Der Rand wandert danach auf die Mitte der Kante (Wasserscheide).
function kantenFlaeche(b,kanten,schwelle){
  const {w,h}=b, r=Math.round(FOTO_RAND*FOTO_RASTER), m=new Float32Array(w*h); for(let y=r;y<h-r;y++) for(let x=r;x<w-r;x++) if(kanten.k[y*w+x]>schwelle) m[y*w+x]=1;
  // Lücken in der Kante bis etwa 2 mm schließen, dann alles füllen, was vom Blattrand aus nicht erreichbar ist
  const s=FOTO_RASTER, n=(2*s+1)**2, dick=weich(m,w,h,s).map(v=>v*n>.5?1:0), F=maskeFlaechen(dick,w,h); let best=null, g0=0;
  for(const nr of F.groesse.map((g,i)=>[g,i]).slice(1).sort((p,q)=>q[0]-p[0]).slice(0,3).map(q=>q[1])){ const voll=flaecheGefuellt(F.marke,nr,w,h); let g=0; for(const v of voll) g+=v; if(g>g0){ g0=g; best=voll; } }
  if(!best||g0<60*FOTO_RASTER**2) return null;
  // Sicher innen: gut 2 mm vom äußeren Rand weg; sicher außen: alles daneben. Dazwischen von beiden Seiten fluten, flache Stellen zuerst.
  const k=s+4, kn=(2*k+1)**2, innen=weich(Float32Array.from(best),w,h,k), L=new Uint8Array(w*h), fach=Array.from({length:257},()=>[]), stufe=p=>Math.min(256,kanten.k[p]*256|0);
  let drin=0; for(let p=0;p<w*h;p++){ if(!best[p]) L[p]=1; else if(innen[p]*kn>kn-.5){ L[p]=2; drin++; } } if(!drin) return null;
  const N=[-1,1,-w,w];   // der Blattrand ist immer außen, deshalb gibt es jeden Nachbarn
  for(let y=1;y<h-1;y++) for(let x=1;x<w-1;x++){ const p=y*w+x; if(L[p]&&(!L[p-1]||!L[p+1]||!L[p-w]||!L[p+w])) fach[stufe(p)].push(p); }
  for(let f=0;f<257;f++) for(let i=0;i<fach[f].length;i++){ const p=fach[f][i]; for(const d of N) if(!L[p+d]){ L[p+d]=L[p]; fach[Math.max(f,stufe(p+d))].push(p+d); } }
  return L.map(v=>v===2?1:0); }
// Fläche, die sich vom Papier abhebt (Helligkeit und Farbe)
function tonFlaeche(b,ab,schwelle){
  const {w,h}=b, r=Math.round(FOTO_RAND*FOTO_RASTER), m=new Uint8Array(w*h);
  for(let y=r;y<h-r;y++) for(let x=r;x<w-r;x++) if(ab[y*w+x]>schwelle) m[y*w+x]=1;
  // Schließen um etwa 1 mm: schmale helle Streifen (Glanz) trennen den Gegenstand nicht
  const s=FOTO_RASTER, n=(2*s+1)**2, dick=weich(Float32Array.from(m),w,h,s).map(v=>v*n>.5?1:0), zu=weich(dick,w,h,s).map(v=>v*n>n-.5?1:0);
  for(let i=0;i<w*h;i++) zu[i]=zu[i]||m[i]?1:0; return zu; }

/* Umriss in mm auf dem Blatt (x nach rechts, y nach unten). art = "kante" oder "ton". Liefert {pts, rand, scharf} oder null;
   rand = liegt am Blattrand an, scharf = Anteil des Umrisses, der auf einer scharfen Kante liegt (0 bis 1). */
function umrissFinden(b,ab,schwelle,art="ton",kanten=null){
  const {w,h}=b, r=Math.round(FOTO_RAND*FOTO_RASTER), zu=art==="kante"?kantenFlaeche(b,kanten,schwelle):tonFlaeche(b,ab,schwelle); if(!zu) return null;
  const F=maskeFlaechen(zu,w,h); let nr=0; for(let i=1;i<F.groesse.length;i++) if(!nr||F.groesse[i]>F.groesse[nr]) nr=i; if(!nr||F.groesse[nr]<60*FOTO_RASTER**2) return null;
  const voll=flaecheGefuellt(F.marke,nr,w,h); let rand=false;
  for(let y=r;y<h-r&&!rand;y++) for(let x=r;x<w-r;x++) if(voll[y*w+x]&&(x<r+2||y<r+2||x>w-r-3||y>h-r-3)){ rand=true; break; }
  const g=weich(weich(Float32Array.from(voll),w,h,1),w,h,1), strecken=[], pt=(x,y,X,Y)=>{ const p=g[y*w+x], q=g[Y*w+X], t=(p-.5)/(p-q); return [(x+(X-x)*t+.5)/FOTO_RASTER,(y+(Y-y)*t+.5)/FOTO_RASTER]; };
  for(let y=0;y<h-1;y++) for(let x=0;x<w-1;x++){ const e=[[x,y],[x+1,y],[x+1,y+1],[x,y+1]], z=e.map(([i,j])=>g[j*w+i]>.5), S=[]; for(let i=0;i<4;i++) if(z[i]!==z[(i+1)%4]) S.push(pt(...e[i],...e[(i+1)%4]));
    for(let i=0;i+1<S.length;i+=2) strecken.push([S[i],S[i+1]]); }
  const L=umrisse(strecken,1e-4).sort((p,q)=>Math.abs(flaeche2(q))-Math.abs(flaeche2(p)))[0]; if(!L) return null;
  return {pts:umrissVereinfachen(L,.12),rand,...(kanten?umrissSchaerfe(b,kanten,L):{scharf:1,staerke:0})}; }
/* Wie viel vom Umriss liegt auf einer scharfen Kante? Am Umriss muss sich das Bild deutlich ändern und 3 mm weiter außen kaum noch;
   bei einem weichen Schatten ist die Änderung an beiden Stellen ähnlich. */
function umrissSchaerfe(b,kanten,L){
  const {w,h}=b, an=(x,y)=>{ const i=Math.round(x*FOTO_RASTER-.5), j=Math.round(y*FOTO_RASTER-.5); return i<0||j<0||i>=w||j>=h?0:kanten.k[j*w+i]; }, vz=flaeche2(L)>0?1:-1, K=[]; let gut=0, weg=0;
  for(let i=0;i<L.length;i++){ const a=L[i], c=L[(i+1)%L.length]; weg+=Math.hypot(c[0]-a[0],c[1]-a[1]); if(weg<1) continue; weg=0;
    const p=L[(i+L.length-4)%L.length], q=L[(i+4)%L.length], l=Math.hypot(q[0]-p[0],q[1]-p[1])||1, nx=vz*(q[1]-p[1])/l, ny=-vz*(q[0]-p[0])/l; let k=0; for(const d of [-.7,-.35,0,.35,.7]) k=Math.max(k,an(a[0]+nx*d,a[1]+ny*d));
    K.push(k); if(k>.04&&k>2*an(a[0]+nx*3,a[1]+ny*3)) gut++; }
  return {scharf:K.length?gut/K.length:0,staerke:K.reduce((s,v)=>s+Math.min(v,.3),0)/(K.length||1)}; }

/* Rechteck mit runden Ecken (Fernbedienung, Handy, Dose …): Wo der Gegenstand genauso hell ist wie sein Schatten, fehlt ein Stück
   Kante. Sind von allen vier Seiten genug Stücke da, steht das Rechteck trotzdem fest. Liefert {m, w, L, B, r} oder null:
   Mitte, Winkel, Länge, Breite, Eckenradius. */
function rechteckFinden(b,kanten){
  const {w,h}=b, {k,rx,ry}=kanten, rd=Math.round((FOTO_RAND+1)*FOTO_RASTER), P=[], hist=new Float64Array(90);
  for(let y=rd;y<h-rd;y++) for(let x=rd;x<w-rd;x++){ const p=y*w+x, v=k[p]; if(v<.035) continue; const d=Math.abs(rx[p])>Math.abs(ry[p])?1:w; if(v<k[p-d]||v<=k[p+d]) continue;   // nur die Mitte der Kante
    P.push([(x+.5)/FOTO_RASTER,(y+.5)/FOTO_RASTER,rx[p],ry[p]]); hist[((Math.atan2(ry[p],rx[p])*180/Math.PI+360)%90)|0]++; }
  if(P.length<60) return null;
  const glatt=[...hist].map((_,i)=>hist[(i+89)%90]+2*hist[i]+hist[(i+1)%90]), winkel=[];
  for(const [,g] of glatt.map((v,i)=>[v,i]).sort((x,y)=>y[0]-x[0])) if(winkel.every(q=>{ const d=Math.abs(q-g); return Math.min(d,90-d)>5; })){ winkel.push(g); if(winkel.length===3) break; }
  const mitte=[b.W/2,b.B/2], Z=512; let best=null;
  for(const g0 of winkel) for(let dg=-1.5;dg<=2.5;dg+=.5){ const g=(g0+dg)*Math.PI/180, c=Math.cos(g), s=Math.sin(g), seiten=[[],[]];
    // Punkte nach Seiten trennen; [Lage quer zur Seite, Lage entlang der Seite], beides ab der Blattmitte
    for(const [x,y,a,e] of P){ const u=c*(x-mitte[0])+s*(y-mitte[1]), v=-s*(x-mitte[0])+c*(y-mitte[1]), q=Math.abs(c*a+s*e); if(q>.985) seiten[0].push([u,v]); else if(q<.17) seiten[1].push([v,u]); }
    const linien=seiten.map(S=>{ const m=new Map(); for(const [q,t] of S) for(let z=Math.round((q-.6)*2);z<=Math.round((q+.6)*2);z++){ let z0=m.get(z); if(!z0) m.set(z,z0=new Uint8Array(Z)); z0[Math.round(t)+Z/2]=1; }
      const A=[...m].map(([z,f])=>{ const sum=new Int32Array(Z+1); for(let i=0;i<Z;i++) sum[i+1]=sum[i]+f[i]; return {q:z/2,sum,n:sum[Z]}; }).filter(l=>l.n>=5).sort((x,y)=>y.n-x.n), R=[]; for(const l of A) if(R.every(o=>Math.abs(o.q-l.q)>1.4)){ R.push(l); if(R.length===14) break; } return R.sort((x,y)=>x.q-y.q); });
    const deckung=(l,a,e)=>{ const i=Math.ceil(a)+Z/2, j=Math.floor(e)+Z/2+1; return (l.sum[j]-l.sum[i])/Math.max(1,j-i); }, [U,V]=linien;
    for(let i=0;i<U.length;i++) for(let j=i+1;j<U.length;j++){ const lu=U[j].q-U[i].q; if(lu<8) continue; for(let m=0;m<V.length;m++) for(let n=m+1;n<V.length;n++){ const lv=V[n].q-V[m].q; if(lv<8) continue; const e=.2*Math.min(lu,lv);
        const D=[deckung(U[i],V[m].q+e,V[n].q-e),deckung(U[j],V[m].q+e,V[n].q-e),deckung(V[m],U[i].q+e,U[j].q-e),deckung(V[n],U[i].q+e,U[j].q-e)], mw=((D[0]+D[1])*lv+(D[2]+D[3])*lu)/(2*(lu+lv)); if(Math.min(...D)<.4||mw<.65) continue;
        const wert=mw*(lu*lv)**.2; if(!best||wert>best.wert) best={wert,g,seiten,u:[U[i].q,U[j].q],v:[V[m].q,V[n].q]}; } } }
  if(!best) return null;
  // Seiten genau: Mittelwert der Kantenpunkte, die dazugehören
  const {g,seiten,u,v}=best, genau=(S,q,[a,e])=>{ const T=S.filter(p=>Math.abs(p[0]-q)<.9&&p[1]>a+3&&p[1]<e-3); return T.length?T.reduce((s,p)=>s+p[0],0)/T.length:q; };
  const [u0,u1]=u.map(q=>genau(seiten[0],q,v)), [v0,v1]=v.map(q=>genau(seiten[1],q,u)), c=Math.cos(g), s=Math.sin(g), mu=(u0+u1)/2, mv=(v0+v1)/2, R={m:[mitte[0]+c*mu-s*mv,mitte[1]+s*mu+c*mv],w:g,L:u1-u0,B:v1-v0,r:0};
  // Eckenradius: der Bogen, auf dem am meisten Kante liegt
  let top=-1; const halb=Math.min(R.L,R.B)/2; for(let q=0;q<=halb;q+=.5){ let sum=0, n=0; for(const [sx,sy] of [[1,1],[1,-1],[-1,1],[-1,-1]]) for(let a=10;a<=80;a+=10){ const t=a*Math.PI/180, X=sx*(R.L/2-q+q*Math.cos(t)), Y=sy*(R.B/2-q+q*Math.sin(t)), i=Math.round((R.m[0]+c*X-s*Y)*FOTO_RASTER-.5), j=Math.round((R.m[1]+s*X+c*Y)*FOTO_RASTER-.5); sum+=i<0||j<0||i>=w||j>=h?0:Math.min(.3,k[j*w+i]); n++; } if(sum/n>top+1e-3){ top=sum/n; R.r=q; } }
  return R; }
// Punkte eines Rechtecks mit runden Ecken um 0/0; fein = alle 0,4 mm einer (zum Messen)
function rechteckPunkte(L,B,r,fein=false){ r=Math.max(0,Math.min(r,L/2,B/2)); const P=[], n=r>.2?10:0;
  [[1,1,0],[-1,1,90],[-1,-1,180],[1,-1,270]].forEach(([sx,sy,a])=>{ for(let i=0;i<=n;i++){ const t=(a+(n?90*i/n:0))*Math.PI/180; P.push(n?[sx*(L/2-r)+r*Math.cos(t),sy*(B/2-r)+r*Math.sin(t)]:[sx*L/2,sy*B/2]); } });
  return fein?P.flatMap((p,i)=>{ const q=P[(i+1)%P.length], k=Math.max(1,Math.ceil(Math.hypot(q[0]-p[0],q[1]-p[1])/.4)); return Array.from({length:k},(_,j)=>[p[0]+(q[0]-p[0])*j/k,p[1]+(q[1]-p[1])*j/k]); }):P; }
function rechteckUmriss(b,kanten,R){ const c=Math.cos(R.w), s=Math.sin(R.w), lege=([x,y])=>[R.m[0]+c*x-s*y,R.m[1]+s*x+c*y]; return {pts:rechteckPunkte(R.L,R.B,R.r).map(lege),rand:false,...umrissSchaerfe(b,kanten,rechteckPunkte(R.L,R.B,R.r,true).map(lege))}; }

// Kein Rechteck erkannt, aber von Hand gewählt: das kleinste um den freien Umriss, Ecken 5 mm rund
function rechteckUmgebend(u){ if(!u) return null; let best=null; for(let g=0;g<90;g++){ const w=g*Math.PI/180, c=Math.cos(w), s=Math.sin(w), [a,e,f,h]=polyBox(u.pts.map(([x,y])=>[c*x+s*y,-s*x+c*y]),0,0), fl=(e-a)*(h-f);
    if(!best||fl<best.fl){ const x=(a+e)/2, y=(f+h)/2; best={fl,m:[c*x-s*y,s*x+c*y],w,L:e-a,B:h-f,r:Math.min(5,(e-a)/2,(h-f)/2)}; } } return best; }

/* Verfahren und Schwelle selbst wählen: Beide Verfahren mit mehreren Schwellen probieren. Gut ist ein Umriss, der fast überall auf einer
   scharfen Kante liegt; von den großen guten gewinnt der mit der deutlichsten Kante. Das Rechteck springt ein, wenn der freie Umriss nur
   einen Teil (z. B. eine Taste) oder zu viel (Schatten) erfasst. unsicher = die Oberfläche bittet um Kontrolle. */
const FOTO_SCHARF=.75;
function umrissWaehlen(b,ab,kanten){ const t=schwelleFinden(ab), alle=[];
  for(const [art,s] of [["ton",t],["ton",.12],["ton",.2],...[.3,.2,.14,.1,.07,.05].map(v=>["kante",v])]){ const u=umrissFinden(b,ab,s,art,kanten); if(u) alle.push({art,schwelle:s,u,fl:Math.abs(flaeche2(u.pts))}); }
  const R=rechteckFinden(b,kanten), E=R&&rechteckUmriss(b,kanten,R), gut=alle.filter(x=>x.u.scharf>=FOTO_SCHARF&&!x.u.rand), gross=Math.max(0,...gut.map(x=>x.fl));
  const frei=gut.filter(x=>x.fl>.7*gross).sort((x,y)=>y.u.staerke*y.u.scharf-x.u.staerke*x.u.scharf)[0]||alle.sort((x,y)=>(x.u.rand-y.u.rand)||y.u.scharf-x.u.scharf)[0]||{art:"ton",schwelle:t,u:null,fl:0};
  const fr=E?Math.abs(flaeche2(E.pts)):0, form=E&&(!gut.length||fr>1.15*frei.fl||(frei.fl>1.07*fr&&frei.fl<1.6*fr&&E.staerke>1.25*frei.u.staerke))?"rechteck":"frei";
  const rest=alle.some(x=>x.fl>2.5*(form==="frei"?frei.fl:fr)&&x.u.scharf>.3&&!x.u.rand);   // etwas viel Größeres hat auch scharfe Kanten
  // Bleiben außerhalb des Umrisses deutliche Kanten übrig, fehlt wahrscheinlich ein Teil des Gegenstands
  let aussen=0; const gew=form==="rechteck"?E:frei.u; if(gew){ const {w,h}=b, {k,rx,ry}=kanten, rd=Math.round((FOTO_RAND+1)*FOTO_RASTER), [x0,x1,y0,y1]=polyBox(gew.pts,0,0);
    for(let y=rd;y<h-rd;y++) for(let x=rd;x<w-rd;x++){ const p=y*w+x; if(k[p]<.045) continue; const X=(x+.5)/FOTO_RASTER, Y=(y+.5)/FOTO_RASTER; if(X>x0-3&&X<x1+3&&Y>y0-3&&Y<y1+3) continue; const d=Math.abs(rx[p])>Math.abs(ry[p])?1:w; if(k[p]>=k[p-d]&&k[p]>k[p+d]) aussen++; } aussen/=FOTO_RASTER; }
  return {art:frei.art,schwelle:frei.schwelle,form,rechteck:R,unsicher:form==="frei"?!gut.length||rest||aussen>25:false,aussen}; }
// Douglas-Peucker für einen geschlossenen Umriss: an den zwei am weitesten entfernten Punkten teilen
function umrissVereinfachen(L,eps){
  const teil=(a,b)=>{ const st=[[a,b]], bleibt=new Set([a,b]), P=i=>L[i%L.length];
    while(st.length){ const [i,j]=st.pop(), p=P(i), q=P(j), l=Math.hypot(q[0]-p[0],q[1]-p[1])||1; let d=0,k=-1; for(let n=i+1;n<j;n++){ const r=P(n), e=Math.abs((q[0]-p[0])*(p[1]-r[1])-(p[0]-r[0])*(q[1]-p[1]))/l; if(e>d){ d=e; k=n; } } if(d>eps){ bleibt.add(k); st.push([i,k],[k,j]); } }
    return [...bleibt].sort((x,y)=>x-y).slice(0,-1).map(P); };
  let k=0,d=0; L.forEach((p,i)=>{ const e=Math.hypot(p[0]-L[0][0],p[1]-L[0][1]); if(e>d){ d=e; k=i; } }); return k?[...teil(0,k),...teil(k,L.length)]:L; }
