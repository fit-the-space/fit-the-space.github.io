/* ---------- Kette: Eingaben, Grundkörper und Bausteine ----------
   Die Kette ist das, was der Nutzer sieht und bearbeitet. In Etappe 1 besteht sie aus der Eingabe „Maße“, einem Grundkörper
   (Box, Schale, Köcher, Konsole, Leiste) und Zusatz-Bausteinen (Deckel, Stapelrand, Befestigung, Beschriftung).
   Gerechnet wird weiter mit den Bauteilarten von Fill the Space: Die Kette bestimmt die Art (state.type) und schaltet in deren
   Werten (state.v[type]) die Zusätze ein (stack, txt, lid). So funktionieren Vorschau, Prüfung, Anordnung und Export unverändert.
   Die Werte selbst stehen in state.v[type]; jedes Glied „besitzt“ die Felder, die im Katalog bei ihm stehen.
   state.kette = {eingaben:[{id,art,h}], glieder:[{id,b,h}], wahl:id|null, n}
   h = Herkunft: "chat" (vom Chat) oder "du" (von dir) */
/* Bausteine aus dem Katalog; dazu Operationen, die selbst einen Körper erzeugen ("erzeugt": true, z. B. der Übergang aus zwei
   Querschnitten). Sie stehen in der Kette wie ein Grundkörper ({b:"uebergang"}), damit Vorschau, Prüfung und Export gleich bleiben. */
const KAT_B={...KATALOG.bausteine};
for(const [id,O] of Object.entries(KATALOG.operationen)) if(O.erzeugt) KAT_B[id]={...O,art:"grundkoerper",operation:true};
// Alle Felder, die ein Glied besitzt (Maße, Querschnitte, eigene Felder)
const eigeneFelder=B=>[...(B.art==="grundkoerper"?(B.masse||[]):[]),...Object.values(B.querschnitte||{}).flat(),...(B.felder||[])];
// Katalogeintrag eines Glieds: Baustein (b) oder Operation (op, Etappe 3)
const KG=x=>x.op?(KATALOG.operationen[x.op]?{...KATALOG.operationen[x.op],art:"operation"}:null):KAT_B[x.b];
const ketteLeer=()=>({eingaben:[],glieder:[],wahl:null,n:0});
// Prompt 104: Stückzahl des Bauteils (state.kette.anzahl, fehlt = 1) – unter „Ergebnis“ einstellbar, im Export so oft auf dem Druckbett
const KETTE_ANZAHL_MAX=20;
const ketteAnzahl=k=>Math.max(1,Math.min(KETTE_ANZAHL_MAX,Math.round(k.anzahl||1)));
const grundVon=k=>k.glieder.find(g=>KAT_B[g.b]&&KAT_B[g.b].art==="grundkoerper")||null;
const hatZusatz=(k,b)=>k.glieder.some(g=>g.b===b);
const BOX_GRUND=["box","schale"];
function typVon(k){ const g=grundVon(k); if(!g) return null; const B=KAT_B[g.b]; return hatZusatz(k,"deckel")&&B.typMitDeckel?B.typMitDeckel:B.typ; }
let ketteMeldung="";   // kurzer Hinweis unter der Kette (z. B. warum etwas nicht geht)
/* Prompt 190: Hinweis, wenn die App selbst etwas umgestellt hat (Deckel bei Stapelbar). Eigene Variable, weil der Chat
   ketteMeldung als „ging nicht“ liest; steht unter den Bauschritten, bis der nächste Bauschritt dazukommt oder wegfällt. */
let ketteHinweis="";

