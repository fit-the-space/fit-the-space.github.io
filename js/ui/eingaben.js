/* ---------- Eingaben (seit Prompt 40 im Schritt Anpassen, als Gruppe „Eingaben“ der Kette) ----------
   Eine Karte je Eingabe der Kette: „Maße“ (Felder der Bauteilart) und „Netz“ (STL laden, Ergebnis der Aufbereitung,
   Rolle). Ohne Netz gibt es eine gestrichelte Karte zum Hinzufügen.
   Jede Karte lässt sich zuklappen und zeigt dann eine Zeile (z. B. „160 × 110 × 80 mm“). Wie bei den Gliedern ist immer
   nur eins offen: Öffnet man eine Operation, klappen die Karten zu; ein Netz, das noch nicht geladen ist, bleibt offen. */
let netzMeldung="";
const eingabeZu=new Set();
/* Prompt 229: Am Computer klappt nur auf oder zu, was man selbst anklickt; mehrere Karten und Bauschritte dürfen offen sein. Vorher war
   immer nur eins offen: Beim Zuklappen unten gingen oben „Maße“ und „Gegenstand“ wieder auf, und alles verschob sich. Am Handy
   bleibt es bei einem offenen Teil. klapp merkt sich je Karte und Bauschritt, ob er offen ist; ein neuer Teil öffnet sich selbst. */
const breit=matchMedia("(min-width:821px)"), klapp=new Map(); let klappWahl=null;
const klappId=e=>e.art==="masse"?"masse":e.id;   // die Maße-Karte bekommt beim Wechsel der Art eine neue Nummer
eingabeZu.clear=()=>{ Set.prototype.clear.call(eingabeZu); klapp.clear(); klappWahl=null; };
/* Prompt 233: Beim Köcher „In seiner Form“ ergibt sich alles aus dem Gegenstand, eine Maße-Eingabe gibt es im Bauplan nicht. Damit oben
   trotzdem die Maße stehen wie bei den anderen Arten, zeigt diese Karte die Außenmaße des fertigen Teils (nur zum Ablesen). */
const HALTER_MASSE={id:"masse-halter",art:"masse",h:"du",werte:[]};
const halterMasse=()=>{ const g=grundVon(state.kette); if(!g||g.b!=="formhalter") return []; HALTER_MASSE.h=g.h; return [HALTER_MASSE]; };
function klappAbgleichen(){
  const k=state.kette, alle=[...k.eingaben,...halterMasse(),...k.glieder], op=k.glieder.some(x=>x.id===k.wahl), da=new Set(alle.map(klappId)), viele=gegenstaende(k).length>1;
  for(const id of [...klapp.keys()]) if(!da.has(id)) klapp.delete(id);
  for(const e of alle) if(!klapp.has(klappId(e))) klapp.set(klappId(e),e.id===k.wahl||!!e.art&&!op&&!eingabeZu.has(e.id)&&!(viele&&e.rolle==="gegenstand"));
  if(k.wahl!==klappWahl){ klappWahl=k.wahl; const e=alle.find(x=>x.id===k.wahl); if(e) klapp.set(klappId(e),true); } }
function klappen(e,auf){ const k=state.kette; klapp.set(klappId(e),auf); k.wahl=klappWahl=auf?e.id:k.wahl===e.id?null:k.wahl; }
const gliedOffen=x=>SAMMEL_OPS.includes(x.op)?gegenstaende(state.kette).some(e=>NETZE.has(e.id)&&eingabeOffen(e)):breit.matches?klapp.get(x.id)===true:state.kette.wahl===x.id;
// Offener Bauschritt, der etwas in der Vorschau zeigt oder dort Klicks annimmt; sind mehrere offen, zählt der zuletzt benutzte
function offenesGlied(passt){ const L=state.kette.glieder.filter(x=>gliedOffen(x)&&passt(x)); const w=state.kette.wahl; return L.find(x=>x.id===w||SAMMEL_OPS.includes(x.op)&&gegenstaende(state.kette).some(e=>e.id===w))||L[L.length-1]||null; }
breit.addEventListener("change",()=>renderKette());
function eingabeOffen(e){ const k=state.kette; if(masseFest(e)) return false; if(e.art==="netz"&&!NETZE.has(e.id)) return true;
  if(breit.matches) return klapp.get(klappId(e))===true;   // Prompt 229
  // Prompt 146: mehrere Gegenstände in einer Box – nur der, an dem man gerade arbeitet, ist offen (die Liste bleibt kurz)
  if(e.art==="netz"&&e.rolle==="gegenstand"&&gegenstaende(k).length>1) return k.wahl===e.id;
  const opGewaehlt=k.glieder.some(x=>x.id===k.wahl);
  return k.wahl===e.id||(!opGewaehlt&&!eingabeZu.has(e.id)); }
function eingabeUmschalten(e){ const k=state.kette;
  if(breit.matches){ klappen(e,!eingabeOffen(e)); renderKette(); return; }
  if(eingabeOffen(e)){ eingabeZu.add(e.id); if(k.wahl===e.id) k.wahl=null; } else { eingabeZu.delete(e.id); k.wahl=e.id; }
  renderKette(); }
