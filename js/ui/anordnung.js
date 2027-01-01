/* ---------- Anordnung: Teile an der Wand oder im Kasten ----------
   Jede Seite hat einen eigenen Platz: Halterungen hängen an einer Wand (von vorne gesehen: a = von links, b = von unten),
   Boxen stehen in einem Kasten, z. B. Schublade, Kiste oder Regalfach (von oben gesehen: a = von links, b = von vorne).
   Jedes Teil merkt sich Art und Maße. Ist ein Teil ausgewählt, gelten Änderungen in der Kette für dieses Teil.
   Im Kasten lassen sich Boxen stapeln (stack): Sie stehen dann auf den Boxen darunter, so = Reihenfolge des Stapelns.
   Die Wand richtet sich nach der Befestigung des ersten Teils (ohne Teile: nach dem Teil in der Kette):
   Schrauben = normale Wand, frei platzierbar; SKÅDIS = Lochplatte, die Haken rasten in die Schlitze ein; Türhaken = Schranktür,
   die Teile hängen oben an der Türkante. Teile mit anderer Befestigung passen dann nicht dazu. */
const PLAN_ART={
  halterung:{kind:"wand", b:"von unten", gap:20, raster:100,
    hint:"Teile mit der Maus oder dem Finger verschieben, sie rasten an den Kanten der anderen Teile ein. Ein angetipptes Teil ist ausgewählt: Änderungen im Bauplan gelten dann nur für dieses Teil. Für eine weitere Halterung wieder „Teil hinzufügen“ oder „Duplizieren“ drücken und das neue Teil anpassen. Auf eine freie Stelle tippen hebt die Auswahl auf. Mit „Alle Teile entfernen“ lässt sich eine andere Wandart beginnen."},
  box:{kind:"kasten", name:"Kasten", knopf:"Im Kasten", kurz:"Kasten", ort:"im Kasten", rand:"des Kastens", dazu:"In den Kasten legen", size:[["L","Länge"],["B","Breite"],["H","Höhe"]], b:"von vorne", gap:0, raster:50,
    hint:"Trag die Innenmaße deines Kastens ein, z. B. einer Schublade, Kiste oder eines Regalfachs. „Teil hinzufügen“ stellt die Box aus dem Bauplan hinein, die Ansicht zeigt sie von oben, vorne ist unten. Boxen mit der Maus oder dem Finger verschieben, sie rasten an den Kanten der anderen Boxen ein. „Drehen“ dreht die ausgewählte Box um 90°. „Stapeln“ stellt die ausgewählte Box auf eine andere, am liebsten auf eine gleich große. Das geht nur mit Boxen, die den Zusatz „Stapelrand“ haben, und nur mit Boxen der gleichen Art (mit oder ohne Deckel) und gleicher Länge und Breite, genau übereinander; die Höhe darf verschieden sein. Am einfachsten: Box auswählen, „Duplizieren“, dann „Stapeln“. In der Ansicht von oben ist jede gestapelte Box etwas kleiner gezeichnet und mit ▲ markiert: Wer die oberste Box zieht, nimmt sie vom Stapel; wer die untere Box am Rand greift, verschiebt den ganzen Stapel. Stapelboxen greifen mit ihrem Fuß in die Box darunter, wenn beide gleich groß sind. Ein angetipptes Teil ist ausgewählt: Mit „Alle gleich“ gilt eine Änderung für alle Boxen, mit „Unterschiedlich“ nur für die ausgewählte. Auf eine freie Stelle tippen hebt die Auswahl auf."}
};
// Wandarten nach Befestigung
const WAND_ART={
  wand:{name:"Wand", knopf:"An der Wand", kurz:"Wand", dazu:"An die Wand hängen", ort:"an der Wand", rand:"der Wand", akk:"die Wand", mount:"Schrauben", size:[["W","Breite"],["H","Höhe"]],
    hint:"Halterungen mit Schrauben lassen sich frei an der Wand platzieren. Trag ein, wie groß die freie Wandfläche ist."},
  skadis:{name:"SKÅDIS-Platte", knopf:"An der SKÅDIS-Platte", kurz:"SKÅDIS", dazu:"An die SKÅDIS-Platte hängen", ort:"an der SKÅDIS-Platte", rand:"der SKÅDIS-Platte", akk:"die SKÅDIS-Platte", mount:"SKÅDIS", size:[["W","Plattenbreite"],["H","Plattenhöhe"]],
    hint:"An der SKÅDIS-Platte von IKEA sitzen die Haken immer genau in einem Schlitz: Beim Ziehen springt das Teil von Schlitz zu Schlitz. Es passen nur Halterungen mit SKÅDIS-Haken. Trag die Größe deiner Platte ein, z. B. 560 × 560 mm."},
  tuer:{name:"Schranktür", knopf:"An der Tür", kurz:"Tür", dazu:"An die Tür hängen", ort:"an der Tür", rand:"der Tür", akk:"die Schranktür", mount:"Türhaken", size:[["W","Türbreite"],["H","Türhöhe"]],
    hint:"An der Schranktür hängen die Halterungen mit ihrem Haken oben an der Türkante. Sie lassen sich deshalb nur nach links und rechts verschieben. Es passen nur Halterungen mit Türhaken."}
};
const MOUNT_NAME={schrauben:"Schrauben",skadis:"SKÅDIS",tuer:"Türhaken"};
const mountOf=v=>({skadis:"skadis",tuer:"tuer"})[v&&v.mount]||"wand";
function wandArt(){ const P=state.plan.halterung; return mountOf(P.items.length?P.items[0].v:state.v[state.page==="halterung"?state.type:state.last.halterung]); }
// Befestigung, die durch die Teile an der Wand feststeht ("" = frei wählbar)
const befestigungFest=()=>{ const P=state.plan.halterung; return P.items.length?(P.items[0].v.mount||"schrauben"):""; };
const planCache=new Map();
const plan=()=>state.plan[state.page];
// Anordnung gerade zu sehen? Im Schritt Export nie (Prompt 50: dort gibt es die Teileliste); beim Zurückgehen ist sie wieder da
const planAn=()=>plan().on&&state.schritt!=="export";
const planArt=()=>state.page==="halterung"?{...PLAN_ART.halterung,...WAND_ART[wandArt()],art:wandArt()}:PLAN_ART.box;
const planSize=()=>state.page==="halterung"?state.plan.halterung.dims[wandArt()]:plan();
const planDims=()=>{ const S=planSize(); return planArt().kind==="wand"?[S.W,S.H]:[S.L,S.B]; };
const planKey=(type,v)=>type+JSON.stringify(v);
// Fit the Space: Name aus dem Katalog (Box, Schale, Köcher …), nicht der interne Name der Bauteilart
const nameOf=(t,v)=>v&&v._grund&&KATALOG.bausteine[v._grund]?KATALOG.bausteine[v._grund].name:HALTERUNGEN[t].name.replace(/­/g,"");
const clone=o=>JSON.parse(JSON.stringify(o));
const mm=x=>x.toLocaleString("de-DE",{maximumFractionDigits:0});

// Netz und Umriss eines Teils; für gleiche Maße nur einmal berechnet (Boxen mit geschlossenem Deckel)
function planEntry(type,v){
  const k=planKey(type,v); let e=planCache.get(k);
  if(!e){ const m=build(type,v), g=m.plan||{f:m.f,bb:m.bb}, b=g.bb, vol=(b[1]-b[0]+4)*(b[3]-b[2]+4)*(b[5]-b[4]+4);
    e={bb:b, box:m.box, mount:m.mount, mesh:polygonize(g.f,b,Math.max(1,Math.min(Math.cbrt(vol/120000),(v.t||v.P||3)*0.8))),
      textMesh:(()=>{ const tx=m.textPlan||m.text||m.textPreview; return tx?polygonize(tx.f,tx.bb,Math.max(0.15,Math.min(0.4,tx.th/20))):null; })()}; planCache.set(k,e); }
  return e;
}
/* Prompt 264: Eine Box steht im Kasten so da, wie sie wirklich gebaut wird: mehrere Boxen einzeln nebeneinander, mit Mulden, Fächern
   und Gegenständen. Vorher war es immer ein leerer Block aus Länge, Breite und Höhe. Prompt 265: Das gilt für jedes Teil im Kasten.
   Liefert {stuecke:[{mesh,geo,x,y,b,h}], inhalt:[{geo,x,y,z}]} in mm ab der Ecke des Teils, sonst null (nur Maße, kein Inhalt). */
