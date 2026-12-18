/* ---------- „Gegenstand fotografieren“: Fenster (Prompt 118) ----------
   Foto aufnehmen oder auswählen → Ecken des Blatts und Umriss stehen gleich im Bild → Tiefe eintragen → Halterung, Box oder
   Einlage für die Schublade. Gerechnet wird in js/foto/blatt.js. Das Foto bleibt im Speicher, bis das Fenster zugeht. */
const FOTO={e:null,bild:null,quelle:null,ecken:null,format:"a4",plus:0,blatt:null,ab:null,kanten:null,art:"ton",schwelle:0,umriss:null,laenge:0,breite:0,form:"frei",rechteck:null,unsicher:false,tiefe:"",ziel:"halter",mass:null,massVon:"",lauf:0};
const FOTO_ZIELE=[["halter","Halterung"],["box","Box"],["schublade","Schublade"]];
const FOTO_SEITE=1800;   // längste Seite des Fotos beim Rechnen (Pixel)

function fotoOeffnen(e=null){
  Object.assign(FOTO,{e,bild:null,quelle:null,ecken:null,format:"a4",plus:0,blatt:null,ab:null,kanten:null,umriss:null,laenge:0,breite:0,form:"frei",rechteck:null,tiefe:e&&e.umriss?String(e.umriss.tiefe):"",mass:null,massVon:""}); FOTO.lauf++;
  fotoZeichnen(); if(!$("fotoDialog").open) $("fotoDialog").showModal(); }
const fotoMelden=(text,fehler)=>{ const p=$("fotoStatus"); p.textContent=text; p.classList.toggle("fehler",!!fehler); };

/* Inhalt des Fensters: ohne Foto die Anleitung, mit Foto Bild, Felder und Ziel */
function fotoZeichnen(){
  const D=FOTO, mit=!!D.bild; $("fotoAnleitung").hidden=mit; $("fotoArbeit").hidden=!mit; $("fotoNeu").hidden=!mit; $("fotoFertig").hidden=!mit;
  // Prompt 147: Aufnehmen nur an Handy und Tablet (Finger ist das Hauptgerät, kein Mauszeiger) – ein Laptop mit Touchscreen
  // zählt nicht, dort öffnet „Aufnehmen“ nur den Dateiordner. Am Computer: nur „Foto auswählen“ und der Hinweis aufs Handy.
  const kamera=matchMedia("(pointer:coarse) and (hover:none)").matches;
  $("fotoAufnehmen").hidden=!kamera; $("fotoHandy").hidden=kamera; $("fotoWaehlen").classList.toggle("primary",!kamera);
  if(!mit){ fotoMelden(""); return; }
  const f=$("fotoFelder"); f.innerHTML="";
  f.append(segment("Papier",Object.entries(BLAETTER).map(([id,[name]])=>[id,name]),D.format,v=>{ D.format=v; D.laenge=D.breite=0; fotoZeichnen(); fotoRechnen(); }));
  f.append(segment("Form",[["frei","Wie erkannt"],["rechteck","Rechteck, runde Ecken"]],D.form,v=>{ D.form=v; D.laenge=D.breite=0; fotoZeichnen(); fotoUmriss(); }));
  const r=document.createElement("label"), s=document.createElement("span"), i=document.createElement("input"); r.className="slider"; s.textContent="Umriss: weniger ↔\uFE0E mehr erkennen"; i.type="range"; i.min=-10; i.max=10; i.step=1; i.value=D.plus; i.id="fotoPlus";
  i.addEventListener("input",()=>{ D.plus=+i.value; D.laenge=D.breite=0; fotoUmriss(); }); r.append(s,i); if(D.form==="frei") f.append(r);
  const z=document.createElement("div"); z.className="nums two"; z.append(fotoFeld("fotoTiefe","Tiefe (mm)",D.tiefe,v=>{ D.tiefe=v; fotoZiel(); fotoBereit(); }),fotoFeld("fotoLaenge","Länge (mm)","",v=>{ D.laenge=zahlLesen(v)||0; fotoZiel(); })); if(D.form==="rechteck") z.append(fotoFeld("fotoBreite","Breite (mm)","",v=>{ D.breite=zahlLesen(v)||0; fotoZiel(); })); f.append(z);
  const h=document.createElement("p"); h.className="hint"; h.textContent="Tiefe: wie hoch der Gegenstand auf dem Papier ist. Miss auch die Länge nach – bei hohen Gegenständen wirkt sie im Foto größer."+(D.form==="rechteck"?" Länge und Breite kannst du hier beide eintragen, dann zählen nur deine Maße.":""); f.append(h);
  const ziel=document.createElement("div"); ziel.id="fotoZiel"; f.append(ziel); fotoZiel(); fotoBereit(); }