function eingabeTitel(e,g){ return e===HALTER_MASSE?"Maße · Halter":e.art==="netz"?netzWort(e):e.art==="normteil"?"Normteil · Schraube":e.art==="querschnitt"?`Querschnitt ${e.seite.toUpperCase()} · ${e.seite==="a"?"unten":"oben"}`:KATALOG.eingaben[e.art].name+(e.art==="masse"&&boxenGlied(state.kette)?" · Schachtel":g?` · ${KAT_B[g.b].name}`:""); }
function eingabenZeichnen(box){
  const k=state.kette, g=grundVon(k), pk=pruefeKette(k);
  const bs=boxenSchalter(); if(bs) box.appendChild(bs);   // Prompt 213: gilt für Maße und Bauschritte, deshalb ganz oben
  // Prompt 171: Beim Halter um den Gegenstand dieselbe Wahl wie im Köcher, damit man zurück zu Mulde oder lose kommt
  // Prompt 231: Die Wahl steht jetzt in der Karte „Gegenstand“ (gegenstandArt)
  // Prompt 172: Maße-Karte (mit der Wahl „Wie steht der Gegenstand darin?“) immer oben, Gegenstände darunter – sonst springt die
  // Gegenstand-Karte beim Wechsel der Art, weil der Wechsel die Maße-Eingabe hinten anhängt
  const bx=boxenGlied(k); if(g&&g.b==="box"&&lageVon(k)==="gegenstand"&&(bx||k.glieder.some(x=>x.op==="einlegen"||x.op==="fach"))) box.appendChild(aufbauSchalter());   // Prompt 262
  const zeichnen=e=>{
    const grenzen=pk.fehler.filter(f=>f.id===e.id).map(grenzeKasten);
    if(!eingabeOffen(e)){ const c=document.createElement("div"); c.className="eingabe-karte zu"+(masseFest(e)?" masse-fest":""); c.dataset.anker=e.id; c.appendChild(karteKopf(e,e.rolle==="gegenstand"&&NETZE.has(e.id)?netzWort(e)+" · "+NETZE.get(e.id).name:eingabeTitel(e,g),masseFest(e)?masseInfo(g):""));   // Prompt 146: welcher Gegenstand
      const p=document.createElement("p"); p.className="netz-kurz"; p.textContent=e.art==="masse"?masseKurz(e):e.rolle==="gegenstand"&&(bx||sammelGlied(k))&&NETZE.has(e.id)?fachKurz(e)+" · "+NETZE.get(e.id).dims.map(x=>mmDE(Math.round(x))).join(" × ")+" mm":gliedText(e).replace(/^(Netz|Gegenstand|Modell|Maße) · /,""); c.append(p,...grenzen); return c; }
    // Prompt 136: In der offenen Netz-Karte kein Warnkasten „Noch kein Netz geladen“ – das Ablagefeld darüber sagt es schon
    if(e.art==="netz"){ const c=netzKarte(e); c.dataset.anker=e.id; c.addEventListener("pointerdown",()=>{ if(breit.matches&&k.wahl!==e.id){ k.wahl=klappWahl=e.id; schnittPruefen(); } }); c.append(...pk.fehler.filter(f=>f.id===e.id&&!f.leer).map(grenzeKasten)); return c; }
    const c=document.createElement("div"); c.className="eingabe-karte"; c.dataset.anker=e.id;   // Prompt 175: Platz halten (kette-liste.js)
    const qs=e.art==="querschnitt";
    c.appendChild(karteKopf(e,eingabeTitel(e,g),qs?""   // was zu messen ist, steht am Schalter darunter (über- oder einstecken)
      :g&&g.b==="wandplatte"?"Schreib deinen Text auf das Schild und stell Breite und Höhe ein. Schriftart, Schriftgröße, Stärke und Schrauben findest du unten bei den Bauschritten."
      :g&&g.b==="konsole"?"Griffbreite und Schlitztiefe richten sich nach dem Griff deines Geräts, z. B. eines Akkuschraubers: Miss, wie breit und wie tief er an der dicksten Stelle ist. Spiel kommt dazu. Die anderen Maße gelten für die Konsole selbst."
      :g&&KAT_B[g.b].halter?"Maße des Gegenstands, der in den Halter soll. Spiel und Wand kommen dazu."
      :bx?"So groß werden alle Boxen zusammen. Für eine Spieleschachtel misst du innen und trägst 1 bis 2 mm weniger ein, damit die Boxen leicht hineingehen."
      :"Außenmaße des Teils. Alles Weitere, z. B. die Wandstärke, stellst du unten bei den Bauschritten ein."));
    if(g&&g.b==="wandplatte"&&hatZusatz(k,"beschriftung")){ const f=document.createElement("div"); f.className="felder"; felderZeichnen(f,felderAus(["text"])); c.appendChild(f); }   // Schild: Text gleich hier ändern (Prompt 65)
    { const f=document.createElement("div"); f.className="felder"; felderZeichnen(f,bx?felderVon(e).map(y=>({...y,l:"Alle Boxen zusammen"})):felderVon(e)); c.appendChild(f); }
    if(qs&&state.v[state.type][e.seite+"Form"]==="scan") c.appendChild(scanBlock(e.seite));   // Querschnitt aus dem Scan
    // Zusätze (Deckel, Stapelrand, Beschriftung) stehen nur hier (Prompt 206), mit Gegenstand unten (Prompt 234)
    c.appendChild(zusatzSchalter()); c.append(...grenzen);
    return c;
  };
  for(const e of [...halterMasse(),...k.eingaben.filter(e=>e.art==="masse"),...k.eingaben.filter(e=>e.art!=="masse"&&e.art!=="normteil"&&!(bx&&e.rolle==="gegenstand"))]) box.appendChild(zeichnen(e));   // Prompt 224: die Schraube steht im Bauschritt mit der Bohrung
  if(bx){ box.appendChild(boxenKarte(zeichnen)); return; }
  if(g&&((g.b==="box"&&k.glieder.some(x=>x.op==="einlegen"||x.op==="fach"))||(g.b==="koecher"&&k.glieder.some(x=>x.op==="lose"))||g.b==="formhalter")&&gegenstaende(k).some(e=>NETZE.has(e.id))){ const c=document.createElement("button"); c.type="button"; c.className="eingabe-karte neu"; c.dataset.anker="gegenstand-neu";
    c.innerHTML=symbol("netz"); const s=document.createElement("span"); s.textContent=sammelGlied(k)?"+ Weiteren Gegenstand laden (eigenes Fach)":"+ Weiteren Gegenstand laden"; c.appendChild(s);   // Prompt 145, 148
    c.addEventListener("click",()=>{ const e=netzHinzufuegen("gegenstand","du",true); e.rolle="gegenstand"; k.wahl=e.id; renderAll(); });   // Prompt 146: die neue Karte ist die offene
    box.appendChild(c); }
  // Prompt 38: Box, Köcher und Fuß „nach Maß“ – hier lässt sich ein Gegenstand hineinlegen (wird zur Kiste mit Mulde,
  // zum Köcher in seiner Größe, zum Ständer). Ersetzt die frühere eigene Startkarte „Für einen Gegenstand“.
  const H=g&&!netzEingabe(k)&&lageVon(k)!=="gegenstand"?HALTEARTEN.find(h=>h.grund===(g.b==="schale"?"box":g.b)&&g.b!=="formhalter"):null;   // Prompt 255: auch die Box mit Fächern
  if(H){ const c=document.createElement("button"); c.type="button"; c.className="eingabe-karte neu"; c.dataset.anker="gegenstand-neu";
    c.innerHTML=symbol("netz"); const s=document.createElement("span"); const b=document.createElement("b"); b.textContent="+ Gegenstand hineinlegen"; const zu=document.createElement("span"); zu.className="nur-breit"; zu.textContent=" (Foto, Scan oder STL)"; b.append(zu);
    s.append(b); c.appendChild(s); c.addEventListener("click",()=>gegenstandHineinlegen(H));
    box.append(...mitInfo(c,"Gegenstand hineinlegen",{schale:"Jeder Gegenstand bekommt ein eigenes Fach in seiner Größe.",box:"Die Box bekommt eine Mulde in seiner Form, auch für mehrere Gegenstände.",koecher:"Der Köcher bekommt seine Größe und unten eine Mulde in seiner Form.",fuss:"Der Fuß wird zum Ständer mit einer Mulde in seiner Form."}[g.b])); }
  else if(!netzEingabe(k)&&!(g&&(KAT_B[g.b].querschnitte||g.b==="wandplatte"))){ const c=document.createElement("button");   // Adapter und Schild: kein Netz nötig
    c.type="button"; c.className="eingabe-karte neu"; c.dataset.anker="gegenstand-neu";
    c.innerHTML=symbol("netz"); const s=document.createElement("span"); const fs=g&&g.b==="fuss";   // Prompt 79: STL auf den Fuß = STL mit Fuß darunter
    s.textContent=fs?"+ STL daraufstellen (wird mit dem Fuß ein Teil)":g?(BOX_GRUND.includes(g.b)?"+ Gegenstand hineinlegen (Foto, Scan oder STL)":"+ Gegenstand halten (Foto, Scan oder STL)"):"+ Modell (STL) laden"; c.appendChild(s);
    c.addEventListener("click",()=>{ if(fs) return fussUnterModell(); netzHinzufuegen(g?"gegenstand":"modell"); renderAll(); if(!g) setTimeout(()=>{ const i=document.querySelector(".netz-datei"); if(i) i.click(); },50); });
    box.appendChild(c); }
}
// Prompt 144: zwischen Mulde (einlegen) und Fach wechseln; im Fach bekommt jeder Gegenstand ein eigenes Fach (Prompt 145).
// Prompt 148: ebenso beim Köcher zwischen Mulde am Boden (gegenstueck) und Lose im Köcher (lose). Wie die Stücke liegen
// oder stehen, folgt daraus (lageArtVon in netze.js).
const SAMMEL_OPS=["einlegen","fach","gegenstueck","lose","boxen"];
function kisteArtWaehlen(art){
  const k=state.kette, alt=k.glieder.find(x=>SAMMEL_OPS.includes(x.op)); if(alt&&alt.op===art) return;
  verlaufMerken(true);
  k.glieder=k.glieder.filter(x=>!SAMMEL_OPS.includes(x.op));
  k.glieder.push({id:"g"+(++k.n),op:art,h:"du",p:{}});
  // Mit der Mulde passt beim Köcher nur ein Gegenstand hinein – weitere herausnehmen („Rückgängig“ holt sie zurück)
  if(art==="gegenstueck"){ const G=gegenstaende(k); if(G.length>1){ k.eingaben=k.eingaben.filter(e=>!G.slice(1).includes(e)); ketteMeldung="In der Mulde steht nur ein Gegenstand – die weiteren sind herausgenommen. „Rückgängig“ holt sie zurück."; } }
  renderAll(); verlaufMerken();
}
/* Prompt 228: Wird der Bauschritt (Einlegen, Mulde am Boden) mit ✕ entfernt, bleibt der Gegenstand da. Dann bleibt auch die Wahl oben
   stehen, nur ohne Markierung, und eine Zeile sagt, dass der Gegenstand gerade nur zur Ansicht zu sehen ist. */
