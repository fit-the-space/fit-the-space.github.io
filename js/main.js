/* ---------- Berechnen, Anzeigen, Prüfen ----------
   Aus Fill the Space: Bauteilart und Werte → Modell → Netz → Vorschau. Die Art kommt jetzt aus der Kette.
   Neu: laufende Prüfung (pruefung.js), Überhang in der Vorschau, Rückgängig (verlauf.js). Speichern steht in export.js. */
let current=null, pending=false, ansichtArt=null;
function schedule(){ if(pending) return; pending=true; requestAnimationFrame(()=>{ pending=false; update(); wandansichtKnopf(); }); }
let gespeichert=null, rechnet=false;   // zuletzt gespeicherter Stand dieser Seite; rechnet = update() ist nicht bis zum Speichern gekommen
function standSchreiben(){ gespeichert=JSON.stringify(state); try{localStorage.setItem(STORE,gespeichert);}catch(e){} }
function speichern(){ rechnet=false; if(typeof sicherungLaeuft!=="undefined"&&sicherungLaeuft) return;   // Prompt 181: beim Wiederherstellen nichts überschreiben
  standSchreiben(); if(typeof gemerktSpeichern==="function") gemerktSpeichern(); }
/* Prompt 259: Gespeichert wird erst nach dem Rechnen. Ging die App vorher zu, fehlte die letzte Änderung. Deshalb auch beim Schließen
   und Wechseln der App – nur bei einer Änderung (sonst überschriebe ein altes Fenster ein neueres) und nicht, wenn das Rechnen
   mit einem Fehler abbrach (sonst käme der Fehler bei jedem Öffnen wieder). */
function beimSchliessenSichern(){ if(!rechnet&&JSON.stringify(state)!==gespeichert) speichern(); }
addEventListener("pagehide",beimSchliessenSichern);
document.addEventListener("visibilitychange",()=>{ if(document.visibilityState==="hidden") beimSchliessenSichern(); });
// Rasterweite der Vorschau: fein genug für die dünnste Wand, aber nicht mehr Punkte als nötig
function vorschauRaster(model,v){ const b=model.bb, vol=(b[1]-b[0]+4)*(b[3]-b[2]+4)*(b[5]-b[4]+4), wall=model.minWand||v.t||v.P||3;
  return Math.max(Math.min(0.8,wall*0.6),Math.min(Math.cbrt(vol/260000),wall*0.7)); }
// Kennzahlen im Schritt Export: Maße, Filament, Druckrichtung, Empfehlung
function werteZeigen(model,rec,st){
  $("outRec").textContent=rec.text; $("outRecInfo").textContent=rec.detail;
  $("outDim").textContent=model.dims.map(x=>x.toLocaleString("de-DE",{maximumFractionDigits:0})).join("×");
  const use=filamentUse(st.vol,st.area,rec); $("outG").textContent=`≈ ${Math.round(use.g)} g`;
  $("outGInfo").textContent=`${use.m.toLocaleString("de-DE",{maximumFractionDigits:1})} m ${rec.mat.kurz}`;
  $("outDir").textContent=model.dir;
}
// Prompt 198: Ohne Bauteil keine Zahlen vom vorigen Bauteil stehen lassen
function werteLeeren(){ for(const id of ["outDim","outG","outDir","outRec"]) $(id).textContent="–"; $("outGInfo").textContent=$("outRecInfo").textContent=""; }
/* Modell aus Werten und Bauplan (state.kette). Prompt 265: eigene Funktion, weil auch jedes Teil im Kasten so gerechnet wird (bauInfo) */
function modellAusBauplan(v,ne,nd,vor){
  const model=build(state.type,v,null,null);
  // Etappe 3: Operationen der Kette (Einlegen, Mulde, Unterteilen) auf das Modell anwenden
  const opsInfo=modellOps(model,v,state.kette.glieder,ne,nd,vor);
  // Geladener Gegenstand statt des Platzhalters von Fill the Space (grau in der Vorschau)
  if(nd&&ne.rolle==="gegenstand"&&!model.gegenstueck&&!model.ghost.some(g=>g.k==="netz")){ const [x,y,z]=gegenstandLage(model,nd); model.ghost=[{k:"netz",d:nd,x,y,z,z0:z}]; }
  return {model,opsInfo}; }