/* Kette auf die Bauteilart übertragen: Art wählen, Werte mitnehmen, Zusätze ein- oder ausschalten */
function ketteAnwenden(std){
  const k=state.kette, typ=typVon(k);
  if(!typ){ renderAll(); return; }
  if(typ!==state.type){ const alt=state.v[state.type]||{}, neu=state.v[typ];
    // gleichnamige Werte mitnehmen (z. B. Maße und Wand beim Wechsel Box ↔ Box mit Deckel)
    for(const key in neu) if(key in alt&&!key.startsWith("_")&&key!=="lid"&&key!=="stack") neu[key]=alt[key];
    state.type=typ; }
  state.page=bereichVon(typ);
  const v=state.v[typ], g=grundVon(k);
  if(std) Object.assign(v,std);
  v._grund=g.b;
  if(BOX_GRUND.includes(g.b)) v.stack=hatZusatz(k,"stapelrand");
  v.txt=hatZusatz(k,"beschriftung");
  // Steckdeckel ist nicht stapelbar (Regel aus Fill the Space). Prompt 190: nicht mehr still umstellen, sondern sagen, was passiert ist
  // Prompt 196: Nur wenn gerade „Stapelbar“ zu einem vorhandenen Steckdeckel kam, holt „Rückgängig“ den Steckdeckel zurück
  if(v.stack&&v.lid==="steck"){ v.lid="einlege"; if(hatZusatz(k,"deckel")){ const neuDeckel=(k.glieder.find(x=>x.id===k.wahl)||{}).b!=="stapelrand";
    ketteHinweis=neuDeckel?"Ein Stapelrand geht nicht mit einem Steckdeckel. Der Deckel ist deshalb ein Einlegedeckel, ein Schiebedeckel geht auch.":"Ein Stapelrand geht nicht mit einem Steckdeckel. Der Deckel ist jetzt ein Einlegedeckel, ein Schiebedeckel geht auch. „Rückgängig“ holt den Steckdeckel zurück."; } }
  renderAll();
}

