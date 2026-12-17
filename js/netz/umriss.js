/* ---------- Gegenstand aus einem Foto-Umriss (Prompt 118) ----------
   e.umriss = {pts, tiefe, lage} an einer Netz-Eingabe: pts = Umriss in mm (lange Seite entlang x, y nach oben, Ecke bei 0/0),
   tiefe = von Hand eingetragen, lage = "liegt" (wie im Foto), "steht" (hochkant, schweres Ende unten) oder "kopf" (andersherum).
   Daraus entsteht ein Körper mit geraden Wänden, der überall wie eine geladene STL zählt. Der Umriss ist klein und steht in der
   Kette – anders als eine STL ist er deshalb nach dem Neuladen, beim Rückgängigmachen und im Projekt noch da. */
const UMRISS_TIEFE=[1,400];
const umrissGroesse=p=>{ const b=polyBox(p,0,0); return [b[1]-b[0],b[3]-b[2]]; };

// Umriss vom Blatt (y nach unten) in die Lage drehen, in der sein Rechteck am kleinsten ist; lange Seite entlang x
function umrissNormieren(pts){
  const P=pts.map(([x,y])=>[x,-y]), dreh=w=>{ const c=Math.cos(w), s=Math.sin(w); return P.map(([x,y])=>[c*x-s*y,s*x+c*y]); }; let best=null;
  for(let g=0;g<90;g+=.5){ const [a,b]=umrissGroesse(dreh(g*Math.PI/180)); if(!best||a*b<best.f-1e-6) best={f:a*b,g:g+(a<b?90:0)}; }
  const Q=dreh(best.g*Math.PI/180), b=polyBox(Q,0,0); return Q.map(([x,y])=>[Math.round((x-b[0])*100)/100,Math.round((y-b[2])*100)/100]); }
const umrissSkalieren=(pts,f)=>pts.map(p=>p.map(v=>Math.round(v*f*100)/100));

/* Körper in der gewählten Lage, Ecke bei 0/0/0 */
function umrissNetz(u){
  const n=u.pts.length, T=u.tiefe, V=u.pts.map(([x,y])=>new THREE.Vector2(x,y)); if(THREE.ShapeUtils.area(V)<0) V.reverse();   // gegen den Uhrzeigersinn
  const pos=new Float32Array(6*n), idx=[], [L,B]=umrissGroesse(u.pts);
  // Schweres Ende: Liegt der Schwerpunkt der Fläche rechts der Mitte, kommt die rechte Seite nach unten
  let A=0, sx=0; V.forEach((p,i)=>{ const q=V[(i+1)%n], k=p.x*q.y-q.x*p.y; A+=k; sx+=(p.x+q.x)*k/3; }); const rechts=(sx/A>L/2)!==(u.lage==="kopf");
  const lege=(x,y,z)=>u.lage==="liegt"?[x,y,z]:rechts?[B-y,z,L-x]:[y,z,x];
  V.forEach((p,i)=>{ pos.set(lege(p.x,p.y,0),3*i); pos.set(lege(p.x,p.y,T),3*(n+i)); });
  for(const [a,b,c] of THREE.ShapeUtils.triangulateShape(V,[])) idx.push(a,c,b,n+a,n+b,n+c);
  for(let i=0;i<n;i++){ const j=(i+1)%n; idx.push(i,j,n+j,i,n+j,n+i); }
  return {pos,idx:new Uint32Array(idx)}; }

/* Umriss von oben als Abstand in mm – genau aus dem Umriss statt aus dem gröberen Raster des Körpers. Stehend ist die Ansicht von oben ein Rechteck. */
function umrissSilhouette(u){
  const [L,B]=umrissGroesse(u.pts); if(u.lage!=="liegt") return (x,y)=>rr2(x,y,B/2,u.tiefe/2,B/2,u.tiefe/2,0);
  return polyRaster(u.pts); }
