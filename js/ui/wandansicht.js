/* ---------- „An meiner Wand ansehen“: die Halterung durch die Handy-Kamera in echter Größe an der Wand (Prompt 118) ----------
   Gezeigt wird die Halterung aus den Arbeitsschritten oder, bei offener Anordnung an der Wand, alle Teile dort (Prompt 152). Die Anzeige übernimmt model-viewer
   (js/extern/, Apache-2.0); die Datei wird erst beim ersten Antippen geladen.
   Das Modell entsteht als GLB nur im Speicher des Geräts und wird nirgends hochgeladen. Deshalb gibt es am Android-Handy
   nur „webxr“ (Chrome) und nicht Googles „scene-viewer“: Diese App kann nur Modelle öffnen, die auf einem Server liegen.
   Das iPhone bekommt „quick-look“, die Datei dafür (USDZ) macht model-viewer selbst.
   Koordinaten: Halterungen haben die Rückwand bei y = 0, vorne +y, oben +z, in mm. GLB hat oben +Y, vorne +Z, in Metern.
   model-viewer legt die Rückseite (−Z) an die Wand. */
const WANDANSICHT={src:"js/extern/model-viewer-4.4.0.min.js", url:null, lauf:0, gesperrt:false};   // gesperrt: Nach einer Absage (z. B. Kamera nicht erlaubt) lässt model-viewer bis zum Neuladen keinen Versuch mehr zu
// Nur an Geräten mit Touch-Bedienung anbieten; am Computer gibt es keine Kamera, die man an die Wand hält
const wandansichtGeraet=()=>matchMedia("(any-pointer:coarse)").matches;
// Prompt 152: Ist die Anordnung an der Wand offen und hängt dort mindestens ein Teil, zeigt die Kamera alle Teile mit ihren Abständen
const wandansichtAlle=()=>state.page==="halterung"&&planAn()&&state.plan.halterung.items.length>0;
const wandansichtMoeglich=()=>!!(current&&current.model&&!current.netz&&!current.model.beispiel&&grundVon(state.kette)&&bereichVon(state.type)==="halterung"&&state.schritt==="anpassen"&&(!planAn()||wandansichtAlle()));
function wandansichtKnopf(){ $("wandAnsicht").hidden=!(wandansichtGeraet()&&wandansichtMoeglich()); }

/* Netz → Punkte, Normalen und Dreiecke für das GLB. Kanten über 35° bleiben scharf, Rundungen glatt.
   Alles hinter der Rückwand (Türhaken, SKÅDIS-Haken) wird auf y = 0 flachgedrückt: Sonst läge der Haken an der Wand an und
   die Halterung schwebte davor. */
