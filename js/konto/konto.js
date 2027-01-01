/* ---------- Konto-Fenster: Anmeldung, Teile-Datenbank, eigene Projekte (Prompt 116) ----------
   Die App bleibt ohne Konto vollständig nutzbar, auch die Teile der Datenbank (Prompt 238). Mit Konto: eigene Projekte speichern.
   Ein Projekt enthält Arbeitsschritte, Werte, Anordnung und die aufbereiteten STL-Netze – nicht den Chat und nicht den Drucker.
   Ohne Adresse in konfig.js erscheint nichts davon. */
const KONTO={bereich:"teile", form:"anmelden", teile:null, projekte:null, suche:"", gruppe:"", meldung:"", fehler:false, laeuft:false, wiederher:null, loeschen:"", email:"", registrieren:false, offen:null};   // offen: false = die Datenbank gibt die Teile ohne Anmeldung (noch) nicht frei; dann wie früher zuerst anmelden
                          // registrieren: „Neues Konto anlegen“ nur zeigen, wenn Supabase es erlaubt (Prompt 117)
const el=(tag,klasse,text)=>{ const e=document.createElement(tag); if(klasse) e.className=klasse; if(text!=null) e.textContent=text; return e; };
const kontoKnopf=(text,klick,klasse="btn small")=>{ const b=el("button",klasse,text); b.type="button"; b.disabled=KONTO.laeuft; b.addEventListener("click",klick); return b; };
// Eine Aufgabe ausführen: Meldung zeigen, Knöpfe sperren, Fehler in Worten
async function kontoTun(text,f){
  if(KONTO.laeuft) return; KONTO.laeuft=true; KONTO.meldung=text; KONTO.fehler=false; kontoZeichnen();
  try{ const m=await f(); KONTO.meldung=typeof m==="string"?m:""; }
  catch(e){ KONTO.meldung=e.message; KONTO.fehler=true; }
  KONTO.laeuft=false; kontoZeichnen(); kontoStartKnopf();
}
const kontoMelden=t=>{ KONTO.meldung=t; const m=document.querySelector("#konto .konto-meldung"); if(m) m.textContent=t; };
async function kontoLaden(){
  if(!DB.sitzung) return;
  await dbRolle();
  [KONTO.teile,KONTO.projekte]=await Promise.all([dbLesen("teile","select=*&order=kategorie,name"),dbLesen("projekte","select=id,name,geaendert&order=geaendert.desc")]);
}
// Prompt 238: die Teile ohne Anmeldung holen
async function teileOffenLaden(){
  try{ KONTO.teile=await dbLesen("teile","select=*&order=kategorie,name"); KONTO.offen=true; }
  catch(e){ if(e.status!==401&&e.status!==403) throw e; KONTO.offen=false; } }
const ohneKonto=()=>!DB.sitzung&&KONTO.bereich==="teile"&&KONTO.offen!==false;   // Teile ansehen, nicht angemeldet
/* zurueck (Prompt 131): aus der Suche geöffnet – nach dem Anmelden schließt sich das Fenster, die Treffer stehen wieder da */
function kontoOeffnen(bereich,zurueck=false){
  if(bereich) KONTO.bereich=bereich; KONTO.meldung=""; KONTO.loeschen=""; KONTO.suche=KONTO.gruppe=""; KONTO.zurueck=zurueck;
  if(!$("konto").open) $("konto").showModal(); kontoZeichnen();
  if(KONTO.wiederher) return;
  if(DB.sitzung) return kontoTun("Wird geladen …",async()=>{ try{ await kontoLaden(); }catch(e){ if(!DB.sitzung) KONTO.bereich="konto"; throw e; } });   // Anmeldung abgelaufen: Formular zeigen
  if(KONTO.bereich==="teile") kontoTun("Wird geladen …",teileOffenLaden);
  if(!KONTO.registrieren) dbRegistrierungOffen().then(an=>{ if(!an) return; KONTO.registrieren=true;
    const w=document.querySelector("#konto .konto-wege"); if(w&&!DB.sitzung&&KONTO.form==="anmelden"&&!KONTO.laeuft) w.prepend(kontoKnopf("Neues Konto anlegen",()=>kontoFormular("neu"),"konto-link")); }).catch(()=>{});   // nur den Knopf ergänzen, Eingetipptes bleibt stehen
}
function kontoZeichnen(){
  const w=$("kontoInhalt"); w.innerHTML="";
  $("kontoTitel").textContent=KONTO.wiederher?"Neues Passwort":DB.sitzung||ohneKonto()?"Datenbank":({neu:"Neues Konto anlegen",mail:"Passwort vergessen"})[KONTO.form]||"Anmelden";
  const m=el("p","konto-meldung"+(KONTO.fehler?" fehler":""),KONTO.meldung); m.setAttribute("role",KONTO.fehler?"alert":"status");
  if(KONTO.wiederher) return w.append(kontoPasswortForm(),m);
  const t=el("div","seg konto-wahl"); t.setAttribute("role","group"); t.setAttribute("aria-label","Bereich");
  const bereiche=DB.sitzung?[["teile","Teile"],["projekte","Projekte"],["konto","Konto"]]:[["teile","Teile"],["konto","Anmelden"]];
  for(const [id,name] of bereiche){ const b=el("button","",name); b.type="button"; b.setAttribute("aria-pressed",String(DB.sitzung?KONTO.bereich===id:(id==="teile")===(KONTO.bereich==="teile"))); b.addEventListener("click",()=>{ KONTO.bereich=id; KONTO.loeschen=""; if(!KONTO.laeuft) KONTO.meldung=""; if(!DB.sitzung&&id==="teile"&&!KONTO.teile&&!KONTO.laeuft) return kontoTun("Wird geladen …",teileOffenLaden); kontoZeichnen(); }); t.appendChild(b); }
  if(!DB.sitzung) return ohneKonto()?w.append(t,m,...kontoTeile()):w.append(...(KONTO.offen===false?[]:[t]),...kontoAnmeldung(),m);
  w.append(t,m,...(KONTO.bereich==="teile"?kontoTeile():KONTO.bereich==="projekte"?kontoProjekte():kontoEinstellungen()));
}

