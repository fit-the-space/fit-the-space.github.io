/* ---------- Export: Liste der Bauteile und Druckbett ----------
   Rechnung wie in Fill the Space (fein rechnen, auf die Oberfläche schieben, ebene Flächen zusammenfassen).
   Prompt 50/51: Links steht die Liste aller Bauteile (aus Kasten, Wand und Kette), rechts immer das gefüllte Druckbett.
   Ein Klick auf ein Bauteil lädt genau dieses herunter; die Zeile merkt sich „gespeichert“, damit man sie nacheinander abarbeiten
   kann. Gleiche Bauteile stehen einmal in der Liste, mit Anzahl; Box und Deckel sind zwei Bauteile.
   Der große Knopf speichert alles zusammen, eine Datei je Druckbett (js/export/druckbett.js).
   „Teilen“ gibt die Dateien über das Teilen-Menü des Geräts weiter (z. B. an die App des Druckers); kann der Browser
   3D-Dateien nicht teilen (am Computer meist so), wird stattdessen gespeichert und das gesagt. */
const exportFertig=new Set();   // schon einzeln gespeicherte Bauteile
const umlaute=s=>s.toLowerCase().replace(/ä/g,"ae").replace(/ö/g,"oe").replace(/ü/g,"ue").replace(/ß/g,"ss").replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");
const teilName=(type,v)=>KAT_B[v._grund]?KAT_B[v._grund].name:HALTERUNGEN[type].name.replace(/­/g,"");
// Gleiche Teile haben den gleichen Schlüssel (interne Merker mit „_“ zählen nicht)
const teilKey=(type,v)=>type+JSON.stringify(Object.keys(v).filter(k=>k[0]!=="_"||k==="_grund").sort().map(k=>[k,v[k]]));

/* Alle Bauteile: [{key, basis, type, v, anzahl, ort, nrn, kette, …}]. kette = das Teil, das gerade in der Kette steht: Es wird mit dem
   fertigen Modell aus der Kette gespeichert, also auch mit Operationen wie Mulde oder Unterteilen.
   Besteht ein Teil aus mehreren Stücken (Box und Deckel, unterteilte Box), ist jedes Stück ein Eintrag (modellTeil bzw. netzTeil). */
function exportTeile(){
  const gruppen=new Map(), grund=grundVon(state.kette), inKette=!!(grund&&current&&!current.netz), k0=inKette?teilKey(state.type,state.v[state.type]):"", keys=new Set();
  // Prompt 265: Schlüssel samt Bauschritten; bei Teilen aus dem Kasten aus ihrem eigenen Bauplan
  const mitOps=(k,b)=>{ const ops=b.glieder.filter(x=>x.op); return k+(ops.length?JSON.stringify(ops.map(x=>x.op==="boxen"?[x.op,x.p,gegenstaende(b).map(e=>[e.name,boxVon(e),e.anzahl||1])]:[x.op,x.p])):""); };
  if(inKette) keys.add(mitOps(k0,state.kette));
  for(const [seite,ort] of [["box","im Kasten"],["halterung","an der Wand"]]) state.plan[seite].items.forEach((it,i)=>{
    const k=teilKey(it.type,it.v), gk=inKette&&wieBauplan(it)?"K":teilGleichKey(it); let g=gruppen.get(gk);
    if(!g){ let key=k; if(gk!=="K"&&it.bau){ key=mitOps(k,it.bau); for(let n=2;keys.has(key);n++) key=mitOps(k,it.bau)+"#"+n; } keys.add(key);
      g={key,basis:it.bau?gk+k:k,type:it.type,v:it.v,bau:it.bau,anzahl:0,ort,nrn:[]}; gruppen.set(gk,g); }
    g.anzahl++; g.nrn.push(i+1); });
  const geplant=gruppen.size>0;
  if(inKette){ let g=gruppen.get("K"); if(!g){ g={basis:k0,type:state.type,v:state.v[state.type],anzahl:ketteAnzahl(state.kette),nrn:[],neu:geplant}; gruppen.set("K",g); }
    g.kette=true; g.key=mitOps(k0,state.kette); }
  const out=[...gruppen.values()].flatMap(g=>{ const m=teilInfo(g).model, T=m.teile||[], ut=m.unterteilt; if(m.beispiel) return []; if(T.length<2) return [g];   // Beispiel ohne geladene STL wird nicht gedruckt
    const mitText=ut?-1:textStueck(m);
    return T.map((t,i)=>({...g,key:g.key+":"+i,modellTeil:t,mitText:i===mitText,stueck:ut?`Stück ${t.nr||i+1} von ${ut.nx*ut.ny}`:"",deckel:ut?!!t.deckel:i>0,
      dims:ut&&!t.deckel?[ut.lx,ut.ly,m.dims[2]]:i?[t.bb[1]-t.bb[0],t.bb[3]-t.bb[2],t.bb[5]-t.bb[4]]:m.dims})); });
  // Aufbereitetes Netz ohne Grundkörper (Rolle „wird verändert“)
  const ne=netzEingabe(state.kette), nd=netzDaten(ne);
  if(!grund&&nd&&ne.rolle==="modell"&&current){ const r=nd.erg, g={basis:"netz",netz:nd,eingabe:ne,v:{},anzahl:ketteAnzahl(state.kette),nrn:[],kette:true,neu:geplant}, ops=JSON.stringify(state.kette.glieder.map(x=>[x.op||x.b,x.p]));
    out.push({...g,key:"netz"+nd.name+ops,netzTeil:r?r.mesh:nd.netz,dims:r?(b=>[b[1]-b[0],b[3]-b[2],b[5]-b[4]])(netzBox(r.mesh)):nd.dims});   // Prompt 220: nur das Teil, ohne den Deckel daneben
    for(const [i,t] of (r?r.teile:[]).entries()){ const n=druckNetz(t.mesh,"Boden unten"); out.push({...g,key:`netz${nd.name}${ops}:${i}`,netzTeil:t.mesh,teilTitel:t.name,dims:[n.w,n.d,n.h]}); } }
  return [...GEMERKT,...out];
}
/* Prompt 89: „Merken und weiteres Bauteil bauen“. Das Bauteil aus dem Bauplan (auch jedes Stück davon) wird mit seinem
   fertigen Modell festgehalten (info, vorschau) und steht danach in GEMERKT (schritte.js); die Arbeitsschritte beginnen neu.
   Gleiches noch einmal merken zählt die Anzahl hoch.
   Prompt 90: Gemerkt wird alles, was noch nicht gemerkt ist – auch die Teile der Anordnung im Kasten und an der Wand (mit ihrer
   Anzahl). Danach ist auch die Anordnung leer, damit nichts doppelt in der Liste steht. */
