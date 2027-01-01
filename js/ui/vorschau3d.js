/* ---------- 3D-Vorschau ---------- */
const bed=$("bed");
let renderer=null, scene, camera, group, licht, view={theta:-0.7,phi:1.05,zoom:1}, radius=100, center=new THREE.Vector3();
function initGL(){
  try{ renderer=new THREE.WebGLRenderer({antialias:true,alpha:true}); }catch(e){ $("tag").textContent="3D-Vorschau in diesem Browser nicht verfügbar"; return; }
  renderer.setPixelRatio(Math.min(2,window.devicePixelRatio||1));
  bed.appendChild(renderer.domElement);
  scene=new THREE.Scene();
  camera=new THREE.PerspectiveCamera(35,4/3,1,8000); camera.up.set(0,0,1);
  scene.add(new THREE.HemisphereLight(0xffffff,0x667066,0.75));
  const dir=new THREE.DirectionalLight(0xffffff,0.65); dir.position.set(1,-1.5,2); camera.add(dir); scene.add(camera); licht=dir;
  group=new THREE.Group(); scene.add(group);
  new ResizeObserver(resize).observe(bed); resize();
  /* Prompt 258: ein Finger dreht, zwei Finger vergrößern oder verkleinern das Teil (die Seite selbst zoomt nicht mehr). finger =
     aufliegende Finger; bleibt nach dem Zoomen einer liegen, dreht er von dort aus weiter, ohne Sprung. */
  let drag=null; const finger=new Map(), abstand=()=>{ const [a,b]=[...finger.values()]; return Math.hypot(a.x-b.x,a.y-b.y); };
  const zoomen=f=>{ view.zoom=Math.min(3,Math.max(0.35,view.zoom*f)); draw(); };
  // Knöpfe auf der Vorschau (Umschalter Beides/Bauteil/Gegenstand) nicht als Drehen werten – sonst fängt die Vorschau den Klick ab
  bed.addEventListener("pointerdown",e=>{ if(e.target.closest("button")||finger.size>1) return; if(e.isPrimary) finger.clear(); finger.set(e.pointerId,{x:e.clientX,y:e.clientY}); drag=finger.size===1?{x:e.clientX,y:e.clientY}:null; bed.setPointerCapture(e.pointerId);bed.style.cursor="grabbing";});
  bed.addEventListener("pointermove",e=>{
    if(finger.has(e.pointerId)){ const vorher=finger.size===2?abstand():0; finger.set(e.pointerId,{x:e.clientX,y:e.clientY}); if(vorher){ zoomen(vorher/Math.max(1,abstand())); return; } }
    if(!drag)return;view.theta-=(e.clientX-drag.x)*0.01;view.phi=Math.min(1.55,Math.max(0.12,view.phi-(e.clientY-drag.y)*0.01));drag={x:e.clientX,y:e.clientY};draw();});
  const end=e=>{ finger.delete(e.pointerId); const rest=[...finger.values()][0]; drag=rest?{...rest}:null; if(!rest) bed.style.cursor="grab"; };
  bed.addEventListener("pointerup",end);bed.addEventListener("pointercancel",end);
  bed.addEventListener("wheel",e=>{e.preventDefault();zoomen(e.deltaY>0?1.1:0.9);},{passive:false});
  matchMedia("(prefers-color-scheme: dark)").addEventListener("change",()=>schedule());
  new MutationObserver(()=>schedule()).observe(document.documentElement,{attributes:true,attributeFilter:["data-theme"]});
}
function resize(){ if(!renderer)return; const w=bed.clientWidth,h=bed.clientHeight; renderer.setSize(w,h,false); camera.aspect=w/h; camera.updateProjectionMatrix(); draw(); }
/* Prompt 120: Auf der Vorschau liegen Umschalter – „Einzelteil / Wand“ (nur Handy, oben) und „Beides / Bauteil / Gegenstand“ (unten).
   freiraum liefert, wie viel sie oben und unten verdecken; das Teil wird in die Mitte des freien Bereichs gerückt und passend verkleinert. */
const schmal=matchMedia("(max-width:820px)");
function freiraum(){ const o=schmal.matches?$("viewMode").offsetHeight:0, u=$("zeigen").offsetHeight||$("zeigLeiste").offsetHeight; return [o?o+12:0,u?u+(schmal.matches?10:14):0]; }
// Abstand so, dass auch hohe oder breite Halterungen ganz ins Bild passen
/* Prompt 187: fitBox = Quader des gezeigten Teils (aus show/showNetz; in Anordnung und Druckbett null). Die Kugel um das Teil
   reicht bei hohen, schmalen Teilen in einem flachen Fenster nicht (Köcher bei offener Druckerliste: oben am Rand, Maßzahlen
   übereinander). Deshalb werden zusätzlich die acht Ecken abgebildet: Liegt eine näher als VORSCHAU_RAND px am Rand – oben stehen
   Hinweis und Legende, unten „Maße ausblenden“ –, geht die Kamera zurück. Teile, die schon passen, bleiben wie bisher. */
let fitBox=null;
/* Prompt 247: An der Wand bestimmt allein fitBox den Abstand (der Ausschnitt mit den Teilen), das Zoomen kommt danach dazu –
   sonst spränge das Bild beim Vergrößern. */
let fitGenau=false;
const VORSCHAU_RAND={oben:34,unten:40,seite:16};
function kameraSetzen(r){ camera.position.set(center.x+r*Math.sin(view.phi)*Math.sin(view.theta), center.y-r*Math.sin(view.phi)*Math.cos(view.theta), center.z+r*Math.cos(view.phi));
  camera.lookAt(center); camera.updateMatrixWorld(); }
function draw(){ if(!renderer)return; const w=bed.clientWidth, h=bed.clientHeight, [oben,unten]=freiraum(), frei=Math.max(h/2,h-oben-unten); if(!w||!h) return;
  const oW=fitGenau?Math.max(oben,VORSCHAU_RAND.oben):oben, uW=fitGenau?Math.max(unten,h<250?14:VORSCHAU_RAND.unten):unten;   // an der Wand genau in die Mitte des freien Bereichs
  if(oW||uW) camera.setViewOffset(w,h,0,(uW-oW)/2,w,h); else if(camera.view&&camera.view.enabled) camera.clearViewOffset();
  let r=radius/Math.sin(camera.fov*Math.PI/360)*1.1*(fitGenau?1:view.zoom)*h/frei;
  kameraSetzen(r);
  if(fitBox&&!fitBox.isEmpty()&&(fitGenau||view.zoom>=1)){ const a=fitBox.min, b=fitBox.max, ecken=[0,1,2,3,4,5,6,7].map(i=>new THREE.Vector3(i&1?b.x:a.x,i&2?b.y:a.y,i&4?b.z:a.z));
    const ro=Math.max(oben,VORSCHAU_RAND.oben), ru=Math.max(unten,fitGenau&&h<250?14:VORSCHAU_RAND.unten), rs=VORSCHAU_RAND.seite;
    for(let n=0;n<6;n++){ let f=1;
      for(const e of ecken){ const v=e.clone().project(camera), x=(v.x+1)/2*w, y=(1-v.y)/2*h, cx=w/2, cy=fitGenau?(ro+h-ru)/2:h/2;
        // Wie weit liegt die Ecke über den erlaubten Bereich hinaus (als Faktor vom Bildmittelpunkt aus)?
        if(x<rs) f=Math.max(f,(cx-x)/(cx-rs)); if(x>w-rs) f=Math.max(f,(x-cx)/(w-rs-cx));
        if(y<ro) f=Math.max(f,(cy-y)/Math.max(1,cy-ro)); if(y>h-ru) f=Math.max(f,(y-cy)/Math.max(1,h-ru-cy)); }
      if(f<=1.001) break; r*=Math.min(f,2)*1.01; kameraSetzen(r); }
    if(fitGenau) kameraSetzen(r*view.zoom); }
  renderer.render(scene,camera); masseZeichnen(); }

