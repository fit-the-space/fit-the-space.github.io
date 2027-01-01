/* ---------- Geladene Netze ----------
   Die Netze selbst sind groß und liegen im Speicher des Browsers (NETZE, nach Eingabe-ID); in der Kette stehen nur
   Name, Rolle, Lizenz und Urheber. Prompt 181: Eine Kopie liegt zusätzlich auf dem Gerät (sicherung.js, IndexedDB) und
   wird nach dem Neuladen der Seite wieder geladen.
   Ablauf beim Laden: lesen → (bei mehr als 100.000 Dreiecken) ausdünnen → kleine Löcher schließen → ausrichten →
   im Hintergrund Abstandsfeld und dünnste Wand. */
const NETZE=new Map();
/* Prompt 139: Rückgängig muss auch das Netz zurückholen. Jedes Laden bekommt eine Nummer (e.nv), die in der Kette steht und
   damit im Verlauf mitwandert. Die aufbereiteten Netze bleiben unter ihrer Nummer im Speicher (NETZ_STAENDE, die letzten
   acht), damit Wiederholen sie zurückbringt. verlaufNetze() stellt nach Rückgängig/Wiederholen den passenden Stand her. */
const NETZ_STAENDE=new Map(); let netzNr=0;
/* Prompt 265: Dasselbe Netz kann in zwei Teilen verschieden liegen (Mulde, Fach). Alle Lagen, die noch jemand braucht */
let NETZ_LAGEN=[];
const netzStand=e=>{ const k=standSchluessel(e); return NETZ_LAGEN.find(d=>d.nv===e.nv&&d.lageKey===k)||NETZ_STAENDE.get(e.nv); };
function verlaufNetze(){
  for(const e of state.kette.eingaben){ if(e.art!=="netz") continue; const jetzt=NETZE.get(e.id);
    if(!e.nv){ if(jetzt&&jetzt.nv) NETZE.delete(e.id); continue; }   // in diesem Stand war noch nichts geladen
    if(!jetzt||jetzt.nv!==e.nv){ const alt=netzStand(e); if(alt) NETZE.set(e.id,alt); else NETZE.delete(e.id); } }
}
/* Lizenzen in einfachen Worten; die Abkürzung steht nur in Klammern dahinter (Creative Commons, siehe Lastenheft Abschnitt 5) */
const LIZENZEN=[["eigen","Mein eigenes Modell oder Scan"],["cc0","Frei verwendbar (CC0)"],["cc-by","Frei mit Namensnennung (CC BY)"],["cc-by-sa","Namensnennung, gleiche Lizenz weitergeben (CC BY-SA)"],["cc-by-nc","Namensnennung, nicht verkaufen (CC BY-NC)"],["cc-by-nd","Ändern verboten (CC BY-ND)"],["unbekannt","Weiß ich nicht"]];
const LIZENZ_KURZ={eigen:"eigenes Modell",cc0:"frei verwendbar (CC0)","cc-by":"frei mit Namensnennung (CC BY)","cc-by-sa":"Namensnennung, gleiche Lizenz (CC BY-SA)","cc-by-nc":"Namensnennung, nicht kommerziell (CC BY-NC)","cc-by-nd":"Ändern verboten (CC BY-ND)",unbekannt:"Lizenz unbekannt"};
const LIZENZ_TEXT={
  eigen:"Du hast es selbst gemacht oder gescannt – du darfst alles damit tun.",
  cc0:"Der Urheber hat alle Rechte aufgegeben. Du darfst es ohne Bedingungen ändern und verwenden.",
  "cc-by":"Du darfst es ändern und weitergeben, musst aber sagen, von wem es stammt. Der Name wird in deiner Datei mitgespeichert.",
  "cc-by-sa":"Wie „Namensnennung“; gibst du deine geänderte Datei weiter, muss sie unter derselben Lizenz stehen.",
  "cc-by-nc":"Ändern ist erlaubt, aber du darfst das Teil nicht verkaufen. Den Urheber nennen.",
  "cc-by-nd":"Der Urheber erlaubt keine Änderungen. Fit the Space ändert das Modell deshalb nicht – du kannst es nur als Gegenstand nutzen.",
  unbekannt:"Schau auf der Seite nach, von der du das Modell hast (z. B. Printables, Thingiverse, MakerWorld). Dort steht die Lizenz meist unter „License“."};const netzEingabe=k=>k.eingaben.find(e=>e.art==="netz")||null;
const netzDaten=e=>e&&NETZE.get(e.id)||null;