function ohneWahlZeile(wort){ const p=document.createElement("p"); p.className="netz-kurz"; p.textContent=`Nichts gewählt: ${wort} bleibt leer, der Gegenstand ist nur zur Ansicht da.`; return p; }
/* Prompt 171: Der Halter um den Gegenstand (Formhalter) hat kein eigenes Bild mehr unter „Neu bauen“, sondern ist die dritte Art
   des Köchers: „In seiner Form“. Wählt man sie, wird der Grundkörper zum Formhalter; die Gegenstände bleiben. Zurück genauso. */
const KOECHER_HINWEIS={
  gegenstueck:"Der Köcher wird unten aufgefüllt, der Gegenstand steht passgenau in einer Mulde in seiner Form – immer an derselben Stelle.",
  lose:"Ein offener Köcher ohne Mulde, so groß wie der Gegenstand plus Luft – zum Hineinstellen und Herausnehmen, auch für mehrere Stücke, z. B. Kochlöffel oder Pinsel. Jeder weitere Gegenstand bekommt ein eigenes Fach mit Trennwand. Anzahl und Abstand stellst du beim jeweiligen Gegenstand ein.",
  form:"Eine Hülle genau in der Form des Gegenstands auf einer Rückwand, nur so hoch wie eingestellt – gut für unförmige Dinge wie einen Akkuschrauber. Mehrere verschiedene Gegenstände stehen nebeneinander, jeder in seiner Hülle. Höhe, Spiel und Abstand stellst du gleich darunter ein."};
function koecherArtSegment(wert){
  const s=segment(gegenstaende(state.kette).length>1?"Wie stehen die Gegenstände darin?":"Wie steht der Gegenstand darin?",[["gegenstueck","In einer Mulde"],["lose","Lose im Köcher"],["form","In seiner Form"]],wert,koecherArtWaehlen,KOECHER_HINWEIS[wert]||"In einer Mulde: Der Gegenstand steht passgenau in einer Mulde am Boden. Lose im Köcher: ein offener Köcher mit etwas Luft, auch für mehrere Stücke. In seiner Form: eine Hülle genau in der Form des Gegenstands.");
  s.dataset.anker="koecherart"; return s; }   // Prompt 175: die Wahl bleibt beim Umschalten an ihrem Platz
function koecherArtWaehlen(art){
  const k=state.kette, g=grundVon(k), y=window.scrollY, bleib=()=>{ window.scrollTo({top:y,behavior:"instant"}); kettenAnkerHalten(); };   // Prompt 172/175: nicht springen
  if(art==="form"){ if(g&&g.b==="formhalter") return; verlaufMerken(true); halteartWaehlen("halter"); verlaufMerken(); bleib(); return; }
  if(g&&g.b==="formhalter"){ verlaufMerken(true); halteartWaehlen("koecher"); k.glieder=k.glieder.filter(x=>!SAMMEL_OPS.includes(x.op)); }
  kisteArtWaehlen(art); bleib(); }
/* Prompt 234: Richtet sich das Teil nach dem Gegenstand, stehen oben bei „Maße“ nur noch die Zahlen, ohne Aufklappen. Eingestellt wird
   alles beim Gegenstand (auch „Eigene Maße“ der Box), die Zusätze stehen dann unten bei „+ Bauschritt hinzufügen“. */