/* Prompt 92: Grundmaße am Bauteil – Breite (x), Tiefe (y), Höhe (z) als Linien neben dem umgebenden Quader, die Zahl als
   kleines Schild in der Mitte der Linie. Die Schilder sind HTML über der Vorschau und wandern bei jedem draw() mit.
   Linien vorne-unten (Breite), links-unten (Tiefe) und vorne-rechts (Höhe), passend zum Blick von vorne links. */
let masse=null, masseEbene=null;
/* Prompt 140: Maße lassen sich ausblenden (Knopf unten rechts bzw. auf dem Handy oben rechts). Ohne eigene Wahl:
   auf dem Laptop an, auf dem Handy aus – dort verdecken sie sonst das kleine Bild. Ausgeblendet zeigt der Knopf die Maße kurz. */
let masseAn=null;
/* Prompt 212: Im Bild stehen dieselben Maße wie in den Feldern. Box, Schale, Fuß und geladene Modelle haben Länge, Breite, Höhe
   (L, B, H), alles andere Breite, Tiefe, Höhe (B, T, H). Vorher hieß die Länge der Box im Bild „B“. */
const masseNamen=()=>{ const g=grundVon(state.kette); return !g||[...BOX_GRUND,"fuss"].includes(g.b)?["Länge","Breite","Höhe"]:["Breite","Tiefe","Höhe"]; };
const masseSichtbar=()=>masseAn===null?!schmal.matches:masseAn;
function masseKnopfSetzen(s){ const k=$("masseKnopf"); if(!k) return; if(!s){ k.hidden=true; return; }
  const an=masseSichtbar(), r=v=>mmDE(Math.round(v)), N=masseNamen();
  k.hidden=false; k.setAttribute("aria-pressed",String(an));
  // Prompt 141: Buchstaben wie an den Maßlinien statt eines Pfeils
  k.textContent=an?"Maße ausblenden":`${N[0][0]}\u00a0${r(s.x)}\u00a0· ${N[1][0]}\u00a0${r(s.y)}\u00a0· ${N[2][0]}\u00a0${r(s.z)}\u00a0mm`;   // umbrechen nur zwischen den Maßen (kleines Handy)
  k.title=an?"Maßlinien ausblenden":`Maßlinien am Bauteil zeigen – ${N.map(n=>n[0]+" "+n).join(", ")}`; }   // Prompt 194
$("masseKnopf")?.addEventListener("click",()=>{ masseAn=!masseSichtbar(); if(masse) for(const m of masse) m.lin.visible=masseSichtbar(); masseKnopfSetzen(masse&&masse.s); draw(); });
schmal.addEventListener("change",()=>{ if(masseAn===null&&masse){ for(const m of masse) m.lin.visible=masseSichtbar(); masseKnopfSetzen(masse.s); } });
// Prompt 196: hLinks – die Höhe links messen, wenn rechts etwas danebenliegt (Deckel neben der Box)
function masseSetzen(box,hLinks=false,ganz=null){   // ganz = angezeigte Maße, wenn die Stücke im Bild auseinanderstehen (Prompt 262)
  if(!masseEbene){ masseEbene=document.createElement("div"); masseEbene.className="masse-ebene"; masseEbene.setAttribute("aria-hidden","true"); bed.appendChild(masseEbene); }
  masseEbene.innerHTML=""; masse=null; masseKnopfSetzen(null); if(!box||box.isEmpty()) return;
  const a=box.min, b=box.max, s=ganz?new THREE.Vector3(...ganz):box.getSize(new THREE.Vector3()), off=Math.max(s.x,s.y,s.z)*0.06+2, z0=a.z+0.2, hx=hLinks?a.x-off:b.x+off;
  const N=masseNamen(), L=[[N[0][0],s.x,[a.x,a.y-off,z0],[b.x,a.y-off,z0]],[N[1][0],s.y,[a.x-off,a.y,z0],[a.x-off,b.y,z0]],[N[2][0],s.z,[hx,a.y-off,a.z],[hx,a.y-off,b.z]]];
  const mat=new THREE.LineBasicMaterial({color:new THREE.Color(cssColor("--ink")),depthTest:false,transparent:true,opacity:0.7});
  masse=L.map(([k,wert,p,q])=>{ const g=new THREE.BufferGeometry(); g.setAttribute("position",new THREE.Float32BufferAttribute([...p,...q],3));
    const lin=new THREE.Line(g,mat); lin.renderOrder=5; lin.visible=masseSichtbar(); group.add(lin);
    const el=document.createElement("span"); el.className="mass-schild"; el.textContent=`${k} ${mmDE(Math.round(wert*10)/10)} mm`; masseEbene.appendChild(el);
    return {el, lin, mitte:new THREE.Vector3((p[0]+q[0])/2,(p[1]+q[1])/2,(p[2]+q[2])/2)}; });
  masse.s=s; masse.ecken=[0,1,2,3,4,5,6,7].map(i=>new THREE.Vector3(i&1?b.x:a.x,i&2?b.y:a.y,i&4?b.z:a.z)); masseKnopfSetzen(s);
  // Für Screenreader steht dasselbe in der Legende (siehe .legend)
  const t=$("masseText"); if(t) t.textContent=`Maße: ${N[0]} ${mmDE(Math.round(s.x*10)/10)}, ${N[1]} ${mmDE(Math.round(s.y*10)/10)}, ${N[2]} ${mmDE(Math.round(s.z*10)/10)} mm`;
}
function masseZeichnen(){ if(!masse) return; const w=bed.clientWidth, h=bed.clientHeight, [oben,unten]=freiraum(), klemme=(v,a,b)=>Math.max(a,Math.min(b,v));
  if(!masseSichtbar()){ for(const m of masse) m.el.hidden=true; return; }
  // Schilder bleiben ganz im Bild und neben den Umschaltern; liegt die Linie weit außerhalb (stark vergrößert), verschwinden sie
  // Prompt 140: Umriss des Bauteils auf dem Bildschirm (konvexe Hülle der acht Ecken). Jede Zahl rückt von der Mitte weg nach
  // außen, bis sie das Bauteil nicht mehr verdeckt – sie steht dann neben dem Teil an ihrer Maßlinie.
  const bild=v3=>{ const v=v3.clone().project(camera); return [(v.x+1)/2*w,(1-v.y)/2*h]; };
  const hull=(()=>{ const P=masse.ecken.map(bild).sort((p,q)=>p[0]-q[0]||p[1]-q[1]), kr=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]), H=[];
    for(const r of [P,[...P].reverse()]){ const t=[]; for(const p of r){ while(t.length>=2&&kr(t[t.length-2],t[t.length-1],p)<=0) t.pop(); t.push(p); } t.pop(); H.push(...t); } return H; })();
  const innen=(x,y)=>{ let s=0; for(let i=0;i<hull.length;i++){ const a=hull[i], c=hull[(i+1)%hull.length], z=(c[0]-a[0])*(y-a[1])-(c[1]-a[1])*(x-a[0]); if(z<0) return false; s++; } return s>2; };
  const mx=hull.reduce((t,p)=>t+p[0],0)/hull.length, my=hull.reduce((t,p)=>t+p[1],0)/hull.length;
  const L=[]; for(const m of masse){ const v=m.mitte.clone().project(camera); let x=(v.x+1)/2*w, y=(1-v.y)/2*h; m.el.hidden=v.z>1||x<-20||x>w+20||y<-20||y>h+20; if(m.el.hidden) continue;
    const bw=m.el.offsetWidth/2+5, bh=m.el.offsetHeight/2+4; let dx=x-mx, dy=y-my; const d=Math.hypot(dx,dy)||1; dx/=d; dy/=d;
    for(let n=0;n<80&&[[x,y],[x-bw,y-bh],[x+bw,y-bh],[x-bw,y+bh],[x+bw,y+bh]].some(([px,py])=>innen(px,py));n++){ x+=dx*4; y+=dy*4; }
    L.push({el:m.el,x:klemme(x,bw,w-bw),y:klemme(y,oben+bh,h-unten-bh),bw,bh}); }
  // Liegen zwei Schilder übereinander, rückt das obere nach oben (Prompt 187: mit etwas Luft statt sich berührend)
  L.sort((p,q)=>q.y-p.y); L.forEach((p,i)=>{ for(const q of L.slice(0,i)) if(Math.abs(p.x-q.x)<p.bw+q.bw&&q.y-p.y<p.bh+q.bh) p.y=q.y-(p.bh+q.bh); p.el.style.transform=`translate(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px) translate(-50%,-50%)`; }); }