function glbNetz(mesh){
  const n=mesh.pos.length/3, P=new Float32Array(3*n);
  for(let i=0;i<n;i++){ P[3*i]=-mesh.pos[3*i]/1000; P[3*i+1]=mesh.pos[3*i+2]/1000; P[3*i+2]=Math.max(0,mesh.pos[3*i+1])/1000; }
  const T=mesh.idx, nt=T.length/3, N=new Float64Array(3*nt), an=Array.from({length:n},()=>[]);
  for(let f=0;f<nt;f++){ const a=3*T[3*f],b=3*T[3*f+1],c=3*T[3*f+2], ux=P[b]-P[a],uy=P[b+1]-P[a+1],uz=P[b+2]-P[a+2], vx=P[c]-P[a],vy=P[c+1]-P[a+1],vz=P[c+2]-P[a+2];
    N[3*f]=uy*vz-uz*vy; N[3*f+1]=uz*vx-ux*vz; N[3*f+2]=ux*vy-uy*vx; for(let i=0;i<3;i++) an[T[3*f+i]].push(f); }
  const len=f=>Math.hypot(N[3*f],N[3*f+1],N[3*f+2]), pos=[], nor=[], idx=[], schon=Array.from({length:n},()=>[]), cos=Math.cos(35*Math.PI/180);
  for(let f=0;f<nt;f++){ const lf=len(f); if(lf<1e-14) continue;   // flachgedrückte Dreiecke fallen weg
    for(let i=0;i<3;i++){ const v=T[3*f+i]; let x=0,y=0,z=0;
      for(const g of an[v]){ const lg=len(g); if(lg<1e-14||(N[3*f]*N[3*g]+N[3*f+1]*N[3*g+1]+N[3*f+2]*N[3*g+2])<cos*lf*lg) continue; x+=N[3*g]; y+=N[3*g+1]; z+=N[3*g+2]; }
      const l=Math.hypot(x,y,z)||1; x/=l; y/=l; z/=l;
      let k=schon[v].find(k=>nor[3*k]*x+nor[3*k+1]*y+nor[3*k+2]*z>0.9999);
      if(k===undefined){ k=pos.length/3; pos.push(P[3*v],P[3*v+1],P[3*v+2]); nor.push(x,y,z); schon[v].push(k); }
      idx.push(k); } }
  return {pos:new Float32Array(pos),nor:new Float32Array(nor),idx:new Uint32Array(idx)};
}
const glbFarbe=hex=>{ const c=new THREE.Color(hex), lin=x=>x<=0.04045?x/12.92:((x+0.055)/1.055)**2.4; return [lin(c.r),lin(c.g),lin(c.b),1]; };
// GLB (glTF 2.0, eine Datei) aus [{mesh, farbe}]
function glbAus(teile){
  const bin=[], J={asset:{version:"2.0",generator:"Fit the Space"},scene:0,scenes:[{nodes:[0]}],nodes:[{mesh:0}],meshes:[{primitives:[]}],materials:[],accessors:[],bufferViews:[],buffers:[]}; let off=0;
  const sicht=(d,ziel,typ,art,mehr)=>{ bin.push(d); J.bufferViews.push({buffer:0,byteOffset:off,byteLength:d.byteLength,target:ziel}); off+=d.byteLength;   // alles 4-Byte-Werte, also immer ausgerichtet
    J.accessors.push({bufferView:J.bufferViews.length-1,componentType:typ,count:d.length/(art==="VEC3"?3:1),type:art,...mehr}); return J.accessors.length-1; };
  for(const t of teile){ const g=glbNetz(t.mesh); if(!g.idx.length) continue; const min=[1e9,1e9,1e9], max=[-1e9,-1e9,-1e9];
    for(let i=0;i<g.pos.length;i++){ min[i%3]=Math.min(min[i%3],g.pos[i]); max[i%3]=Math.max(max[i%3],g.pos[i]); }
    J.materials.push({pbrMetallicRoughness:{baseColorFactor:glbFarbe(t.farbe),metallicFactor:0,roughnessFactor:0.65}});
    J.meshes[0].primitives.push({attributes:{POSITION:sicht(g.pos,34962,5126,"VEC3",{min,max}),NORMAL:sicht(g.nor,34962,5126,"VEC3")},indices:sicht(g.idx,34963,5125,"SCALAR"),material:J.materials.length-1}); }
  J.buffers.push({byteLength:off});
  let js=new TextEncoder().encode(JSON.stringify(J)); const voll=new Uint8Array(Math.ceil(js.length/4)*4).fill(32); voll.set(js); js=voll;
  const kopf=new Uint32Array([0x46546C67,2,12+8+js.length+8+off,js.length,0x4E4F534A]);
  return new Blob([kopf,js,new Uint32Array([off,0x004E4942]),...bin],{type:"model/gltf-binary"});
}
// Netz um (dx, 0, dz) verschieben (mm, Koordinaten der Halterung)
const netzVerschoben=(mesh,dx,dz)=>{ const p=Float32Array.from(mesh.pos); for(let i=0;i<p.length;i+=3){ p[i]+=dx; p[i+2]+=dz; } return {pos:p,idx:mesh.idx}; };
function wandansichtGlb(){
  if(wandansichtAlle()){
    /* Alle Teile der Anordnung: an dieselbe Stelle wie in der 3D-Ansicht der Wand (x von rechts her, weil die x-Achse der
       Halterungen von vorne gesehen nach links zeigt), Netze aus dem Zwischenspeicher der Anordnung */
    /* Prompt 153: Die Gruppe beginnt wie ein einzelnes Teil bei x = 0 und z = 0. Mit den Lagen auf der Wandfläche (bis zu
       einem Meter vom Nullpunkt) stand sie in der Kamera weit neben dem Bild und ließ sich nicht aufhängen. */
    const [CW]=planDims(), zwei=state.format==="3mf", teile=[], R=state.plan.halterung.items.map(planRect);
    const x0=Math.min(...R.map(r=>CW-r.a-r.w)), z0=Math.min(...R.map(r=>r.b));
    for(const r of R){ const b=r.e.bb, dx=CW-r.a-r.w-b[0]-x0, dz=r.b-b[4]-z0;
      teile.push({mesh:netzVerschoben(simplifyMesh(r.e.mesh,0.03),dx,dz),farbe:zwei&&r.e.textMesh?state.farben.teil:"#a4d63a"});
      if(r.e.textMesh) teile.push({mesh:netzVerschoben(simplifyMesh(r.e.textMesh,0.03),dx,dz),farbe:zwei?state.farben.text:"#111111"}); }
    return glbAus(teile); }
  const m=current.model, zwei=!!m.text&&state.format==="3mf", tx=current.textMesh;
  // Auf die Oberfläche schieben und ebene Flächen zusammenfassen: scharfe Kanten und eine kleine Datei fürs Handy
  return glbAus([{mesh:simplifyMesh(snapToSurface(current.mesh,m.f),0.03),farbe:zwei?state.farben.teil:"#a4d63a"},...(tx?[{mesh:simplifyMesh(tx,0.03),farbe:zwei?state.farben.text:"#111111"}]:[])]);
}