const masseFest=e=>{ const k=state.kette, g=grundVon(k); return e.art==="masse"&&!!g&&!boxenGlied(k)&&(g.b==="formhalter"||lageVon(k)==="gegenstand"&&k.glieder.some(x=>SAMMEL_OPS.includes(x.op))); };
const masseKurz=e=>e===HALTER_MASSE?(e.werte.length?e.werte.join(" × ")+" mm":"Kommt aus dem Gegenstand."):gliedText(e).replace(/^Maße · /,"");
const masseInfo=g=>g.b==="box"?"Außenmaße der Box. Ändern kannst du sie unten beim Gegenstand, bei „Größe der Box“.":g.b==="formhalter"?"So groß wird das fertige Teil. Die Maße ergeben sich aus dem Gegenstand; Höhe und Spiel stellst du unten beim Gegenstand ein.":g.b==="koecher"?"Maße des Gegenstands mit Spiel; außen kommt die Wand dazu. Ändern kannst du sie unten beim Gegenstand.":"Die Maße ergeben sich aus dem Gegenstand. Ändern kannst du sie unten beim Gegenstand.";
// Nach jedem Rechnen: die Zeile oben und die Felder „Eigene Maße“ zeigen die neuen Werte (außer dem Feld, in dem man gerade tippt)
function masseNachfuehren(){ const g=grundVon(state.kette), v=state.v[state.type]; if(!g||!v) return;
  if(g.b==="formhalter"&&current&&current.model&&current.model.dims) HALTER_MASSE.werte=current.model.beispiel?[]:current.model.dims.map(x=>Math.round(x));
  const e=[...halterMasse(),...state.kette.eingaben].find(x=>x.art==="masse"), z=e&&masseFest(e)&&document.querySelector(".masse-fest .netz-kurz"); if(z) z.textContent=masseKurz(e);
  if(lageVon(state.kette)!=="gegenstand") return;
  for(const m of KAT_B[g.b].masse||[]){ const i=document.getElementById(`f-${state.type}-${m}`); if(i&&i.type==="number"&&i!==document.activeElement&&typeof v[m]==="number"&&+i.value!==v[m]) i.value=String(Math.round(v[m]*10)/10); } }
/* Prompt 232: Alles, womit man am eingelegten Gegenstand arbeitet, steht in seiner Karte: wie er liegt, wie groß die Box wird, Rand, Spiel,
   Tiefe und Fingermulde. Die Bauschritte „Einlegen“ und „Mulde am Boden“ gibt es unten nicht mehr (wie schon Fach und Lose).
   Bei mehreren Gegenständen steht, was für alle gilt, beim ersten. */
function gegenstandFuerAlle(c,e){ const k=state.kette, g=grundVon(k), G=gegenstaende(k); if(!g||boxenGlied(k)||e.rolle!=="gegenstand"||G[0]!==e||lageVon(k)!=="gegenstand") return;
  const x=k.glieder.find(x=>SAMMEL_OPS.includes(x.op)), fach=!!x&&x.op==="fach", viele=G.length>1;
  if(viele) gegenstandTitel(c,"Für alle Gegenstände");
  if(g.b==="formhalter"){ c.appendChild(koecherArtSegment("form"));   // Prompt 233: Höhe, Spiel und Abstand stehen auch hier beim Gegenstand
    const n=G.reduce((s,y)=>s+Math.max(1,Math.round(y.anzahl||1)),0), f=document.createElement("div"); f.className="fach-felder"; felderZeichnen(f,felderAus(n>1?["hoehe","s","abstand"]:["hoehe","s"]).map(y=>({...y,show:null}))); c.appendChild(f); }
  if(g.b==="koecher"){ c.appendChild(koecherArtSegment(x?x.op:"")); if(!x) c.appendChild(ohneWahlZeile("Der Köcher")); }
  if(g.b==="box"){ const s=segment(viele?"Wie liegen die Gegenstände darin?":"Wie liegt der Gegenstand darin?",[["einlegen","In einer Mulde"],["fach","Lose im Fach"]],x?x.op:"",kisteArtWaehlen,
      fach?"Eine leere Box, so groß wie der Gegenstand plus Luft – für mehrere gleiche Stücke, z. B. Gabeln. Jeder weitere Gegenstand bekommt ein eigenes Fach mit Trennwand, z. B. Gabeln, Messer und Löffel.":"In einer Mulde: Die Box wird aufgefüllt, jeder Gegenstand liegt passgenau in seiner Mulde – gut für Spiele oder empfindliche Teile."+(x?"":" Lose im Fach: eine leere Box, so groß wie der Gegenstand plus Luft."));
    s.dataset.anker="kisteart"; c.appendChild(s); if(!x) c.appendChild(ohneWahlZeile("Die Box"));
    if(x){ const eigen=opWerte(x).groesse==="eigen", z=segment("Größe der Box",[["auto","Passend"],["eigen","Eigene Maße"]],opWerte(x).groesse,val=>{ x.p=x.p||{}; x.p.groesse=val; x.h="du"; renderAll(); },
        !eigen?"Die Box wächst mit. Für eine vorhandene Kiste oder Schublade „Eigene Maße“ wählen.":fach?"Es gelten die Maße, die du hier einträgst. Die Fächer teilen sich die Breite; was übrig ist, bekommen sie gleichmäßig dazu. Was nicht passt, meldet die Prüfung.":"Es gelten die Maße, die du hier einträgst. Die Gegenstände liegen in Reihen in dieser Kiste. Was nicht hineinpasst, meldet die Prüfung.");
      z.dataset.anker="kistegroesse"; c.appendChild(z);
      const m=eigen&&k.eingaben.find(y=>y.art==="masse"); if(m){ const f=document.createElement("div"); f.className="felder"; felderZeichnen(f,felderVon(m)); c.appendChild(f); } } }
  if(x&&NETZE.has(e.id)){ const f=document.createElement("div"); f.className="fach-felder fein-alle"; opFelderZeichnen(f,x,d=>!d.je&&d.typ==="range"); c.appendChild(f); }
  if(x) c.append(...pruefeKette(k).fehler.filter(f=>f.id===x.id).map(grenzeKasten));
  if(viele) gegenstandTitel(c,"Nur dieser Gegenstand"); }
