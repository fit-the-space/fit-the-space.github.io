/* ---------- Export: Teileliste, speichern, teilen ----------
   Rechnung wie in Fill the Space (fein rechnen, auf die Oberfläche schieben, ebene Flächen zusammenfassen).
   Prompt 50: Schritt 3 zeigt nur noch die Liste der Teile (aus Kasten, Wand und Kette), nicht mehr die Anordnung.
   Gleiche Teile stehen einmal in der Liste, mit Anzahl. Ein Klick auf den Namen zeigt das Teil in der Vorschau, der Knopf rechts
   speichert es allein. Für alle angehakten Teile gibt es zwei Wege (exportZusammen):
   – Einzeln: eine Datei je Teil, mehrere als ZIP.
   – Auf einem Druckbett: alle Teile in Druckrichtung nebeneinander (js/export/druckbett.js), eine Datei je Druckbett.
   „Teilen“ gibt die Dateien über das Teilen-Menü des Geräts weiter (z. B. an die App des Druckers); kann der Browser
   3D-Dateien nicht teilen (am Computer meist so), wird stattdessen gespeichert und das gesagt. */
const exportAb=new Set();            // abgewählte Teile; alles andere wird gespeichert
let exportZusammen=false, exportZeige=null;   // exportZeige: Teil in der Vorschau (null = Teil aus der Kette)
const umlaute=s=>s.toLowerCase().replace(/ä/g,"ae").replace(/ö/g,"oe").replace(/ü/g,"ue").replace(/ß/g,"ss").replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");
const teilName=(type,v)=>KAT_B[v._grund]?KAT_B[v._grund].name:HALTERUNGEN[type].name.replace(/­/g,"");
const mitDeckel=(type,v)=>v.lid&&HALTERUNGEN[type].fields.some(f=>f.k==="lid");
function dateiName(type,v,dims,fmt,nr,anzahl){
  const zus=[mitDeckel(type,v)?"deckel":"",v.stack?"stapelrand":""].filter(Boolean);
  return (nr?nr+"-":"fit-the-space-")+umlaute([teilName(type,v),...zus,dims.map(x=>Math.round(x)).join("x")].join("-"))+(anzahl>1?`-${anzahl}x`:"")+"."+fmt;
}
// Gleiche Teile haben den gleichen Schlüssel (interne Merker mit „_“ zählen nicht)
const teilKey=(type,v)=>type+JSON.stringify(Object.keys(v).filter(k=>k[0]!=="_"||k==="_grund").sort().map(k=>[k,v[k]]));
/* Alle Teile, die man speichern kann: {key, type, v, anzahl, orte, kette, …}. kette = das Teil, das gerade in der Kette steht:
   Es wird mit dem fertigen Modell aus der Kette gespeichert, also auch mit Operationen wie Mulde oder Unterteilen. */
function exportTeile(){
  const out=[], grund=grundVon(state.kette), kKey=grund&&teilKey(state.type,state.v[state.type]), gruppen=new Map();
  for(const [seite,ort] of [["box","im Kasten"],["halterung","an der Wand"]]) state.plan[seite].items.forEach((it,i)=>{
    const k=teilKey(it.type,it.v); let g=gruppen.get(k);
    if(!g){ g={key:k,type:it.type,v:it.v,anzahl:0,ort,nrn:[]}; gruppen.set(k,g); out.push(g); }
    g.anzahl++; g.nrn.push(i+1); });
  if(grund&&current&&!current.netz){ let g=gruppen.get(kKey);
    if(!g){ g={key:kKey,type:state.type,v:state.v[state.type],anzahl:1,nrn:[],neu:out.length>0}; out.push(g); }
    g.kette=true;
    // Unterteilte Box: jedes Teil eine eigene Datei (passt einzeln in den Bauraum)
    const ut=current.model.unterteilt, T=current.model.teile;
    if(ut) out.splice(out.indexOf(g),1,...T.map((t,i)=>({...g,key:g.key+":"+i,stueck:`Stück ${i+1} von ${T.length}`,modellTeil:t,dims:[ut.lx,ut.ly,current.model.dims[2]]}))); }
  // Aufbereitetes Netz ohne Grundkörper (Rolle „wird verändert“)
  const ne=netzEingabe(state.kette), nd=netzDaten(ne);
  if(!grund&&nd&&ne.rolle==="modell") out.push({key:"netz",netz:nd,eingabe:ne,v:{},ergebnis:nd.erg,anzahl:1,nrn:[],kette:true,neu:out.length>0});
  return out;
}
function exportAuswahl(){ return exportTeile().filter(t=>!exportAb.has(t.key)); }

