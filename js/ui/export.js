/* ---------- Export: Dateien auswählen, speichern, teilen ----------
   Rechnung wie in Fill the Space (fein rechnen, auf die Oberfläche schieben, ebene Flächen zusammenfassen).
   Liste der Dateien: das aktuelle Teil aus der Kette und alle Teile aus der Anordnung (Wand und Kasten), je mit Häkchen.
   Ein Teil → eine Datei; mehrere Teile → eine ZIP-Datei mit allen Dateien (eine Datei je Teil, STL oder 3MF).
   „Teilen“ gibt die Dateien über das Teilen-Menü des Geräts weiter (z. B. an die App des Druckers); kann der Browser
   3D-Dateien nicht teilen (am Computer meist so), wird stattdessen gespeichert und das gesagt. */
const exportWahl=new Set(); let exportAngefasst=false;   // hat der Nutzer selbst Häkchen gesetzt? Dann nichts mehr automatisch wählen
const umlaute=s=>s.toLowerCase().replace(/ä/g,"ae").replace(/ö/g,"oe").replace(/ü/g,"ue").replace(/ß/g,"ss").replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");
const teilName=(type,v)=>KAT_B[v._grund]?KAT_B[v._grund].name:HALTERUNGEN[type].name.replace(/­/g,"");
function dateiName(type,v,dims,fmt,nr){
  const zus=[v.lid&&HALTERUNGEN[type].fields.some(f=>f.k==="lid")?"deckel":"",v.stack?"stapelrand":""].filter(Boolean);
  return (nr?nr+"-":"fit-the-space-")+umlaute([teilName(type,v),...zus,dims.map(x=>Math.round(x)).join("x")].join("-"))+"."+fmt;
}
// Alle Teile, die man speichern kann: aktuelles Teil (falls es nicht gerade ein ausgewähltes Teil der Anordnung ist) und die Anordnung
function exportTeile(){
  const out=[], P=state.plan[state.page], inPlan=(P.on&&P.sel!=null)||P.edit!=null;
  // Unterteilte Box: jedes Teil eine eigene Datei (passt einzeln in den Bauraum)
  const ut=current&&current.model&&current.model.unterteilt;
  if(grundVon(state.kette)&&!inPlan&&ut) current.model.teile.forEach((t,i)=>out.push({key:"aktuell:"+i,titel:`Teil ${i+1} von ${current.model.teile.length}`,type:state.type,v:state.v[state.type],modellTeil:t,dims:[ut.lx,ut.ly,current.model.dims[2]]}));
  else if(grundVon(state.kette)&&!inPlan) out.push({key:"aktuell",titel:"Aktuelles Teil",type:state.type,v:state.v[state.type],modell:current&&current.model});
  // Fit the Space: aufbereitetes Netz ohne Grundkörper (Rolle „wird verändert“)
  const ne=netzEingabe(state.kette), nd=netzDaten(ne);
  if(!grundVon(state.kette)&&nd&&ne.rolle==="modell") out.push({key:"aktuell",titel:"Aktuelles Teil",netz:nd,eingabe:ne,v:{},ergebnis:nd.erg});
  for(const [seite,ort] of [["box","im Kasten"],["halterung","an der Wand"]]) state.plan[seite].items.forEach((it,i)=>
    out.push({key:seite+":"+it.id,titel:`Teil ${i+1} ${ort}`+(state.plan[seite].sel===it.id&&state.page===seite?" (ausgewählt)":""),type:it.type,v:it.v}));
  return out;
}
function exportAuswahl(){
  const teile=exportTeile(), keys=new Set(teile.map(t=>t.key));
  for(const k of [...exportWahl]) if(!keys.has(k)) exportWahl.delete(k);
  // Solange der Nutzer nichts selbst angehakt hat: alle Teile (aktuelles Teil und Anordnung)
  if(!exportAngefasst){ exportWahl.clear(); teile.forEach(t=>exportWahl.add(t.key)); }
  return teile.filter(t=>exportWahl.has(t.key));
}
// Datei für ein Teil: Modell bauen, Raster wie in der Vorschau bestimmen, dann fein rechnen
function lizenzMeta(e){ if(!e||e.lizenz==="eigen") return {}; const L=(LIZENZEN.find(x=>x[0]===e.lizenz)||[0,""])[1]; return {license:L, designer:e.urheber||""}; }
function netzDatei(teil,nr){
  const d=teil.netz, e=teil.eingabe, meta=lizenzMeta(e), fmt=state.format==="3mf"?"3mf":"stl", r=teil.ergebnis;
  const haupt=r?r.mesh:d.netz, alle=r?r.alle:d.netz, dims=r?r.dims:d.dims;
  const name=(nr?nr+"-":"fit-the-space-")+umlaute(d.name.replace(/\.stl$/i,""))+"-"+dims.map(x=>Math.round(x)).join("x")+"."+fmt;
  const file=fmt==="3mf"?dreiMF([{name:d.name,mesh:haupt,color:state.farben.teil.toUpperCase()},...(r?r.teile.map(t=>({name:t.name,mesh:t.mesh,color:state.farben.teil.toUpperCase()})):[])],meta)
    :new Blob([stl(alle,["FIT THE SPACE",meta.license&&"Lizenz "+meta.license,meta.designer&&"Modell von "+meta.designer].filter(Boolean).join(" | "))],{type:"model/stl"});
  return {name,file,fmt,nTri:alle.idx.length/3};
}
function teilDatei(teil,nr){
  if(teil.netz) return netzDatei(teil,nr);
  // Aktuelles Teil mit den Operationen der Kette (Gegenstück, Unterteilen); Teile der Anordnung wie in Fill the Space
  const m0=teil.modell||(teil.modellTeil?current.model:null)||build(teil.type,teil.v);
  const m=teil.modellTeil?{...m0,teile:[teil.modellTeil],f:teil.modellTeil.f,bb:teil.modellTeil.bb,text:null,dims:teil.dims}:m0, b=m.bb, vol=(b[1]-b[0]+4)*(b[3]-b[2]+4)*(b[5]-b[4]+4), wall=m.minWand||teil.v.t||teil.v.P||3;
  const h=Math.max(Math.min(0.8,wall*0.6),Math.min(Math.cbrt(vol/260000),wall*0.7)), teile=m.teile||[{f:m.f,bb:b}];
  const area=teile.map(t=>meshStats(polygonize(t.f,t.bb,h)).area).reduce((a,x)=>a+x,0);
  const hE0=Math.min(h, Math.max(0.4, Math.sqrt(2*area/400000)), m.schnitt?Math.max(0.4,m.schnitt/16):1e9, m.minWand?Math.max(0.3,m.minWand*0.45):1e9);
  const netze=teile.map(t=>{ const bb=t.bb, v=(bb[1]-bb[0]+2)*(bb[3]-bb[2]+2)*(bb[5]-bb[4]+2), hh=Math.max(hE0,Math.cbrt(v/30e6)); return snapToSurface(polygonize(t.f,bb,hh),t.f); });
  const mesh=netze.map(n=>simplifyMesh(n,0.01)).reduce((a,n)=>a?netzeVerbinden(a,n):n,null);
  const text=m.text?simplifyMesh(snapToSurface(polygonize(m.text.f,m.text.bb,Math.max(0.08,Math.min(0.15,m.text.th/50))),m.text.f),0.005):null;
  const fmt=m.text?state.format:"stl", name=dateiName(teil.type,teil.v,m.dims,fmt,nr);
  const file = fmt==="3mf"
    ? dreiMF([{name:teilName(teil.type,teil.v),mesh,color:state.farben.teil.toUpperCase()},...(text?[{name:"Beschriftung",mesh:text,color:state.farben.text.toUpperCase()}]:[])])
    : new Blob([stl(text?netzeVerbinden(mesh,text):mesh)],{type:"model/stl"});
  return {name,file,fmt,nTri:(mesh.idx.length+(text?text.idx.length:0))/3};
}
// Ausgewählte Teile → [{name,file}] (eine Datei) oder ZIP
async function dateienErzeugen(st){
  const teile=exportAuswahl(); if(!teile.length) throw new Error("leer");
  const out=[];
  for(let i=0;i<teile.length;i++){ st.textContent=teile.length>1?`Teil ${i+1} von ${teile.length} wird berechnet …`:"Feines Netz wird berechnet …";
    await new Promise(r=>setTimeout(r,30)); out.push(teilDatei(teile[i],teile.length>1?i+1:0)); }
  return out;
}
async function zip(dateien){
  const daten=await Promise.all(dateien.map(async d=>({name:d.name,data:new Uint8Array(await d.file.arrayBuffer())})));
  return new Blob([zipOhneKompression(daten)],{type:"application/zip"});
}
const groesse=f=>`${(f.size/1e3).toLocaleString("de-DE",{maximumFractionDigits:0})} kB`;
$("dl").addEventListener("click",async()=>{
  const st=$("status"), btn=$("dl"); btn.disabled=true;
  try{ const d=await dateienErzeugen(st);
    if(d.length===1){ saveFile(d[0].name,d[0].file); st.textContent=`Gespeichert: ${d[0].name} (${groesse(d[0].file)}, ${d[0].nTri.toLocaleString("de-DE")} Dreiecke)`; }
    else { const z=await zip(d), name=`fit-the-space-${d.length}-teile.zip`; saveFile(name,z); st.textContent=`Gespeichert: ${name} (${groesse(z)}) mit ${d.map(x=>x.name).join(", ")}`; } }
  catch(e){ if(!(e&&e.message==="leer")) console.error(e); st.textContent=e&&e.message==="leer"?"Bitte mindestens ein Teil auswählen.":"Speichern ist hier nicht möglich."; }
  finally{ btn.disabled=false; }
});
// Teilen: nur wenn das Gerät es überhaupt kann; ob es 3D-Dateien annimmt, zeigt sich erst mit der echten Datei
$("teilen").hidden=!navigator.share; $("teilen").innerHTML=symbol("teilen")+"<span>Teilen</span>";
$("teilen").addEventListener("click",async()=>{
  const st=$("status"), btn=$("teilen"); btn.disabled=true;
  try{ const d=await dateienErzeugen(st), files=d.map(x=>new File([x.file],x.name,{type:x.fmt==="3mf"?"model/3mf":"model/stl"}));
    let geht=false; try{ geht=!!(navigator.canShare&&navigator.canShare({files})); }catch(e){}
    if(!geht){ if(d.length===1) saveFile(d[0].name,d[0].file); else saveFile(`fit-the-space-${d.length}-teile.zip`,await zip(d));
      st.textContent="Dieser Browser kann 3D-Dateien nicht an andere Apps weitergeben (am Computer meist nicht möglich, am Handy meist schon). Die Datei wurde stattdessen gespeichert."; return; }
    await navigator.share({files,title:d.length===1?d[0].name:"Fit the Space"}); st.textContent=`Weitergegeben: ${d.map(x=>x.name).join(", ")}`; }
  catch(e){ st.textContent=e&&e.name==="AbortError"?"Teilen abgebrochen.":e&&e.message==="leer"?"Bitte mindestens ein Teil auswählen.":"Teilen hat nicht geklappt – bitte „Speichern“ nehmen."; }
  finally{ btn.disabled=false; }
});
// Dateiformat: STL (eine Farbe) oder 3MF (Beschriftung als eigenes Teil); Auswahl erscheint, sobald ein Teil beschriftet ist
const dateiFormat=()=>current&&current.model.text?state.format:"stl";
function renderFormat(){
  const teile=exportTeile(), wahl=exportAuswahl(), mitText=teile.some(t=>t.netz||(t.v.txt&&t.v.text));
  $("fmt").hidden=!mitText; $("farben").hidden=!(mitText&&state.format==="3mf");
  for(const b of document.querySelectorAll("#fmt button")) b.setAttribute("aria-pressed",String(b.dataset.fmt===state.format));
  $("dl").textContent=wahl.length>1?`${wahl.length} Dateien als ZIP speichern`:"Speichern"; $("dl").disabled=!wahl.length;
  // Liste mit Häkchen
  const ul=$("dateien"); ul.innerHTML="";
  for(const t of teile){ const li=document.createElement("li"); li.className="datei";
    const l=document.createElement("label"); l.className="check"; const c=document.createElement("input"); c.type="checkbox"; c.checked=exportWahl.has(t.key);
    c.addEventListener("change",()=>{ exportAngefasst=true; if(c.checked) exportWahl.add(t.key); else exportWahl.delete(t.key); renderFormat(); });
    const bb=t.netz?(t.ergebnis?t.ergebnis.bb:t.netz.bb):t.dims?[0,t.dims[0],0,t.dims[1],0,t.dims[2]]:planEntry(t.type,t.v).bb, d=[bb[1]-bb[0],bb[3]-bb[2],bb[5]-bb[4]];
    const n=document.createElement("span"); n.textContent=t.netz?`${t.titel} · ${t.netz.name}${t.eingabe.lizenz!=="eigen"?" · "+LIZENZ_KURZ[t.eingabe.lizenz]+(t.eingabe.urheber?", Modell von "+t.eingabe.urheber:""):""}`:`${t.titel} · ${teilName(t.type,t.v)}${t.v.stack?" mit Stapelrand":""}${t.v.lid&&HALTERUNGEN[t.type].fields.some(f=>f.k==="lid")?" und Deckel":""}`;
    l.append(c,n); li.appendChild(l);
    const s=document.createElement("small"); s.textContent=(d.length?d.map(x=>mmDE(x)).join(" × ")+" mm · ":"")+(t.netz?(state.format==="3mf"?"3MF"+(t.eingabe.lizenz!=="eigen"?" – Lizenz und Urheber stehen in der Datei":""):"STL"+(t.eingabe.lizenz!=="eigen"?" – Lizenz und Urheber stehen in der Datei":"")):t.v.txt&&t.v.text?(state.format==="3mf"?"3MF, Beschriftung als eigenes Teil":"STL"):"STL"); li.appendChild(s);
    ul.appendChild(li); }
  if(!teile.length){ const li=document.createElement("li"); li.className="datei"; li.textContent="Noch kein Teil – erst einen Grundkörper wählen."; ul.appendChild(li); }
}
for(const b of document.querySelectorAll("#fmt button")) b.addEventListener("click",()=>{ state.format=b.dataset.fmt; renderFormat(); schedule(); });
for(const [id,k] of [["farbeTeil","teil"],["farbeText","text"]]){ const i=$(id); i.value=state.farben[k];
  i.addEventListener("input",()=>{ state.farben[k]=i.value; schedule(); }); }