function fotoFeld(id,text,wert,tun){ const l=document.createElement("label"), i=document.createElement("input"); l.className="num"; l.textContent=text; i.id=id; i.type="number"; i.step="any"; i.min="1"; i.inputMode="decimal"; if(id==="fotoTiefe") i.placeholder="z. B. 20"; i.value=wert; i.addEventListener("input",()=>tun(i.value)); l.appendChild(i); return l; }
const fotoTiefe=()=>{ const t=zahlLesen(FOTO.tiefe); return t>=UMRISS_TIEFE[0]&&t<=UMRISS_TIEFE[1]?t:0; };
// Was daraus wird – nur beim Start; aus einer offenen Karte heraus steht das schon fest
function fotoZiel(){ const D=FOTO, box=$("fotoZiel"); if(!box||D.e) return; const fokus=document.activeElement&&box.contains(document.activeElement)?document.activeElement.id:""; box.innerHTML="";
  box.append(segment("Was soll daraus werden?",FOTO_ZIELE,D.ziel,v=>{ D.ziel=v; fotoZiel(); }));
  if(D.ziel!=="schublade"||!D.umriss) return;
  // Vorschlag: passt gerade um den Gegenstand; eigene Maße bleiben, auch wenn sich der Umriss noch ändert
  if(D.massVon!=="du"){ const [l,b]=fotoMasse(), t=fotoTiefe()||20; D.mass=[Math.ceil(l+20),Math.ceil(b+20),Math.ceil(t*.6+5)]; }
  const z=document.createElement("div"); z.className="nums"; ["Länge","Breite","Höhe"].forEach((n,i)=>z.append(fotoFeld("fotoMass"+i,`${n} (mm)`,D.mass[i],v=>{ D.mass[i]=zahlLesen(v)||0; D.massVon="du"; })));
  const p=document.createElement("p"); p.className="hint"; p.textContent="Maße der Einlage. Soll sie die ganze Schublade füllen: innen messen und 1 mm abziehen."; box.append(z,p); if(fokus&&$(fokus)) $(fokus).focus(); }
// Umriss mit den nachgemessenen Maßen: frei wird er im Ganzen skaliert, ein Rechteck neu gezeichnet
function fotoPunkte(){ const D=FOTO, g=umrissGroesse(D.umriss); if(D.form!=="rechteck") return D.laenge>0?umrissSkalieren(D.umriss,D.laenge/g[0]):D.umriss;
  return D.laenge>0||D.breite>0?umrissNormieren(rechteckPunkte(D.laenge||g[0],D.breite||g[1],D.rechteck.r)):D.umriss; }
const fotoMasse=()=>umrissGroesse(fotoPunkte());
const fotoBereit=()=>{ $("fotoFertig").disabled=!(FOTO.umriss&&fotoTiefe()); };

/* ---------- Foto laden ---------- */
async function fotoLaden(datei){ if(!datei) return; const lauf=++FOTO.lauf, url=URL.createObjectURL(datei); fotoMelden("Foto wird gelesen …");
  try{ const im=new Image(); im.src=url; await im.decode(); if(lauf!==FOTO.lauf) return;
    const f=Math.min(1,FOTO_SEITE/Math.max(im.naturalWidth,im.naturalHeight)), c=document.createElement("canvas"); c.width=Math.round(im.naturalWidth*f); c.height=Math.round(im.naturalHeight*f);
    const x=c.getContext("2d",{willReadFrequently:true}); x.drawImage(im,0,0,c.width,c.height); const d=x.getImageData(0,0,c.width,c.height);
    Object.assign(FOTO,{quelle:c,bild:{data:d.data,w:c.width,h:c.height},plus:0,laenge:0,breite:0,form:"frei",rechteck:null,umriss:null}); const E=blattFinden(FOTO.bild), w=c.width, h=c.height;
    FOTO.ecken=E||[[.15*w,.15*h],[.85*w,.15*h],[.85*w,.85*h],[.15*w,.85*h]]; FOTO.sicher=!!E; fotoZeichnen(); const L=$("fotoBild"); L.width=w; L.height=h; fotoRechnen(); }
  catch(err){ console.error(err); if(lauf===FOTO.lauf) fotoMelden("Das Foto lässt sich nicht öffnen. Nimm ein JPG oder PNG.",true); }
  finally{ URL.revokeObjectURL(url); } }