function gegenstandTitel(c,t){ const h=document.createElement("span"); h.className="group-label"; ueberschrift(h,3); h.textContent=t; c.appendChild(h); }
// Kopf einer Karte: ein Knopf zum Auf- und Zuklappen (ein Netz, das noch fehlt, bleibt offen)
function karteKopf(e,titel,info){
  const fest=e.art==="netz"&&!NETZE.has(e.id)||masseFest(e), offen=eingabeOffen(e);
  const h=document.createElement(fest?"div":"button"); h.className="karte-kopf"; h.innerHTML=symbol(e.art);
  if(!fest){ h.type="button"; h.setAttribute("aria-expanded",String(offen)); }
  const t=document.createElement("b"); const [,art,name]=titel.match(/^((?:Gegenstand|Modell) · )?(.*)$/s);
  if(art){ const a=document.createElement("span"); a.className="nur-breit"; a.textContent=art; t.appendChild(a); }   // Prompt 261: am Handy nur der Name, sonst bricht die Zeile um
  t.append(name.replace(/\.stl$/i,"").replace(/_/g,"_\u200b")); h.appendChild(t);
  const hk=document.createElement("span"); hk.className="herkunft "+e.h; hk.textContent=HERKUNFT[e.h]||""; hk.hidden=e.art==="netz"&&!NETZE.has(e.id)&&e.h==="du"; h.appendChild(hk);   // Prompt 244: „von dir“ erst, wenn etwas geladen ist
  if(!fest){ const p=document.createElement("i"); p.className="pfeil "+(offen?"unten":"rechts"); p.setAttribute("aria-hidden","true"); h.appendChild(p); }
  const um=()=>eingabeUmschalten(e);
  // Prompt 236: ✕ zum Herausnehmen, zugeklappt wie offen; der Pfeil bleibt ganz rechts
  const weg=e.art==="netz"&&e.rolle==="gegenstand"?document.createElement("button"):null;
  if(weg){ weg.type="button"; weg.className="karte-weg"; weg.textContent="✕"; weg.title="Gegenstand entfernen"; weg.setAttribute("aria-label","Gegenstand entfernen"); weg.addEventListener("click",()=>netzEntfernen(e)); }
  if(!info&&!weg){ if(!fest) h.addEventListener("click",um); return h; }
  const w=document.createElement("div"); w.className="karte-kopf-info";
  /* Prompt 230: Der Pfeil steht immer ganz rechts, offen wie zu. Das „i“ kommt gleich nach dem Titel, nicht neben den Pfeil.
     Die ganze Zeile klappt auf und zu, nur das „i“ nicht. */
  if(!fest){ const z=document.createElement("div"), [ib,ip]=info?infoKnopf(titel,info,"karte-"+titel):[]; z.className="karte-kopf-reihe"; z.append(...[h,ib,hk,weg,h.querySelector(".pfeil")].filter(Boolean));
    z.addEventListener("click",ev=>{ if(!ev.target.closest(".info-knopf,.karte-weg")) um(); }); w.append(...[z,ip].filter(Boolean)); return w; }
  const zeile=mitInfo(h,titel,info,"karte-"+titel); if(info) zeile[0].appendChild(hk); if(weg) zeile[0].appendChild(weg);   /* Reihenfolge überall: i, Herkunft, ✕, Pfeil */ w.append(...zeile); return w;
}
function segment(label,optionen,wert,on,info){
  const w=document.createElement("div"); w.style.cssText="display:flex;flex-direction:column;gap:4px";
  const l=document.createElement("span"); l.className="seg-label"; l.textContent=label; w.append(...mitInfo(l,label,info));
  // Viele Möglichkeiten (Lizenz): als Chips, die umbrechen; sonst Segmentschalter wie in Fill the Space
  const viele=optionen.length>4, s=document.createElement("div"); s.className=viele?"chips":"seg"; s.setAttribute("role","group"); s.setAttribute("aria-label",label);
  for(const [val,lab] of optionen){ const b=document.createElement("button"); b.type="button"; b.textContent=lab; if(viele) b.className="chip"; b.setAttribute("aria-pressed",String(val===wert)); b.addEventListener("click",()=>on(val)); s.appendChild(b); }
  w.appendChild(s); return w;
}
/* Größe des Netzes (Prompt 72): längste Seite in mm. Sehr klein (unter 5 mm) oder größer als der Bauraum: Hinweis bleibt
   sichtbar. Die Schnellknöpfe für cm, Zoll und m sind seit Prompt 92 weg; „Originalgröße“ bleibt nach einer Änderung. */
function netzGroesseBlock(e,d,karte){
  const w=document.createElement("div"); w.className="netz-groesse";
  const L=netzLaengste(d), bett=Math.max(state.bed.x,state.bed.y,state.bed.z), r=x=>mmDE(Math.round(x*10)/10);
  const tun=async ziel=>{ if(!(ziel>0)||Math.abs(ziel-L)<.05) return; netzMeldung="";
    try{ await netzGroesse(e,ziel,t=>{ netzMeldung=t; const s=karte.querySelector(".netz-status"); if(s) s.textContent=t; }); netzMeldung=""; }
    catch(err){ netzMeldung="Fehler: "+err.message; }
    renderAll(); verlaufMerken(); };
  if(L<NETZ_KLEIN||L>bett){ const a=document.createElement("p"); a.className="netz-groesse-warn"; a.setAttribute("role","status");
    a.textContent=L<NETZ_KLEIN?`Sehr klein (${r(L)} mm) – trag unten die gewünschte Größe ein.`:`Größer als der Bauraum (${r(L)} mm) – trag unten eine kleinere Größe ein.`; w.appendChild(a); }
  const z=document.createElement("div"); z.className="netz-groesse-zeile";
  const lab=document.createElement("label"); lab.className="num"; lab.textContent="Größe · längste Seite (mm)";
  const i=document.createElement("input"); i.type="number"; i.min="0.5"; i.max="5000"; i.step="any"; i.inputMode="decimal"; i.value=String(Math.round(L*10)/10);
  i.id="netz-groesse-"+(e.id||"");
  zahlFeld(i,{alt:()=>L,min:0.5,max:5000,uebernehmen:tun});   /* Prompt 157: korrigiert mit Hinweis */
  lab.appendChild(i); z.append(...mitInfo(lab,"Größe","Eine STL-Datei speichert keine Einheit; die App liest Millimeter. Ändert sich die Größe, wird das Teil in alle Richtungen gleich vergrößert oder verkleinert. Die Datei selbst bleibt, wie sie ist."));
  w.appendChild(z);
  // Prompt 92: keine Knöpfe „war in cm / Zoll / m“ mehr (verwirrend) – alles in mm, die Maße stehen in der Vorschau am Bauteil
  if(d.faktor!==1){ const ch=document.createElement("div"), b=document.createElement("button"); ch.className="chips"; b.type="button"; b.className="chip"; b.textContent="Originalgröße"; b.addEventListener("click",()=>tun(L/d.faktor)); ch.appendChild(b); w.appendChild(ch); }
  return w;
}
/* Prompt 96: Standfläche selbst wählen – in der Vorschau anklicken oder kippen. Zugeklappt, solange die App sich sicher ist;
   offen (mit Hinweis), wenn eine ganz andere Lage fast genauso gut wäre, und solange man selbst gewählt hat. */