// Abstand zu einem Umriss aus einem feinen Raster (poly2 selbst wäre für Millionen Abfragen zu langsam)
function polyRaster(pts,r=8){
  const [X0,X1,Y0,Y1]=polyBox(pts,0,0), L=X1-X0, B=Y1-Y0, h=Math.max(.2,Math.max(L,B)/500), nx=Math.ceil((L+2*r)/h)+1, ny=Math.ceil((B+2*r)/h)+1, d=new Float32Array(nx*ny);
  for(let j=0;j<ny;j++) for(let i=0;i<nx;i++) d[j*nx+i]=poly2(X0+i*h-r,Y0+j*h-r,pts);
  return (x,y)=>{ x-=X0; y-=Y0; const X=Math.max(0,Math.min(nx-1.001,(x+r)/h)), Y=Math.max(0,Math.min(ny-1.001,(y+r)/h)), i=X|0, j=Y|0, a=X-i, b=Y-j, c=j*nx+i;
    return (d[c]*(1-a)+d[c+1]*a)*(1-b)+(d[c+nx]*(1-a)+d[c+nx+1]*a)*b+h*Math.hypot((x+r)/h-X,(y+r)/h-Y); }; }

// Fehlt der Körper zu einem Umriss oder passt er nicht mehr (Tiefe, Lage, Rückgängig, Neuladen), neu bauen. Aus standAbgleichen.
function umrissAbgleichen(e){
  const key=JSON.stringify(e.umriss), d=NETZE.get(e.id); if(d&&d.umrissKey===key) return;
  const netz=umrissNetz(e.umriss), n=netz.idx.length/3;
  netzHinstellen(e,{name:e.name,datei:null,faktor:1,n0:n,n,zelle:0,abweichung:0,loch:{geschlossen:0,offen:[]},basis:{pos:netz.pos.slice(),idx:netz.idx},umrissKey:key,
    silhouette:umrissSilhouette(e.umriss),lage:{gedreht:false,auflage:0,R:[[1,0,0],[0,1,0],[0,0,1]],unsicher:false,selbst:true}},netz); }
function umrissAendern(e,neu){ verlaufMerken(true); e.umriss={...e.umriss,...neu}; e.h="du"; renderAll(); verlaufMerken(); }

/* Karte im Schritt Anpassen: Tiefe, Länge und Lage statt Größe und Standfläche einer STL */
function umrissFelder(e){
  const u=e.umriss, w=document.createElement("div"); w.className="umriss-felder"; const z=document.createElement("div"); z.className="nums two";
  const feld=(text,wert,von,bis,tun)=>{ const l=document.createElement("label"), i=document.createElement("input"); l.className="num"; l.textContent=text; i.type="number"; i.step="any"; i.min=von; i.max=bis; i.inputMode="decimal"; i.value=String(Math.round(wert*10)/10);
    i.addEventListener("change",()=>{ const v=zahlLesen(i.value); if(v>0) tun(Math.max(von,Math.min(bis,v))); else i.value=String(Math.round(wert*10)/10); }); i.addEventListener("keydown",ev=>{ if(ev.key==="Enter"){ ev.preventDefault(); i.blur(); } }); l.appendChild(i); return l; };
  const L=umrissGroesse(u.pts)[0];
  z.append(feld("Tiefe (mm)",u.tiefe,...UMRISS_TIEFE,v=>umrissAendern(e,{tiefe:v})),feld("Länge (mm)",L,5,1000,v=>{ if(Math.abs(v-L)>.05) umrissAendern(e,{pts:umrissSkalieren(u.pts,v/L)}); }));
  w.append(z,segment("Lage",[["liegt","Wie im Foto"],["steht","Hochkant"],["kopf","Auf dem Kopf"]],u.lage,v=>umrissAendern(e,{lage:v}),"„Wie im Foto“ passt für Kisten und Schubladen, „Hochkant“ für einen Halter an der Wand."));
  return w; }
const zahlLesen=t=>parseFloat(String(t).replace(",","."));