/* Modell, Druckempfehlung und Vorschau-Netz eines Teils der Liste; nur einmal gerechnet, solange sich Teil und Drucker nicht ändern */
const teilCache=new Map(), stueckCache=new WeakMap();
function teilInfo(t){
  if(t.kette) return {model:current.model,rec:current.rec};
  const k=t.key+JSON.stringify(state.bed); let c=teilCache.get(k);
  if(!c){ if(teilCache.size>40) teilCache.clear(); const model=build(t.type,t.v); c={model,rec:recommend(t.type,t.v,model)}; teilCache.set(k,c); }
  return c;
}
function teilNetz(t){
  if(t.modellTeil){ let c=stueckCache.get(t.modellTeil);
    if(!c){ const mesh=polygonize(t.modellTeil.f,t.modellTeil.bb,current.h); c={mesh,text:null,st:meshStats(mesh)}; stueckCache.set(t.modellTeil,c); } return c; }
  if(t.kette) return {mesh:current.mesh,text:current.textMesh,st:current.st};
  const c=teilInfo(t);
  if(!c.netz){ const m=c.model, h=vorschauRaster(m,t.v), mesh=(m.teile||[{f:m.f,bb:m.bb}]).map(x=>polygonize(x.f,x.bb,h)).reduce((a,n)=>a?netzeVerbinden(a,n):n,null), tx=m.text||m.textPreview;
    c.netz={mesh,text:tx?polygonize(tx.f,tx.bb,Math.max(0.12,Math.min(0.3,tx.th/30))):null,st:meshStats(mesh)}; c.h=h; }
  return c.netz;
}
/* Druckstücke eines Teils: Box und Deckel liegen auf dem Druckbett getrennt, damit sie auch auf kleinere Betten passen.
   Liefert [{mesh,text}]; die Beschriftung gehört zu dem Stück, an dem sie sitzt. fein: Ergebnis von feinesNetz, sonst Vorschau. */
const mehrTeile=t=>!t.netz&&!t.modellTeil&&(teilInfo(t).model.teile||[]).length>1;
function textStueck(m){ if(!m.text&&!m.textPreview) return -1; const b=(m.text||m.textPreview).bb, weg=t=>[0,1,2].reduce((s,a)=>{ const c=(b[2*a]+b[2*a+1])/2; return s+Math.max(0,t.bb[2*a]-c,c-t.bb[2*a+1])**2; },0);
  return m.teile.map(weg).reduce((best,x,i,A)=>x<A[best]?i:best,0); }
function druckStuecke(t){
  if(t.netz) return t.ergebnis&&t.ergebnis.teile.length?[{mesh:t.ergebnis.mesh},...t.ergebnis.teile.map(x=>({mesh:x.mesh}))]:[{mesh:teilNetz(t).mesh}];
  const N=teilNetz(t); if(!mehrTeile(t)) return [N];
  const m=teilInfo(t).model; let c=stueckCache.get(m);
  if(!c){ const h=vorschauRaster(m,t.v), k=textStueck(m); c=m.teile.map((x,i)=>({mesh:polygonize(x.f,x.bb,h),text:i===k?N.text:null})); stueckCache.set(m,c); }
  return c;
}
const stueckMass=(t,i)=>druckNetz(druckStuecke(t)[i].mesh,teilInfo(t).model.dir);
const teilMasse=t=>t.dims||teilInfo(t).model.dims;
const teilTitel=t=>(t.netz?t.netz.name:teilName(t.type,t.v)+(t.v.stack?" mit Stapelrand":"")+(mitDeckel(t.type,t.v)?(t.v.stack?" und Deckel":" mit Deckel"):"")+(t.v.txt&&t.v.text?` „${t.v.text}“`:""))+(t.stueck?", "+t.stueck:"");
// "" = passt; "deckel" = nur Box und Deckel nebeneinander sind zu breit, einzeln passen sie; sonst "gross"
function zuGross(t){ if(!(teilInfo(t).model.alerts||[]).some(a=>a.id==="bett")) return "";
  const n=druckStuecke(t).length; return n>1&&bettenPacken(Array.from({length:n},(x,i)=>({...stueckMass(t,i)})),state.bed).every(b=>!b.gross)?"deckel":"gross"; }