/* Grundkörper wählen oder ersetzen; Zusätze, die nicht passen, fallen weg; Pflicht-Zusätze kommen dazu */
function grundWaehlen(b,h="du"){
  const k=state.kette, B=KAT_B[b], alt=grundVon(k);
  if(!B||!B.bereit||B.art!=="grundkoerper") return;
  if((!alt||alt.b!==b)&&typeof druckerZu==="function") druckerZu();   // Prompt 186
  const g={id:"g"+(++k.n),b,h};
  if(alt) k.glieder[k.glieder.indexOf(alt)]=g; else k.glieder.unshift(g);
  k.glieder=k.glieder.filter(x=>x===g||!KG(x)||!KG(x).nurFuer||KG(x).nurFuer.includes(b));
  for(const [zb,Z] of Object.entries(KAT_B)) if(Z.pflicht&&Z.nurFuer.includes(b)&&!hatZusatz(k,zb)) k.glieder.push({id:"g"+(++k.n),b:zb,h});
  // Maße nur, wenn der Grundkörper welche hat (der Halter um den Gegenstand nimmt sie aus dem Netz)
  // Prompt 185: Bleibt die Karte „Maße“ beim Wechsel zu einem anderen Grundkörper stehen, gehört sie jetzt zu dem, der gewählt hat
  // (vorher stand beim selbst gewählten Köcher noch „vom Chat“ von der Schale davor)
  if(B.masse&&B.masse.length){ const m=k.eingaben.find(e=>e.art==="masse"); if(!m) k.eingaben.push({id:"e"+(++k.n),art:"masse",h}); else if(!alt||alt.b!==b) m.h=h; }
  else k.eingaben=k.eingaben.filter(e=>e.art!=="masse");
  // Übergang: zwei Querschnitte (A unten, B oben) als Eingaben
  if(B.querschnitte){ for(const s of Object.keys(B.querschnitte)) if(!k.eingaben.some(e=>e.art==="querschnitt"&&e.seite===s)) k.eingaben.push({id:"e"+(++k.n),art:"querschnitt",seite:s,h}); }
  else k.eingaben=k.eingaben.filter(e=>e.art!=="querschnitt");
  // Standardwerte des Grundkörpers (z. B. Schale flacher als Box); ein anderer Halter startet mit seinen eigenen Werten
  k.wahl=g.id; ketteMeldung=""; ketteHinweis="";
  let std=alt&&alt.b===b?null:(B.std||DEFAULTS[B.typ]);
  // Schild (Prompt 65): von Hand gewählt, steht gleich ein Platzhaltertext darauf; ein schon geschriebener Text bleibt.
  // Beim Wechsel zu einem anderen Grundkörper geht ein unveränderter Platzhalter wieder weg.
  const av=state.v[state.type]||{};
  if(std&&b==="wandplatte"&&h==="du"){ const text=av.txt&&av.text||"";
    if(!hatZusatz(k,"beschriftung")) k.glieder.push({id:"g"+(++k.n),b:"beschriftung",h,p:{}});
    std={...std,text:text||(av.txt&&av.img?"":SCHILD_TEXT),th:SCHILD_SCHRIFT,flaeche:"vorne",lage:0,sn:4}; }   // vier Schrauben in den Ecken, damit die Mitte frei bleibt
  else if(std&&alt&&alt.b==="wandplatte"&&av.text===SCHILD_TEXT&&!av.img){ k.glieder=k.glieder.filter(x=>x.b!=="beschriftung"); std={...std,text:""}; }
  ketteAnwenden(std);
}
function zusatzHinzufuegen(b,h="du"){
  const k=state.kette, Z=KAT_B[b], g=grundVon(k);
  if(!Z||!Z.bereit) return;
  if(Z.art==="grundkoerper") return grundWaehlen(b,h);
  const ne=k.eingaben.find(e=>e.art==="netz"), netzModell=!g&&ne&&ne.rolle==="modell";
  if(netzModell&&Z.auchNetz&&!netzPasst(b).ok){ ketteMeldung=`${Z.name}: ${netzPasst(b).grund}`; renderAll(); return; }
  if(!g&&!(Z.auchNetz&&netzModell)){ ketteMeldung=`${Z.name} braucht einen Grundkörper${Z.auchNetz?" oder ein Modell":""}. Wähle zuerst Box, Schale oder einen Halter.`; renderAll(); return; }
  if(g&&Z.nurFuer&&!Z.nurFuer.includes(g.b)){ ketteMeldung=`${Z.name} passt nicht zu ${KAT_B[g.b].name}.`; renderAll(); return; }
  if(hatZusatz(k,b)){ k.wahl=k.glieder.find(x=>x.b===b).id; renderAll(); return; }
  const z={id:"g"+(++k.n),b,h,p:{}}; k.glieder.push(z); k.wahl=z.id; ketteMeldung=""; ketteHinweis="";
  if(netzModell){ renderAll(); return; }   // am Netz: kein Wechsel der Bauteilart
  ketteAnwenden();
}
function gliedEntfernen(id){
  const k=state.kette, g=k.glieder.find(x=>x.id===id); if(!g) return;
  if(KG(g)&&KG(g).pflicht&&grundVon(k)){ ketteMeldung=`Ein Halter braucht immer eine Befestigung. Ändere sie statt sie zu entfernen.`; renderAll(); return; }
  /* Prompt 183: Der Grundkörper ist das ganze Bauteil – nur nach Nachfrage entfernen. Zusätze, die ohne ihn nichts tun
     (Deckel, Stapelrand … an einer Box), gehen mit; was auch an einer geladenen STL geht, bleibt. Rückgängig holt alles zurück. */
  let weg=[g];
  if(KAT_B[g.b]&&KAT_B[g.b].art==="grundkoerper"){
    const netz=netzEingabe(k), mit=k.glieder.filter(x=>x!==g&&x.b&&KAT_B[x.b]&&KAT_B[x.b].art!=="grundkoerper"&&!(KAT_B[x.b].auchNetz&&netz));
    const namen=mit.map(x=>KAT_B[x.b].name), liste=namen.length>1?namen.slice(0,-1).join(", ")+" und "+namen.slice(-1):namen[0];
    if(typeof confirm==="function"&&!confirm(`${KAT_B[g.b].name} entfernen? Dann ist kein Bauteil mehr da${namen.length?`, ${liste} ${namen.length>1?"fallen":"fällt"} mit weg`:""}. Mit „Rückgängig“ holst du alles zurück.`)) return;
    verlaufMerken(true); weg=[g,...mit]; }
  k.glieder=k.glieder.filter(x=>!weg.includes(x)); if(weg.some(x=>x.id===k.wahl)) k.wahl=null; ketteMeldung=""; ketteHinweis="";
  ketteAnwenden();
}
/* Prompt 138: Wann die Reihenfolge das Ergebnis ändert. Grundkörper und Zusätze (Befestigung, Beschriftung …) schalten nur
   Eigenschaften ein – dort ist sie egal, Konflikte (z. B. Schrift und Schraublöcher) löst die App selbst. Operationen, die
   ein Modell nacheinander verändern (Strecken, Spiegeln, Abziehen, Versetzen … und bei einem geänderten Netz Stapelrand
   und Deckel), wirken dagegen der Reihe nach. Nur wenn mindestens zwei davon in der Kette stehen, gibt es ↑ ↓. */