/* Ecken oder Papier geändert: neu entzerren; am Regler reicht eine neue Schwelle */
function fotoRechnen(){ const D=FOTO; D.umriss=D.roh=null;
  if(!D.sicher){ fotoMalen(); fotoBereit(); fotoMelden("Das Blatt wurde nicht sicher erkannt. Zieh die vier Punkte auf seine Ecken."); return; }
  if(!eckenGueltig(D.ecken)||!(D.blatt=blattEntzerren(D.bild,D.ecken,D.format))){ fotoMalen(); fotoBereit(); fotoMelden("Die vier Punkte müssen auf den Ecken des Blatts liegen.",true); return; }
  D.ab=blattAbweichung(D.blatt); D.kanten=blattKanten(D.blatt); const w=umrissWaehlen(D.blatt,D.ab,D.kanten); Object.assign(D,{art:w.art,schwelle:w.schwelle,form:w.form,rechteck:w.rechteck,unsicher:w.unsicher}); fotoZeichnen(); fotoUmriss(); }
function fotoUmriss(){ const D=FOTO; if(!D.ab||!D.sicher) return; let u=null;
  if(D.form==="rechteck"){ if(!D.rechteck) D.rechteck=rechteckUmgebend(umrissFinden(D.blatt,D.ab,D.schwelle,D.art,D.kanten)); u=D.rechteck&&rechteckUmriss(D.blatt,D.kanten,D.rechteck); } else u=umrissFinden(D.blatt,D.ab,D.schwelle*Math.exp(-D.plus*.13),D.art,D.kanten); D.roh=u&&u.pts; D.umriss=u&&umrissNormieren(u.pts);
  fotoMalen(); fotoBereit(); const l=$("fotoLaenge"), br=$("fotoBreite");
  if(!u){ if(l) l.value=""; fotoMelden("Auf dem Blatt ist kein Gegenstand zu erkennen. Schieb den Regler nach rechts oder nimm ein dunkleres Papier für helle Gegenstände.",true); return; }
  const g=umrissGroesse(D.umriss); if(!D.laenge) l.value=String(Math.round(g[0]*10)/10); if(br&&!D.breite) br.value=String(Math.round(g[1]*10)/10); fotoZiel();
  if(!u.rand&&(u.scharf<FOTO_SCHARF||(D.unsicher&&D.form==="frei"&&!D.plus))){ fotoMelden(`Unsicher: ${mmDE(Math.round(g[0]))} × ${mmDE(Math.round(g[1]))} mm. Vielleicht ist ein Schatten dabei oder es fehlt ein Stück. Prüfe die rote Linie. Hilft der Regler nicht: „Rechteck“ wählen und nachmessen, oder neu fotografieren – weiches Licht, kein Blitz, bei hellen Gegenständen farbiges Papier.`,true); return; }
  fotoMelden(u.rand?"Der Gegenstand liegt am Rand des Blatts. Leg ihn ganz aufs Papier oder nimm ein größeres Blatt.":`Erkannt: ${mmDE(Math.round(g[0]))} × ${mmDE(Math.round(g[1]))} mm. Prüfe die rote Linie.`,u.rand); }