const planBilder=new Map(); let planBilderDa=new Set();
function planBild(m,v,fertig){ if(!m||!renderer) return null; planBilderDa.add(m); if(planBilder.has(m)) return planBilder.get(m); let bild=null;
  const netze=(G,x,y)=>(G||[]).filter(g=>g.k==="netz").map(g=>{ if(!g.d.geo) g.d.geo=meshGeo(g.d.netz); return {geo:g.d.geo,x:g.x+x,y:g.y+y,z:g.z,zu:g.zu}; });
  if(m.planStuecke){ const da=new Map();   // gleiche Boxen (z. B. alle leeren) nur einmal rechnen
    bild={stuecke:m.planStuecke.map(q=>{ let g=da.get(q.gleich); if(!g){ const b=q.bb, vol=(b[1]-b[0]+4)*(b[3]-b[2]+4)*(b[5]-b[4]+4), mesh=polygonize(q.f,b,Math.max(1,Math.min(Math.cbrt(vol/120000),(v.t||3)*0.8))); g={mesh,geo:meshGeo(mesh)}; if(q.gleich) da.set(q.gleich,g); }
      return {...g,x:q.x,y:q.y,b:q.b??m.unterteilt.lx,h:q.h??m.unterteilt.ly}; }), inhalt:m.planStuecke.flatMap(q=>netze(q.ghost,q.x,q.y))}; }
  else if(m.box&&(m.teile||[]).length<2&&(m.ghost||[]).some(g=>g.k==="netz")){ const x=m.teile?m.teile[0]:m, mesh=fertig||polygonize(x.f,x.bb,vorschauRaster(m,v)); bild={stuecke:[{mesh,geo:meshGeo(mesh),x:0,y:0}],inhalt:netze(m.ghost,0,0)}; }
  planBilder.set(m,bild); return bild; }
// Bild des Bauplans bzw. eines Teils im Kasten
const bildJetzt=()=>bereichVon(state.type)==="box"&&current&&!current.netz?planBild(current.model,state.v[state.type],current.mesh):null;
function bildVon(it){ if(bereichVon(it.type)!=="box") return null; if(wieBauplan(it)) return bildJetzt(); const c=bauInfo(it); return c?planBild(c.model,it.v):null; }
// Bilder, die kein Teil mehr braucht, wegwerfen (nach dem Zeichnen)
function planBilderAufraeumen(){ for(const [m,b] of planBilder) if(!planBilderDa.has(m)){ if(b) for(const g of new Set(b.stuecke.map(s=>s.geo))) g.dispose(); planBilder.delete(m); } planBilderDa=new Set(); }
// Umriss eines Teils in der Ansicht (Rechteck a, b, w, h in mm)
function planRect(it){
  const e=planEntry(it.type,it.v), b=e.bb, wand=planArt().kind==="wand";
  let w=b[1]-b[0], h=wand?b[5]-b[4]:b[3]-b[2]; if(!wand&&it.rot) [w,h]=[h,w];
  return {it,e,a:it.a,b:it.b,w,h};
}
const hit=(r,s)=>r.a<s.a+s.w-0.01&&s.a<r.a+r.w-0.01&&r.b<s.b+s.h-0.01&&s.b<r.b+r.h-0.01;
// Freie Stelle: Wand von oben links, Kasten von vorne links, jeweils neben oder unter/hinter den vorhandenen Teilen
function freeSpot(w,h,rects){
  const [CW,CH]=planDims(), g=planArt().gap, wand=planArt().kind==="wand";
  const as=[g,...rects.map(r=>r.a+r.w+g)].sort((x,y)=>x-y), bs=(wand?[CH-h-g,...rects.map(r=>r.b-h-g)]:[g,...rects.map(r=>r.b+r.h+g)]).sort((x,y)=>wand?y-x:x-y);
  for(const b of bs) for(const a of as){ const r={a,b,w,h}; if(a>=0&&b>=0&&a+w<=CW+0.01&&b+h<=CH+0.01&&!rects.some(s=>hit(r,s))) return {a,b}; }
  return {a:Math.max(0,Math.min(g,CW-w)), b:wand?Math.max(0,CH-h-g):g};
}
/* Stapel im Kasten: Höhe z jeder Box und auf welchen Boxen sie steht (rest). Erst alle Boxen am Boden, dann die gestapelten
   in der Reihenfolge, in der sie gestapelt wurden. Gestapelt werden stapelbare Boxen der gleichen Art mit gleicher Länge und
   Breite, genau übereinander; die Höhe darf verschieden sein. Der Fuß der oberen Box greift in den Rand der unteren, dafür
   darf die untere Box keine dickere Wand und keine engeren Ecken haben als der Fuß (fussPasst). */
const hoehe=r=>r.e.bb[5]-r.e.bb[4];
const gleich=(r,o)=>r.it.type===o.it.type&&Math.abs(r.w-o.w)<0.5&&Math.abs(r.h-o.h)<0.5;
// Fuß (Umriss der oberen Box, um Wand + Spiel nach innen versetzt) muss ganz in der Öffnung der unteren Box liegen:
// an den geraden Seiten und an den abgerundeten Ecken (Ecke in kleinen Schritten nachgeprüft)
const fussPasst=(r,o)=>{ const u=r.e.box, d=o.e.box; if(!u||!d||u.t==null||d.t==null) return true;
  const hx=r.w/2, hy=r.h/2, a=u.t+BOX_SPIEL, rf=Math.max(0,u.r-a), b=d.t, rc=Math.max(0,d.r-b);
  if(a<b-0.01) return false;
  const cx=hx-a-rf, cy=hy-a-rf;
  for(let i=0;i<=12;i++){ const w=i/12*Math.PI/2; if(rr2(cx+rf*Math.cos(w),cy+rf*Math.sin(w),0,0,hx-b,hy-b,rc)>0.01) return false; }
  return true; };
const greift=(r,o)=>stapelbar(r)&&stapelbar(o)&&gleich(r,o)&&fussPasst(r,o)&&Math.abs(r.a-o.a)<0.5&&Math.abs(r.b-o.b)<0.5;
// Stapelbar: Box mit Stapelfuß (Stapelbox, Sortierkasten und Deckelbox mit „Stapelbar“). Nur solche Boxen kommen auf andere,
// und nur auf solche wird gestapelt. Eine nicht stapelbare Box mit stack steht am Boden.
const stapelbar=r=>!!(r.e.box&&r.e.box.stack);
let planMsg="", planZieht=false;   // planZieht: Solange man ein Teil zieht, bleiben die Hinweise über der Ansicht stehen, sonst rutscht sie unter dem Finger weg (Prompt 214)
function planLayout(rects){
  const L=new Map(), kasten=planArt().kind!=="wand", done=[];
  for(const r of rects) if(!kasten||!r.it.stack||!stapelbar(r)){ L.set(r.it.id,{z:0,rest:[]}); done.push(r); }
  for(const r of rects.filter(r=>kasten&&r.it.stack&&stapelbar(r)).sort((x,y)=>(x.it.so||0)-(y.it.so||0))){ let z=0, rest=[];
    for(const o of done) if(hit(r,o)){ const top=L.get(o.it.id).z+hoehe(o)-(greift(r,o)?BOX_FUSS:0);
      if(top>z+0.01){ z=top; rest=[o.it.id]; } else if(Math.abs(top-z)<=0.01) rest.push(o.it.id); }
    L.set(r.it.id,{z,rest}); done.push(r); }
  return L;
}
// Stockwerk im Stapel (0 = am Boden) und wie weit die Box in der Ansicht von oben eingerückt gezeichnet wird,
// damit man die Box darunter am Rand noch greifen kann
function stock(id,L){ const l=L.get(id); return l&&l.rest.length ? 1+Math.max(...l.rest.map(x=>stock(x,L))) : 0; }
const einzug=(r,L)=>Math.min(r.w,r.h)*0.08*stock(r.it.id,L);
// Alle Boxen, die (auch über andere) auf der Box id stehen
function aufgestapelt(id,L){ const out=new Set([id]); let more=true;
  while(more){ more=false; for(const [k,l] of L) if(!out.has(k)&&l.rest.some(x=>out.has(x))){ out.add(k); more=true; } }
  out.delete(id); return out; }