function reihenfolgeWichtig(k){
  const ne=netzEingabe(k), netzModell=!!(ne&&ne.rolle==="modell");
  return k.glieder.filter(x=>x.op&&x.op!=="grundformen"&&!SAMMEL_OPS.includes(x.op)||netzModell&&(x.b==="stapelrand"||x.b==="deckel")).length>=2;
}
function gliedVerschieben(id,d){
  const L=state.kette.glieder, i=L.findIndex(x=>x.id===id); let j=i+d; while(L[j]&&SAMMEL_OPS.includes(L[j].op)) j+=d; if(i<0||j<0||j>=L.length) return;
  [L[i],L[j]]=[L[j],L[i]]; renderAll(); verlaufMerken();
}

/* Felder eines Glieds aus den Feldern der Bauteilart; Zeilen mit Zahlenfeldern werden auf die eigenen Felder gekürzt */
function felderAus(keys){
  const T=HALTERUNGEN[state.type]; if(!T||!keys) return [];
  const out=[];
  for(const f of T.fields){
    if(f.row){ const r=f.row.filter(c=>keys.includes(c.k)); if(r.length) out.push({...f,row:r,l:r.length===f.row.length?f.l:""}); }
    else if(keys.includes(f.k)) out.push(f);
  }
  return out;
}
function felderVon(eintrag){
  const g=grundVon(state.kette); if(!g||eintrag.art==="netz") return [];
  if(eintrag.art==="masse") return felderAus(KAT_B[g.b].masse);
  if(eintrag.art==="querschnitt") return felderAus((KAT_B[g.b].querschnitte||{})[eintrag.seite]);
  if(eintrag.op) return [];
  if(eintrag.b==="formhalter") return felderAus(["t"]);   // Prompt 233: Höhe, Spiel und Abstand stehen beim Gegenstand
  return felderAus(KAT_B[eintrag.b].felder||[]);
}
// Wem gehört ein Feld? (für die Herkunft: wer etwas ändert, macht das Glied zu „von dir“)
function besitzerVon(key){
  const k=state.kette, g=grundVon(k); if(!g) return null;
  if((KAT_B[g.b].masse||[]).includes(key)) return k.eingaben.find(e=>e.art==="masse")||null;
  for(const [s,keys] of Object.entries(KAT_B[g.b].querschnitte||{})) if(keys.includes(key)) return k.eingaben.find(e=>e.art==="querschnitt"&&e.seite===s)||null;
  return k.glieder.find(x=>!x.op&&(KAT_B[x.b].felder||[]).includes(key))||null;
}
function feldGeaendert(key){ const b=besitzerVon(key); if(b&&b.h!=="du"){ b.h="du"; renderKette(); } }

/* Prompt 159: Name einer geladenen Datei nach ihrem Zweck statt „Netz“ (Fachwort): Gegenstand, der gehalten wird,
   oder Modell, das verändert wird. Die App weiß nicht, ob eine STL ein Scan ist – nur, wofür sie benutzt wird. */
