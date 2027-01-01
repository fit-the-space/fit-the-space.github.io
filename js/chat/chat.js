/* ---------- Chat: Schritt Wunsch und „Änderung per Chat“ im Schritt Anpassen ----------
   Der Chat schlägt vor, die Kette entscheidet (docs/design-und-uebernahme.md 3.4):
   Antwort des Vermittlers → Kette probeweise aufbauen → pruefeKette → übernehmen (Herkunft „vom Chat“) oder ablehnen mit
   Nennung des Glieds; dann ist alles wie vorher. Grenzen stehen in der Blase und am Glied der Kette.
   state.chat = [{von:"du"|"app", text, ort, …}] – bleibt nur im Browser. */
let chatNr=0;   // Prompt 217: Nummer der laufenden Anfrage; nach „Neu beginnen“ zählt eine alte Antwort nicht mehr
function chatAbbrechen(){ chatNr++; chatWartet=false; }
let chatWartet=false, chatNeu=new Set(), chatNeuUhr=null, chatAnzahl=-1;
const CHAT_MAX=30;
const AUSFALL_TEXT="Der Chat ist gerade nicht erreichbar. Du kannst den Bauplan selbst zusammenstellen.";
const ABLEHNEN_ALT="Bauschritt weglassen oder im Schritt Anpassen selbst ergänzen.";

/* Prompt 218: Wann es weitergeht, weiß der Vermittler (versuche: bis) – nur sagen, wenn die Angabe brauchbar ist */
function ausfallText(v){ v=Array.isArray(v)?v:[]; const ms=Math.min(...v.map(x=>Date.parse(x&&x.bis)-Date.now()).filter(x=>x>0&&x<=3600e3)), m=Math.ceil(ms/6e4);
  return AUSFALL_TEXT+(isFinite(ms)?` In etwa ${m<2?"einer Minute":m+" Minuten"} geht es voraussichtlich wieder.`:v.length?" Versuche es in ein paar Minuten noch einmal.":navigator.onLine===false?" Prüfe deine Internetverbindung.":""); }