/* SKÅDIS: Schlitze 5 × 15 mm in Spalten 40 mm auseinander, jede zweite Reihe um 20 mm versetzt, Reihen 20 mm übereinander.
   x = Mitte des Schlitzes von links, z = Unterkante von unten */
function skadisSlots(W,H){ const out=[];
  for(let k=0;15+20*k+15<=H-15;k++) for(let x=20+(k%2?20:0);x<=W-20;x+=SKADIS.pitch) out.push({x,z:15+20*k}); return out; }
// Mögliche Lagen eines SKÅDIS-Teils: der erste Haken sitzt auf dem Boden eines Schlitzes (Haken von vorne gesehen gespiegelt)
function skadisLagen(r){ const m=r.e.mount, [W,H]=planDims(); if(!m||!m.hx||!m.hx.length) return [];
  const ox=r.e.bb[1]-m.hx[0], oz=m.zt-5-r.e.bb[4];
  return skadisSlots(W,H).map(q=>({a:q.x-ox,b:q.z-oz})).filter(p=>p.a>=-0.01&&p.b>=-0.01&&p.a+r.w<=W+0.01&&p.b+r.h<=H+0.01); }
// Tür: Unterseite der Brücke liegt auf der Türoberkante
const tuerB=r=>planDims()[1]-((r.e.mount&&r.e.mount.doorTop!=null?r.e.mount.doorTop:r.e.bb[5])-r.e.bb[4]);
// Lage eines Teils an Lochplatte oder Tür erzwingen (Wand und Kasten: frei)
function fitPos(r){ const A=planArt(); if(A.kind!=="wand"||mountOf(r.it.v)!==A.art) return;
  if(A.art==="tuer"){ const W=planDims()[0]; r.it.b=r.b=tuerB(r); r.it.a=r.a=Math.max(0,Math.min(r.a,W-r.w)); }
  if(A.art==="skadis"){ let best=null, bd=1e18; for(const p of skadisLagen(r)){ const d=(p.a-r.a)**2+(p.b-r.b)**2; if(d<bd){ bd=d; best=p; } }
    if(best){ r.it.a=r.a=best.a; r.it.b=r.b=best.b; } } }
// Freier Platz für ein neues Teil, passend zur Wandart
function placeFree(r,rects){ const A=planArt(), g=A.gap, W=planDims()[0], frei=p=>!rects.some(s=>hit({...p,w:r.w,h:r.h},s));
  if(A.kind==="wand"&&A.art==="skadis"){ const L=skadisLagen(r).sort((x,y)=>y.b-x.b||x.a-y.a); return L.find(frei)||L[0]||{a:0,b:0}; }
  if(A.kind==="wand"&&A.art==="tuer"){ const b=tuerB(r), as=[g,...rects.map(o=>o.a+o.w+g)].sort((x,y)=>x-y);
    return {a:as.find(a=>a+r.w<=W+0.01&&frei({a,b}))??Math.max(0,Math.min(g,W-r.w)), b}; }
  return freeSpot(r.w,r.h,rects); }
function clampItem(it){ const r=planRect(it), [CW,CH]=planDims(); it.a=Math.max(0,Math.min(it.a,CW-r.w)); it.b=Math.max(0,Math.min(it.b,CH-r.h)); }
function savePlan(){ if(typeof sicherungLaeuft!=="undefined"&&sicherungLaeuft) return; standSchreiben(); verlaufMerken(); }   // Prompt 196: auch Drehen, Stapeln, Ziehen lassen sich zurücknehmen

/* Prompt 213: Schalter „Boxen im Kasten: Alle gleich | Unterschiedlich“ (ab zwei Boxen, wenn eine ausgewählt ist).
   Alle gleich: Eine Änderung gilt für alle Boxen. Unterschiedlich: nur für die ausgewählte. Anfangs „Alle gleich“; sobald eine
   Box anders ist, steht plan.box.gleich auf false und bleibt so, bis man umschaltet (oder weniger als zwei Boxen da sind).
   Nur im Schritt Anpassen: Ein neuer Wunsch oder Grundkörper und Rückgängig überschreiben nie alle Boxen. */
let boxenSchritt=null, boxenRuhe=false, boxenOrdnen=false, boxenMsg="";
const boxenAlleSame=()=>{ const I=state.plan.box.items; return I.every(i=>teilGleichKey(i)===teilGleichKey(I[0])); };
const boxenGleich=()=>state.plan.box.items.length>=2&&state.plan.box.gleich!==false&&boxenAlleSame();
const boxGewaehlt=()=>{ const P=state.plan.box, id=P.on?P.sel:P.edit; return state.page==="box"&&id!=null?P.items.find(i=>i.id===id)||null:null; };
// Aus main.js bei jedem Neuberechnen: Werte aus dem Bauplan in das ausgewählte Teil – bei „Alle gleich“ in alle Boxen
/* Prompt 265: Mit den Werten geht auch der Bauplan (Boxen, Mulden, Gegenstände) in das Teil. Ist in der Einzelteil-Ansicht nichts
   ausgewählt und ändert sich nur der Inhalt, bekommen ihn die Teile, die bis eben genau dem Bauplan glichen (z. B. erst in den
   Kasten gelegt, dann gefüllt). Beim Wiederherstellen bleibt alles, wie es gespeichert ist. */
let bauplanZuletzt=null;
function teilUebernehmen(P,sel,v){ if(typeof sicherungLaeuft!=="undefined"&&sicherungLaeuft) return;
  const B=state.plan.box, bau=bauVon(state.kette), tk=teilKey(state.type,v), bk=bauKey(bau), vorher=bauplanZuletzt; bauplanZuletzt={tk,bk};
  for(const i of P.items) if(!i.bau&&i.type===state.type&&teilKey(i.type,i.v)===tk) i.bau=clone(bau);
  if(!sel&&!P.on&&!boxenRuhe&&boxenSchritt==="anpassen"&&state.schritt==="anpassen"&&vorher&&vorher.tk===tk&&vorher.bk!==bk)
    for(const i of P.items) if(i.type===state.type&&teilKey(i.type,i.v)===tk&&bauKey(i.bau)===vorher.bk) i.bau=clone(bau);
  // Ein Deckel macht aus der Box eine andere Bauteilart – das ausgewählte Teil bekommt ihn trotzdem (gleicher Grundkörper)
  if(sel&&(sel.type===state.type||v._grund&&sel.v._grund===v._grund&&bereichVon(sel.type)===state.page)){
    if(P===B&&!boxenRuhe&&boxenSchritt==="anpassen"&&state.schritt==="anpassen"&&boxenGleich()){
      if(sel.v.L!==v.L||sel.v.B!==v.B) boxenOrdnen=true;
      for(const i of P.items){ i.type=state.type; i.v=clone(v); i.bau=clone(bau); } }
    else { sel.type=state.type; sel.v=clone(v); sel.bau=bau; } }
  if(B.items.length<2) delete B.gleich; else if(!boxenAlleSame()) B.gleich=false;
  boxenSchritt=state.schritt; boxenRuhe=false; }
// Größer gewordene Boxen rücken auseinander: Wer überlappt oder über den Rand ragt, kommt auf den nächsten freien Platz (Stapel gehen mit)
function boxenAuseinander(){ boxenOrdnen=false; const P=state.plan.box, rects=P.items.map(planRect), L=planLayout(rects), [CW,CH]=planDims(), fest=[];
  for(const r of rects){ if(r.it.stack&&L.get(r.it.id).rest.length) continue;
    if(r.a+r.w>CW+0.01||r.b+r.h>CH+0.01||fest.some(o=>hit(r,o))){ const s=placeFree(r,fest), neu={...r,a:s.a,b:s.b};
      if(!fest.some(o=>hit(neu,o))){ const oben=new Set(P.items.filter(i=>i.stack&&Math.abs(i.a-r.a)<0.5&&Math.abs(i.b-r.b)<0.5).map(i=>i.id)), da=s.a-r.a, db=s.b-r.b;   // nur der Stapel genau darüber
        for(const i of P.items) if(i===r.it||oben.has(i.id)){ i.a+=da; i.b+=db; }
        r.a=s.a; r.b=s.b; } }
    fest.push(r); } }