function netzWort(e){ return e.umriss?"Gegenstand vom Foto":e.rolle==="modell"?"Modell":"Gegenstand"; }
/* Kurzbeschreibung eines Glieds für die Liste */
function gliedText(eintrag){
  const v=state.v[state.type]||{}, n=x=>(+x).toLocaleString("de-DE",{maximumFractionDigits:1});
  if(eintrag.art==="netz"){ const d=NETZE.get(eintrag.id), w=netzWort(eintrag), rolle="";   /* „Modell“ sagt schon „wird verändert“ */
    return d?`${eintrag.umriss?w:`${w} · ${d.name.replace(/\.stl$/i,"")}`} · ${d.dims.map(x=>n(x)).join(" × ")} mm${rolle}`:`${w} · ${eintrag.name?eintrag.name+" neu laden":"noch nicht geladen"}${rolle}`; }
  if(eintrag.art==="masse"){ const g=grundVon(state.kette); if(!g) return "Maße";
    const ks=KAT_B[g.b].masse, T=HALTERUNGEN[state.type];
    if(ks.every(x=>typeof v[x]==="number")&&ks.length===3) return `Maße · ${ks.map(x=>n(v[x])).join(" × ")} mm`;
    const lab=x=>{ for(const f of T.fields) for(const c of (f.row||[])) if(c.k===x) return (c.lab?c.lab(v):c.l); return x; };
    return "Maße · "+ks.map(x=>`${lab(x)} ${n(v[x])}${x==="n"?"":" mm"}`).join(", "); }
  if(eintrag.art==="normteil"){ const nm=normVon(state.kette); return `Normteil · Schraube ${nm} · Durchgangsloch ${n(KATALOG.normteile[nm])} mm`; }
  if(eintrag.art==="querschnitt"){ const s=eintrag.seite, f=v[s+"Form"], q=v[s+"Scan"], art=v[s+"Art"]==="in"?"innen hinein":"außen drüber";
    if(f==="scan"){ const fit=q&&(v[s+"Art"]==="in"&&q.fitInnen?q.fitInnen:q.fitAussen); return `Querschnitt ${s.toUpperCase()} · aus dem Scan · ${fit?"ca. "+fit.text:"noch nicht geladen"} · ${art}`; }
    const M=f==="kreis"?`Ø ${n(v[s+"B"])} mm`:`${n(v[s+"B"])} × ${n(v[s+"H"])} mm`;
    return `Querschnitt ${s.toUpperCase()} · ${({kreis:"Kreis",rechteck:"Rechteck",langloch:"Langloch"})[f]||""} ${M} · ${art}`; }
  if(eintrag.op) return opText(eintrag);
  const B=KAT_B[eintrag.b], art=B.operation?"Bauschritt":B.art==="grundkoerper"?"Grundkörper":"Zusatz";   // Prompt 176: Wörter der Wortliste
  if(eintrag.b==="uebergang") return `Adapter · Übergang ${n(v.ue)} mm lang, Wand ${n(v.t)} mm`;   // Prompt 196: Grundkörper heißt wie im Schritt Wunsch
  let extra="";
  if(eintrag.b==="deckel") extra=({steck:"Steckdeckel",schiebe:"Schiebedeckel",einlege:"Einlegedeckel"})[v.lid]||"";
  if(eintrag.b==="befestigung") extra=({schrauben:"Schrauben",tuer:"Türhaken",skadis:"SKÅDIS"})[v.mount]||"";
  if(eintrag.b==="beschriftung") extra=v.text?`„${v.text}“`:"noch ohne Text";
  return `${B.name} · ${extra||art}`;
}