/* Prompt 218: Wer weiterbaut, während die Antwort unterwegs ist, verliert nichts: Der Vorschlag wartet dann auf einen Klick */
const bauStand=()=>{ const k=state.kette, v=state.v[state.type]||{}; return JSON.stringify([k.eingaben.map(e=>[e.id,e.rolle,e.anzahl]),k.glieder.map(x=>[x.id,x.op||x.b,x.p]),k.anzahl||1,state.type,Object.keys(v).filter(q=>q[0]!=="_").sort().map(q=>v[q])]); };
/* ---------- Senden ---------- */
function chatSenden(ort,feld){
  const text=feld.value.trim(); if(!text||chatWartet) return;
  if(text.length>KONFIG.wunschMax){ feld.setCustomValidity(`Höchstens ${KONFIG.wunschMax} Zeichen.`); feld.reportValidity(); return; }
  // Verlauf: die letzten Texte vor diesem Wunsch (ohne Ausfall-Hinweise)
  const verlauf=state.chat.filter(m=>!m.ausfall&&!m.limit&&m.text).slice(-KONFIG.verlaufMax).map(m=>({von:m.von,text:m.text}));
  state.chat.push({von:"du",text,ort}); feld.value=""; feldHoehe(feld); chatWartet=true; renderChat(); speichern();
  // Prompt 271: „Box 2 soll 80 mm lang sein“ macht die App selbst – oder sie wählt die Box aus und fragt dann
  let frage=text; if(ort==="anpassen"){ let b=null; try{ b=boxBefehl(text); }catch(e){ console.error(e); } if(b&&b.nachricht){ chatWartet=false; antwortEintragen(b.nachricht,ort); return; } if(b&&b.text) frage=b.text; }
  const nr=++chatNr; let stand=null; setTimeout(()=>{ stand=bauStand(); },300);   // erst nach dem laufenden Neuberechnen
  vermittlerFragen(frage,verlauf,ort).then(r=>{
    if(nr!==chatNr) return; chatWartet=false;
    // Prompt 179: Im Schritt Anpassen ist der Text eine Änderung am bestehenden Bauplan (siehe ketteAufbauen)
    if(r.ok&&ort==="anpassen") r.d._aenderung={text:frage,textZahlen:zahlenAus(frage),alteZahlen:zahlenAus(verlauf.map(m=>m.text).join(" "))};
    if(r.ok&&stand!==null&&stand!==bauStand()&&(state.kette.glieder.length||state.kette.eingaben.length)){
      antwortEintragen({von:"app",ort,text:"Du hast inzwischen selbst weitergebaut. Deshalb habe ich meinen Vorschlag noch nicht übernommen. Er würde deinen Bauplan ändern.",wartend:{d:r.d,text:frage},gesprungen:ort==="wunsch"&&state.schritt!=="wunsch"},ort); return; }
    antwortEintragen(r.ok?antwortVerarbeiten(r.d,ort,frage):{von:"app",ort,ausfall:r.art==="ausfall",limit:r.art==="limit",text:r.art==="ausfall"?ausfallText(r.versuche):r.text,versuche:r.versuche},ort);
  });
}
function wartendenUebernehmen(m){ const i=state.chat.indexOf(m); if(chatWartet||i<0||!m.wartend) return; verlaufMerken(true); state.chat.splice(i,1); const n=antwortVerarbeiten(m.wartend.d,m.ort,m.wartend.text); if(m.ort==="wunsch"&&state.schritt!=="wunsch") n.gesprungen=true; antwortEintragen(n,m.ort); }
function antwortEintragen(m,ort){
    // Prompt 106: Hat der Chat im Schritt Wunsch etwas gebaut, geht es gleich dorthin, wo man es bearbeitet (Schritt Anpassen).
    // Die Antwort steht dann dort unter „Änderung per Chat“.
    const springen=ort==="wunsch"&&m.uebernommen&&!m.abgelehnt&&state.schritt==="wunsch"&&schrittErreichbar("anpassen");
    if(springen) m.gesprungen=true;
    // Prompt 108: Neue Stückzahl bei offenem Kasten (oder Wand): die Teile gleich hineinlegen
    if(m.anzahlNeu&&!springen){ renderAll(); const diff=stueckzahlInAnordnung(), n=Math.abs(diff); if(n){ const A=planArt();
      m.abweichungen=[...(m.abweichungen||[]),`${n} ${n>1?"Teile":"Teil"} ${A.kind==="wand"?(diff>0?"an die Wand gehängt":"von der Wand genommen"):diff>0?"in den Kasten gelegt":"aus dem Kasten genommen"}`]; } }
    state.chat.push(m); if(state.chat.length>CHAT_MAX) state.chat=state.chat.slice(-CHAT_MAX);
    /* Prompt 191: Die Antwort muss man sehen – sie sagt, was übernommen wurde und was nicht ging. Bisher landete sie am Handy
       unter der Fußleiste (nach dem Sprung wurde zum Bauplan gescrollt, die Antwort stand weit darunter). Jetzt wird sie ins
       Bild geholt; scroll-padding in style.css hält sie frei von Vorschau und Fußleiste. Seit Prompt 217 auch am Computer: Dort lag
       sie nach dem Sprung ebenfalls unter dem Bildrand. */
    const antwortZeigen=()=>setTimeout(()=>{ const b=[...document.querySelectorAll(".chat-log .blase.app, .blase.app")].filter(x=>x.offsetParent).pop(); if(!b) return;
      b.scrollIntoView({block:"nearest",behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth"}); },60);
    if(springen){ schrittWechseln("anpassen"); antwortZeigen(); }
    else { renderAll(); antwortZeigen(); } speichern();
}

/* Schild (Prompt 68): Dafür ist nie ein Netz nötig und es trägt immer eine Beschriftung, auch wenn das Sprachmodell etwas
   anderes vorschlägt oder schreibt. Platten mit Operation (z. B. Kanal für ein Kabel) bleiben, wie sie sind. */
function schildVorbereiten(d){
  const kv=d.kette, g=grundVon(state.kette);
  if(!kv||!kv.glieder.some(x=>x.id==="wandplatte")||kv.glieder.some(x=>BOX_GRUND.includes(x.id))||kv.glieder.some(x=>KATALOG.operationen[x.id])) return false;
  kv.lage="mass"; kv.eingaben=(kv.eingaben||[]).filter(e=>e.art!=="netz"); d.fehlt=(d.fehlt||[]).filter(f=>f!=="netz"); d.suchbegriff="";
  if(!(g&&g.b==="wandplatte"&&!hatZusatz(state.kette,"beschriftung"))&&!kv.glieder.some(x=>x.id==="beschriftung")) kv.glieder=[...kv.glieder,{id:"beschriftung",werte:[]}];
  return true;
}
/* Reiner Suchwunsch (Prompt 71, „such mir eine Vase“): keine Glieder, aber ein Suchbegriff. Die Kette wird „Modell ändern“
   mit leerem Netz (Rückgängig holt die alte zurück), die App wechselt zu Anpassen und sucht gleich in der Datenbank. */
function suchwunsch(d,ort){
  const kv=d.kette||{}; if((kv.glieder||[]).length||!d.suchbegriff||kv.lage!=="modell") return null;
  verlaufMerken(true); state.kette.eingaben=state.kette.eingaben.filter(e=>e.art!=="netz");   // neues, leeres Netz für den Treffer
  netzAlsBauteil("chat"); eingabeZu.clear(); state.kette.chatGrenzen=[];
  setTimeout(()=>sucheAusChat(d.suchbegriff),0);
  // Prompt 94: Eine Grenze (z. B. Räder drehen sich nicht) steht trotzdem in der Blase
  return {von:"app",ort,text:d.antwort,anbieter:d.anbieter,modell:d.modell,grenzen:d.grenzen||[],fehlt:[],suchbegriff:d.suchbegriff,gesucht:true,versuche:d.versuche};
}
/* Prompt 104: Was im Wunsch ausdrücklich steht, aber im Vorschlag fehlt, ergänzt die App selbst – das Sprachmodell schreibt
   manchmal „Stapelrand hinzugefügt“, lässt ihn in der Kette aber weg. Nur eindeutige Wörter, nicht bei „ohne“, „kein“, „nicht“.
   Die Stückzahl („3 Stück“, „drei Kisten“) kennt die Kette selbst (state.kette.anzahl); das Sprachmodell liefert sie nicht. */
const WUNSCH_ZUSATZ=[["stapelrand",/stapelbar|stapeln|stapelrand/i],["deckel",/\b(mit|einen?|und)\s+(\S+\s+)?deckel\b|\bdeckel\s+(dazu|drauf|hinzu|obendrauf)/i]];
const verneint=(t,re)=>new RegExp(`\\b(ohne|keine?n?|nicht)\\s+(\\S+\\s+){0,2}\\S*(${re.source})`,"i").test(t);
const ZAHLWORT={ein:1,eine:1,einen:1,zwei:2,drei:3,vier:4,"fünf":5,sechs:6,sieben:7,acht:8,neun:9,zehn:10,elf:11,"zwölf":12};
/* Prompt 105: auch „3 bauteile“, „3 teile“, „drei Behälter“; eine Zahl allein („3“) gilt ebenfalls als Stückzahl */
const ZAHL_RE="(\\d{1,2}|eine?n?|zwei|drei|vier|fünf|sechs|sieben|acht|neun|zehn|elf|zwölf)";
const STUECK_RE=new RegExp(`(?:^|[^\\d,.a-zäöüß])(?<![x×]\\s{0,3})${ZAHL_RE}\\s*(?:(?:(?!fäch)[a-zäöüß]{3,}(?:e|en|er|es)\\s+){0,2}|)(?:[x×](?!\\s*\\d)|stücke?\\b|stk\\b|exemplare?\\b|(?:bau)?teile?\\b|kisten?\\b|kästen\\b|boxe?n?\\b|schalen?\\b|behälter\\b|halter\\b|schilder\\b|davon\\b|mal\\s+(?:drucken|bauen|haben)\\b)`,"i");
const zahlVon=w=>{ w=w.toLowerCase(); const n=ZAHLWORT[w]||parseInt(w,10); return n>=1&&n<=KETTE_ANZAHL_MAX?n:0; };
function stueckzahlAusText(t){
  t=String(t||""); const allein=t.match(/^\s*(\d{1,2})\s*[.!]?\s*$/); if(allein) return zahlVon(allein[1]);
  // Prompt 109: „bau mir 4“, „mach 2“, „druck mir noch drei“ – nur Verb und Zahl, sonst nichts (nicht „mach den rand 5“)
  const kurz=new RegExp(`^\\s*(?:bau|mach|druck|gib)\\w*\\s+(?:mir\\s+)?(?:noch\\s+|bitte\\s+)?${ZAHL_RE}\\s*(?:bitte)?\\s*[.!]?\\s*$`,"i").exec(t); if(kurz) return zahlVon(kurz[1]);
  // „in 4 Teile unterteilen“ oder „4 Fächer“ ist keine Stückzahl
  const unterteilt=/unterteil|aufteil|fach|fäch|trenn/i.test(t);
  for(const m of t.matchAll(new RegExp(STUECK_RE.source,"gi"))){ if(unterteilt&&/teil/i.test(m[0])) continue; if(/^ein/i.test(m[1])&&/(?:boxen|kisten|kästen|schalen|teile|stücke)$/i.test(m[0])) continue; return zahlVon(m[1]); }   // Prompt 217: „eine Reihe Boxen“ ist nicht eine Box
  // Prompt 107: Zahl hinter dem Wort – „anzahl der boxen 3“, „Stückzahl: 4“, „kisten 3“ (nicht „Kisten 40 mm“)
  const nach=new RegExp(`\\b(?:anzahl|stückzahl|menge|stück|stk|boxen|kisten|kästen|bauteile|teile|schalen|exemplare)\\b[^\\d]{0,20}?(?<![a-zäöüß])${ZAHL_RE}\\b(?!\\s*(?:mm|cm|m\\b|x|×|%|grad))`,"i").exec(t);
  if(nach&&/^ein/i.test(nach[1])&&!/anzahl|stückzahl|menge/i.test(nach[0])) return 0;   // Prompt 217: „Boxen für meine (eine) Schublade“ ist keine Stückzahl
  if(nach&&!(unterteilt&&/teile/i.test(nach[0]))) return zahlVon(nach[1]);
  return 0; }
/* Prompt 105: Was die Antwort des Chats verspricht („Sie sind stapelbar“, „3 Kisten“), muss auch gebaut werden. Die Stückzahl aus
   der Antwort gilt nur, wenn dieselbe Zahl auch im Wunsch steht (sonst könnte eine erfundene Zahl durchrutschen). */
function wunschAbgleichen(text,erg,sichern,antwort){
  const t=String(text||""), a=String(antwort||""), dazu=[], ausAntwort=[]; let geaendert=false;
  const vorAenderung=()=>{ if(sichern){ verlaufMerken(true); sichern=false; } };   // Rückgängig: Stand vor der Ergänzung
  for(const [b,re] of WUNSCH_ZUSATZ){ const k=state.kette, g=grundVon(k), Z=KAT_B[b];
    const imWunsch=re.test(t)&&!verneint(t,re), inAntwort=!imWunsch&&!re.test(t)&&re.test(a)&&!verneint(a,re);
    if(!(imWunsch||inAntwort)||hatZusatz(k,b)||!Z||!Z.bereit) continue;
    if(inAntwort) ausAntwort.push(Z.name);
    if(g?(Z.nurFuer&&!Z.nurFuer.includes(g.b)):!(Z.auchNetz&&netzEingabe(k))) continue;
    vorAenderung(); ketteMeldung=""; zusatzHinzufuegen(b,"chat");
    if(ketteMeldung){ weglassen(erg,Z.name,ketteMeldung.replace(/^[^:]+:\s*/,"")); ketteMeldung=""; }
    else if(hatZusatz(state.kette,b)){ dazu.push(Z.name); geaendert=true; } }
  const ausW=dazu.filter(x=>!ausAntwort.includes(x)), ausA=dazu.filter(x=>ausAntwort.includes(x));
  if(ausW.length) erg.abweichungen.push(`${ausW.join(" und ")} ergänzt – stand in deinem Wunsch`);
  if(ausA.length) erg.abweichungen.push(`${ausA.join(" und ")} ergänzt – stand in der Antwort`);
  let n=stueckzahlAusText(t); const k=state.kette;
  if(boxenGlied(k)&&!/stück|exemplar|gruppe|schachteln/i.test(t)) return geaendert;   // Prompt 271: „3 Boxen nebeneinander“ meint die Boxen der Schachtel, nicht die Stückzahl
  if(!n){ const na=stueckzahlAusText(a); if(na>1&&new RegExp(`(^|\\D)${na}(\\D|$)|\\b${Object.keys(ZAHLWORT).find(w=>ZAHLWORT[w]===na&&w.length>3)||"#"}\\b`,"i").test(t)) n=na; }
  if(n&&(grundVon(k)||netzEingabe(k))&&(n!==(k.anzahl||1)||n!==stueckzahlJetzt())){ vorAenderung(); k.anzahl=n; geaendert=true; erg.anzahlNeu=true; erg.abweichungen.push(`Stückzahl ${n} – steht unter „Ergebnis“`); }
  if(geaendert){ const neu=state.kette.glieder.filter(x=>x.h==="chat"&&dazu.includes((KG(x)||{}).name)).map(x=>x.id); for(const id of neu) chatNeu.add(id); }
  return geaendert;
}
/* Prompt 109: Grenzen, die die App selbst nachrechnet, kommen nicht vom Chat. Das Sprachmodell meldete „größer als der Bauraum“
   bei einer Box 40 × 40 × 40 mm (es dachte an alle Stücke zusammen). Ob ein Teil passt, zeigt die Laufende Prüfung mit echten Maßen. */
const GRENZEN_APP_PRUEFT=["ueber_bauraum"];
// „49 x 49 x 49“, „40 × 30 × 20 mm“, „4 x 3 x 2 cm“ → [L,B,H] in mm (sonst null)
function masseAusText(t){ const z="(\\d{1,4}(?:[.,]\\d+)?)", m=new RegExp(`${z}\\s*(?:mm|cm)?\\s*[x×]\\s*${z}\\s*(?:mm|cm)?\\s*[x×]\\s*${z}\\s*(mm|cm)?`,"i").exec(String(t||""));
  if(!m) return null; const f=m[4]&&m[4].toLowerCase()==="cm"?10:1; return [m[1],m[2],m[3]].map(x=>parseFloat(x.replace(",","."))*f); }
function bauraumNachrechnen(text,d,erg){
  const k=state.kette, g=grundVon(k), v=state.v[state.type], bed=[state.bed.x,state.bed.y,state.bed.z];
  if(!g||!v||!["L","B","H"].every(x=>typeof v[x]==="number")) return;
  const gew=masseAusText(text), passt=a=>((a[0]<=bed[0]&&a[1]<=bed[1])||(a[0]<=bed[1]&&a[1]<=bed[0]))&&a[2]<=bed[2];
  if(gew&&passt(gew)&&["L","B","H"].some((x,i)=>Math.abs(v[x]-gew[i])>0.05)){
    werteSetzen({id:g.b,werte:["L","B","H"].map((name,i)=>({name,zahl:gew[i],text:""}))},erg); }
  const jetzt=[v.L,v.B,v.H];
  if(/bauraum/i.test(d.antwort||"")&&passt(jetzt)){ const name=KAT_B[g.b]?KAT_B[g.b].name:"Bauteil", n=ketteAnzahl(k);
    d.antwort=`${n>1?`${n} × ${name}`:name} mit ${jetzt.map(x=>mmDE(x)).join(" × ")} mm. ${n>1?"Jedes Stück passt":"Das passt"} in den Bauraum (${bed.map(x=>mmDE(x)).join(" × ")} mm)${n>1?"; die App verteilt sie auf Druckbetten":""}.`; }
}
/* Prompt 182: „3 Fächer“ sind 3 Fächer insgesamt. Das Sprachmodell kennt nur die Kurznamen fx und fy und setzte beide auf 3
   (3 × 3 = 9 Fächer). Die App liest die Zahl selbst: „3 × 2 Fächer“ gilt wörtlich (längs × quer), eine Zahl allein wird so auf
   längs und quer verteilt, dass die Fächer möglichst gleichmäßig werden (3 → 3 × 1, 4 → 2 × 2, 12 → 4 × 3 je nach Box). */
function faecherAusText(t){ t=String(t||""); if(!/fäch|fach/i.test(t)||/\b(ohne|keine)\s+(\S+\s+)?(fäch|fach|trenn)/i.test(t)) return null;
  const zw=`(\\d{1,2}|${Object.keys(ZAHLWORT).join("|")})`;
  const paar=new RegExp(`${zw}\\s*(?:[x×]|mal)\\s*${zw}\\s*(?:\\S+\\s+)?(?:fäch|fach)`,"i").exec(t);
  if(paar){ const a=zahlVon(paar[1]), b=zahlVon(paar[2]); return a&&b?{fx:a,fy:b}:null; }
  const n=new RegExp(`(?:^|[^\\d,.×x])${zw}\\s+(?:\\S+\\s+)?(?:fächer|fächern|fach\\b)`,"i").exec(t)||new RegExp(`(?:fächer|fach)\\w*\\D{0,12}?${zw}\\b(?!\\s*(?:mm|cm|%))`,"i").exec(t);
  const z=n&&zahlVon(n[1]); return z?{n:z}:null; }
function faecherNachrechnen(text,erg){
  const g=grundVon(state.kette), v=state.v[state.type], f=faecherAusText(text);
  if(!g||!v||!f||!("fx" in v)||!("fy" in v)) return;
  const MAX=10; let fx=f.fx, fy=f.fy;
  if(f.n){ let best=null;
    for(let a=1;a<=Math.min(MAX,f.n);a++){ if(f.n%a) continue; const b=f.n/a; if(b>MAX) continue;
      const w=(v.L||1)/a, h=(v.B||1)/b, r=Math.max(w,h)/Math.min(w,h); if(!best||r<best.r-1e-9) best={a,b,r}; }
    if(!best){ erg.abweichungen.push(`${f.n} Fächer lassen sich nicht aufteilen – höchstens ${MAX} × ${MAX}`); return; }
    fx=best.a; fy=best.b; }
  fx=Math.min(MAX,fx); fy=Math.min(MAX,fy);
  if(v.fx===fx&&v.fy===fy) return;
  v.fx=fx; v.fy=fy; erg.uebernommen=true;
  if(f.n&&fx>1&&fy>1) erg.abweichungen.push(`${f.n} Fächer: ${fx} längs × ${fy} quer`);
}
/* Prompt 211: Maße eines Gegenstands aus dem Text lesen: „5 cm breit und 2 cm dick“, „Breite 5 cm, Höhe 18 cm“, „5 x 2 x 18 cm“
   → {B,T,H} in mm für den Köcher (Gegenstand steht aufrecht: Länge = Höhe). Jede Zahl gilt nur einmal. Unter zwei Maßen: null. */
function gegenstandMasse(t){ t=String(t||""); const m=worteMasse(t), zahl=x=>parseFloat(x.replace(",","."));   // worteMasse: boxen-chat.js
  const o={}; if(m.b!=null) o.B=m.b; if(m.d!=null) o.T=m.d; else if(m.l!=null&&m.h!=null) o.T=m.h; if(m.l!=null||m.h!=null) o.H=m.l??m.h;
  if(Object.keys(o).length>=2) return o;
  const drei=masseAusText(t); if(drei){ const [T,B,H]=[...drei].sort((a,b)=>a-b); return {B,T,H}; }
  const zwei=/(\d{1,4}(?:[.,]\d+)?)\s*(?:mm|cm)?\s*[x×]\s*(\d{1,4}(?:[.,]\d+)?)\s*(mm|cm)?/i.exec(t);
  if(zwei){ const f=(zwei[3]||"").toLowerCase()==="cm"?10:1, a=zahl(zwei[1])*f, b=zahl(zwei[2])*f; return {B:Math.max(a,b),T:Math.min(a,b)}; }
  return null; }
/* Prompt 211: „Halter für meine Fernbedienung, 5 cm breit und 2 cm dick“. Das Sprachmodell wählt dafür fast immer den Halter in der
   Form des Gegenstands, der eine STL braucht, und vergisst die Maße. Nennt der Text zwei oder drei Maße und ist kein Gegenstand
   geladen, wird daraus ein Köcher nach Maß. Wer Scan, STL, Foto oder „in seiner Form“ schreibt, bekommt weiter den Halter in seiner Form.
   „Ich habe keine STL“: Dann gelten die Maße aus einer früheren eigenen Nachricht. Liefert {masse} oder null. */
const FORM_RE=/scan|stl|foto|umriss|passgenau|(?:in|nach)\s+(?:seiner|ihrer|der|deren)\s+(?:genauen\s+)?form/i;
function halterNachMass(d,ort,text){
  const kv=d.kette, gl=(kv&&kv.glieder)||[], g=grundVon(state.kette), hat=id=>gl.some(x=>x.id===id);
  if(!(hat("formhalter")||(hat("koecher")&&(kv.lage==="gegenstand"||hat("gegenstueck"))))||gegenstaende(state.kette).some(e=>NETZE.has(e.id))) return null;
  const ohne=verneint(text,FORM_RE)||/nur mit (?:den )?maßen|ohne (?:scan|stl|foto)/i.test(text);
  if((FORM_RE.test(text)&&!ohne)||/akku|bohrmaschine/i.test(text)) return null;
  let masse=gegenstandMasse(text);
  if(!masse&&ohne) for(const m of state.chat.filter(m=>m.von==="du").reverse()) if((masse=gegenstandMasse(m.text))) break;
  const bleibt=ort==="anpassen"&&g&&g.b==="koecher"&&lageVon(state.kette)!=="gegenstand";   // Köcher nach Maß nicht gegen das Beispiel mit der Tasse tauschen
  if(!masse&&!bleibt) return null;
  kv.lage="mass"; kv.eingaben=(kv.eingaben||[]).filter(e=>e.art!=="netz"); d.fehlt=(d.fehlt||[]).filter(f=>f!=="netz"); d.suchbegriff="";
  kv.glieder=gl.filter(x=>!["gegenstueck","lose","fach","einlegen"].includes(x.id)).map(x=>x.id==="formhalter"?{id:"koecher",werte:[]}:x);
  return {masse}; }
function halterMasseSetzen(h,d,erg){ if(!h||!h.masse||erg.abgelehnt) return; const g=grundVon(state.kette); if(!g||g.b!=="koecher") return;
  werteSetzen({id:"koecher",werte:Object.entries(h.masse).map(([name,zahl])=>({name,zahl,text:""}))},erg);
  const v=state.v[state.type]; if(h.masse.H!=null) v.hs=v.H;   // Die Schale ist so hoch wie der Gegenstand (Standard des Köchers)
  const N={B:"breit",T:"tief",H:"hoch"}, da=Object.keys(N).filter(k=>h.masse[k]!=null), fehlt=Object.keys(N).filter(k=>h.masse[k]==null);
  d.antwort=`Hier ist ein Köcher für deinen Gegenstand: ${da.map(k=>`${mmDE(v[k])} mm ${N[k]}`).join(", ")}. Etwas Spiel und die Wand kommen außen dazu.`
    +(fehlt.length?` ${{B:"Die Breite",T:"Die Tiefe",H:"Die Höhe"}[fehlt[0]]} von ${mmDE(v[fehlt[0]])} mm ist angenommen. Trag bei „Maße“ die richtige ein.`:""); }
/* Prompt 211: Der Chat schreibt manchmal „Der Halter ist jetzt höher“, obwohl sein Vorschlag nichts ändert. Deshalb vergleicht die App
   den Bauplan vorher und nachher. Ist er gleich, steht das da; die Behauptung fällt weg. Antworten auf Fragen und Rückfragen bleiben. */
const bauplanStand=()=>{ const k=state.kette, v=state.v[state.type]||{};
  return JSON.stringify([state.type,k.lage,k.anzahl||1,k.eingaben.map(e=>[e.art,e.rolle,e.name]),k.glieder.map(x=>[x.op||x.b,Object.entries(x.p||{}).sort()]),Object.keys(v).filter(s=>s[0]!=="_"&&s!=="teile").sort().map(s=>[s,v[s]])]); };
const FRAGE_RE=/\?|^\s*(?:wie|was|warum|wieso|welche[rsnm]?|wo|wann|wer|kann|kannst|geht|gibt|ist|sind|passt)\b/i;
const BEHAUPTET_RE=/\b(?:jetzt|nun|geändert|angepasst|vergrößert|verkleinert|erhöht|hinzugefügt|entfernt|passe|mache|ändere|füge)(?![a-zäöü])/i;
function ehrlichAntworten(d,erg,text,vorher,hatGlieder){
  if(erg.abgelehnt||erg.anzahlNeu||bauplanStand()!==vorher) return; erg.unveraendert=true;
  const behauptet=BEHAUPTET_RE.test(d.antwort||"");
  if(((FRAGE_RE.test(text)||/\?/.test(d.antwort||""))&&!(hatGlieder&&behauptet))||(d.grenzen||[]).length||(erg.weggelassen||[]).length||!(hatGlieder||behauptet)) return;
  const g=grundVon(state.kette), beispiel=g&&g.b==="formhalter"&&!gegenstaende(state.kette).some(e=>NETZE.has(e.id));
  d.antwort=beispiel?"Das ändert hier noch nichts: Du siehst nur ein Beispiel mit einer Tasse. Lade zuerst deinen Gegenstand als Scan oder STL – oder schreib mir, wie breit, dick und hoch er ist."
    :"Am Bauplan hat sich nichts geändert. Schreib es genauer, z. B. mit einem Maß („80 mm hoch“), oder stell es oben selbst ein."; }
/* Prompt 214: Passt das vorgeschlagene Teil nicht auf das Druckbett, steht das direkt unter der Antwort (dieselbe Prüfung wie
   „Laufende Prüfung“). Bei Box und Schale hilft der Knopf „Unterteilen“. */
function chatZuGross(){ const k=state.kette; if(!grundVon(k)||k.glieder.some(x=>x.op==="unterteilen"||x.op==="boxen")) return "";
  try{ const m=build(state.type,state.v[state.type]), a=[]; if(m.beispiel) return ""; bedAlert(m,a); if(!a.length) return "";
    const b=state.bed, teilen=!/^Zu hoch/.test(a[0].kurz)&&!opMoeglich("unterteilen");
    return `Das Teil ist ${a[0].kurz[0].toLowerCase()+a[0].kurz.slice(1)} (${[b.x,b.y,b.z].map(x=>mmDE(x)).join(" × ")} mm). ${teilen?"Unterteile es oder bau mehrere kleinere.":"Mach es kleiner oder wähle unter „Laufende Prüfung“ deinen Drucker."}`; }
  catch(e){ return ""; } }
// Prompt 214: Nach einem Ausfall denselben Wunsch noch einmal senden, ohne ihn neu zu tippen
function nochmalSenden(m){ const i=state.chat.indexOf(m), du=state.chat[i-1]; if(chatWartet||!du||du.von!=="du") return;
  const feld=$(m.ort==="anpassen"?"chatFeldAnpassen":"chatFeldWunsch"), getippt=feld.value; state.chat.splice(i-1,2);
  feld.value=du.text; chatSenden(m.ort,feld); feld.value=getippt; feldHoehe(feld); }
/* Prompt 217: „4 Boxen für meine Schublade 40 × 30 × 6 cm“: Das Sprachmodell nahm das Maß der Schublade als Maß der Box. Die App liest
   das Maß der Schublade selbst: {L,B,H?,rest}; rest ist der Text ohne dieses Maß (darin kann noch das Maß der Box stehen). */
function schubladeAusText(t){ t=String(t||""); const S=/schublade|schubfach|regalfach/i.exec(t); if(!S) return null; const z="(\\d{1,4}(?:[.,]\\d+)?)", e=S.index+S[0].length;
  const M=[...t.matchAll(new RegExp(`${z}\\s*(mm|cm)?\\s*[x×]\\s*${z}\\s*(mm|cm)?(?:\\s*[x×]\\s*${z}\\s*(mm|cm)?)?`,"gi"))];
  const nach=M.find(m=>m.index>=e&&m.index-e<45&&!/box|schale|kiste|behälter/i.test(t.slice(e,m.index))), vor=M.find(m=>m.index<S.index&&/^\s*(?:große[nr]?\s*)?$/i.test(t.slice(m.index+m[0].length,S.index))), m=nach||vor;
  if(m){ const f=/cm/i.test([m[2],m[4],m[6]].join(""))?10:1, n=x=>parseFloat(x.replace(",","."))*f, o={L:n(m[1]),B:n(m[3])}; if(m[5]) o.H=n(m[5]);
    const h=!m[5]&&/(\d{1,3}(?:[.,]\d+)?)\s*(mm|cm)\s*hoch|höhe\s*(?:ist|von|:)?\s*(\d{1,3}(?:[.,]\d+)?)\s*(mm|cm)/i.exec(t.slice(m.index+m[0].length)); if(h) o.H=parseFloat((h[1]||h[3]).replace(",","."))*(/cm/i.test(h[2]||h[4])?10:1);
    return o.L>=50&&o.B>=50?{...o,rest:t.slice(0,m.index)+" "+t.slice(m.index+m[0].length)}:null; }
  const danach=t.slice(e), g=/box|schale|kiste|behälter/i.test(danach)?null:gegenstandMasse(danach);
  return g&&g.B>=50&&g.T>=50?{L:g.B,B:g.T,H:g.H,rest:t.slice(0,e)}:null; }
// Kasten auf die Schublade stellen, Boxen gleichmäßig aufteilen (mit etwas Luft) und – wenn der Kasten leer ist – gleich hineinlegen
function schubladeFuellen(S,d,erg,ort,text){ const k=state.kette, g=grundVon(k), v=state.v[state.type]; if(!S||erg.abgelehnt||!g||!["box","schale"].includes(g.b)||!v||state.page!=="box") return;
  const P=state.plan.box, gr=(x,a,b)=>Math.min(b,Math.max(a,x)), KL=gr(S.L,50,5000), KB=gr(S.B,50,5000), KH=S.H?gr(S.H,10,5000):0, luft=PLAN_ART.box.gap||0;
  const eigen=/\d\s*(?:mm|cm)?\s*[x×]\s*\d/.test(S.rest), mehrere=/\b(?:boxen|kisten|kästen|schalen|behälter)\b/i.test(text); let n=stueckzahlAusText(S.rest)||(ort==="anpassen"?ketteAnzahl(k):0), a=1, b=1;
  if(!eigen){ if(!n&&mehrere){ a=Math.ceil(KL/200); b=Math.ceil(KB/200); n=a*b; }
    else if(n>1){ let best=null; for(let i=1;i<=n;i++){ if(n%i) continue; const w=KL/i, h=KB/(n/i), r=Math.max(w,h)/Math.min(w,h); if(!best||r<best.r-1e-9) best={i,r}; } a=best.i; b=n/a; }
    const masse={L:Math.floor((KL-luft*(a+1))/a)-1,B:Math.floor((KB-luft*(b+1))/b)-1}; if(KH) masse.H=KH-1;
    werteSetzen({id:g.b,werte:Object.entries(masse).map(([name,zahl])=>({name,zahl,text:""}))},erg); }
  // Das Sprachmodell teilt manchmal zusätzlich jede Box („Unterteilen 2 × 2“ oder Fächer): Aus 4 Boxen würden 16 Stücke
  if(!eigen&&n>1){ if(!/unterteil/i.test(text)) k.glieder=k.glieder.filter(x=>!(x.op==="unterteilen"&&x.h==="chat")); if(g.b==="box"&&!/fach|fäch/i.test(text)&&"fx" in v){ v.fx=1; v.fy=1; } }
  n=Math.min(KETTE_ANZAHL_MAX,n||1); k.anzahl=n; P.L=KL; P.B=KB; if(KH) P.H=KH; shownArt=null; erg.uebernommen=true;
  const leer=!P.items.length; if(leer){ P.edit=null; P.on=true; planCamera(); kettenTeileHinzufuegen(n);
    if(matchMedia("(max-width: 820px)").matches){ P.on=false; P.sel=null; planCamera(); } }   // am Handy verdeckt der Kasten den Chat: dort bleibt das Einzelteil offen, damit man die Antwort sieht
  const name=n>1?"Boxen":"Box";
  d.antwort=`Der Kasten hat jetzt die Maße deiner Schublade: ${[KL,KB,...(KH?[KH]:[])].map(x=>mmDE(x)).join(" × ")} mm. ${leer?`Darin ${n>1?"stehen":"steht"}`:"Dafür habe ich gebaut:"} ${n>1?n:"eine"} ${name} mit ${n>1?"je ":""}${[v.L,v.B,v.H].map(x=>mmDE(x)).join(" × ")} mm${!eigen&&n>1?`, aufgeteilt ${a} × ${b}`:""}.${KH?"":` Die Höhe der Schublade kenne ich nicht, trag sie beim Kasten ein.`}`; }
/* Prompt 217: „Adapter 40 auf 50 mm“: Stehen die Durchmesser im Text (oder im Vorschlag), sind es zwei Kreise mit Maßfeld – nicht
   „Aus dem Scan“. Wer Scan oder STL schreibt, bekommt weiter den Scan. */
function adapterVorbereiten(d,text){ const gl=((d.kette||{}).glieder||[]).find(x=>x.id==="uebergang"); if(!gl||/scan|stl/i.test(text)) return null;
  const wert=n=>{ const w=(gl.werte||[]).find(w=>w.name===n); return w&&typeof w.zahl==="number"&&w.zahl>0?w.zahl:0; }, p=/eckig|rechteck|langloch|oval|\d\s*[x×]\s*\d/i.test(text)?null:/(\d{1,3}(?:[.,]\d+)?)\s*(mm|cm)?[^\d]{0,25}?(?:\b(?:auf|zu|und|nach|an)\b|[\/→-])[^\d]{0,25}?(\d{1,3}(?:[.,]\d+)?)\s*(mm|cm)?/i.exec(text);
  const f=p&&/cm/i.test([p[2],p[4]].join(""))?10:1, o=p?{a:parseFloat(p[1].replace(",","."))*f,b:parseFloat(p[3].replace(",","."))*f}:wert("aB")&&wert("bB")?{a:wert("aB"),b:wert("bB")}:null; if(!o) return null;
  d.fehlt=(d.fehlt||[]).filter(x=>x!=="querschnitt"); return {...o,ausText:!!p}; }
function adapterSetzen(A,d,erg){ if(!A||erg.abgelehnt||state.type!=="adapter") return; const v=state.v.adapter; for(const s of ["a","b"]) if(v[s+"Form"]==="scan"&&!v[s+"Scan"]) v[s+"Form"]="kreis";
  if(A.ausText&&!((v.aB===A.a&&v.bB===A.b)||(v.aB===A.b&&v.bB===A.a))) werteSetzen({id:"uebergang",werte:[{name:"aB",zahl:A.a,text:""},{name:"bB",zahl:A.b,text:""}]},erg);
  if(/scan|stl|datei/i.test(d.antwort||"")) d.antwort=`Hier ist dein Adapter: unten ${mmDE(v.aB)} mm, oben ${mmDE(v.bB)} mm Durchmesser. Ob er außen drüber oder innen hinein steckt, stellst du im Schritt Anpassen ein.`; }
function antwortVerarbeiten(d,ort,text){
  d.grenzen=(d.grenzen||[]).filter(g=>!GRENZEN_APP_PRUEFT.includes(g.grenze));
  const such=suchwunsch(d,ort); if(such) return such;
  const vorher=bauplanStand(), hatGlieder=!!((d.kette||{}).glieder||[]).length, halter=halterNachMass(d,ort,text), adapter=adapterVorbereiten(d,text), satz=satzVorbereiten(d,ort,text), schublade=satz?null:schubladeAusText(text);
  const schild=schildVorbereiten(d), leer=!((d.kette||{}).glieder||[]).length;
  const erg=vorschlagUebernehmen(d);
  // Bei einem leeren Vorschlag (nur Antwort) hat vorschlagUebernehmen nichts gesichert – dann sichert der Abgleich selbst
  if(!erg.abgelehnt&&(erg.uebernommen||leer)&&wunschAbgleichen(text,erg,leer,d.antwort)) erg.uebernommen=true;
  // Prompt 110: Das Sprachmodell rechnet manchmal alle Stücke zusammen und verkleinert dann die Maße („Vier Boxen mit 49 × 49 × 49 mm
  // passen nicht in den Bauraum … auf 49 × 49 × 40 mm begrenzt“). Jedes Stück wird einzeln gedruckt: genannte Maße, die in den
  // Bauraum passen, gelten wie gewünscht; eine Bauraum-Behauptung in der Antwort wird nur stehen gelassen, wenn das Teil wirklich nicht passt.
  if(!erg.abgelehnt&&!satz) bauraumNachrechnen(schublade?schublade.rest:text,d,erg);
  adapterSetzen(adapter,d,erg);
  if(!erg.abgelehnt) faecherNachrechnen(text,erg);
  halterMasseSetzen(halter,d,erg);
  if(satz) satzBauen(satz,d,erg,ort);   // Prompt 271: mehrere Boxen in verschiedenen Größen
  else if(ort==="anpassen"||BEHAUPTET_RE.test(d.antwort||"")) ehrlichAntworten(d,erg,text,vorher,hatGlieder);
  // Prompt 109: Hat die App die Stückzahl selbst gesetzt, das Sprachmodell aber nachgefragt („Möchtest du 4 Boxen …?“): keine Rückfrage stehen lassen
  if(erg.anzahlNeu&&/\?/.test(d.antwort||"")){ const g=grundVon(state.kette), name=g&&KAT_B[g.b]?KAT_B[g.b].name:"Bauteil";
    d.antwort=`Gern: ${ketteAnzahl(state.kette)} × ${name}, alle gleich. Die Stückzahl kannst du unter „Ergebnis“ ändern.`; }
  if(schild&&erg.uebernommen&&/\b(Scan|STL|Netz|Modell|Datei)/i.test(d.antwort||"")){ const t=state.v.wandplatte.text;
    d.antwort=`Hier ist dein Schild${t&&t!==SCHILD_TEXT?` mit „${t}“`:""}. Text, Größe und Schrift kannst du im Schritt Anpassen ändern.`; }
  if(hatGlieder||ort==="anpassen") schubladeFuellen(schublade,d,erg,ort,text);
  return {von:"app",ort,text:d.antwort,anbieter:d.anbieter,modell:d.modell,grenzen:d.grenzen||[],fehlt:d.fehlt||[],suchbegriff:d.suchbegriff||"",
    uebernommen:erg.uebernommen,zuGross:erg.uebernommen&&!erg.unveraendert?chatZuGross():"",unveraendert:!!erg.unveraendert,ohneStl:(grundVon(state.kette)||{}).b==="formhalter",abgelehnt:erg.abgelehnt,anzahlNeu:!!erg.anzahlNeu,imKasten:!!erg.imKasten,abweichungen:erg.abweichungen,weggelassen:erg.weggelassen||[],versuche:d.versuche};   // versuche: nur für Test und Protokoll, nicht angezeigt
}

/* ---------- Vorschlag übernehmen oder ablehnen ---------- */
const grenzeAusChat=g=>{ const G=KATALOG.grenzen[g.grenze]||{}; return {glied:g.glied,text:G.text||g.grenze,alternative:g.alternative||G.alternative||""}; };
function gliedName(id){
  const k=state.kette, e=k.eingaben.find(x=>x.id===id); if(e) return (KATALOG.eingaben[e.art]||{}).name||"Eingabe";
  const x=k.glieder.find(y=>y.id===id); return x&&KG(x)?KG(x).name:"Bauplan";
}
const katalogName=id=>(KAT_B[id]||KATALOG.operationen[id]||{}).name||id;

function vorschlagUebernehmen(d){
  const kv=d.kette||{lage:"keine",eingaben:[],glieder:[]}, erg={uebernommen:false,abgelehnt:null,abweichungen:[]};
  const grenzen=(d.grenzen||[]).map(grenzeAusChat);
  // Nur eine Antwort (z. B. eine Grenze wie beim Roboter): die Kette bleibt, die Grenze steht zusätzlich am Ergebnis
  if(!kv.glieder.length){ state.kette.chatGrenzen=grenzen; return erg; }
  verlaufMerken(true);   // Stand vor dem Vorschlag sichern (Rückgängig)
  const vorher=JSON.stringify({kette:state.kette,type:state.type,v:state.v}), altIds=new Set([...state.kette.eingaben,...state.kette.glieder].map(x=>x.id+"|"+(x.op||x.b||x.art)));
  const ablehnen=(glied,text,alternative)=>{ if(!erg.abgelehnt) erg.abgelehnt={glied,text,alternative:alternative||""}; };
  try{ ketteAufbauen(kv,erg,ablehnen,d._aenderung); }catch(e){ ablehnen("Bauplan","Der Vorschlag ließ sich nicht aufbauen.",ABLEHNEN_ALT); }
  if(!erg.abgelehnt){
    // Fehler an einem einzelnen Zusatz oder einer Operation: dieses Glied weglassen und neu prüfen; nur Fehler am Grundkörper,
    // an Eingaben oder an der ganzen Kette führen zur Ablehnung
    for(let runde=0;runde<6;runde++){ const pk=pruefeKette(state.kette), f=pk.fehler.find(f=>!f.warnung&&!nurNetzFehlt(f)); if(!f) break;
      const x=state.kette.glieder.find(y=>y.id===f.id), B=x&&KG(x);
      if(x&&B&&B.art!=="grundkoerper"&&!(B.pflicht&&grundVon(state.kette))){ weglassen(erg,B.name,f.text); state.kette.glieder=state.kette.glieder.filter(y=>y!==x); continue; }
      ablehnen(gliedName(f.id),f.text,f.alternative); break; } }
  if(erg.abgelehnt){   // alles wie vorher
    const o=JSON.parse(vorher); state.kette=o.kette; state.type=o.type; state.v=o.v; state.page=bereichVon(o.type); ketteMeldung="";
    erg.abweichungen=[]; return erg; }
  state.kette.chatGrenzen=grenzen; erg.uebernommen=true; ketteMeldung="";
  /* Prompt 196: Stapelbar und Steckdeckel gehen nicht zusammen – auch nicht, wenn der Chat beides setzt. Der Hinweis sagt nur dann
     „Rückgängig holt den Steckdeckel zurück“, wenn es vorher wirklich einen gab (Rückgängig nimmt den ganzen Vorschlag zurück). */
  { const v=state.v[state.type], o=JSON.parse(vorher), vo=o.v[o.type]||{};
    if(v&&v.stack&&hatZusatz(state.kette,"deckel")&&(v.lid==="steck"||ketteHinweis)){ v.lid=v.lid==="steck"?"einlege":v.lid;
      const warSteck=o.kette.glieder.some(x=>x.b==="deckel")&&!vo.stack&&vo.lid==="steck";
      ketteHinweis=warSteck?"Ein Stapelrand geht nicht mit einem Steckdeckel. Der Deckel ist jetzt ein Einlegedeckel, ein Schiebedeckel geht auch. „Rückgängig“ holt den Steckdeckel zurück.":"Ein Stapelrand geht nicht mit einem Steckdeckel. Der Deckel ist deshalb ein Einlegedeckel, ein Schiebedeckel geht auch."; } }
  // Adapter mit Scans: Fehlt der Querschnitt, kommen die Anschlüsse aus dem Scan (Laden im Schritt Anpassen)
  if((d.fehlt||[]).includes("querschnitt")&&state.type==="adapter"){ const v=state.v.adapter; for(const s of ["a","b"]) if(!v[s+"Scan"]) v[s+"Form"]="scan"; }
  // Neu übernommene Glieder kurz grün umrandet (bei reduzierter Bewegung bis zur nächsten Aktion)
  chatNeu=new Set([...state.kette.eingaben,...state.kette.glieder].filter(x=>!altIds.has(x.id+"|"+(x.op||x.b||x.art))||x.h==="chat").map(x=>x.id));
  clearTimeout(chatNeuUhr);
  if(!matchMedia("(prefers-reduced-motion: reduce)").matches) chatNeuUhr=setTimeout(()=>{ chatNeu.clear(); renderKette(); },1200);
  return erg;
}
function weglassen(erg,glied,grund){ erg.weggelassen=erg.weggelassen||[]; if(!erg.weggelassen.some(w=>w.glied===glied)) erg.weggelassen.push({glied,grund}); }
// Ein Netz, das noch geladen werden muss, ist kein Grund zur Ablehnung – es steht unter „fehlt“
function nurNetzFehlt(f){ if(f.glied==="operation") return false;   // Netz „Wird verändert“ und Grundkörper zugleich: nie durchlassen (Prompt 75)
  const e=state.kette.eingaben.find(x=>x.id===f.id); return !!(e&&e.art==="netz"&&!NETZE.get(e.id)&&!e.name); }

/* Prompt 179: Zahlen in einem Text („150 mm“, „6 cm“ → 6 und 60) – für den Abgleich mit älteren Chat-Nachrichten */
function zahlenAus(t){ const s=new Set();
  for(const m of String(t||"").matchAll(/(\d+(?:[.,]\d+)?)\s*(cm)?/gi)){ const n=parseFloat(m[1].replace(",",".")); if(!isFinite(n)) continue; s.add(n); if(m[2]) s.add(Math.round(n*100)/10); }
  return s; }
/* Prompt 179: „ohne Deckel“, „Beschriftung weg“, „entferne den Stapelrand“ – nur dann fällt ein Bauschritt bei einer Änderung weg */
const WEG_RE=/\b(ohne|keine?n?|weg|entfern\w*|lösch\w*|raus|streich\w*|nicht mehr)\b/i;
function wegGewuenscht(text,x){ const B=KG(x); if(!B||!WEG_RE.test(text)) return false; const t=String(text).toLowerCase();
  return [B.name,x.op||x.b,x.op&&typeof opText==="function"?opText(x):""].filter(Boolean).some(w=>{ w=String(w).toLowerCase(); return t.includes(w)||t.includes(w.split(/[\s(·]/)[0]); }); }

function ketteAufbauen(kv,erg,ablehnen,aend){
  const alt=state.kette, k=ketteLeer(); k.n=alt.n; if(alt.anzahl) k.anzahl=alt.anzahl; ketteMeldung="";
  // Prompt 79: Ein Ständer für einen Gegenstand ist die STL mit Fuß darunter (nicht mehr Fuß mit Mulde)
  if(kv.lage==="gegenstand"&&kv.glieder.some(g=>g.id==="fuss")){ kv.lage="modell";
    kv.glieder=[...kv.glieder.filter(g=>g.id!=="fuss"&&g.id!=="gegenstueck"),...(kv.glieder.some(g=>g.id==="vereinigen")?[]:[{id:"vereinigen",werte:[{name:"mit",zahl:0,text:"fuss"}]}])];
    kv.eingaben=(kv.eingaben||[]).map(e=>e.art==="netz"?{...e,rolle:"modell"}:e); }
  // Bisherige Werte merken: Was der Vorschlag nicht nennt, bleibt wie vorher (z. B. „mach sie 10 cm hoch“ ändert nur H)
  const altGrund=grundVon(alt), altV={...(state.v[state.type]||{})};
  // Prompt 179: Eine Änderung (Schritt Anpassen) ändert nur das Verlangte. Das Sprachmodell liefert die Kette oft unvollständig
  // („Mach die Wände 3 mm dick“ → nur die Box, ohne Deckel und Stapelrand) und nimmt Zahlen aus älteren Nachrichten wieder auf
  // (auch nach „Rückgängig“). Deshalb: fehlender Grundkörper und fehlende Bauschritte kommen aus dem bisherigen Bauplan
  // zurück – außer der Text verlangt ausdrücklich, sie wegzunehmen –, und Zahlen aus älteren Nachrichten, die nicht im neuen
  // Text stehen, gelten nicht.
  const boxNr=new Map(alt.eingaben.map(e=>[e,e.box]));   // Prompt 262: Zwischenstände haben erst 2 × 2 Boxen
  const behalten=new Set(), bxAlt=aend&&boxenGlied(alt), boxTeile=["einlegen","fach","unterteilen"];
  if(aend){ const istGrund=g=>KAT_B[g.id]&&KAT_B[g.id].art==="grundkoerper";
    if(altGrund&&!kv.glieder.some(istGrund)&&(!kv.lage||kv.lage==="keine"||kv.lage===lageVon(alt))) kv.glieder=[{id:altGrund.b,werte:[]},...kv.glieder];
    const neuG=kv.glieder.find(istGrund);
    if(neuG?(altGrund&&altGrund.b===neuG.id):!altGrund){ const rest=kv.glieder.filter(g=>!istGrund(g)), neuL=[];
      for(const x of alt.glieder){ const id=x.op||x.b; if(!id||(KAT_B[id]&&KAT_B[id].art==="grundkoerper")) continue;
        const i=rest.findIndex(g=>g.id===id); if(i>=0){ neuL.push(rest.splice(i,1)[0]); continue; }
        if(!wegGewuenscht(aend.text,x)){ neuL.push({id,werte:[]}); behalten.add(id); } }
      kv.glieder=[...(neuG?[neuG]:[]),...neuL,...rest]; }
    // Prompt 262: Mehrere Boxen kennt das Sprachmodell nur als „Unterteilen“ – das Glied der App bleibt, die genannten Werte gelten dafür
    const gb=bxAlt&&kv.glieder.find(g=>g.id==="boxen"); if(gb){ gb.werte=kv.glieder.filter(g=>boxTeile.includes(g.id)).flatMap(g=>g.werte||[]).filter(w=>w.name!=="groesse"); kv.glieder=kv.glieder.filter(g=>!boxTeile.includes(g.id)); kv.lage="gegenstand"; }
    for(const g of kv.glieder) if(g.werte) g.werte=g.werte.filter(w=>!(typeof w.zahl==="number"&&w.zahl!==0&&aend.alteZahlen.has(w.zahl)&&!aend.textZahlen.has(w.zahl))); }
  state.kette=k;
  if(kv.lage&&kv.lage!=="keine") k.lage=kv.lage;
  // Netze: schon geladene behalten (passende Rolle zuerst), sonst als „noch nicht geladen“ anlegen
  const altNetze=alt.eingaben.filter(e=>e.art==="netz"), frei=()=>altNetze.filter(x=>!k.eingaben.includes(x));
  const netzRein=rolle=>{ let e=frei().find(x=>x.rolle===rolle)||frei()[0];
    if(e) e.rolle=rolle; else e={id:"n"+Date.now().toString(36)+(++k.n),art:"netz",h:"chat",rolle,name:"",lizenz:"eigen",urheber:""};
    k.eingaben.push(e); };
  for(const pe of kv.eingaben.filter(e=>e.art==="netz")) netzRein(pe.rolle==="modell"?"modell":"gegenstand");
  if(bxAlt&&kv.lage==="gegenstand") for(const e of frei()) if(e.rolle==="gegenstand") k.eingaben.push(e);   // Prompt 262: kein Gegenstand geht verloren
  if(kv.lage==="modell"&&!netzEingabe(k)) netzRein("modell");
  if(kv.lage==="gegenstand"&&!netzEingabe(k)) netzRein("gegenstand");
  // Grundkörper zuerst, dann Zusätze und Operationen in der vorgeschlagenen Reihenfolge
  const grund=kv.glieder.filter(g=>KAT_B[g.id]&&KAT_B[g.id].art==="grundkoerper");
  // Prompt 271: nicht mehr alles ablehnen – das erste Teil bauen und sagen, was fehlt (verschieden große Boxen: boxen-chat.js)
  for(const g of grund.splice(1)){ kv.glieder=kv.glieder.filter(y=>y!==g); if(g.id!==grund[0].id) weglassen(erg,KAT_B[g.id].name,"Der Chat baut ein Teil nach dem anderen. Schreib es danach als neuen Wunsch."); }
  // Prompt 75: Ein Netz, das selbst das Bauteil ist, und ein Grundkörper schließen sich aus (bis es „Vereinigen“ gibt).
  // „Modell ändern“: der Grundkörper fällt weg. Sonst wird das Netz zum Gegenstand, der Grundkörper bleibt.
  if(grund.length&&k.eingaben.some(e=>e.art==="netz"&&e.rolle==="modell")){
    if(kv.lage==="modell"){ weglassen(erg,KAT_B[grund[0].id].name,"Die STL ist selbst das Bauteil."); kv.glieder=kv.glieder.filter(g=>g!==grund[0]); grund.length=0; }
    else for(const e of k.eingaben) if(e.art==="netz") e.rolle="gegenstand"; }
  // Der Grundkörper muss zur Ausgangslage passen (z. B. keine Konsole für einen geladenen Gegenstand)
  if(grund.length&&LAGE_GRUND[kv.lage]&&!LAGE_GRUND[kv.lage].includes(grund[0].id)){ const L=AUSGANGSLAGEN.find(x=>x.id===kv.lage);
    return ablehnen(KAT_B[grund[0].id].name,`${KAT_B[grund[0].id].name} passt nicht zu „${L?L.name:kv.lage}“.`,`Stattdessen: ${LAGE_GRUND[kv.lage].map(id=>KAT_B[id].name).join(", ")}.`); }
  if(grund.length){ grundWaehlen(grund[0].id,"chat");
    if(!grundVon(state.kette)) return ablehnen(KAT_B[grund[0].id].name,`${KAT_B[grund[0].id].name} ist noch nicht verfügbar.`,ABLEHNEN_ALT); }
  // Halte-Art für einen Gegenstand: Die zugehörige Operation (z. B. Mulde am Boden beim Fuß) gehört immer dazu – wie bei der Wahl von Hand
  const H=kv.lage==="gegenstand"&&grund.length?HALTEARTEN.find(h=>h.grund===grund[0].id):null;
  if(H&&H.op&&!kv.glieder.some(g=>g.id===H.op||g.id==="boxen")) kv.glieder=[...kv.glieder,{id:H.op,werte:[]}];
  if(H) kv.glieder=[...kv.glieder.filter(g=>g.id!=="unterteilen"),...kv.glieder.filter(g=>g.id==="unterteilen")];   // Prompt 271: erst Mulde oder Fach, dann mehrere Boxen daraus
  for(const g of kv.glieder){ if(grund.includes(g)) continue;
    ketteMeldung="";
    if(KAT_B[g.id]) zusatzHinzufuegen(g.id,"chat"); else opHinzufuegen(g.id,"chat");
    // Passt ein Zusatz oder eine Operation nicht (z. B. Befestigung an einer Box): weglassen und den Rest übernehmen,
    // statt den ganzen Vorschlag zu verwerfen (Prompt 36) – die Blase sagt, was weggelassen wurde und warum
    if(ketteMeldung){ const t=ketteMeldung; ketteMeldung=""; weglassen(erg,katalogName(g.id),t.replace(/^[^:]+:\s*/,"")); kv.glieder=kv.glieder.filter(y=>y!==g); } }
  if(grund.length&&altGrund&&altGrund.b===grund[0].id){ const v=state.v[state.type];
    for(const key in altV) if(key in v&&!key.startsWith("_")&&key!=="lid"&&key!=="stack"&&key!=="txt") v[key]=altV[key];
    if(hatZusatz(state.kette,"deckel")&&altV.lid) v.lid=altV.lid; }
  for(const x of state.kette.glieder){ const a=x.op&&alt.glieder.find(y=>y.op===x.op); if(a&&a.p) x.p={...a.p,...(x.p||{}),...(x.op==="boxen"?a.p:{})}; }
  if(boxenGlied(state.kette)) for(const e of state.kette.eingaben) if(boxNr.get(e)!=null) e.box=boxNr.get(e);
  for(const g of kv.glieder) werteSetzen(g,erg);
  // Schild: Platzhalter, wenn kein Text genannt ist; ein neues Schild bekommt Schrauben in den Ecken und eine Schriftgröße, die auf die Breite passt (Prompt 65 und 68)
  if(grund.length&&grund[0].id==="wandplatte"&&hatZusatz(state.kette,"beschriftung")){ const v=state.v[state.type]; if(!v.text&&!v.img) v.text=SCHILD_TEXT;
    const genannt=n=>kv.glieder.some(g=>(g.werte||[]).some(w=>w.name===n&&w.zahl>0));
    if(!(altGrund&&altGrund.b==="wandplatte"&&altV.txt&&altV.text===v.text)){ if(!genannt("sn")) v.sn=4;
      if(!genannt("th")) v.th=Math.max(3,Math.min(SCHILD_SCHRIFT,Math.floor((v.W-15)/(0.72*Math.max(1,v.text.length))*2)/2)); } }
  // Nennt der Chat für eine Kiste mit Inlay Länge und Breite, sind das die Maße einer vorhandenen Schachtel → „Eigene Maße“
  // (sonst würde „Passend“ die Maße wieder überschreiben; Abnahme, Beispiel 4)
  { const ein=state.kette.glieder.find(y=>y.op==="einlegen"), gb=kv.glieder.find(y=>y.id==="box");
    if(ein&&gb&&gb.werte&&gb.werte.some(w=>(w.name==="L"||w.name==="B")&&w.zahl>0)){ ein.p=ein.p||{}; ein.p.groesse="eigen"; } }
  const kn=state.kette;   // renderAll kann die Kette beim Abgleich neu aufgebaut haben
  for(const x of [...kn.eingaben,...kn.glieder]) if(!altNetze.includes(x)) x.h="chat";
  // Prompt 179: Bauschritte, die bei einer Änderung nur mitgenommen wurden, behalten ihre Herkunft („von dir“ bleibt „von dir“)
  if(aend) for(const x of kn.glieder){ const id=x.op||x.b, a=alt.glieder.find(y=>(y.op||y.b)===id); if(a&&behalten.has(id)) x.h=a.h; }
  kn.wahl=null;
}

/* Werte aus dem Vorschlag setzen – nur bekannte Felder, Zahlen auf die Grenzen der Regler begrenzt (als Abweichung gemerkt) */
function werteSetzen(g,erg){
  const k=state.kette, x=KAT_B[g.id]?k.glieder.find(y=>y.b===g.id):k.glieder.find(y=>y.op===g.id)||(g.id==="unterteilen"?boxenGlied(k):null);
  if(!x||!g.werte||!g.werte.length) return;
  const zahlDE=z=>mmDE(Math.round(z*10)/10);
  const begrenzt=(name,z,mn,mx,u)=>{ let w=z;
    if(mn!=null&&w<mn) w=mn; if(mx!=null&&w>mx) w=mx;
    if(w!==z) erg.abweichungen.push(`${name}: ${zahlDE(z)} → ${zahlDE(w)}${u?" "+u:""} (Grenze des Reglers)`); return w; };
  // Schraubengröße (norm) gehört zur Eingabe Normteil
  for(const w of g.werte) if(w.name==="norm"&&KATALOG.normteile[w.text]){ normteilAbgleichen(); const e=k.eingaben.find(e=>e.art==="normteil"); if(e){ e.norm=w.text; e.h="chat"; } }
  const P=gliedParams(x);
  if(P){ x.p=x.p||{};
    for(const w of g.werte){ const d=P[w.name]; if(!d||(w.zahl===0&&!w.text&&d.typ!=="check")) continue;
      if(d.typ==="range"&&typeof w.zahl==="number") x.p[w.name]=begrenzt(d.l,w.zahl,d.min,d.max,d.u);
      else if(d.typ==="seg"&&d.o.some(o=>o[0]===w.text)) x.p[w.name]=w.text;
      else if(d.typ==="check"&&typeof w.zahl==="number") x.p[w.name]=!!w.zahl;
      if(d.je) for(const e of gegenstaende(k)) if(e[x.op]) e[x.op][w.name]=x.p[w.name]; }   // Prompt 223
    return; }
  const B=KAT_B[x.b], keys=eigeneFelder(B);
  const v=state.v[state.type], T=HALTERUNGEN[state.type]; if(!T) return;
  const felder=T.fields.flatMap(f=>f.row||[f]);
  for(const w of g.werte){ if(!keys.includes(w.name)) continue; const f=felder.find(f=>f.k===w.name); if(!f) continue;
    if(w.zahl===0&&!w.text&&f.c!=="check") continue;   // 0 kommt vom Sprachmodell als Platzhalter („nicht genannt“) – Standardwert bleibt, z. B. Spiel
    if(f.c==="seg"){ if(w.text&&f.o.some(o=>o[0]===w.text)) v[f.k]=w.text; }
    else if(f.c==="check"){ if(typeof w.zahl==="number") v[f.k]=!!w.zahl; }
    else if(f.c==="text"){ if(w.text) v[f.k]=w.text.slice(0,f.max||30); }
    else if(typeof w.zahl==="number"&&typeof v[f.k]==="number"){
      const mn=typeof f.min==="function"?f.min(v):f.min, mx=typeof f.max==="function"?f.max(v):f.max;
      let z=begrenzt(f.l||f.k,w.zahl,mn,mx,f.u||(f.c?"":"mm")); if(f.step) z=Math.round(z/f.step)*f.step; v[f.k]=+z.toFixed(2); } }
}

/* ---------- Anzeige ---------- */
/* Prompt 179: Die Hinweise richten sich danach, wo die Blase steht – im Schritt Anpassen gibt es kein „Bearbeiten“ und
   „im Schritt Anpassen“ wäre doppelt; dort stehen Eingaben und Bauschritte oberhalb des Chats. */
function blaseApp(m,wo="wunsch"){
  const hier=wo==="anpassen", ortEingaben=hier?"oben":"im Schritt Anpassen unter „Eingaben“";
  const b=document.createElement("div"); b.className="blase app";
  if(m.ausfall){ b.classList.add("ausfall");
    const a=document.createElement("div"); a.className="alert chat-ausfall"; const p=document.createElement("p"); p.textContent="! "+m.text; a.appendChild(p);
    if(m===state.chat[state.chat.length-1]){ const n=document.createElement("button"); n.type="button"; n.className="btn small primary"; n.textContent="Nochmal versuchen"; n.addEventListener("click",()=>nochmalSenden(m)); a.appendChild(n); }
    if(hier){ b.appendChild(a); return b; }
    const k=document.createElement("button"); k.type="button"; k.className="btn small"; k.textContent=schrittErreichbar("anpassen")?"Zu Anpassen":"Ohne Chat weiter";   // gleiche Beschriftung wie bei einer Ablehnung (Prompt 37)
    k.addEventListener("click",()=>{ if(schrittErreichbar("anpassen")) schrittWechseln("anpassen"); else { const s=$("startChips"); if(s) s.scrollIntoView({behavior:"smooth",block:"center"}); } });
    a.appendChild(k); b.appendChild(a); return b; }
  const p=document.createElement("p"); p.textContent=m.text; b.appendChild(p);
  if(m.limit&&m===state.chat[state.chat.length-1]){ const z=document.createElement("div"); z.className="chat-weiter"; const n=document.createElement("button"); n.type="button"; n.className="btn small primary"; n.textContent="Nochmal versuchen"; n.addEventListener("click",()=>nochmalSenden(m)); z.appendChild(n); b.appendChild(z); }   // Prompt 220
  if(m.wartend&&m===state.chat[state.chat.length-1]){ const z=document.createElement("div"); z.className="chat-weiter"; const n=document.createElement("button"); n.type="button"; n.className="btn small primary"; n.textContent="Vorschlag übernehmen"; n.addEventListener("click",()=>wartendenUebernehmen(m)); z.appendChild(n); b.appendChild(z); }
  if(m.suchbegriff){ const s=document.createElement("p"); s.className="chat-such"; s.innerHTML="<b>Suchbegriff:</b> "; s.appendChild(document.createTextNode(m.suchbegriff)); b.appendChild(s);
    // Prompt 69: gleich in der Online-Datenbank suchen
    const k=document.createElement("button"); k.type="button"; k.className="btn small"; k.textContent="Modell online suchen";
    k.addEventListener("click",()=>sucheAusChat(m.suchbegriff)); b.appendChild(k); }
  if(m.gesucht){ const s=document.createElement("p"); s.className="chat-status"; s.textContent=`✓ Die Treffer stehen ${ortEingaben}. Ein Klick lädt das Modell.`; b.appendChild(s); }
  if(m.fehlt&&m.fehlt.includes("netz")&&m.uebernommen){ const s=document.createElement("p"); s.className="chat-status";
    s.textContent=`Dafür fehlt noch ein Scan oder eine STL. Du lädst sie ${ortEingaben}.${m.ohneStl?" Ohne geht es auch: Schreib, wie breit, dick und hoch der Gegenstand ist.":""}`; b.appendChild(s); }
  if(m.fehlt&&m.fehlt.includes("querschnitt")&&m.uebernommen){ const s=document.createElement("p"); s.className="chat-status";
    s.textContent=`Lade ${ortEingaben} die Scans der beiden Anschlüsse (STL) – oder trag die gemessenen Maße ein.`; b.appendChild(s); }
  if(m.uebernommen){ const s=document.createElement("p"); s.className="chat-status";
    if(m.unveraendert) s.hidden=true; else s.textContent=hier?"✓ In den Bauplan übernommen. Oben bei den Maßen und Bauschritten kannst du alles selbst weiter ändern."
      :m.gesprungen?"✓ In den Bauplan übernommen. Im Schritt Anpassen änderst du Maße und Zusätze."
      :"✓ In den Bauplan übernommen. Mit „Bearbeiten“ änderst du Maße und Zusätze."; b.appendChild(s);
    for(const a of m.abweichungen||[]){ const z=document.createElement("p"); z.className="chat-status"; z.textContent="Abweichung: "+a; b.appendChild(z); } }
  if(m.imKasten&&m===state.chat[state.chat.length-1]&&!state.plan.box.on){ const z=document.createElement("div"); z.className="chat-weiter"; const n=document.createElement("button"); n.type="button"; n.className="btn small primary"; n.textContent="Im Kasten ansehen"; n.addEventListener("click",()=>{ if(state.schritt!=="anpassen") schrittWechseln("anpassen"); const q=document.querySelector("#viewMode button[data-mode=plan]"); if(q) q.click(); $("bed").scrollIntoView({block:"start"}); }); z.appendChild(n); b.appendChild(z); }
  if(m.zuGross&&!state.kette.glieder.some(x=>x.op==="unterteilen")){ const a=document.createElement("div"); a.className="alert chat-ausfall"; const p=document.createElement("p"); p.textContent="! "+m.zuGross; a.appendChild(p);
    if(/Unterteile/.test(m.zuGross)&&m===state.chat[state.chat.length-1]&&!opMoeglich("unterteilen")){ const n=document.createElement("button"); n.type="button"; n.className="btn small"; n.textContent="Unterteilen"; n.addEventListener("click",()=>{ verlaufMerken(true); opHinzufuegen("unterteilen"); renderChat(); }); a.appendChild(n); }
    b.appendChild(a); }
  for(const w of m.weggelassen||[]){ const p=document.createElement("p"); p.className="chat-status weg"; p.textContent=`Weggelassen: ${w.glied} – ${w.grund}`; b.appendChild(p); }
  if(m.abgelehnt){ b.appendChild(grenzeKasten({kopf:`Nicht übernommen · ${m.abgelehnt.glied}`,text:m.abgelehnt.text,alternative:m.abgelehnt.alternative}));
    // Weg nach vorn: anders formulieren oder selbst wählen (Prompt 36)
    const z=document.createElement("div"); z.className="chat-weiter"; const t=document.createElement("span"); t.className="hint"; t.textContent="Der Chat konnte das nicht umsetzen. Beschreib es anders oder:"; z.appendChild(t);
    const k=document.createElement("button"); k.type="button"; k.className="btn small"; k.textContent="Ohne Chat weiter";
    k.addEventListener("click",()=>{ if(state.schritt!=="wunsch") schrittWechseln("wunsch"); const s=$("startChips"); if(s){ s.scrollIntoView({behavior:"smooth",block:"center"}); const c=s.querySelector(".lage"); if(c) c.focus(); } });
    z.appendChild(k); b.appendChild(z); }
  for(const g of (m.grenzen||[]).filter(g=>!GRENZEN_APP_PRUEFT.includes(g.grenze))) b.appendChild(grenzeKasten(grenzeAusChat(g)));
  return b;
}
function blaseDu(m){ const b=document.createElement("div"); b.className="blase du"; b.textContent=m.text; return b; }
function blaseWarten(){ const b=document.createElement("div"); b.className="blase app warten";
  b.innerHTML='<span class="punkte" aria-hidden="true"><span></span><span></span><span></span></span><span class="sr-only">Ich schlage etwas vor …</span>'; return b; }

/* Prompt 93: keine Beispiel-Knöpfe mehr (Prompt 34) – das Beispiel steht im Eingabefeld. Das Chatfenster ist wie ein Messenger:
   Nachrichten oben (die neueste unten), Eingabe unten; „leer“ zeigt nur das Eingabefeld, solange nichts geschrieben ist (seit Prompt 205 auch am Computer). */
function renderChat(){
  const fenster=$("chatFenster"); if(fenster) fenster.classList.toggle("leer",!state.chat.length&&!chatWartet);
  const box=$("chatNachrichten"), klein=$("chatAnpassen"); if(!box) return;
  box.innerHTML="";
  for(const m of state.chat) box.appendChild(m.von==="du"?blaseDu(m):blaseApp(m,"wunsch"));
  if(chatWartet&&state.chat.length&&state.chat[state.chat.length-1].ort!=="anpassen") box.appendChild(blaseWarten());
  // Anpassen: nur der letzte Austausch von dort – oder der aus dem Wunsch, der hierher gesprungen ist (Prompt 106)
  if(klein){ klein.innerHTML=""; const L=state.chat, i=L.map((m,j)=>m.von==="du"&&(m.ort==="anpassen"||(L[j+1]&&L[j+1].gesprungen))).lastIndexOf(true);
    if(i>=0){ for(const m of L.slice(i,i+2)) klein.appendChild(m.von==="du"?blaseDu(m):blaseApp(m,"anpassen")); if(chatWartet&&i===L.length-1) klein.appendChild(blaseWarten()); } }
  for(const f of document.querySelectorAll(".chat-eingabe .senden")) f.disabled=chatWartet;
  // Prompt 215: Welche KI geantwortet hat, steht nicht mehr unter jeder Antwort, sondern hinter „Text geht an einen KI-Dienst“
  const ki=[...state.chat].reverse().find(m=>m.anbieter);
  for(const p of document.querySelectorAll(".ki-modell")){ p.hidden=!ki; p.textContent=ki?`Die letzte Antwort kam von ${ki.anbieter}${ki.modell?` (Modell ${ki.modell})`:""}.`:""; }
  // Bei neuer Nachricht ans Ende scrollen
  const n=state.chat.length+(chatWartet?1:0);
  if(n!==chatAnzahl){ chatAnzahl=n; const v=$("chatVerlauf"); if(v&&v.scrollHeight>v.clientHeight) v.scrollTop=v.scrollHeight; }
}

/* ---------- Eingabefelder: Enter sendet, Umschalt+Enter macht eine neue Zeile ---------- */
function feldHoehe(t){ t.style.height="auto"; t.style.height=Math.min(140,t.scrollHeight)+"px"; }
for(const [formId,feldId,ort] of [["chatFormWunsch","chatFeldWunsch","wunsch"],["chatFormAnpassen","chatFeldAnpassen","anpassen"]]){
  const form=$(formId), feld=$(feldId); if(!form||!feld) continue;
  form.addEventListener("submit",e=>{ e.preventDefault(); chatSenden(ort,feld); });
  feld.addEventListener("keydown",e=>{ if(e.key==="Enter"&&!e.shiftKey&&!e.isComposing){ e.preventDefault(); chatSenden(ort,feld); } });
  feld.addEventListener("input",()=>{ feld.setCustomValidity(""); feldHoehe(feld); });
}