function netzHinzufuegen(rolle,h="du",neu=false){ if(rolle!=="modell") vorherMerken(state.kette);   // Prompt 236
 
  const k=state.kette; let e=neu?null:netzEingabe(k);
  // ID mit Zeitstempel: nach „Neu beginnen“ zählt k.n wieder von vorn, ein neues Netz darf nie die ID eines alten bekommen
  if(!e){ e={id:"n"+Date.now().toString(36)+(++k.n),art:"netz",h,rolle,name:"",lizenz:"eigen",urheber:""}; if(boxenGlied(k)) e.box=boxAktiv(); k.eingaben.push(e); }
  k.wahl=e.id; return e;
}
/* Das Netz soll selbst das Bauteil werden: Ein Grundkörper (z. B. Box) passt dann nicht mehr dazu, bis es „Vereinigen“
   gibt (Etappe 3). Grundkörper, Zusätze und Maße kommen aus der Kette; Rückgängig holt sie zurück. */
function netzAlsBauteil(h="du"){
  const k=state.kette, g=grundVon(k), e=netzHinzufuegen("modell",h); e.rolle="modell"; k.lage="modell";
  if(g){ k.glieder=[]; k.eingaben=k.eingaben.filter(x=>x.art==="netz");
    ketteMeldung=`${KAT_B[g.b].name} aus dem Bauplan genommen, damit das Modell das Bauteil ist. „Rückgängig“ holt sie zurück.`; }
  k.wahl=e.id; return e;
}
/* Prompt 75: Wird eine STL in ein Netz „Wird verändert“ geladen, während noch ein Grundkörper in der Kette steht (z. B. Box
   aus einem früheren Chat-Vorschlag oder versehentlich gewählt), soll die geladene Datei das Bauteil sein: der Grundkörper
   geht aus der Kette, die Meldung nennt ihn, „↶ Rückgängig“ holt ihn zurück. */
function netzVorGrund(e){
  if(!e||e.rolle!=="modell"||!grundVon(state.kette)) return;
  // Stand mit Grundkörper sichern – Prompt 139: ohne das eben geladene Netz, damit Rückgängig auch das Laden zurücknimmt
  { const {nv,name}=e; delete e.nv; e.name=""; verlaufMerken(true); e.nv=nv; e.name=name; }
  const k=state.kette; k.eingaben=[e,...k.eingaben.filter(x=>x!==e&&x.art==="netz"&&x.rolle!=="modell")]; const h=e.h;   // e zuerst: netzAlsBauteil nimmt das erste Netz
  netzAlsBauteil(h); e.h=h; }
/* faktor (Prompt 72): STL kennt keine Einheit, die App liest Millimeter. War die Datei in cm, Zoll oder m gespeichert,
   wird sie beim Laden gleichmäßig vergrößert (vor Ausdünnen und Löcherschließen, deren Grenzen in mm gelten).
   Die Datei bleibt im Speicher (d.datei), damit sich die Größe später ändern lässt. */
async function netzLaden(e,datei,melde,faktor=1){
  const zeit=()=>new Promise(r=>setTimeout(r,20));
  if(!/\.stl$/i.test(datei.name)) throw new Error("Bitte eine STL-Datei wählen.");
  melde("Datei wird gelesen …"); await zeit();
  const roh=stlLesen(await datei.arrayBuffer()), n0=roh.length/9;
  if(faktor!==1) for(let i=0;i<roh.length;i++) roh[i]*=faktor;
  let netz, zelle=0;
  if(n0>AUSDUENNEN_ZIEL){ melde(`${n0.toLocaleString("de-DE")} Dreiecke – wird ausgedünnt …`); await zeit();
    const idx=new Uint32Array(roh.length/3); for(let i=0;i<idx.length;i++) idx[i]=i;
    const a=ausduennen({pos:roh,idx}); netz=a.netz; zelle=a.zelle; var abweichung=a.abweichung||0; }
  else netz=netzSchweissen(roh);
  melde("Löcher werden geschlossen und das Teil ausgerichtet …"); await zeit();
  const loch=loecherSchliessen(netz);
  // Prompt 96: Netz vor dem Ausrichten behalten – eine andere Standfläche braucht dann kein neues Laden und Ausdünnen
  const basis={pos:netz.pos.slice(),idx:netz.idx};
  const nv=Date.now().toString(36)+"-"+(++netzNr);
  const d=netzHinstellen(e,{name:datei.name, datei, faktor, n0, n:netz.idx.length/3, zelle, abweichung:typeof abweichung==="number"?abweichung:0, loch, basis, nv},netz);
  e.name=datei.name; e.nv=nv; delete e.umriss; renderAll();   // eine STL ersetzt einen Umriss vom Foto
  if(typeof netzSichern==="function") netzSichern(d);   // Prompt 181: bleibt nach dem Neuladen (nur auf dem Gerät)
  return d;
}
/* Prompt 96: Netz ausrichten (Standfläche automatisch, vom Nutzer gewählt oder aufrecht wegen Fuß), einordnen und
   unter der Eingabe ablegen. Ein neues Objekt, damit keine Zwischenergebnisse der alten Lage (Ergebnis, Abstandsfeld …) bleiben. */