/* Kette aus Art und Werten wiederherstellen (z. B. wenn in der Anordnung ein Teil ausgewählt wird) */
function ketteAusTyp(type,v){
  const k=ketteLeer(), id=()=>"g"+(++k.n);
  const b=v._grund&&KAT_B[v._grund]&&KAT_B[v._grund].bereit?v._grund:Object.keys(KAT_B).find(x=>KAT_B[x].art==="grundkoerper"&&KAT_B[x].bereit&&(KAT_B[x].typ===type||KAT_B[x].typMitDeckel===type));
  if(!b) return k;
  if(KAT_B[b].querschnitte) for(const s of Object.keys(KAT_B[b].querschnitte)) k.eingaben.push({id:"e"+(++k.n),art:"querschnitt",seite:s,h:"du"});
  else k.eingaben.push({id:"e"+(++k.n),art:"masse",h:"du"});
  k.glieder.push({id:id(),b,h:"du"});
  if(KAT_B[b].typMitDeckel===type) k.glieder.push({id:id(),b:"deckel",h:"du"});
  if(BOX_GRUND.includes(b)&&v.stack) k.glieder.push({id:id(),b:"stapelrand",h:"du"});
  if(KAT_B[b].halter) k.glieder.push({id:id(),b:"befestigung",h:"du"});
  if(v.txt) k.glieder.push({id:id(),b:"beschriftung",h:"du"});
  return k;
}
// Passt die Kette noch zu Art und Werten? Sonst neu aufbauen (alte Herkunft und Auswahl bleiben, wo möglich)
function ketteAbgleichen(){
  const k=state.kette, v=state.v[state.type]; if(!grundVon(k)) return;
  const passt=typVon(k)===state.type&&(!BOX_GRUND.includes(grundVon(k).b)||hatZusatz(k,"stapelrand")===!!v.stack)&&hatZusatz(k,"beschriftung")===!!v.txt;
  if(passt) return;
  const neu=ketteAusTyp(state.type,v);
  for(const g of neu.glieder){ const alt=k.glieder.find(x=>x.b===g.b); if(alt){ g.h=alt.h; g.id=alt.id; } }
  neu.eingaben.push(...k.eingaben.filter(e=>e.art==="netz"));   // Netze bleiben in der Kette
  neu.glieder.push(...k.glieder.filter(x=>x.op));                   // Operationen auch
  neu.n=Math.max(neu.n,k.n); neu.wahl=neu.glieder.some(g=>g.id===k.wahl)?k.wahl:null; state.kette=neu;
}

/* Prüfung der Kette gegen den Katalog: nur bekannte, verfügbare Bausteine, passende Zusätze, Pflicht-Zusätze vorhanden.
   Liefert {ok, fehler:[{id, text, alternative}]} – Fehler stehen am betroffenen Glied.
   Prompt 87: Lässt sich ein Fehler mit einem Klick beheben, steht dabei, wie: entfernen (Glied-ID) oder zusatz (Baustein).
   Die Laufende Prüfung macht daraus einen Knopf. */