/* ---------- Anmelden, Registrieren, Passwort ---------- */
// Prompt 220: Nach dem Wechsel steht der Cursor im E-Mail-Feld statt auf „Schließen“
function kontoFormular(form){ KONTO.form=form; KONTO.meldung=""; KONTO.fehler=false; kontoZeichnen(); const i=document.querySelector("#konto .konto-form input"); if(i) i.focus(); }
const kontoPasswortGut=p=>{ if(p.length<10) throw new Error("Das Passwort ist zu kurz. Nimm mindestens 10 Zeichen."); };
function kontoFeld(name,typ,auto,wert=""){ const l=el("label","konto-feld",name), i=el("input"); i.type=typ; i.autocomplete=auto; i.required=true; i.value=wert; i.maxLength=typ==="password"?72:254; if(auto==="new-password") i.minLength=10; l.appendChild(i); return [l,i]; }
function kontoAnmeldung(){
  const neu=KONTO.form==="neu", mail=KONTO.form==="mail", f=el("form","konto-form");
  const [le,ie]=kontoFeld("E-Mail","email","username",KONTO.email), [lp,ip]=kontoFeld(neu?"Passwort (mindestens 10 Zeichen)":"Passwort","password",neu?"new-password":"current-password");
  ie.addEventListener("input",()=>{ KONTO.email=ie.value; });
  f.append(le); if(!mail) f.append(lp);
  if(neu){ const p=el("p","hint","Gespeichert werden deine E-Mail-Adresse, dein verschlüsseltes Passwort und was du selbst speicherst – in Frankfurt. Du kannst alles jederzeit löschen. "); p.appendChild(datenschutzLink()); f.append(p); }
  const s=el("button","btn primary",mail?"Link schicken":neu?"Konto anlegen":"Anmelden"); s.type="submit"; s.disabled=KONTO.laeuft; f.append(s);
  f.addEventListener("submit",ev=>{ ev.preventDefault(); const e=ie.value.trim(), p=ip.value; KONTO.email=e;
    if(mail) return kontoTun("Wird geschickt …",async()=>{ await dbPasswortMail(e); KONTO.form="anmelden"; return "Gibt es zu dieser Adresse ein Konto, ist jetzt eine Mail mit einem Link unterwegs."; });
    if(neu) return kontoTun("Konto wird angelegt …",async()=>{ kontoPasswortGut(p); const a=await dbRegistrieren(e,p); KONTO.form="anmelden"; if(a&&a.access_token){ dbSitzung(a); await kontoLaden(); return "Dein Konto ist angelegt."; } return "Fast fertig: Klick auf den Link in der Mail, die wir dir geschickt haben. Danach kannst du dich anmelden."; });
    kontoTun("Wird angemeldet …",async()=>{ await dbAnmelden(e,p); if(KONTO.zurueck){ KONTO.zurueck=false; KONTO.teile=null; $("konto").close(); setTimeout(renderAll); return; } if(KONTO.bereich==="konto") KONTO.bereich="teile"; await kontoLaden(); }); });
  const wahl=el("div","konto-wege"), weg=(text,form)=>wahl.appendChild(kontoKnopf(text,()=>kontoFormular(form),"konto-link"));
  if(KONTO.form!=="anmelden") weg("Zur Anmeldung","anmelden"); else { if(KONTO.registrieren) weg("Neues Konto anlegen","neu"); weg("Passwort vergessen","mail"); }
  return [el("p","hint",mail?"Wir schicken dir einen Link für ein neues Passwort.":KONTO.offen===false?"Mit Konto kannst du fertige Teile laden und eigene Projekte speichern. Alles andere geht auch ohne.":"Mit Konto kannst du eigene Projekte speichern. Alles andere geht auch ohne."),f,wahl];
}
const datenschutzLink=()=>{ const a=el("a","","Datenschutz"); a.href="datenschutz.html"; a.target="_blank"; a.rel="noopener"; return a; };
function kontoPasswortForm(){
  const f=el("form","konto-form"), [l,i]=kontoFeld("Neues Passwort (mindestens 10 Zeichen)","password","new-password"), s=el("button","btn primary","Passwort speichern"); s.type="submit"; s.disabled=KONTO.laeuft; f.append(l,s);
  f.addEventListener("submit",ev=>{ ev.preventDefault(); const p=i.value; kontoTun("Wird gespeichert …",async()=>{ kontoPasswortGut(p); await dbPasswortSetzen(p,KONTO.wiederher); KONTO.wiederher=null; KONTO.form="anmelden"; return "Gespeichert. Melde dich jetzt mit dem neuen Passwort an."; }); });
  return f;
}
/* Links aus den Mails kommen mit Angaben hinter „#“ zurück. Eine Bestätigung meldet nicht automatisch an: Sonst könnte ein
   untergeschobener Link jemanden unbemerkt in ein fremdes Konto bringen. */