/* Prompt 148: Wie ein Gegenstand liegen soll, folgt aus dem Bauteil: im Fach liegend (so flach wie möglich), im Köcher stehend
   (längste Seite senkrecht), sonst auf seiner größten ebenen Fläche. Nicht gespeichert, sondern jedes Mal aus der Kette gelesen. */
function lageArtVon(e){ if(e.rolle!=="gegenstand") return false; const k=state.kette, g=grundVon(k); if(!g||lageVon(k)!=="gegenstand") return false;
  const bx=g.b==="box"&&boxenGlied(k); if(bx) return boxArt(bx,boxVon(e))==="fach"?"liegend":"mulde";   // Prompt 262
  if(g.b==="box"&&k.glieder.some(x=>x.op==="fach")) return "liegend";
  if(g.b==="box"&&k.glieder.some(x=>x.op==="einlegen")) return "mulde";   // Prompt 242: lange, schmale Teile legen statt stellen
  if(g.b==="koecher") return k.glieder.some(x=>x.op==="lose")?"stecken":"stehend";   // Prompt 149: lose mit dem dünnen Ende nach unten
  if(g.b==="formhalter") return "aufrecht";   // Prompt 172: In seiner Form – aufrecht auf einer ebenen Fläche
  return false; }
const standSchluessel=e=>JSON.stringify([e.stand||null,!!e.aufrecht,lageArtVon(e)]);
function hatInnenraum(netz,bb){
  for(const ax of [2,1,0]) for(let i=1;i<8;i++) if(innenUmrisse(netz,ax,bb[2*ax]+(bb[2*ax+1]-bb[2*ax])*i/8+1.3e-4).innen.length) return true;
  /* Prompt 275: Löcher in dünnen Platten (Winkel, 4 mm) liegen oft zwischen diesen Schnitten. Dann etwa jeden Millimeter nachsehen;
     der Umriss muss 0,3 mm daneben noch da sein, sonst ist es nur eine Unebenheit in einer ebenen Fläche. */
  for(const ax of [2,1,0]){ const L=bb[2*ax+1]-bb[2*ax], st=Math.max(1,L/40); for(let z=bb[2*ax]+st/2;z<bb[2*ax+1];z+=st) for(const l of innenUmrisse(netz,ax,z+1.3e-4).innen){ const F=flaecheAbs(l);
    if([.3,-.3].some(d=>innenUmrisse(netz,ax,z+d).innen.some(q=>Math.abs(flaecheAbs(q)/F-1)<.3&&Math.abs(poly2(...q[0],l))<.6))) return true; } }
  return false; }
function netzHinstellen(e,fest,netz){
  netz=netz||{pos:fest.basis.pos.slice(),idx:fest.basis.idx};
  const lage=fest.lage||ausrichten(netz,!!e.aufrecht,e.stand||null,lageArtVon(e)), bb=netzBox(netz);
  const d={...fest, netz, lage, lageKey:standSchluessel(e), bb, dims:[bb[1]-bb[0],bb[3]-bb[2],bb[5]-bb[4]], feld:null, wand:null, feldFehler:""};
  try{ d.einordnung=netzEinordnen(netz); }catch(err){ d.einordnung=null; }
  /* Prompt 169: „Aussparung ändern“ und „Bohrung vergrößern“ nur anbieten, wenn das Modell überhaupt ein Loch oder Fach hat:
     7 Schnitte je Richtung; zeigt keiner einen Innenumriss (Loch in der Schnittfläche), gibt es nichts zu ändern. */
  try{ if(d.einordnung&&!hatInnenraum(netz,bb)){ const nein={ok:false,grund:"Das Modell hat kein Loch und kein Fach mit Wänden ringsum."}; d.einordnung.aussparung=nein; d.einordnung.bohrung=nein; } }catch(err){}
  NETZE.set(e.id,d);
  if(d.nv){ NETZ_STAENDE.delete(d.nv); NETZ_STAENDE.set(d.nv,d); const halten=netzGebraucht(); let zuviel=NETZ_STAENDE.size-8; for(const k of [...NETZ_STAENDE.keys()]){ if(zuviel<=0) break; if(!halten.has(k)){ NETZ_STAENDE.delete(k); zuviel--; } }
    NETZ_LAGEN=NETZ_LAGEN.filter(q=>q.nv!==d.nv||q.lageKey!==d.lageKey).filter(q=>halten.has(q.nv)); NETZ_LAGEN.push(d); }
  // Abstandsfeld im Hintergrund; danach die dünnste Wand (nur, wenn inzwischen nicht neu hingestellt wurde)
  feldBerechnen(netz,0,true).then(F=>{ if(NETZE.get(e.id)!==d&&!d.halten&&!NETZ_LAGEN.includes(d)) return; if(fest.silhouette) F.silhouette=fest.silhouette; d.feld=F; d.wand=netzWandstaerke(netz,F); renderAll(); }).catch(err=>{ if(NETZE.get(e.id)!==d) return; d.feldFehler=err.message; renderAll(); });
  return d;
}
// Passt die Lage nicht mehr zur Eingabe (Standfläche gewählt, Fuß dazu oder weg, Rückgängig), neu hinstellen. Aus renderAll.
function standAbgleichen(){
  for(const e of state.kette.eingaben){ if(e.art!=="netz") continue; if(e.umriss){ umrissAbgleichen(e); continue; } const d=NETZE.get(e.id);
    if(d&&d.basis&&d.lageKey!==standSchluessel(e)){ const da=e.nv&&netzStand(e); if(da&&da.lageKey===standSchluessel(e)){ NETZE.set(e.id,da); continue; }
      const {name,datei,faktor,n0,n,zelle,abweichung,loch,basis,nv}=d; netzHinstellen(e,{name,datei,faktor,n0,n,zelle,abweichung,loch,basis,nv}); } } }
