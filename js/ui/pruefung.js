/* ---------- Laufende Prüfung ----------
   Nach jeder Neuberechnung: Drucker, Wandstärke, Bauraum, Überhang, weitere Hinweise der Bauteilart (Tragkraft, Biegung …)
   und immer die Zeile „Nicht geprüft“. Grüne Zeilen mit ✓, Warnungen gelb mit „!“ zum Aufklappen (wie in Fill the Space). */

/* Überhang: Dreiecke, deren Außenseite steiler als 45° nach unten zeigt (bezogen auf die empfohlene Druckrichtung),
   und die nicht auf dem Druckbett liegen. Zusammenhängende Dreiecke bilden eine Stelle. Kleine Stellen (in beiden
   waagerechten Richtungen höchstens KLEIN mm, z. B. die Oberseite eines Schraublochs) druckt jeder Drucker ohne Stütze –
   sie werden nur gezählt, nicht gemeldet. Liefert die gemeldeten Stellen {flaeche, hoehe, breite, tiefe}, deren Dreiecke
   (für die Vorschau) und die Zahl der kleinen Stellen. */
const UEBERHANG_KLEIN=10, UEBERHANG_SCHMAL=2.5;
function ueberhang(mesh,model,h){
  const dir=model.dir==="Boden unten"?[0,0,-1]:model.dir==="Rückwand unten"?[0,-1,0]:model.dir==="Oberseite unten"?[0,0,1]:[-1,0,0];
  // Am Druckbett liegt die Unterkante; das Rechenraster rundet sie leicht ab, deshalb erst ab 1,5 Rasterweiten zählen
  const ax=dir.findIndex(x=>x!==0), [u,w]=[0,1,2].filter(i=>i!==ax), b=model.bb, hoch=-dir[ax], unten=hoch>0?b[2*ax]:-b[2*ax+1], bett=unten+Math.max(0.3,1.5*(h||0)), c=Math.cos(KATALOG.ueberhangWinkel*Math.PI/180)+0.02;
  const p=mesh.pos, t=mesh.idx, tri=[], fl=[];
  for(let q=0;q<t.length;q+=3){ const A=3*t[q],B=3*t[q+1],C=3*t[q+2];
    const ux=p[B]-p[A],uy=p[B+1]-p[A+1],uz=p[B+2]-p[A+2],vx=p[C]-p[A],vy=p[C+1]-p[A+1],vz=p[C+2]-p[A+2];
    const nx=uy*vz-uz*vy, ny=uz*vx-ux*vz, nz=ux*vy-uy*vx, L=Math.hypot(nx,ny,nz); if(L<1e-9) continue;
    const d=(nx*dir[0]+ny*dir[1]+nz*dir[2])/L; if(d<=c) continue;
    const m=Math.min(hoch*p[A+ax],hoch*p[B+ax],hoch*p[C+ax]); if(m<bett) continue;
    tri.push(q/3); fl.push(L/2*d); }   // Fläche von unten gesehen
  // Stellen: Dreiecke, die einen Eckpunkt teilen, gehören zusammen (Union-Find über die Eckpunkte)
  const eltern=new Map(), finde=x=>{ let r=x; while(eltern.get(r)!==r) r=eltern.get(r); while(eltern.get(x)!==r){ const n=eltern.get(x); eltern.set(x,r); x=n; } return r; };
  for(const k of tri) for(let j=0;j<3;j++){ const vi=t[3*k+j]; if(!eltern.has(vi)) eltern.set(vi,vi); }
  for(const k of tri){ const a=finde(t[3*k]); eltern.set(finde(t[3*k+1]),a); eltern.set(finde(t[3*k+2]),a); }
  const stellen=new Map();
  tri.forEach((k,i)=>{ const r=finde(t[3*k]); let s=stellen.get(r); if(!s){ s={tri:[],flaeche:0,min:[1e9,1e9,1e9],max:[-1e9,-1e9,-1e9]}; stellen.set(r,s); }
    s.tri.push(k); s.flaeche+=fl[i]; for(let j=0;j<3;j++) for(let a=0;a<3;a++){ const x=p[3*t[3*k+j]+a]; if(x<s.min[a]) s.min[a]=x; if(x>s.max[a]) s.max[a]=x; } });
  // Schmale Kanten (z. B. der Stapelrand, gut 2 mm): mittlere Breite ≈ 2 × Fläche / Randlänge. So kurze Überstände druckt
  // jeder Drucker ohne Stütze; eine Fase würde dort nur stören (beim Stapelrand passt die Box sonst nicht mehr in die untere).
  const randLaenge=s=>{ const n=new Map(); for(const k of s.tri) for(let j=0;j<3;j++){ const a=t[3*k+j], c2=t[3*k+(j+1)%3], key=a<c2?a+","+c2:c2+","+a; n.set(key,(n.get(key)||0)+1); }
    let L=0; for(const [key,z] of n) if(z===1){ const [a,c2]=key.split(",").map(Number); L+=Math.hypot(p[3*a+u]-p[3*c2+u],p[3*a+w]-p[3*c2+w]); } return L; };
  const gross=[], klein=[];
  for(const s of stellen.values()){ const e={flaeche:s.flaeche, hoehe:(hoch>0?s.min[ax]:-s.max[ax])-unten, breite:s.max[u]-s.min[u], tiefe:s.max[w]-s.min[w], tri:s.tri};
    const rl=randLaenge(s), schmal=rl>0&&2*s.flaeche/rl<=UEBERHANG_SCHMAL;
    (e.breite<=UEBERHANG_KLEIN&&e.tiefe<=UEBERHANG_KLEIN||e.flaeche<2||schmal?klein:gross).push(e); }
  gross.sort((x,y)=>y.flaeche-x.flaeche);
  return {stellen:gross, tri:gross.flatMap(s=>s.tri), klein:klein.length};
}
function zeile(ok,text,lang,aktion){
  if(ok){ const li=document.createElement("li"); li.className="ok"; li.textContent=text; return li; }
  const li=document.createElement("li"), d=document.createElement("details"); d.className="alert"; d.dataset.id=text;
  const s=document.createElement("summary"); s.textContent=text; d.appendChild(s);
  if(lang){ const p=document.createElement("p"); p.textContent=lang; d.appendChild(p); }
  li.appendChild(d);
  // Aktion direkt an der Warnung, z. B. „Fase einfügen“ beim Überhang. Prompt 87: unter der gelben Zeile und immer
  // sichtbar, nicht erst nach „Details“
  if(aktion){ const b=document.createElement("button"); b.type="button"; b.className="btn small alert-knopf"; b.textContent=aktion[0]; b.addEventListener("click",e=>{ e.preventDefault(); aktion[1](); }); li.appendChild(b); }
  return li;
}
/* ---------- Knöpfe zum Beheben (Prompt 87) ----------
   Lässt sich eine Warnung mit einem Baustein oder einer Operation beheben, die es in der App gibt, steht der passende
   Knopf direkt an der Warnung – abhängig vom Fehler. Jeder Knopf liefert [Beschriftung, Funktion] oder null. */