function boxenWaehlen(art){ const P=state.plan.box, it=boxGewaehlt(); if(!it||(art==="gleich")===boxenGleich()) return;
  verlaufMerken(true); boxenMsg="";
  if(art==="gleich"){ if(!boxenAlleSame()){ for(const i of P.items) if(i!==it){ i.type=it.type; i.v=clone(it.v); i.bau=clone(it.bau||bauVon(state.kette)); } boxenOrdnen=true;
      boxenMsg=`Alle ${P.items.length} Boxen sind jetzt wie Teil ${P.items.indexOf(it)+1}. „Rückgängig“ holt die anderen Maße zurück.`; }
    P.gleich=true; }
  else P.gleich=false;
  renderAll(); boxenMsg=""; verlaufMerken(); }
function boxenSchalter(){ const n=state.plan.box.items.length, it=boxGewaehlt(); if(!it||n<2) return null;
  const w=segment(boxenGlied(state.kette)?"Gruppen im Kasten":"Boxen im Kasten",[["gleich","Alle gleich"],["versch","Unterschiedlich"]],boxenGleich()?"gleich":"versch",boxenWaehlen,
    boxenGlied(state.kette)?"Die Boxen mit derselben Nummer im Kasten sind eine Gruppe. Alle gleich: Eine Änderung gilt für alle Gruppen. Unterschiedlich: Sie gilt nur für die Gruppe, die du im Kasten antippst. Wechselst du zurück zu „Alle gleich“, werden alle wie die ausgewählte.":
    "Alle gleich: Eine Änderung gilt für alle Boxen im Kasten. Unterschiedlich: Sie gilt nur für die ausgewählte Box, so bekommt jede ihre eigene Höhe oder Beschriftung. Wechselst du zurück zu „Alle gleich“, werden alle wie die ausgewählte Box.");
  w.dataset.anker="boxen"; w.classList.add("boxen-schalter");
  if(boxenMsg){ const p=document.createElement("p"); p.className="selnote"; p.setAttribute("role","status"); p.textContent=boxenMsg; w.appendChild(p); }
  return w; }

/* ---------- Bedienung ---------- */
/* Prompt 269: Die Knöpfe für das ausgewählte Teil schweben in der Zeichnung direkt darüber oder darunter (vorher sieben große Knöpfe
   unter dem Kasten, am Handy vier Zeilen). Beim Ziehen sind sie weg. Würden sie aus der Zeichnung ragen oder die Nummer eines anderen
   Teils verdecken – die tippt man an –, stehen sie unter der Zeichnung. */
for(const [id,bild] of [["planEdit","bearbeiten"],["planDup","duplizieren"],["planRot","drehen"],["planStack","stapeln"],["planDel","entfernen"]]) $(id).insertAdjacentHTML("afterbegin",symbol(bild));
// Dieselbe Art Leiste am Handy unter der Prüfung: In den Kasten legen, Kamera, Konto (am Computer einzelne Knöpfe ohne Symbol)
for(const [id,bild] of [["toPlan","hinein"],["wandAnsicht","kamera"],["kontoSpeichern","speichern"]]) $(id).insertAdjacentHTML("afterbegin",symbol(bild));
function amTeilSetzen(){ const b=$("planAmTeil"), svg=$("planSvg"), el=svg.querySelector(".pl-item.sel"); b.hidden=!el||planZieht; b.classList.remove("unten"); if(b.hidden) return;
  const k=b.parentElement, K=k.getBoundingClientRect(), x0=K.left+k.clientLeft, y0=K.top+k.clientTop, r=el.getBoundingClientRect(), w=b.offsetWidth, h=b.offsetHeight; if(!w) return;
  const links=Math.max(3,Math.min(r.left-x0+r.width/2-w/2,k.clientWidth-w-6)), nummern=[...svg.querySelectorAll(".pl-nr")].map(t=>t.getBoundingClientRect()).map(t=>[t.left-x0+t.width/2,t.top-y0+t.height/2]);
  const frei=y=>y>=2&&y+h<=k.clientHeight-4&&!nummern.some(([x,z])=>x>links-10&&x<links+w+10&&z>y-10&&z<y+h+10), oben=[r.top-y0-h-6,r.bottom-y0+6].find(frei);
  if(oben===undefined){ b.classList.add("unten"); b.style.left=b.style.top=""; } else { b.style.left=links+"px"; b.style.top=oben+"px"; } }
addEventListener("resize",()=>{ if(!$("plan").hidden) amTeilSetzen(); });
function selectItem(id){
  const P=plan(); P.sel=id; const it=P.items.find(i=>i.id===id);
  if(it){ state.type=it.type; state.v[it.type]=clone(it.v); bauHolen(it); }
  renderAll();
}
function addItem(it){
  const P=plan(), A=planArt();
  // An Lochplatte oder Tür passen nur Teile mit derselben Befestigung
  if(A.kind==="wand"&&P.items.length&&mountOf(it.v)!==A.art){ planMsg=`An ${A.akk} passen nur Halterungen mit der Befestigung „${A.mount}“. Im Bauplan die Befestigung ändern oder mit „Alle Teile entfernen“ eine andere Wand beginnen.`; renderAll(); return; }
  const rects=P.items.map(planRect).filter(o=>!o.it.stack), r=planRect({...it,a:0,b:0}), s=placeFree(r,rects);
  // Prompt 198: Kein freier Platz mehr – das Teil kommt trotzdem dazu (zum Verschieben oder Stapeln), aber mit Hinweis
  const auf=rects.filter(o=>hit({...r,a:s.a,b:s.b},o)).map(o=>P.items.indexOf(o.it)+1);
  it.bau=bauVon(state.kette); it.id=++P.n; it.a=s.a; it.b=s.b; P.items.push(it);
  if(auf.length){ const ort=A.ort[0].toUpperCase()+A.ort.slice(1);
    planMsg=`${ort} ist kein Platz mehr frei. Teil ${P.items.length} liegt deshalb auf Teil ${auf.join(" und ")}. ${A.kind==="wand"?"Die Fläche größer machen, Teile verschieben oder eines entfernen.":"Den Kasten größer machen, Boxen verschieben, stapeln oder eine entfernen."}`; }
  selectItem(it.id);
}
/* Prompt 108: „Teil hinzufügen“ legt so viele Teile hinein, wie unter „Stückzahl“ stehen (state.kette.anzahl).
   Jedes bekommt einen eigenen freien Platz; ausgewählt ist danach das letzte. */
/* Prompt 207: Liegt das Teil aus dem Bauplan schon im Kasten (oder an der Wand), zeigt „Stückzahl“ die echte Anzahl gleicher Teile dort.
   Gleich = gleicher Schlüssel wie im Export (teilKey); das ausgewählte Teil zählt immer mit. Plus und Minus legen hinein und nehmen heraus. */
function gleicheTeile(){ if(!grundVon(state.kette)||bereichVon(state.type)!==state.page) return [];
  const P=plan(), id=P.on?P.sel:P.edit; return P.items.filter(i=>i.type===state.type&&(i.id===id||wieBauplan(i))); }
const stueckzahlJetzt=()=>gleicheTeile().length||ketteAnzahl(state.kette);
function stueckzahlSetzen(ziel){ const P=plan(), da=gleicheTeile(), rot=da.length?da[da.length-1].rot||0:0, vorher=P.items.length;
  for(let i=da.length;i<ziel;i++){ const n=P.items.length; addItem({type:state.type,v:clone(state.v[state.type]),rot}); if(P.items.length===n) break; }
  for(let i=da.length;i>ziel;i--){ const L=planLayout(P.items.map(planRect)), id=P.on?P.sel:P.edit, G=gleicheTeile().filter(x=>x.id!==id).reverse();
    const weg=G.find(x=>!aufgestapelt(x.id,L).size)||G[0]; if(!weg) break; P.items=P.items.filter(x=>x!==weg); }
  if(!P.on){ P.sel=null; if(planMsg){ ketteMeldung=planMsg; planMsg=""; } }   // im Einzelteil bleibt nichts ausgewählt; den Hinweis „kein Platz“ dort zeigen
  renderAll(); return P.items.length-vorher; }