// Feines Netz für die Datei: {mesh, text, m}; Raster wie in der Vorschau bestimmen, dann fein rechnen
function lizenzMeta(e){ if(!e||e.lizenz==="eigen") return {}; const L=(LIZENZEN.find(x=>x[0]===e.lizenz)||[0,""])[1]; return {license:L, designer:e.urheber||""}; }
const lizenzKopf=meta=>["FIT THE SPACE",meta.license&&"Lizenz "+meta.license,meta.designer&&"Modell von "+meta.designer].filter(Boolean).join(" | ");
function netzDatei(teil,nr){
  const d=teil.netz, e=teil.eingabe, meta=lizenzMeta(e), fmt=state.format==="3mf"?"3mf":"stl", r=teil.ergebnis;
  const haupt=r?r.mesh:d.netz, alle=r?r.alle:d.netz, dims=r?r.dims:d.dims;
  const name=(nr?nr+"-":"fit-the-space-")+umlaute(d.name.replace(/\.stl$/i,""))+"-"+dims.map(x=>Math.round(x)).join("x")+"."+fmt;
  const file=fmt==="3mf"?dreiMF([{name:d.name,mesh:haupt,color:state.farben.teil.toUpperCase()},...(r?r.teile.map(t=>({name:t.name,mesh:t.mesh,color:state.farben.teil.toUpperCase()})):[])],meta)
    :new Blob([stl(alle,lizenzKopf(meta))],{type:"model/stl"});
  return {name,file,fmt,nTri:alle.idx.length/3};
}
function feinesNetz(teil){
  if(teil.netz) return {stuecke:druckStuecke(teil),m:current.model};
  const m0=teilInfo(teil).model;
  const m=teil.modellTeil?{...m0,teile:[teil.modellTeil],f:teil.modellTeil.f,bb:teil.modellTeil.bb,text:null,dims:teil.dims}:m0, h=vorschauRaster(m,teil.v), teile=m.teile||[{f:m.f,bb:m.bb}];
  const area=teile.map(t=>meshStats(polygonize(t.f,t.bb,h)).area).reduce((a,x)=>a+x,0);
  const hE0=Math.min(h, Math.max(0.4, Math.sqrt(2*area/400000)), m.schnitt?Math.max(0.4,m.schnitt/16):1e9, m.minWand?Math.max(0.3,m.minWand*0.45):1e9);
  const netze=teile.map(t=>{ const bb=t.bb, v=(bb[1]-bb[0]+2)*(bb[3]-bb[2]+2)*(bb[5]-bb[4]+2), hh=Math.max(hE0,Math.cbrt(v/30e6)); return snapToSurface(polygonize(t.f,bb,hh),t.f); });
  const einfach=netze.map(n=>simplifyMesh(n,0.01)), mesh=einfach.reduce((a,n)=>a?netzeVerbinden(a,n):n,null);
  const text=m.text?simplifyMesh(snapToSurface(polygonize(m.text.f,m.text.bb,Math.max(0.08,Math.min(0.15,m.text.th/50))),m.text.f),0.005):null;
  const k=text&&teile.length>1?textStueck(m):0;
  return {mesh,text,m,stuecke:einfach.map((n,i)=>({mesh:n,text:i===k?text:null}))};
}
function teilDatei(teil,nr){
  if(teil.netz) return netzDatei(teil,nr);
  const {mesh,text,m}=feinesNetz(teil), fmt=m.text?state.format:"stl", name=dateiName(teil.type,teil.v,m.dims,fmt,nr,teil.anzahl);
  const file = fmt==="3mf"
    ? dreiMF([{name:teilName(teil.type,teil.v),mesh,color:state.farben.teil.toUpperCase()},...(text?[{name:"Beschriftung",mesh:text,color:state.farben.text.toUpperCase()}]:[])])
    : new Blob([stl(text?netzeVerbinden(mesh,text):mesh)],{type:"model/stl"});
  return {name,file,fmt,nTri:(mesh.idx.length+(text?text.idx.length:0))/3};
}
/* Druckbetten aus den angehakten Teilen, jedes so oft, wie es gebraucht wird: [{teile:[{t,i,x,y,w,d,rot}], gross}], i = Druckstück */
function exportBetten(wahl){
  const stuecke=wahl.flatMap(t=>{ const S=druckStuecke(t).map((x,i)=>{ const n=stueckMass(t,i); return {t,i,w:n.w,d:n.d,h:n.h}; }); return Array.from({length:t.anzahl},()=>S).flat(); });
  return bettenPacken(stuecke,state.bed);
}
async function bettDateien(wahl,st){
  const betten=exportBetten(wahl), fein=new Map(), fmt=state.format==="3mf"?"3mf":"stl", out=[], warten=()=>new Promise(r=>setTimeout(r,30));
  for(const [i,t] of wahl.entries()){ st.textContent=`Teil ${i+1} von ${wahl.length} wird berechnet …`; await warten(); fein.set(t.key,feinesNetz(t)); }
  const mitL=wahl.find(t=>t.netz&&t.eingabe.lizenz!=="eigen"), meta=mitL?lizenzMeta(mitL.eingabe):{};
  for(const [i,b] of betten.entries()){ st.textContent=betten.length>1?`Druckbett ${i+1} von ${betten.length} wird zusammengestellt …`:"Druckbett wird zusammengestellt …"; await warten();
    const obj=[]; b.teile.forEach((p,j)=>{ const F=fein.get(p.t.key), S=F.stuecke[p.i], lage=druckNetz(S.mesh,F.m.dir), leg=m=>aufsBett(lage.drehen(m),lage,p), farbe=state.farben.teil.toUpperCase();
      obj.push({name:`${p.i?"Deckel":p.t.netz?p.t.netz.name:teilName(p.t.type,p.t.v)} ${j+1}`,mesh:leg(S.mesh),color:farbe,gruppe:j});
      if(S.text) obj.push({name:`Beschriftung ${j+1}`,mesh:leg(S.text),color:state.farben.text.toUpperCase(),gruppe:j}); });
    const n=b.teile.length, name=`${betten.length>1?i+1+"-":"fit-the-space-"}druckbett-${n}-teil${n>1?"e":""}.${fmt}`;
    const alle=fmt==="stl"&&obj.map(o=>o.mesh).reduce((a,m)=>netzeVerbinden(a,m));
    out.push({name,fmt,nTri:obj.reduce((s,o)=>s+o.mesh.idx.length/3,0),file:fmt==="3mf"?dreiMF(obj,meta):new Blob([stl(alle,lizenzKopf(meta))],{type:"model/stl"})}); }
  return out;
}
// Ausgewählte Teile → [{name,file}]; eins = nur dieses Teil (Knopf in der Zeile)
async function dateienErzeugen(st,eins){
  const teile=eins?[eins]:exportAuswahl(); if(!teile.length) throw new Error("leer");
  if(!eins&&zusammenAktiv(teile)) return bettDateien(teile,st);
  const out=[];
  for(let i=0;i<teile.length;i++){ st.textContent=teile.length>1?`Teil ${i+1} von ${teile.length} wird berechnet …`:"Feines Netz wird berechnet …";
    await new Promise(r=>setTimeout(r,30)); out.push(teilDatei(teile[i],teile.length>1?i+1:0)); }
  return out;
}
const stueckzahl=wahl=>wahl.reduce((s,t)=>s+t.anzahl,0);
const druckstuecke=wahl=>wahl.reduce((s,t)=>s+t.anzahl*druckStuecke(t).length,0);
const zusammenAktiv=wahl=>exportZusammen&&druckstuecke(wahl)>1;
async function zip(dateien){
  const daten=await Promise.all(dateien.map(async d=>({name:d.name,data:new Uint8Array(await d.file.arrayBuffer())})));
  return new Blob([zipOhneKompression(daten)],{type:"application/zip"});
}
const groesse=f=>`${(f.size/1e3).toLocaleString("de-DE",{maximumFractionDigits:0})} kB`;
const zipName=d=>`fit-the-space-${d.length}-${d[0].name.includes("druckbett")?"druckbetten":"teile"}.zip`;
async function speichernKlick(btn,eins){
  const st=$("status"); btn.disabled=true;
  try{ const d=await dateienErzeugen(st,eins);
    if(d.length===1){ saveFile(d[0].name,d[0].file); st.textContent=`Gespeichert: ${d[0].name} (${groesse(d[0].file)}, ${d[0].nTri.toLocaleString("de-DE")} Dreiecke)`; }
    else { const z=await zip(d), name=zipName(d); saveFile(name,z); st.textContent=`Gespeichert: ${name} (${groesse(z)}) mit ${d.map(x=>x.name).join(", ")}`; } }
  catch(e){ if(!(e&&e.message==="leer")) console.error(e); st.textContent=e&&e.message==="leer"?"Bitte mindestens ein Teil auswählen.":"Speichern ist hier nicht möglich."; }
  finally{ btn.disabled=false; }
}
$("dl").addEventListener("click",()=>speichernKlick($("dl")));
// Teilen: nur wenn das Gerät es überhaupt kann; ob es 3D-Dateien annimmt, zeigt sich erst mit der echten Datei
$("teilen").hidden=!navigator.share; $("teilen").innerHTML=symbol("teilen")+"<span>Teilen</span>";
$("teilen").addEventListener("click",async()=>{
  const st=$("status"), btn=$("teilen"); btn.disabled=true;
  try{ const d=await dateienErzeugen(st), files=d.map(x=>new File([x.file],x.name,{type:x.fmt==="3mf"?"model/3mf":"model/stl"}));
    let geht=false; try{ geht=!!(navigator.canShare&&navigator.canShare({files})); }catch(e){}
    if(!geht){ if(d.length===1) saveFile(d[0].name,d[0].file); else saveFile(zipName(d),await zip(d));
      st.textContent="Dieser Browser kann 3D-Dateien nicht an andere Apps weitergeben (am Computer meist nicht möglich, am Handy meist schon). Die Datei wurde stattdessen gespeichert."; return; }
    await navigator.share({files,title:d.length===1?d[0].name:"Fit the Space"}); st.textContent=`Weitergegeben: ${d.map(x=>x.name).join(", ")}`; }
  catch(e){ st.textContent=e&&e.name==="AbortError"?"Teilen abgebrochen.":e&&e.message==="leer"?"Bitte mindestens ein Teil auswählen.":"Teilen hat nicht geklappt – bitte „Speichern“ nehmen."; }
  finally{ btn.disabled=false; }
});