function ghostMesh(gs,mat){
  const out=[];
  for(const g of gs){ let geo;
    if(g.k==="box"){ geo=new THREE.BoxGeometry(g.x1-g.x0,g.y1-g.y0,g.z1-g.z0); geo.translate((g.x0+g.x1)/2,(g.y0+g.y1)/2,(g.z0+g.z1)/2); }
    else if(g.k==="cyl"){ if(g.ax==="y"){ geo=new THREE.CylinderGeometry(g.r,g.r,g.len,40); geo.translate(g.x,g.y+g.len/2,(g.z0+g.z1)/2); }
      else { geo=new THREE.CylinderGeometry(g.r,g.r,g.z1-g.z0,48); geo.rotateX(Math.PI/2); geo.translate(g.x,g.y,(g.z0+g.z1)/2); } }
    else if(g.k==="rr"){ const s=new THREE.Shape(), hw=g.w/2, hh=g.d/2, r=Math.min(g.r,hw,hh)-0.001;
      if(r>0.05){ s.moveTo(-hw+r,-hh); s.lineTo(hw-r,-hh); s.absarc(hw-r,-hh+r,r,-Math.PI/2,0); s.lineTo(hw,hh-r); s.absarc(hw-r,hh-r,r,0,Math.PI/2); s.lineTo(-hw+r,hh); s.absarc(-hw+r,hh-r,r,Math.PI/2,Math.PI); s.lineTo(-hw,-hh+r); s.absarc(-hw+r,-hh+r,r,Math.PI,1.5*Math.PI); }
      else { s.moveTo(-hw,-hh); s.lineTo(hw,-hh); s.lineTo(hw,hh); s.lineTo(-hw,hh); }
      geo=new THREE.ExtrudeGeometry(s,{depth:g.z1-g.z0,bevelEnabled:false,curveSegments:16}); geo.translate(g.cx,g.cy,g.z0); }
    // Fit the Space: geladenes Netz als Gegenstand (Geometrie einmal gerechnet und behalten, nur verschoben)
    else if(g.k==="netz"){ if(!g.d.geo) g.d.geo=meshGeo(g.d.netz); const o=new THREE.Mesh(g.d.geo,mat); o.position.set(g.x,g.y,g.z); o.userData.keep=true; out.push(o); continue; }
    // Beispiel-Gegenstände (Prompt 60): Spielfigur auf dem Fuß, Tasse im Formhalter
    else if(g.k==="figur"||g.k==="tasse"){ const dreh=(pkt,m)=>{ const o=new THREE.LatheGeometry(pkt.map(([a,b])=>new THREE.Vector2(a*m,b*m)),48); o.rotateX(Math.PI/2); return o; };
      const teile=[];
      if(g.k==="figur"){ const kopf=Array.from({length:13},(_,i)=>{ const w=-1.1+i*(Math.PI/2+1.1)/12; return [Math.max(0,0.5*Math.cos(w)),2.75+0.5*Math.sin(w)]; });
        teile.push(dreh([[0,0],[1,0],[1,0.22],[0.86,0.36],[0.62,0.5],[0.4,1],[0.28,1.75],[0.27,2.05],[0.52,2.12],[0.52,2.25],[0.25,2.3],...kopf],g.r)); }
      else { teile.push(dreh([[0,0],[37,0],[40,3],[40,95],[37,95],[37,4],[0,4]],1)); teile[0].translate(40,40,0);
        const h=new THREE.TorusGeometry(22,5.5,14,28,Math.PI); h.rotateZ(-Math.PI/2); h.rotateX(Math.PI/2); h.translate(78,40,50); teile.push(h); }
      for(const o of teile){ o.translate(g.x,g.y,g.z+0.3); const m=new THREE.Mesh(o,mat.clone()); m.material.opacity=0.5; m.material.depthWrite=true; out.push(m); } continue; }
    else if(g.k==="sdf"){ const b=g.bb, vol=(b[1]-b[0]+4)*(b[3]-b[2]+4)*(b[5]-b[4]+4), m=polygonize(g.f,b,Math.max(1.2,Math.cbrt(vol/150000)));
      geo=new THREE.BufferGeometry(); geo.setAttribute("position",new THREE.BufferAttribute(m.pos,3)); geo.setIndex(new THREE.BufferAttribute(m.idx,1)); geo.computeVertexNormals(); }
    out.push(new THREE.Mesh(geo,mat)); }
  return out;
}
// Alte Darstellung entfernen; Netze aus dem Zwischenspeicher der Anordnung (keep) bleiben erhalten
function clearGroup(){ fitGenau=false; $("zeigLeiste").hidden=true; bed.classList.remove("mit-leiste"); $("legendSchnitt").hidden=$("schnittHinweis").hidden=$("schnittKnopf").hidden=true; licht.intensity=0.65; masse=null; masseKnopfSetzen(null); /* Prompt 176: kein altes Maß ohne Bauteil */ if(masseEbene) masseEbene.innerHTML=""; { const t=$("masseText"); if(t) t.textContent=""; } while(group.children.length){const c=group.children.pop(); if(!c.userData.keep) c.geometry&&c.geometry.dispose(); c.material&&c.material.dispose();} }
/* Prompt 244: Über scharfe Kanten wird die Beleuchtung nicht gerundet, sonst bekommen große ebene Flächen geladener Modelle dunkle
   Flecken. Jeder Eckpunkt wird so oft angelegt, wie er verschiedene Flächenrichtungen hat; die Reihenfolge der Dreiecke bleibt.
   Netze aus dem Rechenraster (mesh.raster) haben feine, gerundete Kanten und bleiben wie bisher. */
