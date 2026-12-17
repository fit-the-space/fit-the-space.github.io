/* ---------- Umriss vom Foto (Prompt 118): rechnen, ohne Oberfläche ----------
   Der Gegenstand liegt auf einem Blatt Papier bekannter Größe. Schritte:
   1 blattFinden: die vier Ecken des Blatts im Foto (hellste große viereckige Fläche).
   2 homographie: Abbildung Blatt (mm) → Foto (Pixel). Damit sind schräge Fotos gerade und der Maßstab ist bekannt.
   3 blattEntzerren: das Blatt von oben, FOTO_RASTER Pixel je mm.
   4 blattAbweichung: wie stark jeder Punkt vom Papier abweicht (das Papier darf ungleich beleuchtet sein).
   5 umrissFinden: größte zusammenhängende Abweichung → geschlossener Umriss in mm.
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

/* Umriss in mm auf dem Blatt (x nach rechts, y nach unten). Liefert {pts, rand} oder null; rand = liegt am Blattrand an. */
function umrissFinden(b,ab,schwelle){
  const {w,h}=b, r=Math.round(FOTO_RAND*FOTO_RASTER), m=new Uint8Array(w*h);
  for(let y=r;y<h-r;y++) for(let x=r;x<w-r;x++) if(ab[y*w+x]>schwelle) m[y*w+x]=1;
  // Schließen um etwa 1 mm: schmale helle Streifen (Glanz) trennen den Gegenstand nicht
  const s=FOTO_RASTER, n=(2*s+1)**2, dick=weich(Float32Array.from(m),w,h,s).map(v=>v*n>.5?1:0), zu=weich(dick,w,h,s).map(v=>v*n>n-.5?1:0);
  for(let i=0;i<w*h;i++) zu[i]=zu[i]||m[i]?1:0;
  const F=maskeFlaechen(zu,w,h); let nr=0; for(let i=1;i<F.groesse.length;i++) if(!nr||F.groesse[i]>F.groesse[nr]) nr=i; if(!nr||F.groesse[nr]<60*FOTO_RASTER**2) return null;
  const voll=flaecheGefuellt(F.marke,nr,w,h); let rand=false;
  for(let y=r;y<h-r&&!rand;y++) for(let x=r;x<w-r;x++) if(voll[y*w+x]&&(x<r+2||y<r+2||x>w-r-3||y>h-r-3)){ rand=true; break; }
  const g=weich(weich(Float32Array.from(voll),w,h,1),w,h,1), strecken=[], pt=(x,y,X,Y)=>{ const p=g[y*w+x], q=g[Y*w+X], t=(p-.5)/(p-q); return [(x+(X-x)*t+.5)/FOTO_RASTER,(y+(Y-y)*t+.5)/FOTO_RASTER]; };
  for(let y=0;y<h-1;y++) for(let x=0;x<w-1;x++){ const e=[[x,y],[x+1,y],[x+1,y+1],[x,y+1]], z=e.map(([i,j])=>g[j*w+i]>.5), S=[]; for(let i=0;i<4;i++) if(z[i]!==z[(i+1)%4]) S.push(pt(...e[i],...e[(i+1)%4]));
    for(let i=0;i+1<S.length;i+=2) strecken.push([S[i],S[i+1]]); }
  const L=umrisse(strecken,1e-4).sort((p,q)=>Math.abs(flaeche2(q))-Math.abs(flaeche2(p)))[0]; if(!L) return null;
  return {pts:umrissVereinfachen(L,.12),rand}; }
// Douglas-Peucker für einen geschlossenen Umriss: an den zwei am weitesten entfernten Punkten teilen
function umrissVereinfachen(L,eps){
  const teil=(a,b)=>{ const st=[[a,b]], bleibt=new Set([a,b]), P=i=>L[i%L.length];
    while(st.length){ const [i,j]=st.pop(), p=P(i), q=P(j), l=Math.hypot(q[0]-p[0],q[1]-p[1])||1; let d=0,k=-1; for(let n=i+1;n<j;n++){ const r=P(n), e=Math.abs((q[0]-p[0])*(p[1]-r[1])-(p[0]-r[0])*(q[1]-p[1]))/l; if(e>d){ d=e; k=n; } } if(d>eps){ bleibt.add(k); st.push([i,k],[k,j]); } }
    return [...bleibt].sort((x,y)=>x-y).slice(0,-1).map(P); };
  let k=0,d=0; L.forEach((p,i)=>{ const e=Math.hypot(p[0]-L[0][0],p[1]-L[0][1]); if(e>d){ d=e; k=i; } }); return k?[...teil(0,k),...teil(k,L.length)]:L; }