// Etappe 3, Teil 2: Fase unter Überhängen (nur am ersten Teil, z. B. der Box, nicht am Deckel daneben)
function faseRechnen(model,teile,h){
  if(!state.kette.glieder.some(x=>x.op==="fase")) return null; let mesh=null;
  const m0=polygonize(teile[0].f,teile[0].bb,h), r=faseAnwenden(teile[0].f,m0,{...model,bb:teile[0].bb},h);
  if(r.stellen){ teile[0]={...teile[0],f:r.f}; const rest=teile.slice(1); model.teile=teile; model.f=rest.length?(x,y,z)=>Math.min(r.f(x,y,z),...rest.map(t=>t.f(x,y,z))):r.f;
    mesh=teile.map(t=>polygonize(t.f,t.bb,h)).reduce((a,m)=>a?netzeVerbinden(a,m):m,null); }
  return {mesh,info:faseInfo(r)}; }
function update(){ rechnet=true;
  const ne=netzEingabe(state.kette), nd=netzDaten(ne), ohneGrund=!grundVon(state.kette), leer=ohneGrund&&!nd;
  $("leer").hidden=!leer; $("tag").hidden=leer;
  // Prompt 176: Beim Weg „Modell ändern“ fehlt kein Grundkörper, sondern die STL
  if(leer) $("leer").textContent=ne&&ne.rolle==="modell"?"Noch kein Modell. Lade die STL bei „Modell“.":"Noch kein Bauteil. Wähle im Schritt Wunsch einen Grundkörper."; document.body.classList.toggle("ohne-grund",ohneGrund);
  if(leer){ current=null; $("legendGhost").hidden=$("warn").hidden=true; werteLeeren(); if(renderer){ clearGroup(); draw(); } zeigePruefung(null,null,{}); renderFormat();
    if(state.schritt==="export"&&GEMERKT.length){ $("leer").hidden=true; exportAnsicht(); }   // nur gemerkte Bauteile (Prompt 89)
    speichern(); verlaufMerken(); return; }
  if(ohneGrund){ netzAnzeigen(ne,nd); return; }
  const v=state.v[state.type];
  // follow: Ein Wert, der noch auf einem anderen Maß steht (Schale = Bauteilhöhe, Hakenstärke = Wandstärke), wandert mit ihm mit,
  // bis man ihn selbst ändert. "@wand" ist das Wandmaß der jeweiligen Halterungsart.
  const T=HALTERUNGEN[state.type]; let moved=false;
  // Befestigung steht durch die Teile an der Wand fest
  const fest=bereichVon(state.type)==="halterung"&&befestigungFest(); if(fest&&v.mount&&v.mount!==fest){ v.mount=fest; moved=true; }
  for(const f of T.fields.flatMap(f=>f.row||[f])){
    const fk=f.follow==="@wand"?T.wall:f.follow;
    // Nur das betroffene Feld aktualisieren, nicht alles, sonst bricht das Ziehen am Regler ab
    if(fk){ const old=v["_"+fk]; if(old!=null&&v[f.k]===old&&v[fk]!==old){ v[f.k]=v[fk]; const el=$(`f-${state.type}-${f.k}`); if(el&&f.c!=="range") el.value=v[f.k]; else moved=true; } v["_"+fk]=v[fk]; }
    if(f.c==="range"&&typeof f.min==="function") v[f.k]=Math.min(f.max(v),Math.max(f.min(v),v[f.k]));
  }
  if(moved||rangeLimits(v)!==shownLimits) renderFields();
  // Anordnung: Ist ein Teil ausgewählt, übernimmt es die Werte
  const P=state.plan[state.page], selId=P.on?P.sel:P.edit, sel=(P.on||P.edit!=null)&&P.items.find(i=>i.id===selId);
  // Bauteil für einen Gegenstand: Maße aus den Gegenständen (Köcher, Kiste „passend“), Halter kennt seinen Gegenstand
  const vorher=[v.L,v.B,v.H,v.T].join(), autoVor=autoStand(v), vor=gegenstandVorbereiten(v); if(autoStand(v)!==autoVor) verlauf.auto=true;   // Prompt 241
  if([v.L,v.B,v.H,v.T].join()!==vorher) renderFields();   // automatische Maße auch in der Eingaben-Karte zeigen
  teilUebernehmen(P,sel,v);   // Prompt 213: bei „Alle gleich“ alle Boxen im Kasten; Prompt 265: nach den automatischen Maßen, damit das Teil dieselben hat
  const {model,opsInfo}=modellAusBauplan(v,ne,nd,vor);
  // Nur Schraubenanzahlen anbieten, die auf die Rückwand passen
  if(model.screw){ const av=model.screw.avail, changed=av.join()!==screwAvail.join();
    screwAvail=av; if(v.holes&&model.screw.n&&v.sn!==model.screw.n){ v.sn=model.screw.n; renderFields(); } else if(changed) renderFields(); }
  const rec=recommend(state.type,v,model);
  // Wandhalter von vorne zeigen, mit einem Stück Wand dahinter (Prompt 60)
  const art=bereichVon(state.type); if(ansichtArt!==art&&!planAn()) planCamera();
  model.wand=art==="halterung"&&(model.mount||{kind:"schrauben"}).kind==="schrauben"&&!state.kette.glieder.some(x=>x.op==="spiegeln");
  const b=model.bb, h=vorschauRaster(model,v);
  // Teile (z. B. Box und Deckel) einzeln rechnen, sonst wird das Raster durch den Platz dazwischen unnötig grob
  const teile=model.teile||[{f:model.f,bb:b}];
  let mesh=teile.map(t=>polygonize(t.f,t.bb,h)).reduce((a,m)=>a?netzeVerbinden(a,m):m,null); const fase=faseRechnen(model,teile,h); if(fase){ if(fase.mesh) mesh=fase.mesh; opsInfo.push(...fase.info); }
  const st=meshStats(mesh);
  const tx=model.text||model.textPreview, textMesh=tx?polygonize(tx.f,tx.bb,Math.max(0.12,Math.min(0.3,tx.th/30))):null;
  werteZeigen(model,rec,st); if(model.beispiel){ for(const id of ["outDim","outG","outRec"]) $(id).textContent="–"; $("outGInfo").textContent=$("outRecInfo").textContent=""; }   // Beispiel-Tasse: keine Werte vortäuschen
  const w=$("warn"); w.hidden=!model.warn.length; w.textContent=model.warn.join(" ");
  current={model,area:st.area,h,mesh,textMesh,st,rec};
  zeigePruefung(model.beispiel?null:model,mesh,v,opsInfo);   // nach current, weil die Überhang-Prüfung die Rasterweite braucht
  renderFormat();
  if(state.schritt==="export"&&exportAnsicht()){ speichern(); verlaufMerken(); return; }   // im Export immer das Druckbett
  if(planAn()){ if(!model.plan&&!planCache.has(planKey(state.type,v))) planCache.set(planKey(state.type,v),{bb:model.bb,mesh,mount:model.mount,textMesh}); drawPlan(); }
  else show(model,mesh,textMesh,model.ueberhang&&model.ueberhang.stellen.length?model.ueberhang.tri:null);
  if(!planAn()) schnittZeigen(model.schnitte);   // Prompt 221
  planLabels(); stueckzahlZeigen(); if(typeof ketteTitelNachfuehren==="function") ketteTitelNachfuehren();   // Prompt 184
  speichern(); verlaufMerken();
}