// Liegt schon ein gleiches Teil drin, kommt mit „Teil hinzufügen“ genau eines dazu
const neuAnzahl=()=>gleicheTeile().length?1:ketteAnzahl(state.kette);
function kettenTeileHinzufuegen(nur){ const n=nur??neuAnzahl(), P=plan(), vorher=P.items.length;
  for(let i=0;i<n;i++){ addItem({type:state.type,v:clone(state.v[state.type]),rot:0}); if(P.items.length===vorher+i) break; } }   // passt nicht (Wand): aufhören
$("planAdd").addEventListener("click",()=>kettenTeileHinzufuegen());
// Chat setzt die Stückzahl: gleiche Teile in Kasten oder Wand angleichen. Liefert, wie viele dazukamen (negativ: herausgenommen wurden).
function stueckzahlInAnordnung(){ const P=plan(); if(!gleicheTeile().length&&(!planAn()||P.sel!=null||bereichVon(state.type)!==state.page)) return 0;
  return stueckzahlSetzen(ketteAnzahl(state.kette)); }
$("planDup").addEventListener("click",()=>{ const P=plan(), it=P.items.find(i=>i.id===P.sel); if(it) addItem({type:it.type,v:clone(it.v),rot:it.rot||0,stack:false}); });
$("planRot").addEventListener("click",()=>{ const P=plan(), it=P.items.find(i=>i.id===P.sel); if(!it) return; it.rot=it.rot?0:1; clampItem(it); drawPlan(); savePlan(); });
// Stapeln: auf eine Box stellen, auf der noch nichts steht (gleich große zuerst); zurück: auf einen freien Platz am Boden
$("planStack").addEventListener("click",()=>{ const P=plan(), it=P.items.find(i=>i.id===P.sel); if(!it) return;
  const rects=P.items.map(planRect), me=rects.find(r=>r.it===it), others=rects.filter(r=>r.it!==it);
  if(it.stack){ it.stack=false; const floor=others.filter(r=>!r.it.stack); if(floor.some(o=>hit(me,o))){ const s=freeSpot(me.w,me.h,floor); it.a=s.a; it.b=s.b; } }
  else { if(!stapelbar(me)){ planMsg=`Teil ${P.items.indexOf(it)+1} hat keinen Stapelrand und lässt sich deshalb nicht stapeln. Teil auswählen, zu „Einzelteil“ wechseln und den Zusatz „Stapelrand“ antippen.`; drawPlan(); return; }
    const L=planLayout(rects), freiFuer=m=>others.filter(o=>stapelbar(o)&&gleich(m,o)&&fussPasst(m,o)&&![...L].some(([k,l])=>k!==it.id&&l.rest.includes(o.it.id)));
    let frei=freiFuer(me);
    // Prompt 196: Passt die Box nur gedreht auf eine andere, dreht „Stapeln“ sie gleich mit
    if(!others.some(o=>hit(me,o))&&!frei.length){ const dreh={...me,w:me.h,h:me.w}, fd=freiFuer(dreh); if(fd.length){ it.rot=it.rot?0:1; me.w=dreh.w; me.h=dreh.h; frei=fd; } }
    if(!others.some(o=>hit(me,o))&&!frei.length){ planMsg="Gestapelt werden stapelbare Boxen der gleichen Art mit gleicher Länge und Breite (die Höhe darf anders sein), und hier ist keine passende frei. Am einfachsten: „Duplizieren“ und die Kopie „Stapeln“."; drawPlan(); return; }
    if(!others.some(o=>hit(me,o))){ const gleich=o=>Math.abs(o.w-me.w)<0.5&&Math.abs(o.h-me.h)<0.5;
      const o=frei.find(gleich)||frei.sort((x,y)=>L.get(y.it.id).z-L.get(x.it.id).z)[0];
      it.a=o.a+(o.w-me.w)/2; it.b=o.b+(o.h-me.h)/2; clampItem(it); }
    it.stack=true; it.so=++P.n; }
  drawPlan(); savePlan(); });
// Neu anfangen: alle Teile entfernen (nach Rückfrage); die Größe von Wand bzw. Kasten bleibt
function wandLeeren(grund){ const P=plan(), A=planArt(); if(!P.items.length) return;
  const n=P.items.length===1?"das Teil":`alle ${P.items.length} Teile`;
  if(!confirm(grund?`${grund} ${P.items.length===1?"wird":"werden"} ${n} ${A.ort} entfernt. Mit „Rückgängig“ holst du ${P.items.length===1?"es":"sie"} zurück. Weiter?`:`${n[0].toUpperCase()+n.slice(1)} ${A.ort} entfernen und neu anfangen? Die Größe ${A.rand} bleibt. Mit „Rückgängig“ holst du die Teile zurück.`)) return;
  verlaufMerken(true); P.items=[]; P.sel=null; P.edit=null; renderAll(); }
$("planReset").addEventListener("click",()=>wandLeeren());
$("planDel").addEventListener("click",()=>{ const P=plan(); P.items=P.items.filter(i=>i.id!==P.sel); P.sel=null; renderAll(); $("planAdd").focus({preventScroll:true}); });
// Aus der Einzelteil-Ansicht: Teil hinzufügen und gleich zur Wand bzw. in den Kasten wechseln
$("toPlan").addEventListener("click",()=>{ const P=plan(); P.on=true; planCamera(); $("bed").scrollIntoView({behavior:"smooth",block:"start"}); kettenTeileHinzufuegen(); });
$("planEdit").addEventListener("click",()=>{ const P=plan(); if(P.sel==null) return; const id=P.sel; P.edit=id; P.on=false; werkzeug="masse"; planCamera(); selectItem(id); bearbeitenZeigen(); });
for(const b of document.querySelectorAll("#viewMode button")) b.addEventListener("click",()=>{ const P=plan(), on=b.dataset.mode==="plan"; if(P.on===on) return;
  // Nach „Bearbeiten“: zurück in die Anordnung, das Teil bleibt ausgewählt. Prompt 269: Das ist jetzt der einzige Rückweg („Fertig“ war doppelt), deshalb springt die Seite zur Ansicht
  const zurueck=on&&P.edit!=null; P.on=on; if(!on){ P.sel=null; } else if(zurueck){ P.sel=P.edit; P.edit=null; } planCamera(); renderAll(); if(zurueck) $("bed").scrollIntoView({behavior:"smooth",block:"start"}); });

// Blickwinkel: Druckbett im Export von vorne oben, Einzelteil schräg von vorne, Wand von vorne, Kasten von vorne oben
// Prompt 247: an der Wand Zoom 1, den Ausschnitt mit den Teilen bestimmt showPlan
function planCamera(){ ansichtArt=bereichVon(state.type);   // merkt sich, wofür der Blickwinkel gilt (main.js)
  Object.assign(view, state.schritt==="export"&&!(current&&current.model.beispiel) ? {theta:-0.35,phi:0.75,zoom:1} : !planAn() ? (bereichVon(state.type)==="halterung" ? {theta:Math.PI+0.6,phi:1.15,zoom:1} : {theta:-0.7,phi:1.05,zoom:1}) : planArt().kind==="wand" ? {theta:Math.PI+0.4,phi:1.3,zoom:1} : {theta:-0.4,phi:0.8,zoom:0.85});
}

// Feste Teile des Bereichs (Größe, Position): nur bei Seiten- oder Ansichtswechsel neu aufbauen, damit man beim Tippen im Feld bleibt
function numField(label,val,min,max,on){
  const l=document.createElement("label"); l.className="num"; l.textContent=label;
  const w=document.createElement("span"); w.className="inp"; w.dataset.u="mm";
  const i=document.createElement("input"); i.type="number"; i.min=min; i.max=max; i.step=1; i.value=val; i.inputMode="decimal";
  let jetzt=+val; i.addEventListener("focus",()=>{ const x=parseFloat(i.value); if(isFinite(x)) jetzt=x; });   /* Positionen setzt auch die Auswahl */
  i.id=i.id||"plan-"+String(label).toLowerCase().replace(/[^a-zäöüß0-9]+/g,"-");
  i.addEventListener("input",()=>{ const x=parseFloat(i.value); if(isFinite(x)&&x>=min){ jetzt=Math.min(max,x); on(jetzt); } });
  zahlFeld(i,{alt:()=>jetzt,min,max,uebernehmen:w=>{ if(w!==jetzt){ jetzt=w; on(w); } }});   /* Prompt 157 */
  w.appendChild(i); l.appendChild(w); return l;
}
// Beschriftung der Knöpfe; ändert sich mit der Wandart, deshalb bei jedem Neuberechnen
function planLabels(){ const P=plan(), A=planArt();
  // Auf dem Handy steht ein kurzer Name, damit der Umschalter in eine Zeile passt (z. B. „SKÅDIS“ statt „An der SKÅDIS-Platte“)
  const n=P.items.length?` (${P.items.length})`:"";
  $("planBtn").innerHTML=`<span class="lang"></span><span class="kurz"></span>`; $("planBtn").firstChild.textContent=A.knopf+n; $("planBtn").lastChild.textContent=A.kurz+n; $("toPlan").querySelector("span").textContent=A.dazu; }