/* ---------- Bild mit Blatt, Umriss und vier ziehbaren Ecken ---------- */
function fotoMalen(lupe=-1){ const D=FOTO, c=$("fotoBild"), x=c.getContext("2d"), b=Math.max(c.width,c.height)/300; x.drawImage(D.quelle,0,0);
  const weg=(P,farbe,breite)=>{ x.beginPath(); P.forEach((p,i)=>i?x.lineTo(...p):x.moveTo(...p)); x.closePath(); x.lineJoin="round"; x.lineWidth=breite*2; x.strokeStyle="#fff"; x.stroke(); x.lineWidth=breite; x.strokeStyle=farbe; x.stroke(); };
  weg(D.ecken,"#111",b*.6); if(D.roh) weg(D.roh.map(([X,Y])=>abbilden(D.blatt.H,X,Y)),"#e0182d",b*.9);
  if(lupe>=0){ const [X,Y]=D.ecken[lupe], R=Math.min(c.width,c.height)*.2, cx=X<c.width/2?c.width-R-b*2:R+b*2, cy=R+b*2, z=3; x.save(); x.beginPath(); x.arc(cx,cy,R,0,7); x.fillStyle="#888"; x.fill(); x.clip();
    x.drawImage(D.quelle,X-R/z,Y-R/z,2*R/z,2*R/z,cx-R,cy-R,2*R,2*R); x.lineWidth=b*.5; x.strokeStyle="#e0182d"; x.beginPath(); x.moveTo(cx-R,cy); x.lineTo(cx+R,cy); x.moveTo(cx,cy-R); x.lineTo(cx,cy+R); x.stroke(); x.restore(); x.beginPath(); x.arc(cx,cy,R,0,7); x.lineWidth=b; x.strokeStyle="#111"; x.stroke(); }
  document.querySelectorAll("#fotoRahmen .foto-ecke").forEach((k,i)=>{ k.style.left=D.ecken[i][0]/c.width*100+"%"; k.style.top=D.ecken[i][1]/c.height*100+"%"; k.style.visibility=lupe>=0&&i!==lupe?"hidden":""; }); }
{ const R=$("fotoRahmen");
  ["oben links","oben rechts","unten rechts","unten links"].forEach((n,i)=>{ const k=document.createElement("button"); k.type="button"; k.className="foto-ecke"; k.setAttribute("aria-label",`Ecke ${n}, mit den Pfeiltasten verschieben`); R.appendChild(k); let zieht=null;
    const setze=(x,y)=>{ const c=$("fotoBild"); FOTO.ecken[i]=[Math.max(0,Math.min(c.width,x)),Math.max(0,Math.min(c.height,y))]; FOTO.roh=null; };
    const fertig=()=>{ FOTO.sicher=true; FOTO.laenge=FOTO.breite=0; fotoRechnen(); };
    // Abstand zwischen Finger und Ecke beim Anfassen bleibt, damit der Finger die Ecke nicht verdeckt
    k.addEventListener("pointerdown",ev=>{ const r=$("fotoBild").getBoundingClientRect(), f=$("fotoBild").width/r.width; zieht={f,x:FOTO.ecken[i][0]-ev.clientX*f,y:FOTO.ecken[i][1]-ev.clientY*f,weg:false}; k.setPointerCapture(ev.pointerId); fotoMalen(i); });
    k.addEventListener("pointermove",ev=>{ if(!zieht) return; zieht.weg=true; setze(ev.clientX*zieht.f+zieht.x,ev.clientY*zieht.f+zieht.y); fotoMalen(i); });
    const los=()=>{ if(!zieht) return; const w=zieht.weg; zieht=null; if(w) fertig(); else fotoMalen(); }; k.addEventListener("pointerup",los); k.addEventListener("pointercancel",los);
    k.addEventListener("keydown",ev=>{ const d={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[ev.key]; if(!d) return; ev.preventDefault(); const s=ev.shiftKey?10:1; setze(FOTO.ecken[i][0]+d[0]*s,FOTO.ecken[i][1]+d[1]*s); fotoMalen(i); });
    k.addEventListener("keyup",ev=>{ if(ev.key.startsWith("Arrow")) fertig(); }); }); }

/* ---------- Übernehmen ---------- */
function fotoUebernehmen(){ const D=FOTO, tiefe=fotoTiefe(); if(!D.umriss||!tiefe) return;
  const pts=fotoPunkte(), lang=umrissGroesse(pts)[0]; let e=D.e; verlaufMerken(true);
  if(!e){ const k=state.kette; k.eingaben=[]; k.glieder=[]; halteartWaehlen(D.ziel==="halter"?"halter":"kiste"); e=gegenstaende(state.kette)[0]; }
  // In der Kiste liegt der Gegenstand wie im Foto; an der Wand und im Köcher steht ein flacher Gegenstand hochkant
  const g=grundVon(state.kette), flach=tiefe<lang&&g&&["formhalter","koecher"].includes(g.b);
  e.umriss={pts,tiefe,lage:e.umriss?e.umriss.lage:flach?"steht":"liegt"}; e.name="Umriss vom Foto"; e.h="du"; e.lizenz="eigen"; e.urheber=""; delete e.quelle; delete e.stand; netzMeldung="";
  if(!D.e&&D.ziel==="schublade"){ const x=state.kette.glieder.find(x=>x.op==="einlegen"), v=state.v[state.type]; x.p={...(x.p||{}),groesse:"eigen"}; ["L","B","H"].forEach((m,i)=>{ if(D.mass[i]>0) v[m]=D.mass[i]; }); }
  $("fotoDialog").close(); renderAll(); verlaufMerken(); }

$("fotoZu").addEventListener("click",()=>$("fotoDialog").close());
$("fotoDialog").addEventListener("close",()=>{ FOTO.lauf++; Object.assign(FOTO,{e:null,bild:null,quelle:null,blatt:null,ab:null,kanten:null,umriss:null,roh:null}); const c=$("fotoBild"); c.width=c.height=1; });
for(const [knopf,feld] of [["fotoAufnehmen","fotoKamera"],["fotoWaehlen","fotoDatei"],["fotoNeu","fotoDatei"]]) $(knopf).addEventListener("click",()=>{ if(knopf==="fotoNeu"){ const {e,tiefe,format}=FOTO; fotoOeffnen(e); Object.assign(FOTO,{tiefe,format}); return; } $(feld).click(); });
for(const id of ["fotoKamera","fotoDatei"]) $(id).addEventListener("change",ev=>{ const d=ev.target.files[0]; ev.target.value=""; fotoLaden(d); });
$("fotoFertig").addEventListener("click",fotoUebernehmen);