/* Liste und Knöpfe. Das Dateiformat (STL oder 3MF) erscheint, sobald es einen Unterschied macht: bei Beschriftung, bei einem
   geladenen Netz und beim Druckbett (3MF behält dort jedes Teil einzeln). */
function renderFormat(){
  if(state.schritt!=="export") return;
  const teile=exportTeile(), wahl=teile.filter(t=>!exportAb.has(t.key)), zus=zusammenAktiv(wahl), mitText=teile.some(t=>t.netz||(t.v.txt&&t.v.text));
  $("fmt").hidden=!(mitText||zus); $("farben").hidden=!((mitText||zus)&&state.format==="3mf"); $("farbeTextFeld").hidden=!teile.some(t=>t.v.txt&&t.v.text);
  for(const b of document.querySelectorAll("#fmt button")) b.setAttribute("aria-pressed",String(b.dataset.fmt===state.format));
  // Einzeln oder zusammen: nur bei mehreren Druckstücken (auch Box und Deckel)
  $("exportArt").hidden=druckstuecke(wahl)<2;
  for(const b of document.querySelectorAll("#exportArt button")) b.setAttribute("aria-pressed",String((b.dataset.art==="zusammen")===exportZusammen));
  const n=zus?exportBetten(wahl).length:wahl.length;
  $("dl").textContent=zus?(n>1?`${n} Druckbetten als ZIP speichern`:"Druckbett speichern"):n>1?`${n} Dateien als ZIP speichern`:"Speichern"; $("dl").disabled=!wahl.length;
  const summe=stueckzahl(teile); $("teileTitel").textContent=summe>1?`Deine Teile (${summe})`:"Dein Teil";
  const ul=$("dateien"), fokus=document.activeElement&&ul.contains(document.activeElement)?document.activeElement.dataset.fokus:null; ul.innerHTML="";
  const gezeigt=exportGezeigt(teile);
  for(const t of teile){ const li=document.createElement("li"), titel=teilTitel(t); li.className="datei"; if(teile.length>1&&!zus&&t===gezeigt) li.classList.add("gezeigt");
    if(teile.length>1){ const l=document.createElement("label"), c=document.createElement("input"); l.className="datei-wahl"; c.type="checkbox"; c.checked=!exportAb.has(t.key); c.setAttribute("aria-label",`${titel} mitspeichern`); c.dataset.fokus="c"+t.key;
      c.addEventListener("change",()=>{ if(c.checked) exportAb.delete(t.key); else exportAb.add(t.key); $("status").textContent=""; schedule(); }); l.appendChild(c); li.appendChild(l); }
    const b=document.createElement("button"); b.type="button"; b.className="datei-name"; b.dataset.fokus="n"+t.key; b.title="In der Vorschau zeigen";
    const s=document.createElement("strong"); s.textContent=(t.anzahl>1?`${t.anzahl} × `:"")+titel; b.appendChild(s);
    const k=document.createElement("small"), wo=t.nrn.length?`Teil ${t.nrn.join(", ")} ${t.ort}`:t.neu&&!t.netz?"noch nicht eingeplant":"";
    k.textContent=[teilMasse(t).map(x=>mmDE(x)).join(" × ")+" mm",wo,t.netz&&t.eingabe.lizenz!=="eigen"?LIZENZ_KURZ[t.eingabe.lizenz]+(t.eingabe.urheber?", Modell von "+t.eingabe.urheber:"")+" (steht in der Datei)":""].filter(Boolean).join(" · "); b.appendChild(k);
    const zg=zuGross(t);
    if(zg==="gross"||(zg&&!zus)){ const w=document.createElement("small"); w.className="datei-warnung"; w.textContent=zg==="gross"?"! Zu groß für den Drucker":"! Mit Deckel zu breit – „Auf ein Druckbett“ legt ihn getrennt"; b.appendChild(w); }
    b.addEventListener("click",()=>{ exportZeige=t.key; exportZusammen=false; schedule(); }); li.appendChild(b);
    if(teile.length>1){ const d=document.createElement("button"); d.type="button"; d.className="datei-laden"; d.innerHTML=symbol("laden"); d.title="Nur dieses Teil speichern"; d.setAttribute("aria-label",`${titel} einzeln speichern`); d.dataset.fokus="d"+t.key;
      d.addEventListener("click",()=>speichernKlick(d,t)); li.appendChild(d); }
    ul.appendChild(li); }
  if(fokus){ const el=[...ul.querySelectorAll("[data-fokus]")].find(x=>x.dataset.fokus===fokus); el&&el.focus({preventScroll:true}); }
  if(!teile.length){ const li=document.createElement("li"); li.className="datei"; li.textContent="Noch kein Teil – erst einen Grundkörper wählen."; ul.appendChild(li); }
}
for(const b of document.querySelectorAll("#fmt button")) b.addEventListener("click",()=>{ state.format=b.dataset.fmt; schedule(); });
for(const b of document.querySelectorAll("#exportArt button")) b.addEventListener("click",()=>{ const z=b.dataset.art==="zusammen"; if(z===exportZusammen) return; exportZusammen=z; $("status").textContent=""; Object.assign(view,{theta:z?-0.35:-0.7,phi:z?0.75:1.05,zoom:1}); schedule(); });
for(const [id,k] of [["farbeTeil","teil"],["farbeText","text"]]){ const i=$(id); i.value=state.farben[k];
  i.addEventListener("input",()=>{ state.farben[k]=i.value; schedule(); }); }