const merkbar=()=>exportTeile().filter(t=>!t.gemerkt);
/* Prompt 181: Ein gemerktes Bauteil merkt sich auch sein Rezept (nr, siehe sicherung.js), damit es das Neuladen übersteht */
function gemerktEintrag(t,nr,anzahl){
  const vorschau=t.kette&&!t.modellTeil&&!t.netzTeil?{mesh:current.mesh,text:current.textMesh}:null;
  return {...t,key:"merk"+nr+":"+t.key,basisKey:t.key,kette:false,gemerkt:true,info:teilInfo(t),titel:teilTitel(t),v:clone(t.v),
    eingabe:t.eingabe&&{...t.eingabe},dims:teilMasse(t),anzahl,nrn:[],neu:false,vorschau,sicher:{rezept:nr,basisKey:t.key}}; }
function bauteilMerken(){ chatAbbrechen();
  const teile=merkbar(); if(!teile.length) return;
  const nr=Date.now().toString(36);
  if(typeof GEMERKT_REZEPTE!=="undefined") GEMERKT_REZEPTE.set(nr,clone({kette:state.kette,type:state.type,v:state.v[state.type],plan:state.plan}));
  for(const t of teile){ const alt=GEMERKT.find(g=>g.basisKey===t.key); if(alt){ alt.anzahl+=t.anzahl; continue; }
    GEMERKT.push(gemerktEintrag(t,nr,t.anzahl)); }
  for(const P of Object.values(state.plan)){ P.items=[]; P.sel=null; P.edit=null; P.on=false; }
  const n=teile.reduce((s,t)=>s+t.anzahl,0), name=n>1?`✓ ${n} Bauteile gemerkt`:`✓ „${teilTitel(teile[0])}“ gemerkt`;
  verlaufMerken(true);
  for(const d of NETZE.values()){ for(const g of [d.geo,d.erg&&d.erg.d&&d.erg.d.geo]) if(g) g.dispose(); }
  NETZE.clear(); netzMeldung="";
  zahlHinweis=null; state.kette=ketteLeer(); state.v=JSON.parse(JSON.stringify(DEFAULTS)); state.type="sortierkasten"; state.page="box";
  state.schritt="wunsch"; plan().on=false; $("status").textContent=""; ketteMeldung=""; zuletztGemerkt=name;
  planCamera(); renderAll(); verlaufMerken(true); window.scrollTo({top:0,behavior:"smooth"});
}
function gemerktEntfernen(t){ const i=GEMERKT.indexOf(t); if(i<0) return;
  if(t.anzahl>1) t.anzahl--; else GEMERKT.splice(i,1);
  if(!schrittErreichbar("export")) state.schritt="wunsch";
  renderAll(); }