const KANTE_COS=Math.cos(38*Math.PI/180);
function meshGeo(mesh){
  const geo=new THREE.BufferGeometry();
  if(mesh.raster){ geo.setAttribute("position",new THREE.BufferAttribute(mesh.pos,3)); geo.setIndex(new THREE.BufferAttribute(mesh.idx,1)); geo.computeVertexNormals(); return geo; }
  const P=mesh.pos, I=mesh.idx, nt=I.length/3, nv=P.length/3, F=new Float32Array(3*nt), E=new Float32Array(3*nt);   // F: Normale × Fläche, E: Länge 1
  for(let t=0;t<nt;t++){ const a=3*I[3*t], b=3*I[3*t+1], c=3*I[3*t+2], ux=P[b]-P[a], uy=P[b+1]-P[a+1], uz=P[b+2]-P[a+2], vx=P[c]-P[a], vy=P[c+1]-P[a+1], vz=P[c+2]-P[a+2];
    const x=uy*vz-uz*vy, y=uz*vx-ux*vz, z=ux*vy-uy*vx, l=Math.hypot(x,y,z)||1; F[3*t]=x; F[3*t+1]=y; F[3*t+2]=z; E[3*t]=x/l; E[3*t+1]=y/l; E[3*t+2]=z/l; }
  const start=new Uint32Array(nv+1); for(let i=0;i<I.length;i++) start[I[i]+1]++; for(let v=0;v<nv;v++) start[v+1]+=start[v];
  const voll=start.slice(0,nv), an=new Uint32Array(I.length); for(let i=0;i<I.length;i++) an[voll[I[i]]++]=i;   // Ecken je Eckpunkt
  const pos=[], nor=[], idx=new Uint32Array(I.length);
  for(let v=0;v<nv;v++){ const von=pos.length/3;
    for(let j=start[v];j<start[v+1];j++){ const t=(an[j]/3|0)*3; let x=0,y=0,z=0;
      for(let k=start[v];k<start[v+1];k++){ const u=(an[k]/3|0)*3; if(u===t||E[t]*E[u]+E[t+1]*E[u+1]+E[t+2]*E[u+2]>KANTE_COS){ x+=F[u]; y+=F[u+1]; z+=F[u+2]; } }
      const l=Math.hypot(x,y,z)||1; x/=l; y/=l; z/=l; let n=-1;
      for(let q=von;q<pos.length/3;q++) if(nor[3*q]*x+nor[3*q+1]*y+nor[3*q+2]*z>0.9999){ n=q; break; }
      if(n<0){ n=pos.length/3; pos.push(P[3*v],P[3*v+1],P[3*v+2]); nor.push(x,y,z); }
      idx[an[j]]=n; } }
  geo.setAttribute("position",new THREE.Float32BufferAttribute(pos,3)); geo.setAttribute("normal",new THREE.Float32BufferAttribute(nor,3)); geo.setIndex(new THREE.BufferAttribute(idx,1)); return geo; }
/* Fit the Space: Liegt ein geladener Gegenstand im Bauteil (z. B. im Kasten), wählt der Umschalter auf der Vorschau,
   was zu sehen ist: beides (Bauteil durchscheinend), nur das Bauteil oder nur der Gegenstand. */
let zeigen="beides";
/* Prompt 245 (Variante B): Am Handy ist die Legende zugleich der Schalter. Jeder Eintrag (Bauteil, Gegenstand oder Beispiel, Fingermulde oder
   Ausschnitt, Überhang) steht in einer Leiste unten im Bild; Antippen blendet aus und wieder ein. Es bleibt immer etwas zu sehen: Wer das
   Letzte ausblendet, bekommt das andere zurück. Bauteil und geladener Gegenstand laufen über „zeigen“ wie am Laptop, Fingermulde und Ausschnitt
   über schnittAus, der Rest über teilAus. Ab zwei Einträgen; sonst bleibt die Legende oben rechts. */
const teilAus=new Set(); let teilAusFuer="";
const rolleVon=o=>o.userData.schnitt?"schnitt":o.userData.rolle;
const netzDabei=()=>!$("zeigen").hidden;
function leisteZeichnen(){
  const L=$("zeigLeiste"), da=k=>group.children.some(o=>rolleVon(o)===k), an=k=>group.children.some(o=>rolleVon(o)===k&&o.visible);
  const E=[["teil",$("legendModel").textContent,"var(--model)"],["geist",$("legendGhostText").textContent,$("legendGhostDot").style.background],["schnitt",$("legendSchnittText").textContent,$("legendSchnittPunkt").style.background],["ueber","Überhang","var(--alert-bg)"]]
    .filter(([k])=>da(k)&&!(k==="geist"&&$("legendGhost").hidden));
  const zu=!schmal.matches||state.schritt!=="anpassen"||E.length<2; L.hidden=zu; bed.classList.toggle("mit-leiste",!zu); L.classList.toggle("vier",E.length>3);
  const fokus=document.activeElement&&L.contains(document.activeElement)?document.activeElement.dataset.was:null;
  L.replaceChildren(...(zu?[]:E.map(([k,t,f])=>{ const b=document.createElement("button"), i=document.createElement("i"); b.type="button"; b.dataset.was=k; i.style.background=f; b.append(i,t);
    b.setAttribute("aria-pressed",String(an(k))); b.title=`${t} ${an(k)?"ausblenden":"einblenden"}`; b.addEventListener("click",()=>leisteTippen(k,an(k),E.map(e=>e[0]))); return b; })));
  if(!zu&&!$("legendPasst").hidden){ const s=document.createElement("span"), i=document.createElement("i"); i.style.background="var(--passt-nicht)"; s.append(i,"Passt nicht"); L.append(s); L.classList.add("vier"); }   // nur Erklärung, kein Schalter
  if(fokus) L.querySelector(`[data-was="${fokus}"]`)?.focus();
}
function leisteTippen(k,war,alle){
  const stelle=w=>document.querySelector(`#zeigen button[data-zeigen="${w}"]`).click();
  if(netzDabei()&&(k==="teil"||k==="geist")) return stelle(!war?"beides":k==="teil"?"gegenstand":"bauteil");
  if(netzDabei()&&k==="ueber"&&zeigen==="gegenstand"){ teilAus.delete(k); return stelle("beides"); }
  if(k==="schnitt") schnittAus=war; else if(war) teilAus.add(k); else teilAus.delete(k);
  if(!netzDabei()&&alle.every(a=>a==="schnitt"?schnittAus:teilAus.has(a))){ teilAus.clear(); schnittAus=k==="schnitt"; if(k!=="schnitt") teilAus.add(k); }
  teileSchalten(); if(alle.includes("schnitt")) schnittSchalten(); else leisteZeichnen(); draw();
}
// Ausgeblendetes nach dem Neuzeichnen wieder ausblenden; ein anderes Bauteil fängt mit allem sichtbar an. Am Laptop gilt die Wahl nicht.
function teileSchalten(){ const fuer=state.type+netzDabei(); if(fuer!==teilAusFuer){ teilAusFuer=fuer; teilAus.clear(); }
  const nurG=netzDabei()&&zeigen==="gegenstand", netz=netzDabei();
  for(const o of group.children){ const r=o.userData.rolle; if(!r||netz&&r!=="ueber") continue; o.visible=!(schmal.matches&&teilAus.has(r))&&!(r==="ueber"&&nurG)&&!(o.userData.beispiel&&group.children.some(q=>q.userData.schnitt)); } }
schmal.addEventListener("change",()=>schedule());
/* Prompt 200: Durchscheinende Platzhalter (noch kein Gegenstand geladen) heißen überall „Beispiel“, der Punkt der Legende hat ihre
   Farbe. Geladenes heißt „Gegenstand“, beim Weg „Modell ändern“ „Modell“ (Prompt 196). */