let standOffen=false;
function standBlock(e,d){
  const w=document.createElement("details"); w.className="stand-block"+(d.lage.unsicher?" unsicher":"");
  w.open=!!(standOffen||d.lage.unsicher||e.stand||standKlick); w.addEventListener("toggle",()=>{ standOffen=w.open; });
  const su=document.createElement("summary"); su.textContent=d.lage.unsicher?"Steht das Teil richtig? Bitte prüfen":"Standfläche"+(e.stand?" · von dir gewählt":e.aufrecht?" · wie in der Datei":" · automatisch"); w.appendChild(su);
  const p=document.createElement("p"); p.className="hint";
  p.textContent=standKlick?"Klick in der Vorschau auf die Fläche, auf der das Teil stehen soll.":
    d.lage.unsicher?"Die App ist nicht sicher, auf welcher Seite das Teil stehen soll. Steht es falsch, klick die richtige Fläche an oder kipp es.":
    e.stand?"Steht auf der Fläche, die du gewählt hast.":d.lage.gelegt?"Liegt flach, weil das Teil lang und schmal ist. Soll es stehen, wähl selbst.":lageArtVon(e)==="liegend"?"Liegt so flach wie möglich, wie im Fach.":lageArtVon(e)==="stehend"?"Steht mit der längsten Seite nach oben, wie im Köcher.":lageArtVon(e)==="aufrecht"?"Steht aufrecht auf einer ebenen Fläche, die längste Seite nach oben.":lageArtVon(e)==="stecken"?"Steckt mit dem dünneren Ende nach unten im Köcher, z. B. ein Löffel mit dem Stiel. Andersherum: „Auf den Kopf“.":e.aufrecht?"Steht wie in der Datei, weil ein Fuß darunter kommt.":"Steht auf seiner größten ebenen Fläche. Steht es falsch, wähl selbst.";
  p.setAttribute("role","status"); w.appendChild(p);
  const ch=document.createElement("div"); ch.className="chips";
  const knopf=(text,tun,an)=>{ const b=document.createElement("button"); b.type="button"; b.className="chip"; b.textContent=text; if(an!=null) b.setAttribute("aria-pressed",String(an)); b.addEventListener("click",tun); ch.appendChild(b); return b; };
  // Anklicken nur, wenn das Netz allein zu sehen ist (mit Grundkörper träfe der Klick das Bauteil)
  if(!grundVon(state.kette)) knopf(standKlick?"Abbrechen":"Fläche anklicken",()=>{ standKlick=!standKlick; renderAll(); },standKlick);
  for(const [t,v] of [["Vorderseite nach unten",[0,-1,0]],["Rückseite nach unten",[0,1,0]],["Linke Seite nach unten",[-1,0,0]],["Rechte Seite nach unten",[1,0,0]],["Auf den Kopf",[0,0,1]]])
    knopf(t,()=>standSetzen(e,v));
  if(e.stand) knopf("Automatisch",()=>standSetzen(e,null));
  w.appendChild(ch);
  return w;
}
/* Prompt 236: Gegenstand wieder herausnehmen. War es der letzte, ist alles wie vor dem Hineinlegen: dasselbe Bauteil mit den Maßen von
   vorher (k.vorher, siehe vorherMerken), und die Karte „Maße“ ist offen. Vorher blieben die Maße vom Gegenstand stehen. */
function netzEntfernen(e){ const k=state.kette, g=grundVon(k), V=k.vorher; k.eingaben=k.eingaben.filter(y=>y!==e);
  if(g&&!gegenstaende(k).length&&e.rolle==="gegenstand"&&!boxenGlied(k)){   /* Prompt 262: mehrere Boxen bleiben, auch wenn gerade alle leer sind */ ohneGegenstand(k);
    const b=V?V.b:g.b==="formhalter"?"koecher":g.b; if(b!==g.b) grundWaehlen(b);   // Prompt 233: „In seiner Form“ wird wieder ein Köcher
    const v=state.v[state.type], alt=V?V.v:{...DEFAULTS[state.type],...(KAT_B[b].std||{})}; for(const m of KAT_B[b].masse||[]) if(alt[m]!==undefined) v[m]=alt[m];
    const M=k.eingaben.find(y=>y.art==="masse"); if(M){ k.wahl=klappWahl=M.id; klapp.set("masse",true); eingabeZu.delete(M.id); } }
  if(!grundVon(k)&&!k.eingaben.length) state.schritt="wunsch"; renderAll(); nachEntfernenZeigen(); }
// Prompt 260: Knopf mit langem Text am Computer und kurzem am Handy (nur einer ist sichtbar, siehe style.css)
function ladeText(b,sym,lang,kurz){ b.innerHTML=symbol(sym); for(const [k,t] of [["nur-breit",lang],["nur-handy",kurz]]){ const s=document.createElement("span"); s.className=k; s.textContent=t; b.appendChild(s); } }
/* Prompt 260, Handy: Oben in der Karte steht, was man fast immer braucht (wie der Gegenstand liegt, Größe der Box, Anzahl, Anordnung).
   Größe, Standfläche und alle feinen Regler sind unter „Feineinstellungen“ zugeklappt. Braucht etwas Aufmerksamkeit (Standfläche
   unsicher, Größe passt nicht), bleibt es offen oben stehen. */
let feinOffen=false;
const istHaupt=d=>d.typ==="seg"||d===KATALOG.operationen.fach.p.stapelzahl||d===KATALOG.operationen.lose.p.reihen;
function feinBlock(c,d,e,viele){
  const w=document.createElement("details"); w.className="stand-block fein-block"; w.open=feinOffen; w.addEventListener("toggle",ev=>{ if(ev.target===w) feinOffen=w.open; });
  const su=document.createElement("summary"); su.textContent="Feineinstellungen"; w.appendChild(su);
  const nimm=s=>{ const x=c.querySelector(s); if(x) w.appendChild(x); };
  if(viele&&c.querySelector(".fein-alle")){ gegenstandTitel(w,"Für alle Gegenstände"); nimm(".fein-alle"); gegenstandTitel(w,"Nur dieser Gegenstand"); }
  if(!c.querySelector(".netz-groesse-warn")) nimm(".netz-groesse");
  if(!d.lage.unsicher&&!e.stand&&!standKlick) nimm(".stand-block:not(.fein-block)");
  nimm(".fein-alle"); nimm(".fein-je");
  return w.children.length>1?w:null; }