$("teileInfo").replaceWith(...mitInfo($("teileTitel"),"Deine Teile","Antippen zeigt ein Teil in der Vorschau, der Pfeil speichert es allein. „Einzeln“ speichert eine Datei je Teil. „Auf ein Druckbett“ legt alle angehakten Teile nebeneinander, so viele dein Drucker fasst; was nicht passt, kommt auf ein weiteres Druckbett.","teile"));

/* Vorschau im Schritt Export: das angetippte Teil oder die gefüllten Druckbetten. Liefert false, wenn das Teil aus der Kette zu sehen
   ist – das zeigt main.js wie immer. */
const exportGezeigt=teile=>teile.find(t=>t.key===exportZeige)||teile.find(t=>t.kette&&!t.modellTeil)||null;
function exportAnsicht(){
  const teile=exportTeile(), wahl=teile.filter(t=>!exportAb.has(t.key));
  $("dimTitel").textContent="Abmessungen B×T×H";
  if(zusammenAktiv(wahl)){
    const betten=exportBetten(wahl), gross=betten.filter(b=>b.gross), n=druckstuecke(wahl), b=state.bed, rest=n-gross.length, rb=betten.length-gross.length;
    showBetten(betten.map(p=>p.teile.map(q=>{ const N=druckStuecke(q.t)[q.i], L=stueckMass(q.t,q.i); return {mesh:aufsBett(L.drehen(N.text?netzeVerbinden(N.mesh,N.text):N.mesh),L,q),gross:p.gross}; })),b);
    let g=0,m=0; for(const t of wahl){ const u=filamentUse(Math.abs(teilNetz(t).st.vol),teilNetz(t).st.area,teilInfo(t).rec); g+=u.g*t.anzahl; m+=u.m*t.anzahl; }
    $("dimTitel").textContent="Druckbett"; $("outDim").textContent=betten.length>1?`${betten.length} × ${mmDE(b.x)}×${mmDE(b.y)}`:`${mmDE(b.x)}×${mmDE(b.y)}`;
    $("outG").textContent=`≈ ${Math.round(g)} g`; $("outGInfo").textContent=`${m.toLocaleString("de-DE",{maximumFractionDigits:1})} m für alles`; $("outDir").textContent="Liegt schon richtig";
    const r=wahl.map(t=>teilInfo(t).rec).sort((x,y)=>y.walls-x.walls||y.infill-x.infill)[0]; $("outRec").textContent=r.text; $("outRecInfo").textContent="Für alle Teile zusammen: die stärkste Empfehlung der ausgewählten Teile.";
    zeigePruefung(null,null,{},[...[...new Set(gross.map(p=>p.teile[0].t))].map(t=>[false,`${teilTitel(t)} ist zu groß für den Drucker`,"Das Teil liegt allein auf einem Druckbett und ragt darüber hinaus. In Schritt 2 kleiner machen oder einen größeren Drucker wählen."]),
      ...(rb?[[true,`${rest} ${rest>1?"Druckstücke":"Druckstück"} auf ${rb} Druckbett${rb>1?"en":""}${rest>1?`, mindestens ${BETT_ABSTAND} mm Abstand`:""}`,"",rb>1?`Passt auf ${rb} Druckbetten`:"Passt auf ein Druckbett"]]:[])],true);
    return true; }
  const t=exportGezeigt(teile); if(!t||(t.kette&&!t.modellTeil)) return false;
  const {model,rec}=teilInfo(t), N=teilNetz(t), M={...model,dims:teilMasse(t),bb:t.modellTeil?t.modellTeil.bb:model.bb,ghost:[],ueberhang:null,h:t.kette?current.h:teilInfo(t).h};
  if(t.modellTeil){ M.text=null; M.textPreview=null; }
  werteZeigen(M,rec,N.st); zeigePruefung(M,N.mesh,t.v,[],true);
  show(M,N.mesh,N.text,M.ueberhang&&M.ueberhang.stellen.length?M.ueberhang.tri:null);
  return true;
}
