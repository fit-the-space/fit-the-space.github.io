/* ---------- STL lesen (binär und ASCII) ----------
   Liefert ein Netz mit gemeinsamen Eckpunkten {pos: Float32Array, idx: Uint32Array} wie polygonize() aus netz.js.
   STL speichert jedes Dreieck mit eigenen Eckpunkten; gleiche Punkte (auf 0,0001 mm gerundet) werden zusammengelegt,
   sonst lassen sich Ränder, Löcher und Nachbarn nicht finden. Alles im Browser, nichts wird hochgeladen. */
function stlLesen(buffer){   // liefert die Dreiecke einzeln (9 Zahlen je Dreieck); netzSchweissen() macht daraus ein Netz
  const dv=new DataView(buffer), n=buffer.byteLength>=84?dv.getUint32(80,true):0;
  const binaer=buffer.byteLength===84+n*50;
  let roh;   // Dreiecke einzeln: 9 Zahlen je Dreieck
  if(binaer){ roh=new Float32Array(n*9); let o=84;
    for(let i=0;i<n;i++){ o+=12; for(let k=0;k<9;k++){ roh[9*i+k]=dv.getFloat32(o,true); o+=4; } o+=2; } }
  else { const text=new TextDecoder().decode(buffer), zahlen=[], re=/vertex\s+([-+0-9.eE]+)\s+([-+0-9.eE]+)\s+([-+0-9.eE]+)/g; let m;
    while((m=re.exec(text))) zahlen.push(+m[1],+m[2],+m[3]);
    if(!zahlen.length||zahlen.length%9) throw new Error("Die Datei ist keine lesbare STL-Datei.");
    roh=Float32Array.from(zahlen); }
  return roh;
}
function netzSchweissen(roh){
  const map=new Map(), pos=[], nt=roh.length/9, idx=new Uint32Array(nt*3); let gut=0;
  const key=(x,y,z)=>Math.round(x*1e4)+","+Math.round(y*1e4)+","+Math.round(z*1e4);
  for(let i=0;i<nt;i++){ const v=[0,0,0];
    for(let k=0;k<3;k++){ const x=roh[9*i+3*k],y=roh[9*i+3*k+1],z=roh[9*i+3*k+2];
      if(!isFinite(x)||!isFinite(y)||!isFinite(z)){ v[0]=v[1]=-1; break; }
      const s=key(x,y,z); let j=map.get(s); if(j===undefined){ j=pos.length/3; map.set(s,j); pos.push(x,y,z); } v[k]=j; }
    if(v[0]===v[1]||v[1]===v[2]||v[0]===v[2]) continue;   // entartete Dreiecke weglassen
    idx[3*gut]=v[0]; idx[3*gut+1]=v[1]; idx[3*gut+2]=v[2]; gut++; }
  if(!gut) throw new Error("In der Datei wurden keine Dreiecke gefunden.");
  return {pos:new Float32Array(pos), idx:idx.slice(0,3*gut)};
}
function netzBox(m){ const p=m.pos, b=[1e9,-1e9,1e9,-1e9,1e9,-1e9];
  for(let i=0;i<p.length;i+=3) for(let a=0;a<3;a++){ const x=p[i+a]; if(x<b[2*a]) b[2*a]=x; if(x>b[2*a+1]) b[2*a+1]=x; } return b; }