// An welchem Stück sitzt die Beschriftung? (das Stück, das ihr am nächsten ist)
function textStueck(m){ const x=m.text||m.textPreview; if(!x) return -1;
  const b=x.bb, weg=t=>[0,1,2].reduce((s,a)=>{ const c=(b[2*a]+b[2*a+1])/2; return s+Math.max(0,t.bb[2*a]-c,c-t.bb[2*a+1])**2; },0), W=m.teile.map(weg);
  return W.indexOf(Math.min(...W)); }

/* Modell und Druckempfehlung eines Teils, Vorschau-Netz eines Bauteils; nur einmal gerechnet, solange sich Teil und Drucker nicht ändern */
const teilCache=new Map(), netzCache=new WeakMap();
function teilInfo(t){
  if(t.info) return t.info;   // gemerktes Bauteil (Prompt 89)
  if(t.kette) return {model:current.model,rec:current.rec};
  if(t.bau){ const c=bauInfo(t); if(c) return c; }   // Prompt 265: Teil im Kasten mit eigenem Bauplan
  const k=t.basis+JSON.stringify(state.bed); let c=teilCache.get(k);
  if(!c){ if(teilCache.size>80) teilCache.clear(); const model=build(t.type,t.v); c={model,rec:recommend(t.type,t.v,model)}; teilCache.set(k,c); }
  return c;
}
function teilNetz(t){
  const m=teilInfo(t).model, schluessel=t.netzTeil||t.modellTeil||m; let c=netzCache.get(schluessel);
  if(!c){ let mesh, text=null;
    if(t.netzTeil) mesh=t.netzTeil;
    else { const x=t.modellTeil||(m.teile&&m.teile[0])||m, tx=(!t.modellTeil||t.mitText)&&(m.text||m.textPreview);
      mesh=t.vorschau?t.vorschau.mesh:t.kette&&!t.modellTeil?current.mesh:polygonize(x.f,x.bb,vorschauRaster(m,t.v));
      if(tx) text=t.vorschau?t.vorschau.text:t.kette?current.textMesh:polygonize(tx.f,tx.bb,Math.max(0.12,Math.min(0.3,tx.th/30))); }
    const st=meshStats(mesh); c={mesh,text,lage:druckNetz(mesh,m.dir),vol:Math.abs(st.vol),area:st.area}; netzCache.set(schluessel,c); }
  return c;
}
const teilMasse=t=>t.dims||teilInfo(t).model.dims;
const netzName=t=>t.netz.name.replace(/\.stl$/i,"");
const teilTitel=t=>t.titel?t.titel:t.modellTeil&&t.modellTeil.titel?t.modellTeil.titel:t.netz?(t.teilTitel?`${t.teilTitel} für ${netzName(t)}`:netzName(t)):t.deckel?`Deckel für ${teilName(t.type,t.v)}`+(t.mitText&&t.v.text?` „${t.v.text}“`:"")+(t.stueck?", "+t.stueck:""):
  teilName(t.type,t.v)+(t.v.stack?" mit Stapelrand":"")+(t.v.txt&&t.v.text&&(!t.modellTeil||t.mitText)?` „${t.v.text}“`:"")+(t.stueck?", "+t.stueck:"");
const druckMass=t=>{ const {w,d,h}=teilNetz(t).lage; return {t,w,d,h}; };
const zuGross=t=>!!bettenPacken([druckMass(t)],state.bed)[0].gross;
// Prompt 194 (Wortliste): dieselben Worte wie in der Laufenden Prüfung (bettKurz in empfehlung.js)
const grossText=t=>{ const m=druckMass(t), b=state.bed; return bettKurz((m.w<=b.x&&m.d<=b.y)||(m.w<=b.y&&m.d<=b.x),m.h<=b.z); };
const gramm=t=>filamentUse(teilNetz(t).vol,teilNetz(t).area,teilInfo(t).rec);