const geistEcht=m=>m.ghost.some(g=>g.k==="netz"||g.fest);
const geistZu=m=>!!m&&m.ghost.some(g=>g.zu), geistNurZu=m=>geistZu(m)&&m.ghost.every(g=>g.zu);   // Prompt 270: was nicht passt, ist rot
const geistName=m=>geistNurZu(m)?"Passt nicht":m&&!geistEcht(m)&&m.ghost.length?"Beispiel":lageVon(state.kette)==="modell"?"Modell":"Gegenstand";
const geistFarbe=m=>geistNurZu(m)?"var(--passt-nicht)":m&&!geistEcht(m)&&m.ghost.length?"color-mix(in srgb,var(--ghost) 45%,var(--bed))":"var(--ghost)";
function passtLegende(an,farbe="--passt-nicht"){ $("legendPasst").hidden=!an; $("legendPasst").firstElementChild.style.background=`var(${farbe})`; }
function show(model,mesh,textMesh,ueberTri){
  if(!renderer)return;
  clearGroup();
  const geo=meshGeo(mesh), netzGhost=model.ghost.some(g=>g.k==="netz")&&!(typeof planAn==="function"&&planAn());   // in der Anordnung kein Umschalter
  $("zeigen").hidden=!netzGhost; $("legendGhost").hidden=!model.ghost.length; $("legendGhostText").textContent=geistName(model); $("legendGhostDot").style.background=geistFarbe(model);
  { const z=document.querySelector('#zeigen button[data-zeigen="gegenstand"]'); if(z&&netzGhost) z.textContent=geistNurZu(model)?"Gegenstand":geistName(model); }
  passtLegende(geistZu(model)&&!geistNurZu(model));
  for(const b of document.querySelectorAll("#zeigen button")) b.setAttribute("aria-pressed",String(b.dataset.zeigen===zeigen));
  const nurBauteil=netzGhost&&zeigen==="bauteil", nurGegenstand=netzGhost&&zeigen==="gegenstand", durch=netzGhost&&zeigen==="beides";
  // Bei 3MF die gewählten Druckfarben zeigen, sonst die Farben der App
  const zwei=!!model.text&&state.format==="3mf";
  document.querySelector(".legend i").style.background=zwei?state.farben.teil:"var(--model)";
  const hauptteil=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({color:new THREE.Color(zwei?state.farben.teil:cssColor("--model")),roughness:0.6,metalness:0.02,transparent:durch,opacity:durch?0.4:1,depthWrite:!durch}));
  hauptteil.visible=!nurGegenstand; hauptteil.userData.rolle="teil"; group.add(hauptteil);
  // Fit the Space: Überhang-Dreiecke in Warnfarbe über das Bauteil legen (gleiche Eckpunkte, nur ausgewählte Dreiecke)
  $("legendUeber").hidden=!ueberTri;
  if(ueberTri){ const von=geo.getIndex().array, idx=new Uint32Array(ueberTri.length*3); ueberTri.forEach((t,i)=>{ idx[3*i]=von[3*t]; idx[3*i+1]=von[3*t+1]; idx[3*i+2]=von[3*t+2]; });
    const g2=new THREE.BufferGeometry(); g2.setAttribute("position",geo.getAttribute("position")); g2.setIndex(new THREE.BufferAttribute(idx,1)); g2.computeVertexNormals();
    const o=new THREE.Mesh(g2,new THREE.MeshStandardMaterial({color:new THREE.Color(cssColor("--alert-bg")),roughness:0.6,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1}));
    o.userData.ueber=true; o.userData.rolle="ueber"; o.visible=!nurGegenstand; group.add(o); }
  // Beschriftung in der zweiten Farbe (am Ende eingefügt, damit die Kamera weiter am Bauteil ausgerichtet wird)
  const textObj=textMesh?new THREE.Mesh(meshGeo(textMesh),new THREE.MeshStandardMaterial({color:new THREE.Color(zwei?state.farben.text:cssColor("--ink")),roughness:0.5})):null;
  const gmat=new THREE.MeshStandardMaterial({color:new THREE.Color(cssColor("--ghost")),transparent:true,opacity:0.4,depthWrite:false,roughness:0.8});
  // Geladener Gegenstand: kräftig grau, damit er im Bauteil gut zu sehen ist
  const nmat=new THREE.MeshStandardMaterial({color:new THREE.Color(cssColor("--ghost")),roughness:0.7,metalness:0.02});
  const zmat=new THREE.MeshStandardMaterial({color:new THREE.Color(cssColor("--passt-nicht")),roughness:0.7,metalness:0.02});
  for(const g of model.ghost) ghostMesh([g],g.zu?zmat:g.k==="netz"||g.fest?nmat:gmat).forEach(m=>{ if(g.k==="netz") m.visible=!nurBauteil; else if(!g.fest) m.userData.beispiel=true; m.userData.rolle="geist"; group.add(m); });
  if(textObj){ textObj.visible=!nurGegenstand; textObj.userData.rolle="teil"; }
  const b=model.bb, size=Math.max(b[1],b[3])*1.8, div=Math.max(4,Math.round(size/10));
  const grid=new THREE.GridHelper(div*10,div,new THREE.Color(cssColor("--grid")),new THREE.Color(cssColor("--grid")));
  grid.rotation.x=Math.PI/2; grid.position.set(b[1]/2,b[3]/2,Math.min(0,...model.ghost.map(g=>g.z0))-0.1); group.add(grid);
  grid.visible=!model.wand; if(bereichVon(state.type)==="halterung") licht.intensity=0.35;   // von vorne trifft das Licht gerade auf, sonst wird alles zu grell
  const box=new THREE.Box3().setFromObject(group.children[0]); model.ghost.length&&group.children.slice(1,-1).forEach(c=>box.expandByObject(c));
  if(textObj) group.add(textObj);
  // Stück Wand hinter Haltern zum Anschrauben (Prompt 60); von hinten unsichtbar, damit die Rückseite zu sehen bleibt
  if(model.wand){ const s=box.getSize(new THREE.Vector3()), c=box.getCenter(new THREE.Vector3()), r=Math.max(s.x,s.z)*0.22+12, g=new THREE.PlaneGeometry(s.x+2*r,s.z+2*r); g.rotateX(-Math.PI/2); g.translate(c.x,b[2]-0.3,c.z);
    group.add(new THREE.Mesh(g,new THREE.MeshStandardMaterial({color:new THREE.Color(cssColor("--wall")).multiplyScalar(0.93),roughness:0.95}))); }
  box.getCenter(center); radius=box.getSize(new THREE.Vector3()).length()/2; fitBox=box.clone();
  // Maße aus dem Modell (genau wie eingegeben), nicht aus dem Vorschau-Netz, das durch das Raster minimal kleiner ist
  /* Prompt 194: Box und Deckel sind zwei Teile – Maßlinien und Anzeige zeigen nur die Box (der Deckel liegt rechts daneben),
     statt beide zusammenzuzählen („B 410 mm“). */
  const nurBox=model.box&&model.box.lid&&!model.unterteilt&&(model.teile||[]).length>1&&model.dims;
  masseSetzen(nurGegenstand?null:new THREE.Box3(new THREE.Vector3(b[0],b[2],b[4]),new THREE.Vector3(nurBox?b[0]+model.dims[0]:b[1],b[3],b[5])),!!nurBox,model.unterteilt&&model.dims);
  teileSchalten(); leisteZeichnen(); draw();
}

/* Prompt 221 (Variante A): Solange „Loch oder Mulde ausschneiden“ aufgeklappt ist, sieht man, was weggeschnitten wird: durchsichtig
   schwarz (im Dunkelmodus hell) und durch das Bauteil hindurch. Der durchscheinende Beispiel-Gegenstand verschwindet solange. */
// Wird der Bauschritt auf- oder zugeklappt, zeichnet die Vorschau neu (aufgerufen von renderKette)
let schnittOffen=null;
function schnittPruefen(){ const x=offenesGlied(g=>["abziehen","einlegen","boxen"].includes(g.op)), neu=state.schritt==="anpassen"&&x?x.id:null; if(neu!==schnittOffen){ schnittOffen=neu; schnittAus=false; schedule(); } }
/* Prompt 226: Ausschnitt oder Fingermulde ausblenden, um sich das fertige Loch anzusehen. Beim Öffnen eines Bauschritts ist die Form
   immer zu sehen; ausgeblendet bleibt sie, solange er offen ist – auch beim Verstellen der Regler. */
let schnittAus=false;
function schnittSchalten(){ const k=$("schnittKnopf"), w=$("legendSchnittText").textContent; for(const o of group.children) if(o.userData.schnitt) o.visible=!schnittAus;
  $("legendSchnitt").hidden=schnittAus; k.hidden=false; const tun=schnittAus?"einblenden":"ausblenden"; k.textContent=matchMedia("(max-width:374px)").matches?tun[0].toUpperCase()+tun.slice(1):`${w} ${tun}`; k.setAttribute("aria-label",`${w} ${tun}`);   /* kleinstes Handy: kurz, sonst verdeckt der Knopf das Teil */ k.setAttribute("aria-pressed",String(!schnittAus)); leisteZeichnen(); }