let shownArt=null;
function renderPlanPanel(){
  const P=plan(), A=planArt(), S=planSize(), an=planAn(); shownArt=A.art;
  for(const b of document.querySelectorAll("#viewMode button")) b.setAttribute("aria-pressed",String((b.dataset.mode==="plan")===P.on));
  { const box=$("planBoxen"), f=fokusMerken(box), w=an&&A.kind!=="wand"?boxenSchalter():null; box.innerHTML=""; box.hidden=!w; if(w) box.appendChild(w); if(f) f(); }   // Prompt 249: am Handy unter der Zeichnung, am Computer steht er links im Bauplan
  planLabels(); $("plan").hidden=!an; $("toPlan").hidden=an||P.edit!=null; document.body.classList.toggle("plan-on",an);
  if(an) $("zeigen").hidden=true;   // Beides/Bauteil/Gegenstand gilt nur für das Einzelteil (Prompt 39)
  // Legende der 3D-Vorschau: in der Anordnung ausgewähltes Teil und weitere Teile
  $("legendGhostDot").style.background=an?"var(--placed)":geistFarbe(current&&current.model); $("legendGhostText").textContent=an?"Weitere Teile":geistName(current&&current.model);
  if(an){ $("legendModel").textContent="Ausgewählt"; $("legendGhost").hidden=false; }
  // Handy: Teil aus der Anordnung in der Einzelteil-Ansicht bearbeiten
  const ed=P.edit!=null&&P.items.find(i=>i.id===P.edit);
  if(!an){ const m=current&&current.model; passtLegende(geistZu(m)&&!geistNurZu(m)); }
  if(!an){ $("formSel").hidden=!ed; if(ed) $("formSel").textContent=`Du bearbeitest ${state.page==="box"&&boxenGleich()?`alle ${P.items.length} ${boxenGlied(state.kette)?"Gruppen":"Boxen"}`:state.page==="box"?kastenName(ed):`Teil ${P.items.indexOf(ed)+1}`} ${A.ort}. Zurück geht es oben über „${A.kurz}“.`; return; }   // Prompt 196: eine Überschrift „Speichern“ gibt es nicht
  $("planTitle").textContent=A.name; { const h=$("planMassHinweis"); h.hidden=A.kind==="wand"; h.textContent="Innenmaße, z. B. deiner Schublade"; }   // Prompt 214
  $("planHint").textContent=A.kind==="wand"?WAND_ART[A.art].hint+" "+PLAN_ART.halterung.hint:A.hint; $("planRot").hidden=$("planStack").hidden=A.kind==="wand";
  // Prompt 198: A.hint ist bei der Wand schon der Text der Wandart (stand vorher doppelt), deshalb oben der allgemeine Wand-Hinweis
  $("planSvg").setAttribute("aria-label",A.kind==="wand"?"Wand von vorne mit den Halterungen":"Kasten von oben mit den Boxen");
  const sz=$("planSize"); sz.innerHTML=""; sz.className="nums"+(A.size.length===2?" two":"");
  for(const [k,l] of A.size) sz.appendChild(numField(l,S[k],k==="H"&&A.kind!=="wand"?10:50,5000,x=>{ S[k]=x; drawPlan(); savePlan(); }));
  const pos=$("planPos"); pos.innerHTML="";
  pos.append(numField("von links",0,0,5000,x=>{ const it=P.items.find(i=>i.id===P.sel); if(it){ it.a=x; drawPlan(); savePlan(); } }),
             numField(A.b,0,0,5000,x=>{ const it=P.items.find(i=>i.id===P.sel); if(it){ it.b=x; drawPlan(); savePlan(); } }));
}

/* ---------- Zeichnen: Ansicht von vorne bzw. oben, Liste, Hinweise und 3D ---------- */
/* Prompt 196: Prüfung von Wand bzw. Kasten als eigene Funktion, damit der Export dieselben Warnungen zeigen kann
   (auch nach dem Neuladen, wenn die Anordnung nicht gezeichnet wurde). seite: "box" oder "halterung". */
function planWarnungen(seite){ const alt=state.page; state.page=seite;
  try{ if(!plan().items.length) return []; const A=planArt(), w=planPruefen().warn, ort=A.ort[0].toUpperCase()+A.ort.slice(1); return w.map(t=>`${ort}: ${t}`); }
  finally{ state.page=alt; } }
function drawPlan(){
  if(planArt().art!==shownArt) renderPlanPanel();
  planZeichnenRest(planPruefen()); }
function planPruefen(){
  const P=plan(), A=planArt(), wand=A.kind==="wand"; if(boxenOrdnen&&!wand) boxenAuseinander();
  const [CW,CH]=planDims(), rects=P.items.map(planRect), bad=new Set(), warn=[], hoch=new Map();
  // Lochplatte und Tür: Teile in die Schlitze bzw. an die Türkante setzen
  rects.forEach(fitPos); const CH0=planSize().H;
  const nr=it=>P.items.indexOf(it)+1, L=planLayout(rects), Z=r=>L.get(r.it.id);
  // Prüfen: Überlappen (auch in der Höhe, außer eine Box steht auf der anderen), über den Rand, zu hoch für den Kasten
  rects.forEach((r,i)=>{
    for(let j=i+1;j<rects.length;j++){ const o=rects[j], zr=Z(r), zo=Z(o);
      if(hit(r,o)&&zr.z<zo.z+hoehe(o)-0.01&&zo.z<zr.z+hoehe(r)-0.01&&!zr.rest.includes(o.it.id)&&!zo.rest.includes(r.it.id)){ bad.add(r.it.id); bad.add(o.it.id); warn.push(`Teil ${i+1} und Teil ${j+1} überlappen.`); } }
    const passt=!wand||mountOf(r.it.v)===A.art, ueber=wand&&A.art==="tuer"&&passt?r.e.bb[5]-r.e.bb[4]-(CH-tuerB(r)):0;
    if(!passt){ bad.add(r.it.id); warn.push(`Teil ${i+1} hat die Befestigung „${MOUNT_NAME[r.it.v.mount||"schrauben"]}“ und passt nicht an ${A.akk}. Im Bauplan „${A.mount}“ wählen oder das Teil entfernen.`); }
    if(passt&&(r.a<-0.01||r.b<-0.01||r.a+r.w>CW+0.01||r.b+r.h>CH+ueber+0.01)){ bad.add(r.it.id); warn.push(`Teil ${i+1} ragt über den Rand ${A.rand}.`); }
    if(!wand&&r.it.stack&&!stapelbar(r)) warn.push(`Teil ${i+1} ist nicht stapelbar und steht deshalb am Boden.`);
    const unter=Z(r).rest.map(id=>rects.find(o=>o.it.id===id)), falsch=unter.filter(o=>!stapelbar(o)).map(o=>o.it.id), schief=unter.filter(o=>stapelbar(o)&&!greift(r,o)), fussZu=schief.filter(o=>gleich(r,o)&&!fussPasst(r,o)), versetzt=schief.filter(o=>!fussZu.includes(o));
    if(versetzt.length){ bad.add(r.it.id); warn.push(`Teil ${i+1} passt nicht genau auf Teil ${versetzt.map(o=>nr(o.it)).join(" und ")}. Gestapelt werden Boxen der gleichen Art mit gleicher Länge und Breite, genau übereinander; die Höhe darf anders sein.`); }
    if(fussZu.length){ bad.add(r.it.id); warn.push(`Der Fuß von Teil ${i+1} passt nicht in Teil ${fussZu.map(o=>nr(o.it)).join(" und ")}: Die untere Box hat eine dickere Wand oder engere Ecken. Bei der oberen Box Wandstärke oder Eckenradius erhöhen.`); }
    if(falsch.length){ bad.add(r.it.id); warn.push(`Teil ${i+1} steht auf Teil ${falsch.map(id=>P.items.findIndex(x=>x.id===id)+1).join(" und ")}, ${falsch.length>1?"die nicht stapelbar sind":"das nicht stapelbar ist"}.`); }
    const top=Z(r).z+hoehe(r); if(!wand&&top>CH0+0.01){ bad.add(r.it.id); warn.push(Z(r).z>0?`Der Stapel mit Teil ${i+1} ist ${mm(top)} mm hoch, der Kasten nur ${mm(CH0)} mm.`:""); if(!(Z(r).z>0)){ warn.pop(); hoch.set(mm(top),[...(hoch.get(mm(top))||[]),i+1]); } } });
  // Prompt 214: gleich hohe Boxen in einem Satz statt einer Zeile je Box
  for(const [h,n] of hoch) warn.push(n.length>1?`Teil ${n.slice(0,-1).join(", ")} und ${n[n.length-1]} sind ${h} mm hoch, der Kasten nur ${mm(CH0)} mm.`:`Teil ${n[0]} ist ${h} mm hoch, der Kasten nur ${mm(CH0)} mm.`);
  return {P,A,wand,CW,CH,rects,bad,warn,CH0,nr,L,Z}; }