const wandansichtStatus=(text,fehler)=>{ const p=$("wandStatus"); p.textContent=text; p.classList.toggle("fehler",!!fehler); };
// Warum geht die Kamera hier nicht? In Worten, mit dem Weg dorthin, wo es geht
function wandansichtGrund(){
  const ua=navigator.userAgent, ios=/iPhone|iPad|iPod/.test(ua)||(navigator.platform==="MacIntel"&&navigator.maxTouchPoints>1);
  if(!window.isSecureContext) return "Die Kamera geht nur über eine sichere Adresse (https). Öffne die App unter fit-the-space.github.io.";
  if(ios) return "Dieser Browser kann die Wandansicht nicht öffnen. Öffne die App in Safari.";
  if(/Android/.test(ua)) return /Chrome\//.test(ua)&&!/; wv\)/.test(ua)?"Dieses Handy kann die Wandansicht nicht zeigen. Nötig sind Chrome und die „Google Play-Dienste für AR“.":"Dieser Browser kann die Wandansicht nicht öffnen. Öffne die App in Chrome.";
  return "Dieses Gerät kann die Wandansicht nicht zeigen. Öffne die App auf dem Handy.";
}
async function wandansichtOeffnen(){
  if(!wandansichtMoeglich()) return;
  const D=$("wandDialog"), los=$("wandLos"), lauf=++WANDANSICHT.lauf, gilt=()=>lauf===WANDANSICHT.lauf&&D.open;
  $("wandBild").innerHTML=""; los.hidden=false; los.disabled=true; wandansichtStatus("Wird vorbereitet …"); if(!D.open) D.showModal();
  try{
    await Promise.all([import(new URL(WANDANSICHT.src,document.baseURI).href),new Promise(r=>setTimeout(r,60))]); await customElements.whenDefined("model-viewer"); if(!gilt()) return;
    if(WANDANSICHT.url) URL.revokeObjectURL(WANDANSICHT.url);
    WANDANSICHT.url=URL.createObjectURL(wandansichtGlb());
    const mv=document.createElement("model-viewer");
    for(const [k,w] of Object.entries({ar:"","ar-modes":"webxr quick-look","ar-placement":"wall","ar-scale":"fixed","camera-controls":"","camera-orbit":"30deg 70deg auto","interaction-prompt":"none","shadow-intensity":"0",alt:wandansichtAlle()?"Deine Halterungen an der Wand, von vorne":"Deine Halterung von vorne"})) mv.setAttribute(k,w);
    const leer=document.createElement("span"); leer.slot="ar-button"; mv.appendChild(leer);   // eigener Knopf unter dem Bild statt des eingebauten
    mv.addEventListener("ar-status",e=>{ const s=e.detail.status;
      if(s==="failed"){ WANDANSICHT.gesperrt=true; if(gilt()){ los.hidden=true; wandansichtStatus(WAND_GESPERRT,true); } }
      if(s==="session-started") wandansichtStatus("Halte das Handy auf die Wand und beweg es langsam hin und her."); });
    const da=new Promise((ok,nein)=>{ mv.addEventListener("load",ok,{once:true}); mv.addEventListener("error",()=>nein(new Error("Modell")),{once:true}); });
    mv.src=WANDANSICHT.url; $("wandBild").appendChild(mv); await da;
    for(let i=0;i<15&&!mv.canActivateAR;i++) await new Promise(r=>setTimeout(r,100));   // model-viewer fragt das Gerät erst ab
    if(!gilt()) return;
    if(!mv.canActivateAR){ los.hidden=true; wandansichtStatus(WANDANSICHT.gesperrt?WAND_GESPERRT:wandansichtGrund(),true); return; }
    const n=wandansichtAlle()?state.plan.halterung.items.length:0;
    los.disabled=false; los.onclick=()=>mv.activateAR(); wandansichtStatus((n>1?`Alle ${n} Teile, mit den Abständen wie in deiner Anordnung. `:n===1?"Das Teil aus deiner Anordnung. ":"")+WAND_HINWEIS[wandArt()]);
  }catch(e){ console.error(e); if(gilt()){ los.hidden=true; wandansichtStatus("Die Wandansicht ließ sich nicht laden. Prüf die Internetverbindung und versuch es noch einmal.",true); } }
}
const WAND_GESPERRT="Die Kamera ließ sich nicht starten. Erlaube der Seite den Zugriff auf die Kamera und lade die Seite neu. Deine Halterung bleibt erhalten.";
const WAND_HINWEIS={wand:"Stell dich etwa einen Meter vor die Wand. Eine einfarbige, glatte Wand erkennt die Kamera schlecht – such eine Stelle mit Bild, Steckdose oder Kante.",
  tuer:"Halte die Kamera auf die Schranktür. Die Halterung erscheint ohne den Haken hinter der Tür.",
  skadis:"Halte die Kamera auf die Lochplatte. Die Halterung erscheint ohne die Haken hinter der Platte."};
$("wandAnsicht").addEventListener("click",wandansichtOeffnen);
$("wandZu").addEventListener("click",()=>$("wandDialog").close());
$("wandDialog").addEventListener("close",()=>{ WANDANSICHT.lauf++; $("wandBild").innerHTML=""; if(WANDANSICHT.url){ URL.revokeObjectURL(WANDANSICHT.url); WANDANSICHT.url=null; } });
