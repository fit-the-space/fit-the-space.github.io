/* ---------- Export: Datei erzeugen, speichern, teilen ----------
   Rechnung wie in Fill the Space (fein rechnen, auf die Oberfläche schieben, ebene Flächen zusammenfassen).
   Neu: „Teilen“ gibt die Datei über das Teilen-Menü des Geräts weiter (z. B. an die App des Druckers), wo der Browser das kann. */
function dateiName(fmt){
  const g=grundVon(state.kette), d=current?current.model.dims.map(x=>Math.round(x)).join("x"):"";
  const zus=state.kette.glieder.filter(x=>KAT_B[x.b].art==="zusatz"&&["deckel","stapelrand"].includes(x.b)).map(x=>x.b);
  const n=[g?KAT_B[g.b].name:"bauteil",...zus,d].join("-").toLowerCase().replace(/ä/g,"ae").replace(/ö/g,"oe").replace(/ü/g,"ue").replace(/ß/g,"ss").replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");
  return "fit-the-space-"+n+"."+fmt;
}
async function dateiErzeugen(st){
  st.textContent="Feines Netz wird berechnet …"; await new Promise(r=>setTimeout(r,30));
  const m=current.model, teile=m.teile||[{f:m.f,bb:m.bb}];
  const hE0=Math.min(current.h, Math.max(0.4, Math.sqrt(2*current.area/400000)), m.schnitt?Math.max(0.4,m.schnitt/16):1e9, m.minWand?Math.max(0.3,m.minWand*0.45):1e9);
  const netze=teile.map(t=>{ const b=t.bb, v=(b[1]-b[0]+2)*(b[3]-b[2]+2)*(b[5]-b[4]+2), h=Math.max(hE0,Math.cbrt(v/30e6)); return snapToSurface(polygonize(t.f,b,h),t.f); });
  st.textContent="Datei wird verkleinert …"; await new Promise(r=>setTimeout(r,30));
  const mesh=netze.map(n=>simplifyMesh(n,0.01)).reduce((a,n)=>a?netzeVerbinden(a,n):n,null);
  const text=m.text?simplifyMesh(snapToSurface(polygonize(m.text.f,m.text.bb,Math.max(0.08,Math.min(0.15,m.text.th/50))),m.text.f),0.005):null;
  const fmt=dateiFormat(), name=dateiName(fmt), g=grundVon(state.kette);
  const file = fmt==="3mf"
    ? dreiMF([{name:g?KAT_B[g.b].name:"Bauteil",mesh,color:state.farben.teil.toUpperCase()},...(text?[{name:"Beschriftung",mesh:text,color:state.farben.text.toUpperCase()}]:[])])
    : new Blob([stl(text?netzeVerbinden(mesh,text):mesh)],{type:"model/stl"});
  return {name,file,fmt,nTri:(mesh.idx.length+(text?text.idx.length:0))/3,text:!!text};
}
const groesse=f=>`${(f.size/1e3).toLocaleString("de-DE",{maximumFractionDigits:0})} kB`;
$("dl").addEventListener("click",async()=>{
  if(!current) return; const st=$("status"), btn=$("dl"); btn.disabled=true;
  try{ const d=await dateiErzeugen(st); saveFile(d.name,d.file);
    st.textContent=`Gespeichert: ${d.name} (${groesse(d.file)}, ${d.nTri.toLocaleString("de-DE")} Dreiecke${d.fmt==="3mf"&&d.text?", Bauteil und Beschriftung als zwei Teile":""})`; }
  catch(e){ st.textContent="Speichern ist hier nicht möglich."; }
  finally{ btn.disabled=false; }
});
// Teilen nur anzeigen, wenn der Browser Dateien teilen kann
const kannTeilen=(()=>{ try{ return !!(navigator.canShare&&navigator.canShare({files:[new File(["x"],"t.stl",{type:"model/stl"})]})); }catch(e){ return false; } })();
$("teilen").hidden=!kannTeilen; $("teilen").innerHTML=symbol("teilen")+"<span>Teilen</span>";
$("teilen").addEventListener("click",async()=>{
  if(!current) return; const st=$("status"), btn=$("teilen"); btn.disabled=true;
  try{ const d=await dateiErzeugen(st), f=new File([d.file],d.name,{type:d.fmt==="3mf"?"model/3mf":"model/stl"});
    await navigator.share({files:[f],title:d.name}); st.textContent=`Weitergegeben: ${d.name}`; }
  catch(e){ st.textContent=e&&e.name==="AbortError"?"Teilen abgebrochen.":"Teilen ist hier nicht möglich – bitte speichern."; }
  finally{ btn.disabled=false; }
});
// Dateiformat: STL (eine Farbe) oder 3MF (Beschriftung als eigenes Teil für eine zweite Farbe)
const dateiFormat=()=>current&&current.model.text?state.format:"stl";
function renderFormat(){ $("fmt").hidden=!(current&&current.model.text); $("farben").hidden=dateiFormat()!=="3mf";
  for(const b of document.querySelectorAll("#fmt button")) b.setAttribute("aria-pressed",String(b.dataset.fmt===dateiFormat()));
  $("dl").textContent=dateiFormat().toUpperCase()+" speichern";
  // Dateiliste: in Etappe 1 eine Datei (Box und Deckel liegen nebeneinander darin)
  const ul=$("dateien"); ul.innerHTML="";
  if(current){ const li=document.createElement("li"); li.className="datei"; const n=document.createElement("span"); n.textContent=dateiName(dateiFormat());
    const s=document.createElement("small"); const m=current.model; s.textContent=m.teile&&m.teile.length>1?"Box und Deckel nebeneinander, druckfertig":"ein Teil, druckfertig"; li.append(n,s); ul.appendChild(li); } }
for(const b of document.querySelectorAll("#fmt button")) b.addEventListener("click",()=>{ state.format=b.dataset.fmt; renderFormat(); schedule(); });
for(const [id,k] of [["farbeTeil","teil"],["farbeText","text"]]){ const i=$(id); i.value=state.farben[k];
  i.addEventListener("input",()=>{ state.farben[k]=i.value; schedule(); }); }