// Feines Netz für die Datei: {mesh, text}, schon in Druckrichtung gedreht (lage); Raster wie in der Vorschau bestimmen, dann fein rechnen
function lizenzMeta(e){ if(!e||e.lizenz==="eigen") return {}; const L=(LIZENZEN.find(x=>x[0]===e.lizenz)||[0,""])[1]; return {license:L, designer:e.urheber||""}; }
const lizenzKopf=meta=>["FIT THE SPACE",meta.license&&"Lizenz "+meta.license,meta.designer&&"Modell von "+meta.designer].filter(Boolean).join(" | ");
function feinesNetz(t){ const R=feinesRoh(t); return feinesFertig(t,R.mesh&&simplifyMesh(R.mesh,0.01),R.text&&simplifyMesh(R.text,0.005)); }
function feinesRoh(t){
  const m=teilInfo(t).model; let mesh=null, text=null; if(t.netzTeil) return {mesh,text};
  { const x=t.modellTeil||(m.teile&&m.teile[0])||m, bb=x.bb, h=vorschauRaster({...m,bb},t.v), tx=!t.modellTeil||t.mitText?m.text:null;
    const area=meshStats(polygonize(x.f,bb,h)).area, v=(bb[1]-bb[0]+2)*(bb[3]-bb[2]+2)*(bb[5]-bb[4]+2);
    const hE=Math.max(Math.cbrt(v/30e6),Math.min(h, Math.max(0.4, Math.sqrt(2*area/400000)), m.schnitt?Math.max(0.4,m.schnitt/16):1e9, m.minWand?Math.max(0.3,m.minWand*0.45):1e9));
    mesh=snapToSurface(polygonize(x.f,bb,hE),x.f);
    if(tx) text=snapToSurface(polygonize(tx.f,tx.bb,Math.max(0.08,Math.min(0.15,tx.th/50))),tx.f); }
  return {mesh,text}; }
function feinesFertig(t,mesh,text){ const m=teilInfo(t).model; mesh=t.netzTeil||mesh;
  if(!mesh.idx.length) throw Object.assign(new Error("nichts"),{teil:teilTitel(t)});   // Prompt 217: keine leere Datei speichern
  const lage=druckNetz(mesh,m.dir);
  return {mesh:lage.drehen(mesh),text:text&&lage.drehen(text),lage};
}
/* Prompt 242: Das Vereinfachen großer Netze dauert am längsten. Es läuft im Hintergrund (vereinfachen-worker.js), damit die Seite
   bedienbar bleibt; kleine Netze und Browser ohne Worker rechnen wie bisher direkt. */
function vereinfachtFern(mesh,tol){
  if(!mesh||mesh.idx.length<150000) return Promise.resolve(mesh&&simplifyMesh(mesh,tol));
  return new Promise(ok=>{ let w; const direkt=()=>{ if(w) w.terminate(); ok(simplifyMesh(mesh,tol)); };
    try{ w=new Worker("js/export/vereinfachen-worker.js?v=242"); }catch(e){ direkt(); return; }
    w.onmessage=e=>{ w.terminate(); ok(e.data); }; w.onerror=direkt; w.postMessage({mesh,tol}); });
}
async function feinesNetzFern(t){ const R=feinesRoh(t), [mesh,text]=await Promise.all([vereinfachtFern(R.mesh,0.01),vereinfachtFern(R.text,0.005)]); return feinesFertig(t,mesh,text); }
// Was gespeichert wird, steht beim Klick fest – auch wenn man währenddessen weiterbaut
const festhalten=t=>{ const f={...t,info:teilInfo(t),v:clone(t.v),eingabe:t.eingabe&&{...t.eingabe}}; teilNetz(t); return f; };
// Datei aus Objekten [{name,mesh,color,gruppe}]: 3MF behält sie getrennt, STL macht ein Netz daraus
function dateiAus(name,obj,meta){
  const fmt=state.format==="3mf"?"3mf":"stl";
  return {name:name+"."+fmt,fmt,nTri:obj.reduce((s,o)=>s+o.mesh.idx.length/3,0),
    file:fmt==="3mf"?dreiMF(obj,meta):new Blob([stl(obj.map(o=>o.mesh).reduce((a,n)=>netzeVerbinden(a,n)),lizenzKopf(meta))],{type:"model/stl"})};
}
const farbeVon=k=>state.farben[k].toUpperCase();
const pause=()=>new Promise(r=>setTimeout(r,30));
async function teilDatei(t,st){ t=festhalten(t);
  st.textContent=`${teilTitel(t)} wird berechnet …`; await pause();
  const F=await feinesNetzFern(t), name="fit-the-space-"+umlaute([teilTitel(t).replace(/„.*?“/g,""),teilMasse(t).map(x=>Math.round(x)).join("x")].join("-"))+(t.anzahl>1?`-${t.anzahl}x`:"");
  return dateiAus(name,[{name:teilTitel(t),mesh:F.mesh,color:farbeVon("teil")},...(F.text?[{name:"Beschriftung",mesh:F.text,color:farbeVon("text")}]:[])],t.netz?lizenzMeta(t.eingabe):{});
}
// Druckbetten: alle Bauteile, jedes so oft, wie es gebraucht wird: [{teile:[{t,x,y,w,d,rot}], gross}]
const exportBetten=teile=>bettenPacken(teile.flatMap(t=>Array(t.anzahl).fill(druckMass(t))),state.bed);
const stueckzahl=teile=>teile.reduce((s,t)=>s+t.anzahl,0);
// Prompt 242: Eine unterteilte Box besteht oft aus gleichen Stücken. Ist das Vorschau-Netz gleich, reicht eine feine Rechnung für alle.
function gleichesStueck(a,b){ if(!a.modellTeil||!b.modellTeil||a.basis!==b.basis||!a.stueck||!b.stueck||a.mitText||b.mitText) return false;
  const A=teilNetz(a), B=teilNetz(b), p=A.mesh, q=B.mesh; if(p.pos.length!==q.pos.length||p.idx.length!==q.idx.length) return false;
  const x=A.lage.drehen(p).pos, y=B.lage.drehen(q).pos; for(let i=0;i<x.length;i++) if(Math.abs(x[i]-y[i])>1e-3) return false;
  for(let i=0;i<p.idx.length;i++) if(p.idx[i]!==q.idx[i]) return false; return true; }