/* Fit the Space: Kette ohne Grundkörper, nur ein geladenes Netz. Wird es verändert, ist das aufbereitete Netz das Bauteil
   (grün, prüfbar, speicherbar); als Gegenstand wird es nur grau gezeigt, bis ein Grundkörper dazukommt. */
/* Prompt 169: Liste neu zeichnen, sobald nicht mehr gezogen wird (Zeiger losgelassen, Regler verlassen) */
let zeigerUnten=false, ketteWartet=false;
document.addEventListener("pointerdown",()=>{ zeigerUnten=true; },true);
// Prompt 258: ältere iPhones beachten touch-action (style.css) nicht überall – Zoomen der Seite mit zwei Fingern auch hier abstellen
if(matchMedia("(pointer:coarse)").matches) for(const ev of ["gesturestart","gesturechange"]) document.addEventListener(ev,e=>e.preventDefault(),{passive:false});
function ketteWartendZeichnen(){ if(!ketteWartet||zeigerUnten) return; const a=document.activeElement; if(a&&a.type==="range"&&a.closest(".panel")&&a.matches(":active")) return; ketteWartet=false; renderKette(); }
for(const ev of ["pointerup","pointercancel"]) document.addEventListener(ev,()=>{ zeigerUnten=false; setTimeout(ketteWartendZeichnen,0); },true);
document.addEventListener("change",e=>{ if(e.target&&e.target.type==="range") setTimeout(ketteWartendZeichnen,0); },true);
function ketteNachZiehen(){ ketteWartet=true; if(!zeigerUnten&&!(document.activeElement&&document.activeElement.type==="range")) ketteWartendZeichnen(); }