function kontoRuecksprung(){
  const h=new URLSearchParams(location.hash.slice(1)), typ=h.get("type"), fehler=h.get("error_code")||h.get("error"); if(!typ&&!fehler) return;
  history.replaceState(null,"",location.pathname+location.search); if(!dbBereit()) return;
  if(startOffen()) startSchliessen();
  if(typ==="recovery"&&h.get("access_token")){ dbSitzung(null); KONTO.wiederher=h.get("access_token"); kontoOeffnen("konto"); }
  else { kontoOeffnen("konto"); KONTO.fehler=!!fehler; KONTO.meldung=fehler?"Der Link ist abgelaufen oder wurde schon benutzt. Fordere einen neuen an.":"Deine E-Mail-Adresse ist bestätigt. Du kannst dich jetzt anmelden."; kontoZeichnen(); }
}

/* ---------- Teile ---------- */
const kontoMasse=m=>Array.isArray(m)&&m.length===3?m.map(x=>mmDE(Math.round(x*10)/10)).join(" × ")+" mm":"";
/* Prompt 246 (Variante C): Kacheln mit Bild, darüber Suche und Gruppen. Die Gruppen fassen die Kategorien der Datenbank nur für die Anzeige
   zusammen; unbekannte Kategorien stehen unter „Weitere“. Ein Tipp auf die Kachel lädt das Teil. Beschreibung und – nur für die Administratorin –
   „Löschen“ klappen mit dem Info-Knopf unter der Reihe auf. */
const TEIL_GRUPPEN=[["Gegenstände",["Gegenstände"]],["Boxen und Gehäuse",["Boxen","Gehäuse"]],["Aufhängen",["Aufhängen","Halter"]],["Nutprofile",["Nutprofile"]],["Verbinder und Winkel",["Verbinder","Winkel"]],["Rohr, Kabel, Möbel",["Rohr und Kabel","Tisch und Möbel"]],["Weitere",[]]];
const teilGruppe=t=>(TEIL_GRUPPEN.find(g=>g[1].includes(t.kategorie))||TEIL_GRUPPEN[TEIL_GRUPPEN.length-1])[0];
// Für die Suche: klein, „oe“ = „ö“, „skadis“ findet „SKÅDIS“, „20x20“ findet „20 × 20“
const suchText=s=>s.toLowerCase().replace(/ä/g,"ae").replace(/ö/g,"oe").replace(/ü/g,"ue").replace(/ß/g,"ss").replace(/ø/g,"o").normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/\s*×\s*|(\d)\s*x\s*(?=\d)/g,"$1x");
// Trennstellen für lange Wörter in schmalen Kacheln
const teilTrennen=s=>s.replace(/(\p{L}{4})(?=(?:aufhänger|dreher|durchführung|abdeckung|einsatz|werkzeug|verbinder|karten|träger|schrauber|bedienung|profil|schelle|domen|deckel|leiste)(?!\p{L}))/gu,"$1\u00ad");
function kontoTeile(){
  const aus=[], T=KONTO.teile; if(!T) return aus;
  if(!T.length) aus.push(el("p","hint","Noch keine Teile in der Datenbank."));
  else {
    const kopf=el("div","teil-filter"), such=el("input"), wahl=el("div","teil-gruppen"), zahl=el("p","teil-zahl"), liste=el("div","teil-liste"), knoepfe=[];
    such.type="search"; such.placeholder="Teil suchen"; such.setAttribute("aria-label","Teil suchen"); such.autocomplete="off"; such.enterKeyHint="search"; such.value=KONTO.suche; such.disabled=KONTO.laeuft;
    such.addEventListener("input",()=>{ KONTO.suche=such.value; fuellen(); });
    such.addEventListener("keydown",ev=>{ if(ev.key==="Enter"){ ev.preventDefault(); such.blur(); } });
    wahl.setAttribute("role","group"); wahl.setAttribute("aria-label","Gruppe"); zahl.setAttribute("role","status");
    const waehlen=g=>{ KONTO.gruppe=g; fuellen(); nachOben(); };
    const nachOben=()=>{ const k=$("konto"), zu=zahl.offsetTop-kopf.offsetHeight-k.querySelector(".konto-kopf").offsetHeight;   /* zum Anfang der Gruppe; die Suche steht beim Scrollen fest, deshalb von der Zeile darunter aus gerechnet */
      if(k.scrollTop>zu) k.scrollTop=zu; };
    for(const g of ["",...TEIL_GRUPPEN.map(x=>x[0])]){ const b=kontoKnopf("",()=>{ waehlen(g); b.scrollIntoView({block:"nearest",inline:"center"}); },""); knoepfe.push([g,b]); wahl.append(b); }
    const fuellen=()=>{
      const worte=suchText(KONTO.suche).split(/\s+/).filter(Boolean), finde=f=>T.filter(t=>{ const x=suchText(f(t)); return worte.every(w=>x.includes(w)); });
      let treffer=finde(t=>t.name+" "+t.kategorie+" "+teilGruppe(t)); if(!treffer.length) treffer=finde(t=>t.name+" "+t.beschreibung);   // erst im Namen, sonst in der Beschreibung
      for(const [g,b] of knoepfe){ const n=g?treffer.filter(t=>teilGruppe(t)===g).length:treffer.length; b.textContent=`${g||"Alle"} ${n}`; b.setAttribute("aria-pressed",String(KONTO.gruppe===g)); b.hidden=!!g&&!n&&KONTO.gruppe!==g; }
      const da=KONTO.gruppe?treffer.filter(t=>teilGruppe(t)===KONTO.gruppe):treffer;
      zahl.textContent=da.length?`${da.length} ${da.length===1?"Teil":"Teile"} · zum Laden antippen`:treffer.length?`Nichts in „${KONTO.gruppe}“ gefunden.`:"Nichts gefunden. Versuch ein anderes Wort.";
      liste.replaceChildren();
      if(!da.length&&treffer.length) liste.append(kontoKnopf("In allen Teilen suchen",()=>{ waehlen(""); such.focus(); }));
      for(const [g] of TEIL_GRUPPEN){ const a=da.filter(t=>teilGruppe(t)===g); if(!a.length) continue;
        if(!KONTO.gruppe) liste.append(el("h3","teil-gruppe",g));
        const ul=el("ul","teil-kacheln"); for(const t of a) ul.append(...teilKachel(t)); liste.append(ul); } };
    fuellen(); kopf.append(such,wahl); aus.push(kopf,zahl,liste); }
  if(DB.rolle==="admin") aus.push(kontoTeilNeu()); return aus;
}
function teilKachel(t){
  const li=el("li"), k=kontoKnopf("",()=>teilLaden(t),"teil-kachel"), admin=DB.rolle==="admin", m=kontoMasse(t.masse);
  k.setAttribute("aria-label",`${t.name}${m?", "+m:""} – laden`); k.append(vorschauFeld(t),el("strong","",teilTrennen(t.name)),el("small","",m.replace(/× /g,"×\u00a0").replace(" mm","\u00a0mm"))); li.append(k);
  const [zeile,info]=mitInfo(el("span"),t.name,t.beschreibung||(admin?"Noch keine Beschreibung.":""),"teil:"+t.id); if(!info) return [li];
  li.append(zeile.querySelector(".info-knopf")); const mehr=el("li","teil-mehr"); mehr.append(el("strong","",t.name),info);
  if(admin) mehr.append(kontoLoeschKnopf("t"+t.id,t.name,async()=>{ await dbLoeschen("teile",t.id); await dbDateienLoeschen("teile",[t.datei,vorschauPfad(t.datei)]); VORSCHAU.delete(t.datei); await kontoLaden(); return `„${t.name}“ ist gelöscht.`; }));
  return [li,mehr];
}