async function dateienErzeugen(st){
  const teile=exportTeile().map(festhalten); if(!teile.length) throw new Error("leer");
  if(stueckzahl(teile)===1) return [await teilDatei(teile[0],st)];
  const betten=exportBetten(teile), fein=new Map(), out=[], laufend=[];
  for(const [i,t] of teile.entries()){ st.textContent=`Bauteil ${i+1} von ${teile.length} wird berechnet …`; await pause(); const g=teile.slice(0,i).find(x=>gleichesStueck(x,t)); if(g){ fein.set(t.key,fein.get(g.key)); continue; }
    if(laufend.length>2) await laufend.shift(); const F=feinesNetzFern(t); F.catch(()=>{}); laufend.push(F); fein.set(t.key,F); }   // höchstens drei zugleich
  for(const [k,F] of fein) fein.set(k,await F);
  const mitL=teile.find(t=>t.netz&&t.eingabe.lizenz!=="eigen"), meta=mitL?lizenzMeta(mitL.eingabe):{};
  for(const [i,b] of betten.entries()){ st.textContent=betten.length>1?`Druckbett ${i+1} von ${betten.length} wird zusammengestellt …`:"Druckbett wird zusammengestellt …"; await pause();
    const obj=b.teile.flatMap((p,j)=>{ const F=fein.get(p.t.key);
      return [{name:`${j+1} ${teilTitel(p.t)}`,mesh:aufsBett(F.mesh,F.lage,p),color:farbeVon("teil"),gruppe:j},...(F.text?[{name:`${j+1} Beschriftung`,mesh:aufsBett(F.text,F.lage,p),color:farbeVon("text"),gruppe:j}]:[])]; });
    const n=b.teile.length; out.push(dateiAus(`${betten.length>1?i+1+"-":"fit-the-space-"}druckbett-${n}-teil${n>1?"e":""}`,obj,meta)); }
  return out;
}
async function zip(dateien){
  const daten=await Promise.all(dateien.map(async d=>({name:d.name,data:new Uint8Array(await d.file.arrayBuffer())})));
  return new Blob([zipOhneKompression(daten)],{type:"application/zip"});
}
// Prompt 218: Der Hinweis nach dem Speichern lag am Handy zum Teil hinter der unteren Leiste
const statusZeigen=()=>requestAnimationFrame(()=>{ const s=$("status"); if(s.textContent) s.scrollIntoView({block:"nearest",behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth"}); });
const groesse=f=>`${(f.size/1e3).toLocaleString("de-DE",{maximumFractionDigits:0})} kB`;
const zipName=d=>`fit-the-space-${d.length}-druckbetten.zip`;
const nichtsText=e=>`Nicht gespeichert: Von „${e.teil}“ bleibt nichts übrig. Zurück zu „Anpassen“, den Betrag bei „Dicker oder dünner“ verkleinern oder den letzten Bauschritt entfernen.`;
/* Prompt 272: Läuft ein Bauschritt noch im Hintergrund („Bauschritt wird berechnet …“), steht in der Vorschau das Teil ohne ihn.
   Speichern, Teilen und „Weiteres Bauteil bauen“ warten deshalb, sonst käme das alte Teil in die Datei. */
const rechnetNoch=()=>[...NETZE.values(),...NETZ_LAGEN,...NETZ_STAENDE.values()].some(d=>Object.values(d.sdfFelder||{}).includes("rechnet"))
  ||state.kette.eingaben.some(e=>{ const d=e.art==="netz"&&e.rolle==="gegenstand"&&NETZE.get(e.id); return d&&!d.feld&&!d.feldFehler; });
async function rechnungAbwarten(st){ while(rechnetNoch()){ st.textContent="Bauschritt wird berechnet …"; await new Promise(r=>setTimeout(r,100)); if(!rechnetNoch()) update(); } }
let speichertGerade=false;   // Prompt 242: Die Seite bleibt beim Rechnen bedienbar – ein zweites Speichern wartet
async function speichernKlick(btn,t){
  if(speichertGerade) return; speichertGerade=true;
  const st=$("status"); btn.disabled=true;
  try{ await rechnungAbwarten(st); if(t) t=exportTeile().find(x=>x.key===t.key)||t;
    const d=t?[await teilDatei(t,st)]:await dateienErzeugen(st);
    const weiter=t=>st.append(document.createElement("br"),t);   // Prompt 214: wie es nach dem Speichern weitergeht
    if(d.length===1){ saveFile(d[0].name,d[0].file); st.textContent=`Gespeichert: ${d[0].name} (${groesse(d[0].file)})`; weiter("So geht es weiter: Öffne die Datei im Slicer, dem Programm deines 3D-Druckers (z. B. Bambu Studio, PrusaSlicer oder Cura)."); }
    else { const z=await zip(d), name=zipName(d); saveFile(name,z); st.textContent=`Gespeichert: ${name} (${groesse(z)})`; weiter("So geht es weiter: Entpacke die ZIP-Datei und öffne die Dateien nacheinander im Slicer, dem Programm deines 3D-Druckers (z. B. Bambu Studio, PrusaSlicer oder Cura)."); }
    if(t){ exportFertig.add(t.key); renderFormat(); } }
  catch(e){ const n=e&&e.message==="nichts"; if(!n&&!(e&&e.message==="leer")) console.error(e); st.textContent=n?nichtsText(e):e&&e.message==="leer"?"Noch kein Bauteil zum Speichern.":"Speichern ist hier nicht möglich."; }
  finally{ speichertGerade=false; btn.disabled=false; statusZeigen(); }
}
$("dl").addEventListener("click",()=>speichernKlick($("dl")));
$("merken").addEventListener("click",async()=>{ const b=$("merken"); b.disabled=true; try{ await rechnungAbwarten($("status")); bauteilMerken(); } finally{ b.disabled=false; } });
// Teilen: nur wenn das Gerät es überhaupt kann; ob es 3D-Dateien annimmt, zeigt sich erst mit der echten Datei
$("teilen").hidden=!navigator.share; $("teilen").innerHTML=symbol("teilen")+"<span>Teilen</span>";
$("teilen").addEventListener("click",async()=>{
  const st=$("status"), btn=$("teilen"); btn.disabled=true;
  try{ await rechnungAbwarten(st); const d=await dateienErzeugen(st), files=d.map(x=>new File([x.file],x.name,{type:x.fmt==="3mf"?"model/3mf":"model/stl"}));
    let geht=false; try{ geht=!!(navigator.canShare&&navigator.canShare({files})); }catch(e){}
    if(!geht){ if(d.length===1) saveFile(d[0].name,d[0].file); else saveFile(zipName(d),await zip(d));
      st.textContent="Dieser Browser kann 3D-Dateien nicht an andere Apps weitergeben (am Computer meist nicht möglich, am Handy meist schon). Die Datei wurde stattdessen gespeichert."; return; }
    await navigator.share({files,title:d.length===1?d[0].name:"Fit the Space"}); st.textContent=`Weitergegeben: ${d.map(x=>x.name).join(", ")}`; }
  catch(e){ st.textContent=e&&e.message==="nichts"?nichtsText(e):e&&e.name==="AbortError"?"Teilen abgebrochen.":e&&e.message==="leer"?"Noch kein Bauteil zum Teilen.":"Teilen hat nicht geklappt – bitte „Speichern“ nehmen."; }
  finally{ btn.disabled=false; statusZeigen(); }
});

/* Liste: jede Zeile ist ein Knopf, der das Bauteil herunterlädt. Mit der Maus darauf leuchtet es auf dem Druckbett auf. */
function renderFormat(){
  if(state.schritt!=="export") return;
  const teile=exportTeile(), summe=stueckzahl(teile), n=teile.length?exportBetten(teile).length:0;
  $("farben").hidden=state.format!=="3mf"; $("farbeTextFeld").hidden=!teile.some(t=>t.v.txt&&t.v.text);
  for(const b of document.querySelectorAll("#fmt button")) b.setAttribute("aria-pressed",String(b.dataset.fmt===state.format));
  $("dl").textContent=summe<2?"Speichern":n>1?`Alle ${n} Druckbetten speichern`:"Ganzes Druckbett speichern"; $("dl").disabled=!teile.length;
  $("teileTitel").textContent=summe>1?`Deine Bauteile (${summe})`:"Dein Bauteil";
  $("merken").hidden=!merkbar().length;
  const ul=$("dateien"), fokus=ul.contains(document.activeElement)?document.activeElement.dataset.key:null; ul.innerHTML="";
  for(const t of teile){ const li=document.createElement("li"), b=document.createElement("button"), txt=document.createElement("span"), s=document.createElement("strong"), k=document.createElement("small"), i=document.createElement("span"), fertig=exportFertig.has(t.key);
    b.type="button"; b.className="datei"+(fertig?" fertig":""); b.dataset.key=t.key; b.title="Dieses Bauteil herunterladen";
    s.textContent=(t.anzahl>1?`${t.anzahl} × `:"")+teilTitel(t);
    k.textContent=[teilMasse(t).map(x=>mmDE(Math.round(x*10)/10)).join(" × ")+" mm",`${Math.round(gramm(t).g)} g`,t.nrn.length?`Teil ${t.nrn.join(", ")} ${t.ort}`:t.gemerkt?(t.ort?`gemerkt, ${t.ort}`:"gemerkt"):t.neu&&!t.netz?"noch nicht eingeplant":"",
      t.netz&&t.eingabe.lizenz!=="eigen"?LIZENZ_KURZ[t.eingabe.lizenz]+(t.eingabe.urheber?", Modell von "+t.eingabe.urheber:"")+" (steht in der Datei)":""].filter(Boolean).join(" · ");
    txt.className="datei-text"; txt.append(s,k);
    if(zuGross(t)){ const w=document.createElement("small"); w.className="datei-warnung"; w.textContent="! "+grossText(t); txt.appendChild(w); }
    if(fertig){ const f=document.createElement("small"); f.className="datei-ok"; f.textContent="✓ Gespeichert"; txt.appendChild(f); }
    i.className="datei-laden"; i.innerHTML=symbol("laden"); b.append(txt,i);
    b.addEventListener("click",()=>speichernKlick(b,t));
    for(const [e,an] of [["pointerenter",1],["focus",1],["pointerleave",0],["blur",0]]) b.addEventListener(e,()=>bettHervorheben(an&&summe>1?t.key:null));
    li.appendChild(b);
    // Gemerktes Bauteil wieder aus der Liste nehmen (Prompt 89); bei Anzahl > 1 eins weniger
    if(t.gemerkt){ const x=document.createElement("button"); x.type="button"; x.className="datei-weg"; x.textContent="×";
      x.title=t.anzahl>1?`Ein „${teilTitel(t)}“ weniger`:`„${teilTitel(t)}“ aus der Liste nehmen`; x.setAttribute("aria-label",x.title);
      x.addEventListener("click",()=>gemerktEntfernen(t)); li.classList.add("mit-weg"); li.appendChild(x); }
    ul.appendChild(li); }
  if(fokus){ const el=[...ul.querySelectorAll("button")].find(x=>x.dataset.key===fokus); el&&el.focus({preventScroll:true}); }
  // Prompt 198: Ist der Weg gewählt, fehlt aber die STL (z. B. Fuß an ein Modell), das sagen – nicht „Grundkörper wählen“
  const ne=netzEingabe(state.kette), ohneStl=ne&&ne.rolle==="modell"&&!netzDaten(ne);
  if(!teile.length){ const li=document.createElement("li"); li.className="datei"; li.textContent=ohneStl||current&&current.model&&current.model.beispiel?"Noch kein Bauteil – erst in Schritt 2 die STL laden.":"Noch kein Bauteil – erst einen Grundkörper wählen."; ul.appendChild(li); }
}
for(const b of document.querySelectorAll("#fmt button")) b.addEventListener("click",()=>{ state.format=b.dataset.fmt; schedule(); });
for(const [id,k] of [["farbeTeil","teil"],["farbeText","text"]]){ const i=$(id); i.value=state.farben[k];
  i.addEventListener("input",()=>{ state.farben[k]=i.value; schedule(); }); }
// Prompt 214: STL oder 3MF – die Erklärung stand bisher nur unten im Text „Hinweise zu Datei und Befestigung“
{ const [b,p]=infoKnopf("STL oder 3MF","STL: nur die Form, das öffnet jeder Slicer. 3MF: Beschriftung und Bauteile bleiben getrennt und haben eine eigene Farbe, gut für Druck in zwei Farben. Wenn du unsicher bist, nimm STL."); p.style.flexBasis="100%"; $("fmtInfo").replaceWith(b); b.parentElement.insertBefore(p,$("dl")); }
$("teileInfo").replaceWith(...mitInfo($("teileTitel"),"Deine Bauteile","Ein Klick auf ein Bauteil lädt es herunter, schon in der richtigen Lage zum Drucken. Der große Knopf speichert alle zusammen, so wie sie auf dem Druckbett liegen. Was nicht auf ein Bett passt, kommt auf ein weiteres. „Weiteres Bauteil bauen“ legt das Bauteil in die Liste und fängt ein neues an. Die Liste bleibt in diesem Browser gespeichert, auch nach dem Neuladen. „Neu beginnen“ leert sie.","teile"));

/* Vorschau und Kennzahlen im Schritt Export: immer die gefüllten Druckbetten. false = kein Bauteil da (z. B. nur ein Gegenstand) */
function exportAnsicht(){
  const teile=exportTeile(); if(!teile.length){ werteLeeren(); return false; }   // Prompt 198
  const betten=exportBetten(teile), gross=teile.filter(zuGross), n=stueckzahl(teile), b=state.bed, rest=n-stueckzahl(gross), rb=betten.filter(p=>!p.gross).length;
  showBetten(betten.map(p=>p.teile.map(q=>{ const N=teilNetz(q.t), leg=m=>aufsBett(N.lage.drehen(m),N.lage,q); return {key:q.t.key,mesh:leg(N.mesh),text:N.text&&leg(N.text),gross:p.gross}; })),b);
  let g=0,m=0; for(const t of teile){ const u=gramm(t); g+=u.g*t.anzahl; m+=u.m*t.anzahl; }
  $("outDim").textContent=(betten.length>1?`${betten.length} × `:"")+`${mmDE(b.x)} × ${mmDE(b.y)} mm`;
  $("outG").textContent=`≈ ${Math.round(g)} g`; $("outGInfo").textContent=`${m.toLocaleString("de-DE",{maximumFractionDigits:1})} m${n>1?" für alles":""}`; $("outDir").textContent="Liegt schon richtig";
  const r=teile.map(t=>teilInfo(t).rec).sort((x,y)=>y.walls-x.walls||y.infill-x.infill)[0]; $("outRec").textContent=r.text; $("outRecInfo").textContent=teile.length>1?"Für alle zusammen: die stärkste Empfehlung der Bauteile.":r.detail;
  // Prompt 196: Was an der Wand oder im Kasten nicht passt (z. B. Überlappung), steht auch hier
  const planW=["halterung","box"].flatMap(s=>planWarnungen(s)).map(t=>[false,t,"Zurück zu „Anpassen“ und dort an der Wand bzw. im Kasten verschieben oder ändern."]);
  zeigePruefung(null,null,{},[...planW,...teile.filter(t=>!teilNetz(t).mesh.idx.length).map(t=>[false,`${teilTitel(t)}: Davon bleibt nichts übrig`,"Ein Bauschritt nimmt alles Material weg. Zurück zu „Anpassen“ und einen kleineren Betrag wählen oder den Bauschritt entfernen."]),...gross.map(t=>[false,`${teilTitel(t)}: ${grossText(t)}`,"Das Bauteil liegt allein auf einem Druckbett und ragt darüber hinaus. In Schritt 2 kleiner machen oder einen größeren Drucker wählen."]),
    ...(rb?[[true,`${rest} ${rest>1?"Bauteile":"Bauteil"} auf ${rb} Druckbett${rb>1?"en":""}${rest>1?`, mindestens ${BETT_ABSTAND} mm Abstand`:""}`,"",rb>1?`Passt auf ${rb} Druckbetten`:"Passt auf ein Druckbett"]]:[])]);
  return true;
}