function netzAnzeigen(ne,nd){
  const bauteil=ne.rolle==="modell", streckVorher=current&&current.streckInfo;   /* vor netzErgebnis merken, das current.streckInfo selbst setzt */
  // Etappe 3: Strecken, Stapelrand, Deckel direkt am Netz (Ergebnis zwischengespeichert, solange sich nichts ändert)
  const schluessel=JSON.stringify([state.kette.glieder.map(x=>[x.op||x.b,x.p]),state.bed]);
  if(!bauteil) nd.erg=null; else if(!nd.erg||nd.ergKey!==schluessel){ if(nd.erg&&nd.erg.d&&nd.erg.d.geo) nd.erg.d.geo.dispose(); nd.erg=netzErgebnis(nd,state.kette.glieder); nd.ergKey=schluessel; nd.ergStats=meshStats(nd.erg.alle); }
  const erg=nd.erg||{mesh:nd.netz,alle:nd.netz,teile:[],bb:nd.bb,dims:nd.dims,info:[]};
  // Versetzen am Netz: die am geladenen Netz gemessene dünnste Wand wird um 2 × Betrag dicker bzw. dünner (Prompt 31)
  const vs=bauteil?state.kette.glieder.filter(x=>x.op==="versetzen").reduce((s,x)=>s+(opWerte(x).betrag||0),0):0;
  const netzWand=nd.wand&&vs?{...nd.wand,mm:nd.wand.mm+2*vs,grenze:nd.wand.grenze+2*vs,versetzt:vs}:nd.wand;
  const model={bb:erg.bb, dims:erg.dims, printDims:erg.dims, dir:"Boden unten", ghost:[], warn:[], alerts:[], istNetz:true, netzWand, restWand:erg.info.restWand};
  bedAlert(model,model.alerts);
  if(!nd.stats) nd.stats=meshStats(nd.netz);
  if(nd.ergStats&&nd.erg) nd.stats=nd.ergStats;
  const rec={mat:MATERIALIEN[0],walls:3,infill:0.15,text:"PLA · 3 Wände, 15 % Füllung",detail:"Standardwert für eine aufbereitete STL; Festigkeit und Belastung werden nicht geprüft."};
  werteZeigen(model,rec,{vol:Math.abs(nd.stats.vol),area:nd.stats.area});
  $("warn").hidden=true;
  const streckNeu=nd.erg&&nd.erg.streck;
  current={model, area:nd.stats.area, h:nd.feld?nd.feld.h:0.5, netz:nd, netzErg:nd.erg, streckInfo:streckNeu, mesh:erg.alle, textMesh:null, st:nd.stats, rec};
  /* Prompt 164: Nach dem Wechsel der Richtung beim Strecken stimmen Regler und Zeile im Bauplan erst nach dem Rechnen */
  /* Prompt 169: Nur ein neuer Wert (Ziehen am Regler oder an der Fläche) zeichnet die Liste erst nach dem Loslassen neu –
     sonst ersetzt renderKette den Regler, den man gerade zieht, und der Zug bricht nach dem ersten Schritt ab. */
  if(streckNeu&&(!streckVorher||streckVorher.achse!==streckNeu.achse)) renderKette();
  else if(streckNeu&&(streckVorher.alt!==streckNeu.alt||streckVorher.neu!==streckNeu.neu)) ketteNachZiehen();
  zeigePruefung(bauteil?model:null, bauteil?erg.alle:null, {}, erg.info);
  renderFormat();
  if(state.schritt==="export"&&exportAnsicht()){ speichern(); verlaufMerken(); return; }
  // Schnittebene zeigen, solange das Glied „Strecken“ aufgeklappt ist
  const gew=state.kette.glieder.find(x=>x.id===state.kette.wahl), offen=gew&&state.schritt==="anpassen";
  const ebene=offen&&gew.op==="strecken"?erg.ebene:offen&&gew.op==="grundformen"?nd.erg&&nd.erg.grundEbene:null;   // Grundformen: erkannte Schnittebene zeigen
  const anzeige=nd.erg?(nd.erg.d||(nd.erg.d={netz:erg.alle,bb:erg.bb})):nd;
  showNetz(anzeige,bauteil,bauteil&&model.ueberhang&&model.ueberhang.stellen.length?model.ueberhang.tri:null,ebene);
  if(offen&&gew.op==="aussparung") aussparungZeigen(gew);
  if(bauteil) schnittZeigen(erg.info.schnitte);   // Prompt 221
  speichern(); verlaufMerken();
}

planCamera(); initGL(); renderAll(); verlaufMerken(true);
// Web-App: Offline-Speicher nur auf der veröffentlichten Seite über https
if("serviceWorker" in navigator&&location.protocol==="https:") navigator.serviceWorker.register("sw.js").catch(()=>{});