$("schnittKnopf")?.addEventListener("click",()=>{ schnittAus=!schnittAus; schnittSchalten(); draw(); });
function schnittZeigen(schnitte){
  const x=offenesGlied(g=>["abziehen","einlegen","boxen"].includes(g.op)), finger=x&&x.op!=="abziehen", S=state.schritt==="anpassen"&&x&&(finger||x.op==="abziehen")?(schnitte||[]).filter(g=>g.id===x.id):[];
  if(!renderer||!S.length) return;
  const ton=finger?"--finger":"--ghost", farbe=new THREE.Color(cssColor(ton)), dazu=(o,n)=>{ o.renderOrder=n; o.userData.schnitt=true; group.add(o); };
  /* Prompt 222: ohne Kantenlinien. Damit die Form räumlich bleibt, ist jede Seite je nach Richtung etwas heller oder dunkler. */
  const flaeche=op=>new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:op,depthWrite:false,depthTest:false}), hell=!finger&&farbe.r>0.4;
  const toenen=G=>{ const n=G.getAttribute("normal"), c=new Float32Array(n.count*3); for(let i=0;i<n.count;i++){ const l=0.55*Math.max(0,n.getZ(i))+0.28*Math.abs(n.getX(i)), f=farbe.clone(); if(hell) f.multiplyScalar(0.55+0.8*l); else f.lerp(new THREE.Color(0xffffff),0.3*l); f.toArray(c,3*i); } G.setAttribute("color",new THREE.BufferAttribute(c,3)); return G; };
  const beispiel=finger?[]:group.children.filter(o=>o.userData.beispiel); for(const o of beispiel) o.visible=false; if(beispiel.length) $("legendGhost").hidden=true;
  // Fingermulden (Prompt 223): untere Halbkugel mit Deckfläche, unten flach auf dem Boden der Mulde; gelb wie im Logobild (Prompt 227), weil der Gegenstand dunkel ist
  if(finger) for(const g of S){ const x=(g.x0+g.x1)/2+g.mx, y=(g.y0+g.y1)/2+g.my, K=new THREE.SphereGeometry(g.r,40,20,0,2*Math.PI,Math.PI/2,Math.PI/2); K.rotateX(Math.PI/2);
    const wand=G=>{ const p=G.getAttribute("position"); for(let i=0;i<p.count;i++) p.setXYZ(i,Math.min(g.x1,Math.max(g.x0,p.getX(i))),Math.min(g.y1,Math.max(g.y0,p.getY(i))),Math.max(g.z0,p.getZ(i))); return G; }; K.translate(x,y,g.z1); wand(K).computeVertexNormals(); dazu(new THREE.Mesh(toenen(K),flaeche(0.7)),4);
    const D=new THREE.CircleGeometry(g.r,40); D.translate(x,y,g.z1+0.1); wand(D); dazu(new THREE.Mesh(toenen(D),flaeche(0.7)),5); }
  /* Prompt 225: Die Form ragt deutlich aus dem Bauteil heraus (im Verhältnis zur Ansicht, sonst übersieht man es) – die Bohrung auf beiden
     Seiten, Mulde und Kanal nur an den offenen Seiten. Der Boden einer Mulde bleibt genau. Zwischen unterteilten Schalen nur wenig. */
  else for(const g0 of S){ const g={...g0}, weit=Math.max(6,radius*(g0.rund?0.4:0.2)), raus=(p,v)=>{ const k=p+(v<0?"0":"1"), rand=v<0?Math.min(...S.map(q=>q[k])):Math.max(...S.map(q=>q[k])); g[k]+=v*(Math.abs(g0[k]-rand)<0.01?weit:3); };
    if(g.rund||g.auf>0) raus(g.achse,1); if(g.rund||g.auf<0) raus(g.achse,-1); if(g.kanal){ raus("x",1); raus("x",-1); }
    const oben=g.achse==="z", u=g.x1-g.x0, w=oben?g.y1-g.y0:g.z1-g.z0, t=oben?g.z1-g.z0:g.y1-g.y0, mitte=[(g.x0+g.x1)/2,(g.y0+g.y1)/2,(g.z0+g.z1)/2];
    const legen=G=>{ if(!oben) G.rotateX(Math.PI/2); G.translate(...mitte); return G; };   // gebaut entlang z, bei „vorne“ nach y gekippt
    if(g.rund){ 
      const r=u/2, Z=new THREE.CylinderGeometry(r,r,t,40); Z.rotateX(Math.PI/2); dazu(new THREE.Mesh(toenen(legen(Z)),flaeche(0.65)),4); }
    else { const r=Math.min(g.r,u/2,w/2), a=u/2, b=w/2, P=[], ecken=r>0.05?[[a-r,b-r,0],[r-a,b-r,1],[r-a,r-b,2],[a-r,r-b,3]]:[[a,b],[-a,b],[-a,-b],[a,-b]];
      for(const [cx,cy,n] of ecken){ if(n===undefined){ P.push(new THREE.Vector2(cx,cy)); continue; } for(let i=0;i<=5;i++){ const q=(n+i/5)*Math.PI/2; P.push(new THREE.Vector2(cx+r*Math.cos(q),cy+r*Math.sin(q))); } }
      const G=new THREE.ExtrudeGeometry(new THREE.Shape(P),{depth:t,bevelEnabled:false}); G.translate(0,0,-t/2); legen(G);
      dazu(new THREE.Mesh(toenen(G),flaeche(0.5)),4); } }
  $("legendSchnittText").textContent=finger?"Fingermulde":"Ausschnitt"; $("legendSchnitt").style.setProperty("--ton",finger?"var(--finger)":"transparent"); $("legendSchnittPunkt").style.background=`color-mix(in srgb,var(${ton}) ${finger?90:60}%,var(--bed))`; $("schnittHinweis").hidden=finger||!S.every(g=>g.nichts);
  schnittSchalten(); draw();
}

/* Fit the Space: ein geladenes Netz allein zeigen – grün, wenn es das Bauteil ist, grau als Gegenstand.
   Überhang-Dreiecke wie bei show() gelb darüber. */