/* ---------- Vorschaubilder der Teile (Prompt 128) ----------
   Je Teil ein kleines PNG (160 × 160 px) in der Ablage „teile“ unter vorschau/<Name>.png. Es entsteht im Browser beim
   Hochladen; für ältere Teile erzeugt die Administratorin die fehlenden mit einem Knopf. Die Datenbank bleibt unverändert,
   die Zugriffsregeln der Ablage gelten auch für die Bilder (lesen: alle, schreiben: Administration). */
const VORSCHAU=new Map();   // datei → Object-URL, "" = kein Bild, Promise = wird geladen
const vorschauPfad=d=>"vorschau/"+d.replace(/\.stl$/i,"")+".png";
let vorschauLaeuft=0; const vorschauWarten=[];
function vorschauFeld(t){
  const f=el("div","konto-bild"); f.dataset.vorschau=t.datei; f.setAttribute("aria-hidden","true");
  const u=VORSCHAU.get(t.datei);
  if(typeof u==="string"){ if(u) f.appendChild(Object.assign(el("img"),{src:u,alt:""})); return f; }
  if(!u) VORSCHAU.set(t.datei,new Promise(ok=>{ vorschauWarten.push(()=>dbDateiLaden("teile",vorschauPfad(t.datei)).then(b=>URL.createObjectURL(b),()=>"").then(x=>{ VORSCHAU.set(t.datei,x); vorschauEinsetzen(t.datei); ok(x); })); vorschauWeiter(); }));
  return f;
}
// höchstens vier Bilder gleichzeitig laden
function vorschauWeiter(){ while(vorschauLaeuft<4&&vorschauWarten.length){ vorschauLaeuft++; vorschauWarten.shift()().finally(()=>{ vorschauLaeuft--; vorschauWeiter(); }); } }
function vorschauEinsetzen(datei){ const u=VORSCHAU.get(datei); if(!u) return;
  for(const f of document.querySelectorAll(".konto-bild")) if(f.dataset.vorschau===datei&&!f.firstChild) f.appendChild(Object.assign(el("img"),{src:u,alt:""})); }