function planZeichnenRest({P,A,wand,CW,CH,rects,bad,warn,CH0,nr,L,Z}){
  // Prompt 198: belegte Fläche als Vereinigung (Raster), damit überlappende Teile nicht doppelt zählen – nie über 100 %
  const boden=rects.filter(r=>Z(r).z===0), zelle=Math.max(CW,CH)/200, nx=Math.ceil(CW/zelle), ny=Math.ceil(CH/zelle), belegt=new Uint8Array(nx*ny);
  for(const r of boden){ const x0=Math.max(0,Math.floor(r.a/zelle)), x1=Math.min(nx,Math.ceil((r.a+r.w)/zelle)), y0=Math.max(0,Math.floor(r.b/zelle)), y1=Math.min(ny,Math.ceil((r.b+r.h)/zelle));
    for(let y=y0;y<y1;y++) belegt.fill(1,y*nx+x0,y*nx+Math.max(x0,x1)); }
  const used=Math.min(CW*CH,belegt.reduce((s,x)=>s+x,0)*zelle*zelle);
  $("planSum").textContent=`${rects.length} ${rects.length===1?"Teil":"Teile"} · ${mm(100*used/(CW*CH))} % ${wand?"belegt":"der Bodenfläche belegt"}`;

  // Ansicht als SVG: y wächst nach unten, deshalb b von unten umrechnen
  const svg=$("planSvg"), pad=Math.max(CW,CH)*0.02, padT=A.art==="tuer"?Math.max(pad,20):pad, fs0=Math.max(CW,CH)/22;
  svg.setAttribute("viewBox",`${-pad} ${-padT} ${CW+2*pad} ${CH+pad+padT}`);
  let h=`<rect class="pl-box" x="0" y="0" width="${CW}" height="${CH}"/>`;
  const slots=A.art==="skadis"?skadisSlots(CW,CH):[];
  if(A.art==="skadis") for(const q of slots) h+=`<rect class="pl-slot" x="${q.x-2.5}" y="${CH-q.z-15}" width="5" height="15" rx="2.5"/>`;
  else if(A.art!=="tuer"){
    for(let x=A.raster;x<CW;x+=A.raster) h+=`<line class="pl-grid" x1="${x}" y1="0" x2="${x}" y2="${CH}"/>`;
    for(let y=A.raster;y<CH;y+=A.raster) h+=`<line class="pl-grid" x1="0" y1="${CH-y}" x2="${CW}" y2="${CH-y}"/>`; }
  // Prompt 264: einzelne Boxen in der Ansicht von oben
  const bilder=new Map(rects.map(r=>[r,wand?null:bildVon(r.it)])), bild=wand?null:bildJetzt(), einzeln=b=>b&&b.stuecke.length>1?b.stuecke:[], teilen=(r,b)=>einzeln(b).map(q=>{ const [x,y,w,hh]=r.it.rot?[r.w-q.y-q.h,q.x,q.h,q.b]:[q.x,q.y,q.b,q.h];
    return `<rect class="pl-teil" x="${r.a+x}" y="${CH-r.b-y-hh}" width="${w}" height="${hh}" rx="${Math.min(4,w/4)}"/>`; }).join("")+(einzeln(b).length?`<circle class="pl-kreis" cx="${r.a+r.w/2}" cy="${CH-r.b-r.h/2}" r="${Math.min(fs0,Math.min(r.w,r.h)*0.6)*0.72}"/>`:"");   // Kreis hinter der Nummer, sonst liefen die Linien durch sie
  // Von unten nach oben zeichnen; gestapelte Boxen etwas eingerückt, damit die Box darunter sichtbar bleibt
  for(const r of [...rects].sort((x,y)=>Z(x).z-Z(y).z)){ const y=CH-r.b-r.h, fs=Math.min(fs0,Math.min(r.w,r.h)*0.6), up=Z(r).z>0, k=einzug(r,L);
    h+=`<rect class="pl-item${r.it.id===P.sel?" sel":""}${bad.has(r.it.id)?" bad":""}${up?" up":""}" x="${r.a+k}" y="${y+k}" width="${r.w-2*k}" height="${r.h-2*k}" rx="${Math.min(4,r.w/4)}"/>`+(up?"":teilen(r,bilder.get(r)))+
       `<text class="pl-nr" x="${r.a+r.w/2}" y="${y+r.h/2}" font-size="${fs}">${nr(r.it)}${up?"▲":""}</text>`; }
  // Ohne Auswahl: das Teil aus der Kette gestrichelt dort zeigen, wo „Teil hinzufügen“ es hinlegen würde
  const it0=P.items.find(i=>i.id===P.sel);
  const neue=[];
  if(!it0&&bereichVon(state.type)===state.page&&(!wand||mountOf(state.v[state.type])===A.art)){ const r=planRect({type:state.type,v:state.v[state.type],a:0,b:0,rot:0}), belegt=rects.filter(o=>!o.it.stack);
    // Prompt 108: so viele gestrichelte Teile, wie „Teil hinzufügen“ hineinlegt (Stückzahl)
    for(let i=0;i<neuAnzahl();i++){ const s=placeFree(r,belegt), q={...r,a:s.a,b:s.b}; neue.push(q); belegt.push(q);
      const y=CH-q.b-q.h; h+=`<rect class="pl-new" x="${q.a}" y="${y}" width="${q.w}" height="${q.h}" rx="${Math.min(4,q.w/4)}"/>${teilen(q,bild)}<text class="pl-nr" x="${q.a+q.w/2}" y="${y+q.h/2}" font-size="${Math.min(fs0,Math.min(q.w,q.h)*0.6)}">+</text>`; } }
  svg.innerHTML=h;

  // Liste der Teile: antippen wählt aus
  const ul=$("planList"); ul.innerHTML="";
  for(const r of rects){ const li=document.createElement("li"), b=document.createElement("button"); b.type="button"; b.setAttribute("aria-pressed",String(r.it.id===P.sel));
    const hz=r.e.bb[5]-r.e.bb[4], tief=r.e.bb[3]-r.e.bb[2];
    const auf=Z(r).rest.map(id=>P.items.findIndex(i=>i.id===id)+1);
    b.textContent=`${nr(r.it)} · ${einzeln(bilder.get(r)).length?`${einzeln(bilder.get(r)).length} Boxen`:nameOf(r.it.type,r.it.v)} · `+(wand?`${mm(r.w)} × ${mm(r.h)} mm, ${mm(tief)} mm tief`:`${mm(r.w)} × ${mm(r.h)} × ${mm(hz)} mm`)+(auf.length?` · steht auf Teil ${auf.join(" und ")}`:"");
    b.addEventListener("click",()=>selectItem(r.it.id===P.sel?null:r.it.id)); li.appendChild(b); ul.appendChild(li); }
  if(planAn()){ const rot=P.items.some(i=>{ const b=bildVon(i); return !!b&&b.inhalt.some(q=>q.zu); }); passtLegende(bad.size||rot,rot?"--passt-nicht":"--alert-bg"); }   // Prompt 214: was Gelb bedeutet
  if(!planZieht){ const w=$("planWarn"); w.innerHTML=""; for(const t of warn){ const p=document.createElement("p"); p.textContent=t; w.appendChild(p); } }

  // Auswahl: Knöpfe, Position und Hinweis in der Kette
  const it=P.items.find(i=>i.id===P.sel);
  for(const id of ["planDup","planRot","planStack","planEdit","planDel"]) $(id).disabled=!it;
  $("planAdd").textContent=neuAnzahl()>1?`${neuAnzahl()} Teile hinzufügen`:"Teil hinzufügen";
  $("planReset").hidden=!P.items.length;
  const meR=it&&rects.find(r=>r.it===it);
  // Fit the Space: „Stapeln“ bleibt auch ohne Stapelrand anklickbar und erklärt dann, was fehlt (vorher nur ausgegraut)
  $("planStack").querySelector("span").textContent=it&&it.stack?"Auf den\nBoden":"Stapeln";
  $("planPos").hidden=!it;
  if(it){ const ins=$("planPos").querySelectorAll("input"); [it.a,it.b].forEach((x,k)=>{ if(document.activeElement!==ins[k]) ins[k].value=Math.round(x); }); ins[1].disabled=A.art==="tuer"; }
  const nichtStapelbar = it&&!wand&&!stapelbar(meR) ? (HALTERUNGEN[it.type].fields.some(f=>f.k==="stack") ? " Zum Stapeln den Zusatz „Stapelrand“ antippen." : "") : "";
  $("planSel").textContent = planMsg ? planMsg : it ? `${wand?`Teil ${nr(it)}`:kastenName(it)} ist ausgewählt. Zum Verschieben ziehen.${nichtStapelbar}` : P.items.length ? `Kein Teil ausgewählt. Gestrichelt: was „${$("planAdd").textContent}“ aus dem Bauplan dort hinlegt. Ein Teil antippen, um es zu verschieben oder zu ändern.` : `Noch leer. Gestrichelt siehst du, wo das Teil aus dem Bauplan hinkäme. Stell im Bauplan ${wand?"eine Halterung":"eine Box"} ein und drück „${$("planAdd").textContent}“. Oder unter „Einzelteil“ das Teil ansehen und dort „${A.dazu}“ drücken.`;
  planMsg=""; amTeilSetzen();
  const fs=$("formSel"); fs.hidden=false;
  fs.textContent = it ? (!wand&&boxenGleich()?`Du bearbeitest ${P.items.length===2?"beide":`alle ${P.items.length}`} ${boxenGlied(state.kette)?"Gruppen":"Boxen"} ${A.ort}.`:`Du bearbeitest ${wand?`Teil ${nr(it)}`:kastenName(it)} ${A.ort}.`) : `Neues Teil: ${A.ort} gestrichelt zu sehen, bis du „${$("planAdd").textContent}“ drückst.`;

  // 3D: Netze aus dem Zwischenspeicher an ihre Stelle setzen
  const parts=rects.map(r=>{ const b=r.e.bb; if(!r.e.geo&&renderer) r.e.geo=meshGeo(r.e.mesh);
    if(r.e.textMesh&&!r.e.textGeo&&renderer) r.e.textGeo=meshGeo(r.e.textMesh);
    const p={geo:r.e.geo, textGeo:r.e.textGeo, sel:r.it.id===P.sel, bad:bad.has(r.it.id), depth:b[3], bild:bilder.get(r)};
    // Wand: Von vorne gesehen zeigt die x-Achse der Halterungen nach links, deshalb von rechts her einsetzen
    if(wand) Object.assign(p,{x:CW-r.a-r.w-b[0],y:0,z:r.b-b[4]});
    else if(r.it.rot) Object.assign(p,{x:r.a+b[3],y:r.b-b[0],z:Z(r).z-b[4],rot:1});
    else Object.assign(p,{x:r.a-b[0],y:r.b-b[2],z:Z(r).z-b[4]});
    return p; });
  for(const q of neue){ const b=q.e.bb; if(!q.e.geo&&renderer) q.e.geo=meshGeo(q.e.mesh);
    parts.push(wand?{geo:q.e.geo,ghost:true,x:CW-q.a-q.w-b[0],y:0,z:q.b-b[4]}:{geo:q.e.geo,ghost:true,x:q.a-b[0],y:q.b-b[2],z:-b[4],bild}); }
  const tuerDicke=(P.items.find(i=>mountOf(i.v)==="tuer")||{v:state.v[state.type]}).v.door||19;
  showPlan({kind:A.kind, art:A.art, W:CW, H:wand?CH:P.H, L:P.L, B:P.B, slots, door:tuerDicke, parts}); planBilderAufraeumen();

  // Zwischenspeicher klein halten: Netze, die kein Teil mehr braucht, wegwerfen
  if(planCache.size>40){ const keep=new Set(Object.values(state.plan).flatMap(Q=>Q.items.map(i=>planKey(i.type,i.v))));
    for(const [k,e] of planCache) if(!keep.has(k)){ e.geo&&e.geo.dispose(); e.textGeo&&e.textGeo.dispose(); planCache.delete(k); } }
}