const behoben=()=>{ renderAll(); verlaufMerken(); };
// Kette: Arbeitsschritt bzw. Grundkörper entfernen, Pflicht-Baustein ergänzen
function knopfKette(f){
  const k=state.kette, g=grundVon(k);
  if(f.entfernen&&k.glieder.some(x=>x.id===f.entfernen)) return [g&&g.id===f.entfernen?`${KAT_B[g.b].name} entfernen`:"Bauschritt entfernen",()=>{ gliedEntfernen(f.entfernen); verlaufMerken(); }];
  if(f.zusatz&&KAT_B[f.zusatz]) return [`${KAT_B[f.zusatz].name} ergänzen`,()=>{ zusatzHinzufuegen(f.zusatz); verlaufMerken(); }];
  return null;
}
// Netz zu dünn: Versetzen nach außen; der Betrag reicht für die Mindestwand (mit kleinem Zuschlag für die Messung)
function knopfVerdicken(mm){
  if(opMoeglich("versetzen")) return null;
  const x=state.kette.glieder.find(g=>g.op==="versetzen"), alt=x?(opWerte(x).betrag||0):0;
  const plus=Math.max(0.1,Math.ceil(((KATALOG.wandMin-mm)/2+0.05)*10)/10), neu=Math.round(Math.min(5,alt+plus)*10)/10;
  if(neu<=alt) return null;
  return [x?`Dicker auf +${mmDE(neu)} mm`:`Wände verdicken (+${mmDE(neu)} mm)`,()=>{
    if(!x) opHinzufuegen("versetzen"); const y=state.kette.glieder.find(g=>g.op==="versetzen"); if(!y) return;
    y.p={...(y.p||{}),betrag:neu}; y.h="du"; behoben(); }];
}
// Grundkörper zu dünn: Wand- und Bodenstärke (bzw. Plattenstärke) auf die Mindestwand stellen
function knopfWandstaerke(v,versetzt){
  const ziel=Math.ceil((KATALOG.wandMin-2*(versetzt||0))*5-1e-9)/5, keys=["t","tb","P"].filter(k=>typeof v[k]==="number"&&v[k]<ziel);
  if(!keys.length||ziel>5) return null;
  return [`Wandstärke auf ${mmDE(ziel)} mm`,()=>{ for(const k of keys){ v[k]=ziel; feldGeaendert(k); } behoben(); }];
}
// Zu groß für den Drucker: Box und Schale lassen sich in Teile unterteilen
function knopfBauraum(){
  const g=grundVon(state.kette);
  if(!g||!["box","schale"].includes(g.b)||state.kette.glieder.some(x=>x.op==="unterteilen"||x.op==="boxen")||opMoeglich("unterteilen")) return null;
  return ["In Teile unterteilen",()=>{ opHinzufuegen("unterteilen"); verlaufMerken(); }];
}
let letzteWarnungen=0, pruefGutOffen=null;   // null: noch nicht von Hand auf- oder zugeklappt
function zeigePruefung(model,mesh,v,extra){
  const listen=document.querySelectorAll(".pruefung"), offen=new Set([...document.querySelectorAll(".pruefung details[open]")].map(d=>d.dataset.id));
  const zeilen=[], mmT=x=>mmDE(x); let bettZeile="";
  // Kette selbst
  const pk=pruefeKette(state.kette);
  // Prompt 220: Im Export zählt die Liste – ein leerer Bauplan ist dort kein Fehler, wenn schon Bauteile darin stehen
  const nurListe=state.schritt==="export"&&!state.kette.glieder.length&&!netzEingabe(state.kette)&&exportTeile().length>0;
  for(const f of nurListe?[]:pk.fehler) zeilen.push([false,f.text,f.alternative,knopfKette(f)]);
  // Ergebnisse der Operationen (Strecken, Gegenstück, Unterteilen, Rand) – dort, wo sie auftreten
  for(const z of (extra||[])) zeilen.push(z);
  // Prompt 217: Es ist nichts mehr da (z. B. „Dicker oder dünner“ auf −3 bei dünnen Wänden) – dann gilt keine der anderen Prüfungen
  const nichts=!!(model&&mesh&&!mesh.idx.length), zuDuenn=state.kette.glieder.find(x=>x.op==="versetzen"&&(opWerte(x).betrag||0)<0);
  if(nichts) zeilen.push([false,"Vom Bauteil bleibt nichts übrig","Ein Bauschritt nimmt alles Material weg. Einen kleineren Betrag wählen oder den Bauschritt entfernen. So lässt sich das Bauteil nicht speichern.",zuDuenn?["„Dicker oder dünner“ auf 0 mm",()=>{ zuDuenn.p={...(zuDuenn.p||{}),betrag:0}; zuDuenn.h="du"; behoben(); }]:null]);
  if(model&&!nichts){
    const wand=Math.min(...[v.t,v.tb,v.P].filter(x=>typeof x==="number"))+2*(model.versetzt||0);   // Versetzen: Wände um 2 × Betrag dicker bzw. dünner
    // Netz: am Abstandsfeld gemessen (5-%-Wert der dünnsten Stellen)
    if(model.istNetz&&model.restWand<KATALOG.wandMin);   // steht schon als Warnung am Arbeitsschritt „Aussparung ändern“
    else if(model.istNetz){ const rw=model.restWand, w=model.netzWand&&rw<(isFinite(model.netzWand.mm)?model.netzWand.mm:model.netzWand.grenze)?{...model.netzWand,mm:rw}:model.netzWand, quelle=w&&w.versetzt?`gemessen, mit „Dicker oder dünner“ ${w.versetzt>0?"+":""}${mmT(w.versetzt)} mm`:"gemessen";
      zeilen.push(!w?[true,"Wandstärke wird gemessen …"]:!isFinite(w.mm)?[true,`Wände mindestens ${mmT(Math.round(w.grenze*10)/10)} mm dick (${quelle})`,"","Wandstärke"]:w.mm>=KATALOG.wandMin?[true,`Dünnste Wand etwa ${mmT(Math.round(w.mm*10)/10)} mm (${quelle})`,"","Wandstärke"]:
        [false,`Dünnste Wand etwa ${mmT(Math.round(w.mm*10)/10)} mm`,`Am Modell ${quelle}: Einige Stellen sind dünner als ${mmT(KATALOG.wandMin)} mm und können brüchig werden oder im Slicer verschwinden. Bei Scans können auch Rauschen und dünne Scan-Fehler der Grund sein. „Wände verdicken“ schiebt die ganze Oberfläche etwas nach außen – Öffnungen werden dabei etwas enger.`,knopfVerdicken(w.mm)]); }
    else if(isFinite(wand)) zeilen.push(wand>=KATALOG.wandMin-1e-9?[true,`Wandstärke ${mmT(wand)} mm`,"","Wandstärke"]:[false,`Wandstärke ${mmT(wand)} mm ist sehr dünn`,`Unter ${mmT(KATALOG.wandMin)} mm (drei Bahnen mit 0,4-mm-Düse) wird die Wand leicht brüchig oder bekommt Lücken. Wandstärke erhöhen.`,knopfWandstaerke(v,model.versetzt)]);
    const bett=(model.alerts||[]).find(a=>a.id==="bett"), d=model.printDims||model.dims; if(bett) bettZeile=bett.kurz;
    // Prompt 180: Box und Deckel je für sich (im Export einzeln auf dem Druckbett)
    const S=model.bettStuecke;
    zeilen.push(bett?[false,bett.kurz,bett.lang,knopfBauraum()]:S?[true,`Box ${S[0].dims.map(mmT).join(" × ")} mm und Deckel ${S[1].dims.map(mmT).join(" × ")} mm passen je in den Bauraum`,"","Bauraum"]
      :[true,`Außenmaß ${d.map(mmT).join(" × ")} mm passt in den Bauraum`,"","Bauraum"]);
    if(mesh){ const u=ueberhang(mesh,model,current&&current.h); model.ueberhang=u;
      const kleinTxt=u.klein?` Kleine Stellen bis ${UEBERHANG_KLEIN} mm (z. B. die Oberseite von Schraub- oder Steck­löchern) und schmale Stufen bis ${mmDE(UEBERHANG_SCHMAL)} mm (z. B. am Stapelfuß) druckt der Drucker ohne Stütze, sie zählen nicht.`:"";
      if(!u.stellen.length) zeilen.push([true,`Kein Überhang, der Stützen braucht`+(u.klein?(u.klein>9?" (nur kleine Stellen, unbedenklich)":` (${u.klein} kleine Stelle${u.klein>1?"n":""} unbedenklich)`):""),"","Überhang"]);
      else { const s=u.stellen[0], mehr=u.stellen.length>1?` und ${u.stellen.length-1} weitere Stelle${u.stellen.length>2?"n":""}`:"";
        zeilen.push([false,`Überhang in ${mmT(Math.round(s.hoehe*10)/10)} mm Höhe, Bereich ${mmT(Math.round(s.breite))} × ${mmT(Math.round(s.tiefe))} mm${mehr}`,
          `Beim Drucken (Lage: ${model.dir}) hängt hier eine Fläche steiler als ${KATALOG.ueberhangWinkel}° über – in der Vorschau gelb; von unten ansehen. Breite Überhänge brauchen Stützmaterial.${kleinTxt} „Fase einfügen“ füllt darunter eine Schräge (gut 50°) auf.`,state.kette.glieder.some(x=>x.op==="fase")?null:["Fase einfügen",()=>opHinzufuegen("fase")]]); } }
    for(const a of (model.alerts||[])) if(a.id!=="bett") zeilen.push([false,a.kurz,a.lang]);
  }
  letzteWarnungen=zeilen.filter(z=>!z[0]).length;
  /* Prompt 49: Offen stehen nur Warnungen und was noch läuft oder einen Klick braucht. Alles Bestandene steckt in einer
     kleinen Zeile („✓ Wandstärke · Bauraum · Überhang“) zum Aufklappen, mit „Nicht geprüft“ am Ende. */
  const laeuft=t=>/(…|klicken)$/.test(t), gut=zeilen.filter(z=>z[0]&&!laeuft(z[1]));
  const kurz=gut.map(z=>z[3]).filter(Boolean), rest=gut.length-kurz.length;
  for(const ul of listen){ ul.innerHTML="";
    for(const [ok,t,l,a] of zeilen){ if(ok&&!laeuft(t)||/^Noch kein .+ geladen\.$/.test(t)&&state.schritt==="anpassen") continue; const li=zeile(ok,t,l,a); if(ok) li.className="laeuft"; if(bettZeile&&t===bettZeile) li.className="bett"; const d=li.querySelector("details"); if(d&&offen.has(d.dataset.id)) d.open=true; ul.appendChild(li); }
    const li=document.createElement("li"), d=document.createElement("details"), s=document.createElement("summary"), liste=document.createElement("ul"); d.className="pruef-gut";
    s.textContent=gut.length?"✓ "+[...kurz,rest?`${rest} weitere${rest>1?"":"r Punkt"}`:""].filter(Boolean).join(" · "):"Was wird nicht geprüft?"; d.append(s,liste);
    for(const z of gut) liste.appendChild(zeile(true,z[1]));
    const n=document.createElement("li"); n.className="nicht"; n.textContent=`Nicht geprüft: ${KATALOG.nichtGeprueft}`; liste.appendChild(n);
    // „Grundformen finden“ zeigt sein Ergebnis nur hier – dann von selbst offen, bis jemand zuklappt
    d.open=pruefGutOffen??state.kette.glieder.some(x=>x.op==="grundformen");
    s.addEventListener("click",()=>{ pruefGutOffen=!d.open; });
    li.appendChild(d); ul.appendChild(li); }
  massWarnung();   // Prompt 56: Balken am zu großen Maß statt hier
}