// Bild aus der STL: grün, schräg von vorne oben, durchsichtiger Hintergrund (passt zu hell und dunkel)
let vorschauR=null;
function vorschauBild(puffer){
  const g=new THREE.BufferGeometry(); g.setAttribute("position",new THREE.Float32BufferAttribute(stlLesen(puffer),3));
  g.computeVertexNormals(); g.computeBoundingBox(); g.computeBoundingSphere(); const c=g.boundingBox.getCenter(new THREE.Vector3()); g.translate(-c.x,-c.y,-c.z);
  if(!vorschauR){ vorschauR=new THREE.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true}); vorschauR.setPixelRatio(1); vorschauR.setSize(320,320); vorschauR.setClearColor(0x000000,0); }
  const sc=new THREE.Scene(), mat=new THREE.MeshStandardMaterial({color:0xa4d63a,roughness:.7,metalness:0,side:THREE.DoubleSide});
  sc.add(new THREE.Mesh(g,mat),new THREE.HemisphereLight(0xffffff,0x555555,.85)); const l=new THREE.DirectionalLight(0xffffff,.7); l.position.set(1,-2,3); sc.add(l);
  const r=g.boundingSphere.radius, k=new THREE.PerspectiveCamera(30,1,r/10,r*20); k.up.set(0,0,1); k.position.set(r*2.1,-r*2.9,r*2.3); k.lookAt(0,0,0);
  vorschauR.render(sc,k); g.dispose(); mat.dispose();
  const cv=Object.assign(document.createElement("canvas"),{width:160,height:160}), x=cv.getContext("2d"); x.imageSmoothingQuality="high"; x.drawImage(vorschauR.domElement,0,0,160,160);
  return new Promise((ok,nein)=>cv.toBlob(b=>b?ok(b):nein(new Error("Vorschaubild")),"image/png"));
}
async function vorschauSpeichern(datei,puffer){ const b=await vorschauBild(puffer); await dbDateiSpeichern("teile",vorschauPfad(datei),b,"image/png");
  const alt=VORSCHAU.get(datei); if(typeof alt==="string"&&alt) URL.revokeObjectURL(alt); VORSCHAU.set(datei,URL.createObjectURL(b)); }
// Nur Administratorin: Bilder für Teile ohne Vorschau nachträglich erzeugen
function vorschauErgaenzen(){ kontoTun("Vorschaubilder werden gesucht …",async()=>{
  const da=new Set(await dbDateiListe("teile","vorschau")), fehlt=KONTO.teile.filter(t=>!da.has(vorschauPfad(t.datei).slice(9)));
  for(const [i,t] of fehlt.entries()){ kontoMelden(`Vorschaubild ${i+1} von ${fehlt.length}: „${t.name}“ …`); await vorschauSpeichern(t.datei,await (await dbDateiLaden("teile",t.datei)).arrayBuffer()); }
  return fehlt.length?`${fehlt.length} Vorschaubilder erzeugt.`:"Alle Teile haben schon ein Vorschaubild."; }); }