/* Richtung aus der Vorschau (jetzige Lage) in Datei-Koordinaten: R ist eine Drehung, also R⁻¹ = Rᵀ */
function richtungInDatei(d,v){ const R=d.lage.R||[[1,0,0],[0,1,0],[0,0,1]]; return [0,1,2].map(j=>R[0][j]*v[0]+R[1][j]*v[1]+R[2][j]*v[2]); }
function standSetzen(e,richtungJetzt){
  const d=netzDaten(e); if(!d) return; verlaufMerken(true);
  e.stand=richtungJetzt?richtungInDatei(d,richtungJetzt).map(x=>Math.round(x*1e4)/1e4):null; e.h="du"; standKlick=false; renderAll(); verlaufMerken(); }
let standKlick=false;   // Fläche in der Vorschau anklicken (vorschau3d.js)
/* Größe ändern (Prompt 72): dieselbe Datei mit neuem Faktor neu aufbereiten. zielMm = neue längste Seite in mm.
   Grenzen: 0,5 mm bis 5 m längste Seite (darüber oder darunter ist es sicher ein Tippfehler). */
const NETZ_KLEIN=5;   // längste Seite unter 5 mm: wohl in cm, Zoll oder m gespeichert
const netzLaengste=d=>Math.max(...d.dims);
async function netzGroesse(e,zielMm,melde){
  const d=netzDaten(e); if(!d||!d.datei||!(zielMm>0)) return;
  const z=Math.min(5000,Math.max(.5,zielMm)), roh=netzLaengste(d)/d.faktor;
  await netzLaden(e,d.datei,melde,z/roh);
}
// Maße eines Gegenstands in die Maße-Eingabe übernehmen (Köcher: Gegenstand steht darin; Box/Schale: Gegenstand passt hinein)
function masseAusNetz(e){
  const d=netzDaten(e), g=grundVon(state.kette); if(!d||!g) return false;
  const v=state.v[state.type], [x,y,z]=d.dims, auf=n=>Math.ceil(n);
  if(g.b==="koecher"){ v.B=auf(x); v.T=auf(y); v.H=auf(z); }
  else if(BOX_GRUND.includes(g.b)){ const rand=2*(v.t+1); v.L=auf(x+rand); v.B=auf(y+rand); v.H=auf(z+v.tb+(v.stack?BOX_FUSS:0)+2); }
  else return false;
  const m=state.kette.eingaben.find(x=>x.art==="masse"); if(m) m.h="du";
  renderAll(); return true;
}
// Wo liegt der Gegenstand in der Vorschau? Köcher: im Bauteil-Platzhalter von Fill the Space; Box/Schale: mittig auf dem Boden
function gegenstandLage(model,d){
  const g=model.ghost&&model.ghost[0], [x,y,z]=d.dims;
  if(g&&g.k==="box") return [(g.x0+g.x1-x)/2,(g.y0+g.y1-y)/2,g.z0];
  if(g&&g.k==="rr") return [g.cx-x/2,g.cy-y/2,g.z0];
  if(model.box){ const v=state.v[state.type]; return [(model.dims[0]-x)/2,(model.dims[1]-y)/2,(v.stack?BOX_FUSS:0)+v.tb]; }
  return [(model.bb[0]+model.bb[1]-x)/2,(model.bb[2]+model.bb[3]-y)/2,model.bb[5]+2];
}

/* Passt eine Ergänzung zum geladenen Netz? (Stapelrand, Deckel, Strecken – siehe einordnen.js) → {ok, grund} */
function netzPasst(id){
  const ne=netzEingabe(state.kette), d=netzDaten(ne); if(!d||!d.einordnung) return {ok:true};
  const r=d.einordnung[id]; return r||{ok:true};
}