function showNetz(d,bauteil,ueberTri,ebene){
  if(!renderer) return; clearGroup();
  $("zeigen").hidden=true;   // Prompt 196: nur ein Netz, nichts umzuschalten (sonst blieb der Umschalter vom vorigen Bauteil stehen)
  if(!d.geo) d.geo=meshGeo(d.netz);
  const farbe=bauteil?cssColor("--model"):cssColor("--ghost");
  const o=new THREE.Mesh(d.geo,new THREE.MeshStandardMaterial({color:new THREE.Color(farbe),roughness:0.7,metalness:0.02,transparent:!bauteil,opacity:bauteil?1:0.55})); o.userData.keep=true; o.userData.rolle=bauteil?"teil":"geist"; group.add(o);
  $("legendUeber").hidden=!ueberTri;
  if(ueberTri){ const von=d.geo.getIndex().array, idx=new Uint32Array(ueberTri.length*3); ueberTri.forEach((t,i)=>{ idx[3*i]=von[3*t]; idx[3*i+1]=von[3*t+1]; idx[3*i+2]=von[3*t+2]; });
    const g2=new THREE.BufferGeometry(); g2.setAttribute("position",d.geo.getAttribute("position")); g2.setIndex(new THREE.BufferAttribute(idx,1)); g2.computeVertexNormals();
    const u=new THREE.Mesh(g2,new THREE.MeshStandardMaterial({color:new THREE.Color(cssColor("--alert-bg")),roughness:0.6,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1})); u.userData.rolle="ueber"; group.add(u); }
  teileSchalten(); leisteZeichnen();
  const b=d.bb, size=Math.max(b[1],b[3])*1.8, div=Math.max(4,Math.round(size/10));
  const grid=new THREE.GridHelper(div*10,div,new THREE.Color(cssColor("--grid")),new THREE.Color(cssColor("--grid")));
  grid.rotation.x=Math.PI/2; grid.position.set(b[1]/2,b[3]/2,-0.1); group.add(grid);
  const box=new THREE.Box3().setFromObject(o); box.getCenter(center); radius=box.getSize(new THREE.Vector3()).length()/2; fitBox=box.clone();
  // Schnittebene beim Strecken: halbdurchsichtige Fläche in Akzentfarbe mit Rahmen
  if(ebene){ const s=box.getSize(new THREE.Vector3()), mx=Math.max(s.x,s.y,s.z)*0.75+10, g=new THREE.PlaneGeometry(mx,mx);
    if(ebene.ax===0) g.rotateY(Math.PI/2); else if(ebene.ax===1) g.rotateX(Math.PI/2);
    const c=box.getCenter(new THREE.Vector3()), pos=[c.x,c.y,c.z]; pos[ebene.ax]=ebene.pos;
    const pl=new THREE.Mesh(g,new THREE.MeshBasicMaterial({color:new THREE.Color(cssColor("--accent")),transparent:true,opacity:0.3,side:THREE.DoubleSide,depthWrite:false}));
    pl.position.set(...pos); group.add(pl);
    const rand=new THREE.LineSegments(new THREE.EdgesGeometry(g),new THREE.LineBasicMaterial({color:new THREE.Color(cssColor("--schnitt"))})); rand.position.copy(pl.position); group.add(rand); }
  document.querySelector(".legend i").style.background=bauteil?"var(--model)":"var(--ghost)";
  $("legendModel").textContent=bauteil?"Bauteil":"Gegenstand"; $("legendGhost").hidden=true;
  masseSetzen(new THREE.Box3().setFromObject(o));
  draw();
}

/* Anordnung: Wand (von vorne, Teile mit der Rückseite bei y = 0) oder Kasten (Boden bei z = 0, vorne bei y = 0).
   parts: [{geo, x, y, z, rot, sel, bad}]; rot = 1 dreht das Teil um 90° */
let slotTex=null, wandRahmen=null;
function showPlan(sp){
  if(!renderer)return;
  clearGroup(); $("legendUeber").hidden=true;   // gehört zum Einzelteil, blieb sonst stehen
  const mat=c=>new THREE.MeshStandardMaterial({color:new THREE.Color(cssColor(c)),roughness:0.6,metalness:0.02});
  const slab=(x0,x1,y0,y1,z0,z1,m)=>{ const g=new THREE.BoxGeometry(x1-x0,y1-y0,z1-z0); g.translate((x0+x1)/2,(y0+y1)/2,(z0+z1)/2); const o=new THREE.Mesh(g,m); group.add(o); return o; };
  /* Prompt 247: Die Wand hat genau ihre Farbe, ohne Licht. Von vorne angestrahlt war sie im hellen Modus grellweiß. */
  const anWand=sp.kind==="wand", wall=anWand?new THREE.MeshBasicMaterial({color:new THREE.Color(cssColor("--wall"))}):new THREE.MeshStandardMaterial({color:new THREE.Color(cssColor("--wall")),roughness:0.95});
  if(anWand) licht.intensity=0.35;   // wie beim Einzelteil, sonst sind die Teile überstrahlt
  let depth=0;
  // ghost: neues Teil, das noch nicht hinzugefügt ist (durchscheinend)
  for(const p of sp.parts){ const farbe=()=>p.ghost?new THREE.MeshStandardMaterial({color:new THREE.Color(cssColor("--model")),transparent:true,opacity:0.45,depthWrite:false,roughness:0.6}):mat(p.bad?"--alert-bg":p.sel?"--model":"--placed");
    // Prompt 264: das Teil aus dem Bauplan mit seinen einzelnen Boxen und Gegenständen
    if(p.bild){ const an=(geo,q,z,stoff)=>{ const o=new THREE.Mesh(geo,stoff); o.userData.keep=true; if(p.rot) o.rotation.z=Math.PI/2; o.position.set(p.x+(p.rot?-q.y:q.x),p.y+(p.rot?q.x:q.y),p.z+z); group.add(o); };
      for(const q of p.bild.inhalt) { an(q.geo,q,q.z,mat(q.zu?"--passt-nicht":"--ghost")); if(q.zu){ const s=mat("--passt-nicht"); s.transparent=true; s.opacity=0.35; s.depthTest=s.depthWrite=false; an(q.geo,q,q.z,s); group.children[group.children.length-1].renderOrder=5; } }   /* Prompt 270: schimmert durch die Wände */ for(const q of p.bild.stuecke) an(q.geo,q,0,farbe()); }
    const m=new THREE.Mesh(p.geo,farbe()); m.userData.keep=true; m.visible=!p.bild;
    if(p.rot) m.rotation.z=Math.PI/2; m.position.set(p.x,p.y,p.z); group.add(m); depth=Math.max(depth,p.depth||0);
    if(p.textGeo){ const t=new THREE.Mesh(p.textGeo,mat("--ink")); t.userData.keep=true; t.rotation.z=m.rotation.z; t.position.copy(m.position); group.add(t); } }
  if(sp.kind==="wand"){
    // Schranktür so dick wie eingestellt; SKÅDIS-Lochplatte 5 mm mit Schlitzen als Bild auf der Vorderseite
    const platte=slab(0,sp.W,sp.art==="tuer"?-sp.door:sp.art==="skadis"?-5:-12,0,0,sp.H,wall);
    const linien=(g,c)=>group.add(new THREE.LineSegments(g,new THREE.LineBasicMaterial({color:c})));
    linien(new THREE.EdgesGeometry(platte.geometry),new THREE.Color(cssColor("--muted")));
    // Raster alle 100 mm wie im Plan darunter, nur an der normalen Wand (die SKÅDIS-Platte hat ihre Löcher, die Tür bleibt glatt)
    if(sp.art==="wand"){ const p=[], y=0.3; for(let x=100;x<sp.W;x+=100) p.push(sp.W-x,y,0,sp.W-x,y,sp.H); for(let z=100;z<sp.H;z+=100) p.push(0,y,z,sp.W,y,z);
      const g=new THREE.BufferGeometry(); g.setAttribute("position",new THREE.Float32BufferAttribute(p,3)); linien(g,new THREE.Color(cssColor("--wall")).lerp(new THREE.Color(cssColor("--bed")),0.75)); }
    if(sp.art==="skadis"){ const key=[sp.W,sp.H,cssColor("--wall"),cssColor("--muted")].join();
      // Bild nur neu malen, wenn sich Größe oder Farben ändern (beim Ziehen wird oft neu gezeichnet)
      if(!slotTex||slotTex.key!==key){ const s=Math.min(2,2048/Math.max(sp.W,sp.H)), cv=document.createElement("canvas"), c=cv.getContext("2d");
        cv.width=Math.round(sp.W*s); cv.height=Math.round(sp.H*s); c.fillStyle=cssColor("--wall"); c.fillRect(0,0,cv.width,cv.height); c.fillStyle=cssColor("--muted");
        for(const q of sp.slots) c.fillRect((q.x-2.5)*s,(sp.H-q.z-15)*s,5*s,15*s);
        slotTex&&slotTex.tex.dispose(); slotTex={key,tex:new THREE.CanvasTexture(cv)}; }
      const tex=slotTex.tex, g=new THREE.PlaneGeometry(sp.W,sp.H); g.rotateX(Math.PI/2); g.rotateZ(Math.PI); g.translate(sp.W/2,0.05,sp.H/2);
      group.add(new THREE.Mesh(g,new THREE.MeshBasicMaterial({map:tex}))); }
    // Prompt 196: Teile, die über die Wand hinausragen (Türhaken über der Türkante), gehören mit ins Bild
    /* Prompt 247 (Variante B): nah an die Teile heran. Gezeigt wird der Ausschnitt mit allen Teilen und etwas Rand; sind sie weit verteilt,
       ist es die ganze Wand. Ohne Teile die ganze Wand. Beim Ziehen im Plan wird der Ausschnitt nur größer, sonst wanderte die Wand mit. */
    const wandBox=new THREE.Box3(new THREE.Vector3(0,0,0),new THREE.Vector3(sp.W,depth,sp.H)), rahmen=new THREE.Box3();
    for(const o of group.children) if(o.isMesh&&o.userData.keep&&o.geometry){ if(!o.geometry.boundingBox) o.geometry.computeBoundingBox(); rahmen.union(o.geometry.boundingBox.clone().translate(o.position)); }
    if(rahmen.isEmpty()) rahmen.copy(wandBox);
    else { const g=rahmen.getSize(new THREE.Vector3()), rand=Math.max(50,0.2*Math.max(g.x,g.z)), teile=rahmen.clone(); rahmen.expandByVector(new THREE.Vector3(rand,0,rand)).intersect(wandBox.clone().union(teile)); }
    if(planZieht&&wandRahmen) rahmen.union(wandRahmen); wandRahmen=rahmen.clone();
    const g=rahmen.getSize(new THREE.Vector3()); rahmen.getCenter(center); radius=Math.max(Math.min(g.x,g.z)*0.35,Math.max(g.x,g.z)*0.15); fitBox=rahmen; fitGenau=true; }
  else { const t=8, glas=new THREE.MeshStandardMaterial({color:new THREE.Color(cssColor("--wall")),transparent:true,opacity:0.35,depthWrite:false,roughness:0.9});
    slab(-t,sp.L+t,-t,sp.B+t,-t,0,wall);
    slab(-t,0,-t,sp.B+t,0,sp.H,glas); slab(sp.L,sp.L+t,-t,sp.B+t,0,sp.H,glas); slab(0,sp.L,sp.B,sp.B+t,0,sp.H,glas); slab(0,sp.L,-t,0,0,sp.H,glas);
    // Prompt 200: Kanten des Kastens, im dunklen Modus waren die Wände kaum zu sehen (im hellen Modus in der Farbe der Wand)
    const kg=new THREE.BoxGeometry(sp.L+2*t,sp.B+2*t,sp.H+t); kg.translate(sp.L/2,sp.B/2,(sp.H-t)/2);
    group.add(new THREE.LineSegments(new THREE.EdgesGeometry(kg),new THREE.LineBasicMaterial({color:new THREE.Color(cssColor("--kante"))}))); kg.dispose();
    center.set(sp.L/2,sp.B/2,sp.H/3); radius=Math.hypot(sp.L,sp.B,sp.H)/2; fitBox=null; }
  draw();
}