// Löschen immer in zwei Schritten: erst „Löschen“, dann „Wirklich löschen?“
function kontoLoeschKnopf(key,name,tun){ const frage=KONTO.loeschen===key, b=kontoKnopf(frage?"Wirklich löschen?":"Löschen",()=>{ if(!frage){ KONTO.loeschen=key; kontoZeichnen(); const n=document.querySelector("#konto .sicher"); if(n) n.focus(); return; } KONTO.loeschen=""; kontoTun("Wird gelöscht …",tun); },"btn small"+(frage?" sicher":"")); b.setAttribute("aria-label",frage?`${name} wirklich löschen`:`${name} löschen`); return b; }
function teilLaden(t){ kontoTun(`„${t.name}“ wird geladen …`,async()=>{
  const b=await dbDateiLaden("teile",t.datei); verlaufMerken(true); kontoMelden("Teil wird aufbereitet …");
  // Immer ein neues Netz: Ein schon geladenes bleibt für „Rückgängig“ erhalten
  /* Prompt 196: Ein Teil aus „Gegenstände“ ist kein Modell zum Ändern, sondern etwas zum Hineinlegen oder Halten. Steht schon
     ein Bauteil für einen Gegenstand im Bauplan (Box, Köcher, Halter …), kommt er dazu; sonst wird eine Box für ihn angelegt. */
  let e; state.projekt=null;
  /* Prompt 198: wie die Karte unter „Eingaben“ – Box und Köcher legen ihn hinein, Konsole, Leiste und Halter halten ihn
     (vorher wurde aus einer Konsole eine Box). Nur ohne passenden Grundkörper (keiner, Adapter, Schild, Fuß) eine neue Box. */
  if(t.kategorie==="Gegenstände"){ const k=state.kette, g=grundVon(k), H=g&&HALTEARTEN.find(h=>h.grund===g.b&&g.b!=="formhalter");
    const halten=g&&!H&&!(KAT_B[g.b].querschnitte||["wandplatte","fuss"].includes(g.b));
    if(!(g&&lageVon(k)==="gegenstand")&&!halten){ if(!H) state.kette=ketteLeer(); halteartWaehlen(H?H.id:"kiste"); }
    const kk=state.kette; e=gegenstaende(kk).find(x=>!NETZE.has(x.id)&&!x.name)||netzHinzufuegen("gegenstand","du",true); e.rolle="gegenstand"; kk.wahl=e.id; }
  else { state.kette.eingaben=state.kette.eingaben.filter(e=>e.art!=="netz"); e=netzAlsBauteil(); }
  await netzLaden(e,new File([b],t.name.replace(/[\\/:*?"<>|]/g,"")+".stl"),kontoMelden);
  e.lizenz=t.lizenz; e.urheber=t.urheber; e.h="du"; ketteMeldung=""; eingabeZu.clear(); state.schritt="anpassen"; renderAll(); verlaufMerken(); $("konto").close(); window.scrollTo({top:0}); }); }
/* Nur Administratorin: ein Teil anlegen – oder alle Startteile auf einmal (teile.json zusammen mit den STL-Dateien wählen) */
function kontoTeilNeu(){
  const d=el("details","konto-neu"), i=el("input"); d.append(el("summary","","Teile hinzufügen (nur Administratorin)"));
  d.append(el("p","hint","Einzelnes Teil: eine STL wählen. Mehrere auf einmal: die STL-Dateien zusammen mit ihrer teile.json wählen. Die STL wird unverändert gespeichert (höchstens 10 MB)."));
  i.type="file"; i.multiple=true; i.accept=".stl,.json"; i.setAttribute("aria-label","Dateien wählen"); d.append(i);
  const f=el("form","konto-form"); f.hidden=true; d.append(f);
  i.addEventListener("change",async()=>{ const dateien=[...i.files], j=dateien.find(x=>/\.json$/i.test(x.name)), stls=dateien.filter(x=>/\.stl$/i.test(x.name));
    if(j) return kontoTun("Teile werden hochgeladen …",async()=>{ let liste; try{ liste=JSON.parse(await j.text()); if(!Array.isArray(liste)) throw 0; }catch(e){ throw new Error("Die teile.json ist nicht lesbar."); }
      const da=new Set(KONTO.teile.map(t=>t.datei)); let n=0; const fehlt=[];
      for(const t of liste){ if(da.has(t.datei)) continue; const s=stls.find(x=>x.name===t.datei); if(!s){ fehlt.push(t.datei); continue; } kontoMelden(`${t.name} wird hochgeladen …`); await teilSpeichern(s,t); n++; }
      await kontoLaden(); return `${n} Teile hochgeladen.${fehlt.length?" Nicht dabei: "+fehlt.join(", "):""}`; });
    f.innerHTML=""; f.hidden=stls.length!==1; if(stls.length!==1) return; const s=stls[0];
    const feld=(name,wert,max)=>{ const [l,x]=kontoFeld(name,"text","off",wert); x.maxLength=max; f.append(l); return x; };
    const n=feld("Name",s.name.replace(/\.stl$/i,"").replace(/_/g," "),80), k=feld("Kategorie","",40), b=feld("Beschreibung","",600), u=feld("Urheber","",80), l=el("label","konto-feld","Lizenz"), w=el("select");
    for(const x of ["cc-by","cc0","cc-by-sa","cc-by-nc"]){ const o=el("option","",LIZENZ_KURZ[x]); o.value=x; w.append(o); } l.append(w); const ok=el("button","btn small primary","Hochladen"); ok.type="submit"; f.append(l,ok);
    f.onsubmit=ev=>{ ev.preventDefault(); const t={name:n.value.trim(),kategorie:k.value.trim(),beschreibung:b.value.trim(),urheber:u.value.trim(),lizenz:w.value,
        datei:(n.value.toLowerCase().replace(/ä/g,"ae").replace(/ö/g,"oe").replace(/ü/g,"ue").replace(/ß/g,"ss").replace(/[^a-z0-9]+/g,"_").replace(/^_|_$/g,"").slice(0,60)||"teil")+"_"+Date.now().toString(36)+".stl"};
      kontoTun("Teil wird hochgeladen …",async()=>{ await teilSpeichern(s,t); await kontoLaden(); return `„${t.name}“ ist in der Datenbank.`; }); }; });
  d.append(kontoKnopf("Fehlende Vorschaubilder erzeugen",vorschauErgaenzen));
  return d;
}
async function teilSpeichern(datei,t){
  if(datei.size>10485760) throw new Error(`${datei.name} ist größer als 10 MB.`);
  const puffer=await datei.arrayBuffer(), bb=netzBox({pos:stlLesen(puffer)});   // liest die STL und prüft sie damit zugleich
  await dbDateiSpeichern("teile",t.datei,puffer);
  try{ await dbAnlegen("teile",{name:t.name,beschreibung:t.beschreibung||"",kategorie:t.kategorie||"Sonstiges",lizenz:t.lizenz||"cc-by",urheber:t.urheber||"",datei:t.datei,groesse:datei.size,masse:[0,2,4].map(i=>Math.round((bb[i+1]-bb[i])*10)/10)}); }
  catch(e){ try{ await dbDateienLoeschen("teile",[t.datei]); }catch(x){} throw e; }
  try{ await vorschauSpeichern(t.datei,puffer); }catch(e){ console.warn("Vorschaubild",e); }   // ohne Bild bleibt das Teil trotzdem nutzbar
}

/* ---------- Eigene Projekte ---------- */
const projektVorhanden=()=>!!grundVon(state.kette)||!!netzEingabe(state.kette);
function kontoProjekte(){
  const aus=[], P=KONTO.projekte; if(!P) return aus;
  if(projektVorhanden()){ const f=el("form","konto-form konto-speichern"), offen=state.projekt&&P.find(p=>p.id===state.projekt.id), [l,i]=kontoFeld("Aktuelles Teil speichern als","text","off",offen?offen.name:projektName()); i.maxLength=80;
    const z=el("div","konto-wege"), s=el("button","btn small primary",offen?"Speichern":"Im Konto speichern"); s.type="submit"; s.disabled=KONTO.laeuft; z.append(s);
    if(offen) z.append(kontoKnopf("Als neues Projekt",()=>{ if(f.reportValidity()) projektSpeichern(i.value.trim(),null); }));
    f.append(l); if(state.kette.eingaben.some(e=>e.art==="netz"&&!e.umriss&&NETZE.has(e.id))) f.append(el("p","hint","Deine STL wird dabei in dein Konto hochgeladen. Nur du kannst sie in der App sehen."));
    f.append(z); f.addEventListener("submit",ev=>{ ev.preventDefault(); projektSpeichern(i.value.trim(),offen?offen.id:null); }); aus.push(f); }
  else aus.push(el("p","hint","Sobald du ein Teil angefangen hast, kannst du es hier speichern."));
  const ul=el("ul","konto-liste");
  for(const p of P){ const li=el("li"), s=el("div","konto-text"); s.append(el("strong","",p.name),el("small","","Gespeichert am "+new Date(p.geaendert).toLocaleString("de-DE",{dateStyle:"medium",timeStyle:"short"})));
    li.append(s,kontoKnopf("Öffnen",()=>projektOeffnen(p.id)),kontoLoeschKnopf("p"+p.id,p.name,async()=>{ await projektDateienWeg(p.id,[]); await dbLoeschen("projekte",p.id); if(state.projekt&&state.projekt.id===p.id) state.projekt=null; await kontoLaden(); return `„${p.name}“ ist gelöscht.`; })); ul.appendChild(li); }
  if(P.length) aus.push(ul); return aus;
}
function projektName(){ const g=grundVon(state.kette), e=netzEingabe(state.kette); return (g?KAT_B[g.b].name:e&&e.name?e.name.replace(/\.stl$/i,""):"Mein Teil").slice(0,80); }
const projektPfad=(id,netz)=>`${DB.sitzung.user.id}/${id}_${netz.replace(/[^A-Za-z0-9_-]/g,"")}.stl`;
async function projektDateienWeg(id,behalten){ const weg=(await dbEigeneDateien()).filter(p=>p.includes("/"+id+"_")&&!behalten.includes(p)); await dbDateienLoeschen("eigene",weg); }
// Prompt 265: Netze, die nur ein anderes Teil im Kasten oder an der Wand braucht (nicht der aktuelle Bauplan), jedes einmal
function teilNetze(plan,netze){ const da=new Set(netze.map(e=>e.nv)), aus=[]; for(const it of alleTeile(plan)) for(const e of bauNetze(it.bau)) if(!da.has(e.nv)){ da.add(e.nv); aus.push(e); } return aus; }
function projektSpeichern(name,id){ if(!name) return; kontoTun("Wird gespeichert …",async()=>{
  const netze=state.kette.eingaben.filter(e=>e.art==="netz"&&e.name&&!e.umriss), ohne=netze.find(e=>!NETZE.has(e.id)), weitere=teilNetze(state.plan,netze);
  if(ohne) throw new Error(`Die STL „${ohne.name}“ ist nach dem Neuladen nicht mehr da. Lade sie zuerst neu.`);
  const {schritt,kette,page,type,format,farben,last,plan,v}=state, inhalt=clone({version:1,schritt,kette,page,type,format,farben,last,plan,v});
  delete inhalt.kette.chatGrenzen; delete inhalt.kette.chat;   // Texte aus dem Chat bleiben im Browser
  const laden=async(pid,pfade)=>{ for(const e of netze){ kontoMelden(`„${e.name}“ wird hochgeladen …`); const pf=projektPfad(pid,e.id); await dbDateiSpeichern("eigene",pf,stl(NETZE.get(e.id).basis)); pfade.push(pf); }
    for(const e of weitere){ const d=NETZ_STAENDE.get(e.nv); if(!d) throw new Error(`Die STL „${e.name}“ ist nach dem Neuladen nicht mehr da. Lade sie zuerst neu.`); kontoMelden(`„${e.name}“ wird hochgeladen …`); const pf=projektPfad(pid,"teil-"+e.nv); await dbDateiSpeichern("eigene",pf,stl(d.basis)); pfade.push(pf); }
    return pfade; };
  // Vorhandenes Projekt: erst die Dateien, dann die Zeile – bricht es dazwischen ab, bleibt der alte Stand nutzbar
  let p=null;
  if(id&&(await dbLesen("projekte","select=id&id=eq."+id)).length){ const pfade=await laden(id,[]); p=await dbAendern("projekte",id,{name,inhalt}); if(p) await projektDateienWeg(id,pfade); }
  // Neues Projekt: klappt es nicht ganz, bleibt nichts Halbes zurück
  if(!p){ p=await dbAnlegen("projekte",{name,inhalt}); const pfade=[];
    try{ await laden(p.id,pfade); }catch(err){ try{ await dbDateienLoeschen("eigene",pfade); await dbLoeschen("projekte",p.id); }catch(x){} throw err; } }
  state.projekt={id:p.id}; speichern(); await kontoLaden(); return `„${name}“ ist gespeichert.`; }); }
function projektOeffnen(id){ kontoTun("Projekt wird geöffnet …",async()=>{
  const p=(await dbLesen("projekte","select=id,name,inhalt&id=eq."+id))[0]; if(!p) throw new Error("Das Projekt gibt es nicht mehr.");
  // Erst alle Dateien holen, dann das aktuelle Teil ersetzen
  const netze=((p.inhalt.kette||{}).eingaben||[]).filter(e=>e.art==="netz"&&e.name&&!e.umriss), dateien=[];
  for(const e of netze){ kontoMelden(`„${e.name}“ wird geladen …`); dateien.push(await dbDateiLaden("eigene",projektPfad(p.id,e.id))); }
  const weitere=teilNetze(p.inhalt.plan,netze), mehr=[]; for(const e of weitere){ kontoMelden(`„${e.name}“ wird geladen …`); mehr.push(await dbDateiLaden("eigene",projektPfad(p.id,"teil-"+e.nv))); }
  verlaufMerken(true); sicherungLaeuft=true;   // bis alles geladen ist, überschreibt nichts die Teile
  try{
  for(const q in state.plan) state.plan[q]={...state.plan[q],items:[],sel:null,edit:null,on:false};
  zahlHinweis=null; state.v=clone(DEFAULTS); state.kette=ketteLeer(); state.chat=[]; zustandLesen(p.inhalt); state.projekt={id:p.id}; ketteMeldung=""; netzMeldung=""; eingabeZu.clear();
  // Die Nummern der Netze bleiben die alten: Daran erkennen die Teile im Kasten ihre Gegenstände
  const datei=(e,x)=>new File([x],/\.stl$/i.test(e.name)?e.name:e.name+".stl"), legen=async(e,x)=>{ const alt=e.nv, d=await netzLaden(e,datei(e,x),kontoMelden); if(alt){ NETZ_STAENDE.delete(d.nv); d.nv=e.nv=alt; NETZ_STAENDE.set(alt,d); netzHalten.add(alt); } netzSichern(d,true); };
  const plan=state.plan, eigen={kette:state.kette,type:state.type,page:state.page,v:clone(state.v)}; for(const e of alleTeile(plan).flatMap(it=>bauNetze(it.bau))) netzHalten.add(e.nv);
  { const leer=clone(plan); for(const P of Object.values(leer)) Object.assign(P,{items:[],sel:null,edit:null,on:false}); state.plan=leer; }
  for(let i=0;i<weitere.length;i++){ state.kette={...ketteLeer(),eingaben:[clone(weitere[i])]}; await legen(state.kette.eingaben[0],mehr[i]); }
  state.kette=eigen.kette; for(let i=0;i<netze.length;i++){ const e=state.kette.eingaben.find(x=>x.id===netze[i].id); if(e) await legen(e,dateien[i]); }
  await teileWiederherstellen(plan); Object.assign(state,eigen,{plan}); await netzeWiederherstellen(false);
  } finally { sicherungLaeuft=false; netzHalten.clear(); }
  if(!schrittErreichbar(state.schritt)) state.schritt="wunsch"; else if(state.schritt==="wunsch") state.schritt="anpassen";
  planCamera(); renderAll(); verlaufMerken(true); $("konto").close(); window.scrollTo({top:0}); }); }

/* ---------- Konto: Auskunft, Abmelden, Löschen ---------- */
function kontoEinstellungen(){
  const p=el("p","konto-wer",DB.sitzung.user.email), r=el("small","",DB.rolle==="admin"?"Administratorkonto":"Nutzerkonto"); p.append(el("br"),r);
  const z=el("div","konto-wege"); z.append(kontoKnopf("Abmelden",()=>kontoTun("Wird abgemeldet …",async()=>{ await dbAbmelden(); KONTO.teile=KONTO.projekte=null; KONTO.email=""; return "Du bist abgemeldet."; })),kontoKnopf("Meine Daten herunterladen",kontoAuskunft));
  const d=el("details","konto-neu"); d.append(el("summary","","Konto löschen"),el("p","hint","Löscht dein Konto, alle deine Projekte und STL-Dateien sofort und endgültig. Das lässt sich nicht rückgängig machen."));
  const frage=KONTO.loeschen==="konto"; if(frage) d.open=true;
  d.append(kontoLoeschKnopf("konto","Konto",async()=>{ await dbKontoLoeschen(); KONTO.teile=KONTO.projekte=null; KONTO.email=""; state.projekt=null; return "Dein Konto und alle deine Daten sind gelöscht."; }));
  const h=el("p","hint"); h.append(datenschutzLink()); return [p,z,d,h];
}
// Alle eigenen Daten als ZIP: daten.json und die STL-Dateien
function kontoAuskunft(){ kontoTun("Daten werden zusammengestellt …",async()=>{
  const [profil,projekte,dateien]=await Promise.all([dbLesen("profile","select=*"),dbLesen("projekte","select=*"),dbEigeneDateien()]), enc=new TextEncoder();
  const files=[{name:"daten.json",data:enc.encode(JSON.stringify({email:DB.sitzung.user.email,profil:profil[0],projekte},null,2))}];
  for(const d of dateien) files.push({name:d.split("/")[1],data:new Uint8Array(await (await dbDateiLaden("eigene",d)).arrayBuffer())});
  saveFile("fit-the-space-meine-daten.zip",new Blob([zipOhneKompression(files)],{type:"application/zip"})); return "Deine Daten sind heruntergeladen."; }); }

/* ---------- Einstieg ---------- */
function kontoStartKnopf(){ const b=$("kontoStart"); if(!b) return; b.hidden=$("kontoSpeichern").hidden=$("seitenende").hidden=!dbBereit();
  b.querySelector("small").textContent=DB.sitzung?`Angemeldet als ${DB.sitzung.user.email}`:"Fertige Teile laden, eigene Projekte speichern"; }
$("kontoStart").addEventListener("click",()=>kontoOeffnen("teile"));
$("kontoSpeichern").addEventListener("click",()=>kontoOeffnen("projekte"));
$("kontoZu").addEventListener("click",()=>$("konto").close());
$("konto").addEventListener("click",e=>{ if(e.target===$("konto")) $("konto").close(); });
// Tasten im Fenster (z. B. Strg+Z) sollen das Teil dahinter nicht verändern
$("konto").addEventListener("keydown",e=>e.stopPropagation());
kontoStartKnopf(); kontoRuecksprung();