/* ---------- Verschieben mit Maus oder Finger; rastet an Kanten ein ---------- */
(()=>{
  const svg=$("planSvg"); let drag=null;
  const toMM=e=>{ const m=svg.getScreenCTM(), p=new DOMPoint(e.clientX,e.clientY).matrixTransform(m.inverse()); return {a:p.x, b:planDims()[1]-p.y, px:1/m.a}; };
  svg.addEventListener("pointerdown",e=>{
    const P=plan(), pt=toMM(e), rects=P.items.map(planRect), L=planLayout(rects);
    const r=rects.filter(r=>{ const k=einzug(r,L); return pt.a>=r.a+k&&pt.a<=r.a+r.w-k&&pt.b>=r.b+k&&pt.b<=r.b+r.h-k; }).sort((x,y)=>L.get(y.it.id).z-L.get(x.it.id).z||P.items.indexOf(y.it)-P.items.indexOf(x.it))[0];
    if(!r){ if(P.sel!=null) selectItem(null); return; }
    if(P.sel!==r.it.id) selectItem(r.it.id);
    // Boxen, die darauf stehen, wandern beim Verschieben mit
    const mit=[...aufgestapelt(r.it.id,L)].map(id=>P.items.find(i=>i.id===id)).map(i=>({i,a:i.a-r.a,b:i.b-r.b}));
    drag={id:r.it.id, da:pt.a-r.a, db:pt.b-r.b, mit}; planZieht=true; svg.setPointerCapture(e.pointerId); e.preventDefault();
  });
  svg.addEventListener("pointermove",e=>{
    if(!drag) return; const P=plan(), it=P.items.find(i=>i.id===drag.id); if(!it) return;
    const pt=toMM(e), [CW,CH]=planDims(), me=planRect(it), others=P.items.filter(i=>i!==it&&!drag.mit.some(m=>m.i===i)).map(planRect), g=planArt().gap, tol=10*pt.px;
    const snap=(x,len,edges,max)=>{ let best=null;
      for(const s of edges) for(const c of [s,s-len]) if(Math.abs(x-c)<tol&&(best==null||Math.abs(x-c)<Math.abs(x-best))) best=c;
      x=best!=null?best:Math.round(x/5)*5; return Math.max(0,Math.min(x,max-len)); };
    it.a=snap(pt.a-drag.da,me.w,[0,CW,...others.flatMap(o=>[o.a,o.a+o.w,o.a-g,o.a+o.w+g])],CW);
    it.b=snap(pt.b-drag.db,me.h,[0,CH,...others.flatMap(o=>[o.b,o.b+o.h,o.b-g,o.b+o.h+g])],CH);
    for(const m of drag.mit){ m.i.a=it.a+m.a; m.i.b=it.b+m.b; }
    drawPlan();
  });
  // Prompt 196: Wer eine gestapelte Box auf den freien Boden zieht, nimmt sie vom Stapel – dann gilt sie auch nicht mehr als gestapelt
  const end=()=>{ if(drag){ const P=plan(), L=planLayout(P.items.map(planRect));
      for(const i of P.items) if(i.stack&&L.get(i.id)&&L.get(i.id).z<=0.01) i.stack=false;
      drag=null; planZieht=false; drawPlan(); savePlan(); } };
  svg.addEventListener("pointerup",end); svg.addEventListener("pointercancel",end);
})();
