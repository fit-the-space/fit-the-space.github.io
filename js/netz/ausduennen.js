/* ---------- Große Netze ausdünnen (F5) ----------
   Eckpunkt-Raster: Alle Eckpunkte in einer Rasterzelle werden zu ihrem Mittelpunkt zusammengelegt, Dreiecke, die dabei
   zusammenfallen, entfallen. Die Zelle wächst so lange, bis höchstens ZIEL Dreiecke übrig sind (Richtwert Lastenheft 100.000).
   Schnell und robust auch bei verrauschten Scans; feine Details unter der Zellgröße gehen verloren (wird gemeldet). */
const AUSDUENNEN_ZIEL=100000;
/* m kann auch eine „Dreieckssuppe“ direkt aus der STL sein (jedes Dreieck mit eigenen Punkten): Das Raster legt gleiche
   Punkte ohnehin zusammen, so spart man bei großen Scans das teure Zusammenlegen vorab. */
function ausduennen(m,ziel=AUSDUENNEN_ZIEL){
  const n0=m.idx.length/3; if(n0<=ziel) return {netz:m, zelle:0};
  // 1) Kanten zusammenfassen wie beim Export (vereinfachen.js): Das Netz behält seine Form ohne neue Fehler (keine Kanten mit
  //    mehr als zwei Flächen, keine verkehrten Flächen). Abweichung je nach Größe ab 0,02 bzw. 0,05 mm, höchstens 0,2 mm.
  //    Bei mehr als 1,5 Millionen Dreiecken vorher grob mit dem Raster auf etwa 4 × Ziel (Abnahme F5/F15, Prompt 32).
  if(typeof simplifyMesh==="function"){
    let w=m.idx.length*3===m.pos.length?netzSchweissen(m.pos):m, zelleVor=0;
    if(n0>1.5e6){ const b=netzBox(w); let c=Math.sqrt(meshStats(w).area/(2*ziel))*0.5; for(let v=0;v<10;v++){ const r=rasterZusammenlegen(w,b,c); if(r.idx.length/3<=4*ziel){ w=r; zelleVor=c; break; } c*=1.25; } }
    const n1=w.idx.length/3, toleranzen=n1/ziel>6?[0.05,0.1,0.2]:[0.02,0.05,0.1,0.2];
    for(const tol of toleranzen){ const s=simplifyMesh(w,tol); if(s.idx.length/3<=ziel) return {netz:s, zelle:zelleVor, abweichung:tol}; } }
  // 2) Reicht das nicht: Eckpunkt-Raster (schnell; an sehr dünnen Stellen können Kanten mit mehr als zwei Flächen entstehen)
  const b=netzBox(m), flaeche=meshStats(m).area;
  // Startwert: so groß, dass etwa ziel/2 Eckpunkte auf der Oberfläche Platz haben
  let c=Math.sqrt(flaeche/(ziel/2))*0.7, erg=null;
  for(let versuch=0;versuch<12;versuch++){ erg=rasterZusammenlegen(m,b,c); if(erg.idx.length/3<=ziel) break; c*=1.25; }
  return {netz:erg, zelle:c};
}
function rasterZusammenlegen(m,b,c){
  const p=m.pos, nv=p.length/3, zelle=new Int32Array(nv), map=new Map(), sum=[], NX=Math.ceil((b[1]-b[0])/c)+2, NY=Math.ceil((b[3]-b[2])/c)+2;
  for(let i=0;i<nv;i++){ const k=Math.floor((p[3*i]-b[0])/c)+NX*(Math.floor((p[3*i+1]-b[2])/c)+NY*Math.floor((p[3*i+2]-b[4])/c));   // Zahl statt Text: schneller bei Millionen Punkten
    let j=map.get(k); if(j===undefined){ j=sum.length/4; map.set(k,j); sum.push(0,0,0,0); }
    zelle[i]=j; sum[4*j]+=p[3*i]; sum[4*j+1]+=p[3*i+1]; sum[4*j+2]+=p[3*i+2]; sum[4*j+3]++; }
  const pos=new Float32Array(sum.length/4*3); for(let j=0;j<sum.length/4;j++){ const n=sum[4*j+3]; pos[3*j]=sum[4*j]/n; pos[3*j+1]=sum[4*j+1]/n; pos[3*j+2]=sum[4*j+2]/n; }
  // Doppelte Dreiecke: gleich herum → eines behalten; gegenläufig (zwei Flächen fallen Rücken an Rücken zusammen, z. B. an
  // dünnen Stellen) → beide weglassen, sie heben sich auf. Sonst bliebe eine einzelne, verkehrt herum liegende Fläche übrig
  // (Abnahme F15: 120 fehlerhafte Kanten im Export eines ausgedünnten Scans).
  const t=m.idx, tri=[], gesehen=new Map();
  for(let q=0;q<t.length;q+=3){ const a=zelle[t[q]], bb=zelle[t[q+1]], cc=zelle[t[q+2]]; if(a===bb||bb===cc||a===cc) continue;
    const s=[a,bb,cc].sort((x,y)=>x-y).join(","), r=[a,bb,cc], i=r.indexOf(Math.min(a,bb,cc)), o=r[(i+1)%3];   // Umlaufsinn: Nachfolger der kleinsten Ecke
    const alt=gesehen.get(s);
    if(alt===undefined){ gesehen.set(s,tri.length); tri.push([a,bb,cc,o]); continue; }
    if(alt>=0&&tri[alt]&&tri[alt][3]!==o){ tri[alt]=null; gesehen.set(s,-1); } }
  const out=[]; for(const x of tri) if(x) out.push(x[0],x[1],x[2]);
  return {pos, idx:Uint32Array.from(out)};
}