/* Druckbetten im Schritt Export (Prompt 50): nebeneinander, mit Raster alle 50 mm. betten: [[{key,mesh,text,gross}]] in mm auf dem Bett */
function showBetten(betten,bett){
  if(!renderer) return; clearGroup();
  $("zeigen").hidden=$("legendGhost").hidden=$("legendUeber").hidden=true;
  const farbe=state.format==="3mf"?state.farben.teil:cssColor("--model"); document.querySelector(".legend i").style.background=farbe; $("legendModel").textContent=betten.flat().length>1?"Bauteile":"Bauteil";
  const mat=c=>new THREE.MeshStandardMaterial({color:new THREE.Color(c),roughness:0.6,metalness:0.02}), luecke=bett.x*0.12; let h=0;
  betten.forEach((teile,i)=>{ const dx=i*(bett.x+luecke);
    const g=new THREE.BoxGeometry(bett.x,bett.y,3); g.translate(dx+bett.x/2,bett.y/2,-1.6); group.add(new THREE.Mesh(g,mat(cssColor("--wall"))));
    const li=[]; for(let x=0;x<=bett.x;x+=50) li.push(dx+x,0,0.05,dx+x,bett.y,0.05); for(let y=0;y<=bett.y;y+=50) li.push(dx,y,0.05,dx+bett.x,y,0.05);
    const lg=new THREE.BufferGeometry(); lg.setAttribute("position",new THREE.Float32BufferAttribute(li,3)); group.add(new THREE.LineSegments(lg,new THREE.LineBasicMaterial({color:new THREE.Color(cssColor("--grid"))})));
    const rg=new THREE.BufferGeometry(); rg.setAttribute("position",new THREE.Float32BufferAttribute([dx,0,0.1,dx+bett.x,0,0.1,dx+bett.x,bett.y,0.1,dx,bett.y,0.1],3)); group.add(new THREE.LineLoop(rg,new THREE.LineBasicMaterial({color:new THREE.Color(cssColor("--muted"))})));   // Rand des Betts
    for(const t of teile){ const o=new THREE.Mesh(meshGeo(t.mesh),mat(t.gross?cssColor("--alert-bg"):farbe)); o.position.x=dx; o.userData.key=t.key; o.userData.farbe=o.material.color.clone(); group.add(o);
      if(t.text){ const x=new THREE.Mesh(meshGeo(t.text),mat(state.format==="3mf"?state.farben.text:cssColor("--ink"))); x.position.x=dx; group.add(x); }
      o.geometry.computeBoundingBox(); h=Math.max(h,o.geometry.boundingBox.max.z); } });
  const B=betten.length*(bett.x+luecke)-luecke; center.set(B/2,bett.y/2,h/3); radius=Math.hypot(B,bett.y,h)/2*0.85; fitBox=null; draw();
}

// Bauteil aus der Liste auf dem Druckbett hervorheben: alle anderen werden grau (key = null: alle wieder normal)
function bettHervorheben(key){ if(!renderer||state.schritt!=="export") return;
  for(const o of group.children) if(o.userData.key) o.material.color.copy(key&&o.userData.key!==key?new THREE.Color(cssColor("--placed")):o.userData.farbe);
  draw(); }

// Umschalter Beides / Bauteil / Gegenstand
for(const b of document.querySelectorAll("#zeigen button")) b.addEventListener("click",()=>{ zeigen=b.dataset.zeigen; schedule(); });

/* Fit the Space: Klick in die Vorschau (ohne Ziehen) – z. B. eine Bohrung auswählen. Ruft vorschauKlick(punkt) auf. */
(()=>{ let start=null; const rc=new THREE.Raycaster();
  bed.addEventListener("pointerdown",e=>{ start=e.isPrimary?[e.clientX,e.clientY]:null; });   // zwei Finger wählen nichts aus (Prompt 258)
  bed.addEventListener("pointerup",e=>{ if(!start||!renderer) return; const weit=Math.hypot(e.clientX-start[0],e.clientY-start[1]); start=null;
    const stand=typeof standKlick!=="undefined"&&standKlick;   // Prompt 96: Standfläche anklicken
    if(weit>(e.pointerType==="touch"?12:4)||e.target.closest("button")||typeof vorschauKlick!=="function"||!(stand||bohrungWaehlen())) return;
    const r=renderer.domElement.getBoundingClientRect(), ndc=new THREE.Vector2(((e.clientX-r.left)/r.width)*2-1,-((e.clientY-r.top)/r.height)*2+1);
    rc.setFromCamera(ndc,camera); const ziel=group.children.find(c=>c.isMesh&&c.visible);
    const hit=ziel&&rc.intersectObject(ziel)[0]; if(!hit) return;
    if(stand){ const n=hit.face.normal; standSetzen(netzEingabe(state.kette),[n.x,n.y,n.z]); }
    else vorschauKlick([hit.point.x,hit.point.y,hit.point.z]); });
})();