function pruefeKette(k){
  const fehler=[], g=grundVon(k);
  const ne=k.eingaben.find(e=>e.art==="netz"), modellNetz=ne&&ne.rolle==="modell";
  if(!g&&!modellNetz) fehler.push({id:null,glied:"eingabe",text:KATALOG.grenzen.keine_eingabe.text,alternative:ne?"Einen Grundkörper wählen, in den der Gegenstand kommt, oder die STL auf „Wird verändert“ stellen.":"Unter „Bauschritte“ auf „+ Grundkörper wählen“ tippen."});
  if(g&&modellNetz) fehler.push({id:ne.id,glied:"operation",text:"Ein Modell und ein Grundkörper passen nicht zusammen. Einen Fuß oder eine Wandplatte fügst du über den Bauschritt „Fuß oder Wandplatte“ hinzu.",alternative:"Die STL als „Gegenstand“ nutzen oder den Grundkörper entfernen.",entfernen:g.id});
  // Alle Netze prüfen (in der Kiste können mehrere Gegenstände liegen)
  for(const ne of k.eingaben.filter(e=>e.art==="netz")){ const d=NETZE.get(ne.id);
    if(!d) fehler.push({id:ne.id,glied:"eingabe",text:ne.name?`„${ne.name}“ ist nicht mehr geladen – STL-Dateien werden aus Datenschutzgründen nicht gespeichert.`:`Noch kein ${netzWort(ne)} geladen.`,leer:!ne.name,alternative:(()=>{ const wo=state.schritt==="anpassen"?"Oben unter „Eingaben“":"In Schritt 2 unter „Eingaben“";   // Prompt 198: im Export gibt es keine Eingaben
      return ne.rolle==="gegenstand"?`${wo} eine STL laden oder den Gegenstand fotografieren.`:`${wo} die STL laden.`; })()});
    if(ne.lizenz==="cc-by-nd"&&modellNetz) fehler.push({id:ne.id,glied:"eingabe",text:KATALOG.grenzen.lizenz_keine_aenderung.text,alternative:"Ein Modell mit CC0 oder CC BY suchen – oder die STL nur als Gegenstand nutzen."});
    if(d&&d.loch.offen.length) fehler.push({id:ne.id,glied:"eingabe",warnung:true,text:`${d.loch.offen.length} größere offene Stelle${d.loch.offen.length>1?"n":""} im Scan – ${KATALOG.grenzen.unsicher_gescannt.text}`,alternative:KATALOG.grenzen.unsicher_gescannt.alternative}); }
  // Querschnitt „aus dem Scan“ ohne geladenen Scan: Hinweis am Glied (bis dahin gilt das gemessene Maß)
  for(const e of k.eingaben.filter(e=>e.art==="querschnitt")){ const v=state.v[state.type]||{};
    if(v[e.seite+"Form"]==="scan"&&!v[e.seite+"Scan"]) fehler.push({id:e.id,glied:"eingabe",warnung:true,text:`Querschnitt ${e.seite.toUpperCase()}: Noch kein Scan geladen – bis dahin gilt das gemessene Maß.`,alternative:"Oben unter „Eingaben“ die STL des Anschlusses laden oder eine Form mit Maß wählen."}); }
  if(k.glieder.filter(x=>KAT_B[x.b]&&KAT_B[x.b].art==="grundkoerper").length>1) fehler.push({id:null,glied:"operation",text:"Der Bauplan hat mehr als einen Grundkörper.",alternative:"Einen Grundkörper entfernen."});
  for(const x of k.glieder){ const B=KG(x);
    if(x.op&&B&&B.bereit){ const f=opPruefen(x,k); if(f) fehler.push({id:x.id,glied:"operation",...f,entfernen:x.id}); continue; }
    if(!x.op&&B&&B.auchNetz&&!g){ const ne=k.eingaben.find(e=>e.art==="netz"); if(!ne||ne.rolle!=="modell") fehler.push({id:x.id,glied:"operation",text:`${B.name} braucht einen Grundkörper oder ein Modell.`,alternative:"Bauschritt entfernen.",entfernen:x.id});
      else if(!netzPasst(x.b).ok) fehler.push({id:x.id,glied:"operation",text:`${B.name} passt nicht zu diesem Teil: ${netzPasst(x.b).grund}`,alternative:"Bauschritt entfernen.",entfernen:x.id}); continue; }
    if(!B||B.stufe!=="muss") fehler.push({id:x.id,glied:"operation",text:`„${x.b}“ steht nicht im Katalog.`,alternative:"Bauschritt entfernen.",entfernen:x.id});
    else if(!B.bereit) fehler.push({id:x.id,glied:"operation",text:`${B.name} gibt es in der App noch nicht.`,alternative:"Bauschritt entfernen.",entfernen:x.id});
    else if(g&&B.nurFuer&&!B.nurFuer.includes(g.b)) fehler.push({id:x.id,glied:"operation",text:`${B.name} passt nicht zu ${KAT_B[g.b].name}.`,alternative:"Bauschritt entfernen oder anderen Grundkörper wählen.",entfernen:x.id}); }
  if(g) for(const [zb,Z] of Object.entries(KAT_B)) if(Z.pflicht&&Z.nurFuer.includes(g.b)&&!hatZusatz(k,zb)) fehler.push({id:g.id,glied:"operation",text:`${KAT_B[g.b].name} braucht eine ${Z.name}.`,alternative:`${Z.name} über „+ Bauschritt hinzufügen“ hinzufügen.`,zusatz:zb});
  return {ok:!fehler.length, fehler};
}