function netzKarte(e){
  const d=netzDaten(e), g=grundVon(state.kette), c=document.createElement("div"); c.className="eingabe-karte netz-karte";
  c.appendChild(karteKopf(e,e.umriss?"Gegenstand vom Foto":netzWort(e)+(d?` · ${d.name}`:""),d?"":(KONFIG.datenbankUrl?"Die Datei bleibt in deinem Browser. Hochgeladen wird sie nur, wenn du das Teil selbst in deinem Konto speicherst.":"Die Datei bleibt in deinem Browser und wird nicht hochgeladen.")+" Große Scans werden auf höchstens 100.000 Dreiecke ausgedünnt."));
  const inp=document.createElement("input"); inp.type="file"; inp.accept=".stl,model/stl"; inp.hidden=true; inp.className="netz-datei";
  const laden=async datei=>{ if(!datei) return; netzMeldung="";
    try{ await netzLaden(e,datei,t=>{ netzMeldung=t; const m=c.querySelector(".netz-status"); if(m) m.textContent=t; }); netzMeldung=""; e.h="du"; netzVorGrund(e); }
    catch(err){ netzMeldung="Fehler: "+err.message; }
    renderAll(); verlaufMerken(); };
  inp.addEventListener("change",()=>laden(inp.files[0]));
  // Ablegen per Ziehen auf die Karte
  c.addEventListener("dragover",ev=>{ ev.preventDefault(); c.classList.add("ziel"); });
  c.addEventListener("dragleave",()=>c.classList.remove("ziel"));
  c.addEventListener("drop",ev=>{ ev.preventDefault(); c.classList.remove("ziel"); laden(ev.dataTransfer.files[0]); });
  c.appendChild(inp);
  if(!d){ const z=document.createElement("label"); z.className="ablage"; ladeText(z,"netz",e.name?`„${e.name}“ neu laden: STL hier ablegen oder auswählen`:"STL hier ablegen oder auswählen",e.name?"STL neu laden":"STL laden"); z.addEventListener("click",()=>inp.click());
    const wahl=document.createElement("div"); wahl.className="netz-wahl"; wahl.appendChild(z); c.appendChild(wahl);   // Prompt 260: am Handy stehen STL und Foto nebeneinander
    // Prompt 118: flacher Gegenstand ohne Scan – Umriss vom Foto auf einem Blatt Papier
    if(e.rolle==="gegenstand"){ const f=document.createElement("button"); f.type="button"; f.className="btn foto-knopf"; ladeText(f,"kamera","Gegenstand fotografieren","Fotografieren"); f.addEventListener("click",()=>fotoOeffnen(e)); wahl.appendChild(f); }
    // Prompt 69: Modell aus der Online-Datenbank (Wikimedia Commons) – Lizenz und Urheber kommen mit
    c.appendChild(sucheBlock(e,async t=>{ netzMeldung="";
      try{ await sucheLaden(e,t,m=>{ netzMeldung=m; const s=c.querySelector(".netz-status"); if(s) s.textContent=m; }); netzMeldung=""; netzVorGrund(e); }
      catch(err){ netzMeldung="Fehler: "+err.message; }
      renderAll(); verlaufMerken(); })); }
  const st=document.createElement("p"); st.className="netz-status"; st.setAttribute("role","status"); st.textContent=netzMeldung; c.appendChild(st); if(!d) gegenstandFuerAlle(c,e);
  if(d){
    // Oben nur das Wichtigste; Einzelheiten der Aufbereitung zugeklappt (unten)
    const kurz=document.createElement("p"); kurz.className="netz-kurz"; kurz.textContent=`${d.dims.map(x=>mmDE(Math.round(x*10)/10)).join(" × ")} mm${e.umriss?"":" · aufbereitet ✓"}`; c.appendChild(kurz);
    if(e.quelle){ const q=document.createElement("p"); q.className="hint"; q.append(`Aus Wikimedia Commons · ${LIZENZ_KURZ[e.lizenz]}${e.urheber?" · Modell von "+e.urheber:""} · `);
      const a=document.createElement("a"); a.href=e.quelle; a.target="_blank"; a.rel="noopener noreferrer"; a.textContent="Seite des Modells ↗\uFE0E"; q.appendChild(a); c.appendChild(q); }
    if(e.umriss) c.appendChild(umrissFelder(e)); else c.append(netzGroesseBlock(e,d,c),standBlock(e,d));
    // Warnungen bleiben sichtbar (unsicher gescannt, zu dünne Wand)
    const warn=[]; if(d.loch.offen.length) warn.push(`${d.loch.offen.length} größere offene Stelle${d.loch.offen.length>1?"n":""} – unsicher gescannt`);
    if(e.rolle!=="gegenstand"&&d.wand&&isFinite(d.wand.mm)&&d.wand.mm<KATALOG.wandMin) warn.push(   /* Prompt 148: beim Gegenstand wird nichts gedruckt */ `Dünnste Wand nur etwa ${mmDE(Math.round(d.wand.mm*10)/10)} mm`);
    if(warn.length){ const ul=document.createElement("ul"); ul.className="erkannt"; for(const w of warn){ const li=document.createElement("li"); li.className="warn"; li.textContent=w; ul.appendChild(li); } c.appendChild(ul); }
    // Rolle nur zeigen, solange noch keine Halte-Art gewählt ist (Kiste, Halter, Köcher legen sie fest).
    // Prompt 86: auch nicht bei „Modell ändern“ – dort ist die STL schon das Bauteil, ein Umschalten zum Gegenstand ergibt
    // keinen Sinn (wer etwas um den Gegenstand bauen will, wählt in Wunsch „Neu bauen“)
    const rolleFest=state.kette.lage==="modell"&&e.rolle==="modell";
    if(!halteartVon(state.kette)&&!rolleFest&&!e.umriss) c.appendChild(segment("Rolle",[["modell","Wird verändert"],["gegenstand","Gegenstand (nur Bezug)"]],e.rolle,v=>{ if(v==="modell") netzAlsBauteil(); else { e.rolle=v; state.kette.lage="gegenstand"; } e.h="du"; renderAll(); },
      e.rolle==="modell"?"Die STL wird selbst zum Bauteil (grün).":`Die STL zeigt den Gegenstand (grau).${g?` „Wird verändert“ nimmt ${KAT_B[g.b].name} aus dem Bauplan.`:""}`));
    gegenstandFuerAlle(c,e); const bx=g&&e.rolle==="gegenstand"&&boxenGlied(state.kette); if(bx) c.appendChild(boxWahlFeld(e));   // Prompt 262
    // Kiste: wie oft liegt dieser Gegenstand darin?
    const sg=g&&e.rolle==="gegenstand"&&sammelGliedFuer(e), imFach=!!sg&&(sg.op==="fach"&&g.b==="box"||sg.op==="lose"&&g.b==="koecher");   // Prompt 144, 148
    const mehrfach=g&&((g.b==="box"&&state.kette.glieder.some(x=>x.op==="einlegen"||x.op==="boxen"))||g.b==="formhalter"||imFach);
    if(mehrfach){ const wr=document.createElement("div"); wr.className="slider"; const sp=document.createElement("span"); sp.textContent=g.b==="formhalter"?"Anzahl im Halter":imFach?(sg.op==="lose"?"Anzahl im Köcher":"Anzahl im Fach"):"Anzahl in der Box"; const o=document.createElement("output");
      const i=document.createElement("input"); i.type="range"; i.min=1; i.max=imFach?(sg.op==="lose"?20:40):12; i.step=1; i.value=e.anzahl||1; i.setAttribute("aria-label",sp.textContent); o.textContent=`${e.anzahl||1} ×`;
      i.addEventListener("input",()=>{ e.anzahl=+i.value; o.textContent=`${e.anzahl} ×`; schedule(); }); i.addEventListener("change",()=>renderAll());
      wr.append(sp,o,i); c.appendChild(wr);
      // Prompt 146: wie die Stücke im Fach liegen – direkt beim Gegenstand, nicht unten in den Bauschritten
      if(bx){ const P=KATALOG.operationen.fach.p, f=document.createElement("div"); f.className="fach-felder fein-je"; opFelderZeichnen(f,boxGliedVon(bx,e),imFach?d=>d===P.stapel||d===P.abstand:d=>d.je); c.appendChild(f); }
      else if(imFach) for(const [kl,passt] of breit.matches?[["",d=>d.je]]:[["",d=>d.je&&istHaupt(d)],["fein-je",d=>d.je&&!istHaupt(d)]]){ const f=document.createElement("div"); f.className="fach-felder "+kl; opFelderZeichnen(f,fachGliedVon(sg,e),passt); if(f.children.length) c.appendChild(f); }
      else if(g.b==="box"){ const x=state.kette.glieder.find(x=>x.op==="einlegen"), f=document.createElement("div"); f.className="fach-felder fein-je"; opFelderZeichnen(f,fachGliedVon(x,e),d=>d.je); c.appendChild(f); } }   // Prompt 232: Fingermulde dieses Gegenstands
    if(!breit.matches&&g&&e.rolle==="gegenstand"){ const fb=feinBlock(c,d,e,gegenstaende(state.kette).length>1); if(fb) c.appendChild(fb); }
    // Was sich am Netz machen lässt: direkt ergänzen (wie „+ Operation“) und weiter zum Anpassen
    /* Prompt 170: Die Zeile „Passt zu diesem Teil“ (Strecken, Aussparung, Fuß darunter …) stand hier doppelt zu „+ Ergänzen“ und ist
       entfallen. Alles Ergänzen läuft über „+ Ergänzen“ im Bauplan; dort steht auch, warum etwas fehlt. */
    // Einzelheiten zugeklappt. Lizenzangaben gibt es hier bewusst nicht: Wer eine eigene Datei lädt, ist selbst für ihre
    // Lizenz verantwortlich. Bei Modellen aus der Online-Suche (Prompt 69) stehen Lizenz, Urheber und Quelle oben sichtbar.
    const det=document.createElement("details"); det.className="info netz-details"; const su=document.createElement("summary"); su.textContent=e.rolle==="modell"?"Details zum Modell":"Details zum Gegenstand"; det.appendChild(su);
    const ul=document.createElement("ul"); ul.className="erkannt";
    const zeile=(ok,t)=>{ const li=document.createElement("li"); li.className=ok?"ok":"warn"; li.textContent=t; ul.appendChild(li); };
    zeile(true,d.n0>d.n?`${d.n0.toLocaleString("de-DE")} → ${d.n.toLocaleString("de-DE")} Dreiecke (ausgedünnt, ${d.zelle?`Details unter ${mmDE(Math.round(d.zelle*10)/10)} mm gehen verloren`:`höchstens ${mmDE(d.abweichung)} mm Abweichung`})`:`${d.n.toLocaleString("de-DE")} Dreiecke`);
    zeile(!d.lage.unsicher,d.lage.selbst?"Steht auf der Fläche, die du gewählt hast":e.aufrecht?"Steht wie in der Datei (wegen Fuß)":d.lage.unsicher?"Standfläche unsicher – bitte oben prüfen":d.lage.gelegt?"Ausgerichtet: liegt flach":d.lage.gedreht?"Ausgerichtet: steht auf seiner größten ebenen Fläche":"Lage passt: steht auf seiner größten ebenen Fläche");
    if(d.einordnung) zeile(true,d.einordnung.text);
    if(d.loch.geschlossen) zeile(true,`${d.loch.geschlossen} kleine${d.loch.geschlossen>1?" Löcher":"s Loch"} geschlossen`);
    if(d.wand) zeile(!isFinite(d.wand.mm)||d.wand.mm>=KATALOG.wandMin,isFinite(d.wand.mm)?`Dünnste Wand etwa ${mmDE(Math.round(d.wand.mm*10)/10)} mm`:`Wände mindestens ${mmDE(Math.round(d.wand.grenze*10)/10)} mm dick`);
    else zeile(true,d.feldFehler?`Wandstärke nicht messbar: ${d.feldFehler}`:"Wandstärke wird gemessen …");
    det.appendChild(ul); if(!e.umriss) c.appendChild(det);
  }  const akt=document.createElement("div"); akt.className="field-btn";
  if(d){ const r=document.createElement("button"); r.type="button"; r.className="btn small"; r.textContent=e.umriss?"Neues Foto":"Ersetzen"; r.addEventListener("click",()=>e.umriss?fotoOeffnen(e):inp.click()); akt.appendChild(r); }
  // Prompt 236: Der Gegenstand hat sein ✕ oben in der Karte (karteKopf), hier unten steht der Knopf nur noch beim Modell
  const x=document.createElement("button"); x.type="button"; x.className="btn small"; x.textContent="Modell entfernen"; x.addEventListener("click",()=>netzEntfernen(e));
  // Prompt 189: Ohne geladenes Modell gibt es nichts zu entfernen (zurück geht es über „Wunsch“ oder „Neu beginnen“)
  if(d&&e.rolle==="modell") akt.appendChild(x); if(akt.children.length) c.appendChild(akt);
  return c;
}
