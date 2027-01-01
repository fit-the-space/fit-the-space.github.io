/* ---------- Ketten-Liste und Katalog-Auswahl ----------
   Zwei Plätze: im Schritt Wunsch rechts (kompakt, ohne Regler) und im Schritt Anpassen links (mit Reglern des gewählten Glieds,
   Verschieben, Entfernen und „+ Operation“). Regler gibt es nur an einer Stelle gleichzeitig, damit jede Feld-ID eindeutig bleibt. */
let katalogOffen=false, katalogBereich="bausteine";
const HERKUNFT={chat:"vom Chat",du:"von dir"};

/* Schritt Wunsch (Prompt 34): Kette nur als kurze Zeile unter Chat und Aufgaben – was gewählt ist, in der Reihenfolge der
   Kette, dazu Grenzen und ein Weg zum Bearbeiten. Ohne Glieder bleibt die Zeile leer (und unsichtbar). */
function ketteKurzZeichnen(box){
  const k=state.kette, pk=pruefeKette(k), teile=[];
  for(const e of k.eingaben) teile.push({id:e.id,text:e.art==="querschnitt"?`Querschnitt ${e.seite.toUpperCase()}`:e.art==="netz"?netzWort(e):(KATALOG.eingaben[e.art]||{}).name||e.art});
  for(const x of k.glieder) teile.push({id:x.id,text:KG(x)?KG(x).name:(x.op||x.b)});
  const grenzen=[...(k.chatGrenzen||[]).map(f=>({...f,kopf:"Grenze vom Chat"})),...pk.fehler.filter(f=>!f.warnung&&(k.eingaben.length||k.glieder.length))];
  if(!teile.length&&!grenzen.length) return;
  const z=document.createElement("div"); z.className="kette-kurz-zeile";
  const t=document.createElement("span"); t.className="group-label"; ueberschrift(t); t.textContent="Dein Bauplan"; z.appendChild(t);
  teile.forEach((p,i)=>{ if(i){ const a=document.createElement("span"); a.className="kurz-pfeil"; a.setAttribute("aria-hidden","true"); a.textContent="→"; z.appendChild(a); }
    const s=document.createElement("span"); s.className="kurz-glied"+(typeof chatNeu!=="undefined"&&chatNeu.has(p.id)?" neu":""); s.textContent=p.text; z.appendChild(s); });
  if(teile.length&&schrittErreichbar("anpassen")){ const b=document.createElement("button"); b.type="button"; b.className="btn small"; b.textContent="Bearbeiten"; b.addEventListener("click",()=>schrittWechseln("anpassen")); z.appendChild(b); }
  box.appendChild(z);
  for(const f of grenzen) box.appendChild(grenzeKasten(f));
}
/* Prompt 175: Linke Spalte ruhig halten. Ein Klick (Bauschritt aufklappen, Karte zu, Bauschritt hinzufügen …) zeichnet die Liste
   neu; dabei klappen oft Karten weiter oben zu oder auf (immer nur eins offen), und alles darunter rutschte unter der Maus weg.
   Jetzt merkt sich der Klick, wo seine Zeile oder Karte (data-anker) auf dem Bildschirm stand, und nach jedem Neuzeichnen in den
   nächsten 1,5 s wird die Seite so verschoben, dass sie wieder dort steht. Klicks in die Auswahl unter „+ Bauschritt hinzufügen“
   halten diesen Knopf fest. Scrollt man selbst (Mausrad, Finger, Tasten), gilt das nicht mehr. */
let kettenAnker=null;
document.addEventListener("click",ev=>{ const box=$("ketteAnpassen"); if(!box||!(ev.target instanceof Element)||!box.contains(ev.target)) { kettenAnker=null; return; }
  const el=ev.target.closest("[data-anker]")||(ev.target.closest(".katalog")&&box.querySelector('[data-anker="bauschritt-neu"]'));
  kettenAnker=el?{key:el.dataset.anker,top:el.getBoundingClientRect().top,bis:performance.now()+1500}:null;
  if(kettenAnker&&kettenAnker.key==="gegenstand-neu") kettenAnker.da=state.kette.eingaben.map(e=>e.id);
  if(el) ankerLetzter=el.dataset.anker; },true);
/* Prompt 231: Auch ohne Klick (Datei fertig geladen, Regler, Rückgängig) bleibt am Computer stehen, was man zuletzt benutzt hat; ist es
   weg oder nicht im Bild, die oberste sichtbare Karte. ankerStand merkt sich vor dem Neuzeichnen, wo alles stand. */
let ankerLetzter=null;
for(const ev of ["change","drop"]) document.addEventListener(ev,e=>{ const el=e.target instanceof Element&&$("ketteAnpassen").contains(e.target)&&e.target.closest("[data-anker]"); if(el) ankerLetzter=el.dataset.anker; },true);
function ankerStand(){ if(!breit.matches||state.schritt!=="anpassen") return [];
  return [...$("ketteAnpassen").querySelectorAll("[data-anker]")].map(x=>({key:x.dataset.anker,r:x.getBoundingClientRect()})).filter(x=>x.r.height>0); }
function ankerErsatz(stand,key){ const da=x=>$("ketteAnpassen").querySelector(`[data-anker="${CSS.escape(x.key)}"]`), sieht=x=>x.r.bottom>20&&x.r.top<innerHeight-80;
  const i=stand.findIndex(x=>x.key===key), z=i>=0&&sieht(stand[i])&&(da(stand[i])?stand[i]:stand.slice(0,i).reverse().find(x=>sieht(x)&&da(x)))||stand.find(x=>sieht(x)&&da(x));
  return z?{key:z.key,top:z.r.top}:null; }
for(const ev of ["wheel","touchmove","keydown"]) document.addEventListener(ev,e=>{ if(ev!=="keydown"||/^(Arrow|Page|Home|End|\s)/.test(e.key)&&!(e.target&&e.target.matches&&e.target.matches("input,textarea,select"))) kettenAnker=null; },{capture:true,passive:true});
function kettenAnkerHalten(stand=[]){ let a=kettenAnker; if(state.schritt!=="anpassen") $("ketteAnpassen").style.paddingBottom=""; if(a&&performance.now()>a.bis) a=kettenAnker=null;
  const box=$("ketteAnpassen"), suche=()=>a&&box.querySelector(`[data-anker="${CSS.escape(a.key)}"]`); let el=null;
  // Prompt 231: Aus „+ Gegenstand hineinlegen“ wird die Karte „Gegenstand“ – sie steht dort, wo der Knopf stand, und ganz im Bild
  if(a&&a.da){ const neu=state.kette.eingaben.find(e=>!a.da.includes(e.id)&&e.art==="netz"); if(neu){ a.key=ankerLetzter=neu.id; delete a.da; el=suche();
    if(el){ const rand=parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop)||20; a.top=Math.min(a.top,Math.max(rand,innerHeight-90-el.offsetHeight)); } } }
  el=el||suche(); if(!el){ a=ankerErsatz(stand,a?a.key:ankerLetzter); el=suche(); if(!el) return; if(kettenAnker) kettenAnker={...a,bis:kettenAnker.bis}; }
  if(breit.matches) box.style.paddingBottom="";
  const d=el.getBoundingClientRect().top-a.top; if(Math.abs(d)>1) window.scrollBy({top:d,behavior:"instant"});
  // Prompt 229: Wird die Spalte unten kürzer, reicht die Seite nicht mehr – dann unten Platz lassen, statt die Zeile wegrutschen zu lassen
  const rest=el.getBoundingClientRect().top-a.top; if(breit.matches&&rest>1){ box.style.paddingBottom=Math.ceil(rest)+"px"; window.scrollBy({top:rest,behavior:"instant"}); } }
/* Prompt 224: Ein neuer Bauschritt klappt über dem Knopf „+ Bauschritt hinzufügen“ auf. Weil der Knopf an seinem Platz blieb, lag der
   neue Bauschritt oberhalb des Bildschirms, am Handy hinter der Vorschau. Jetzt steht seine Zeile danach oben im sichtbaren Bereich. */
function neuenBauschrittZeigen(oben){
  const id=state.kette.wahl, el=id&&$("ketteAnpassen").querySelector(`[data-anker="${CSS.escape(id)}"]`); if(!el) return;
  const rand=parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop)||20, ist=el.getBoundingClientRect().top, top=breit.matches&&oben!=null?Math.min(Math.max(oben,rand),innerHeight*0.45):ist>=rand&&ist<=innerHeight*0.45?ist:rand;   // am Computer dort, wo der Knopf stand
  kettenAnker={key:id,top,bis:performance.now()+1500}; kettenAnkerHalten(); }
/* Prompt 233: Nach „Gegenstand entfernen“ ist die lange Karte weg, und man stand am Handy am Seitenende. Jetzt ist der Knopf zum
   Hineinlegen im Bild. */
function nachEntfernenZeigen(){ const el=state.schritt==="anpassen"&&$("ketteAnpassen").querySelector('[data-anker="gegenstand-neu"]'); if(!el) return;
  const rand=parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop)||20, r=el.getBoundingClientRect(); if(r.top>=rand&&r.bottom<=innerHeight-90) return;
  kettenAnker={key:"gegenstand-neu",top:rand+20,bis:performance.now()+1500}; ankerLetzter="gegenstand-neu"; kettenAnkerHalten(); }
// Prompt 249: „Teil bearbeiten“ (Handy) landet beim Schalter „Boxen im Kasten“, sonst bei den Maßen, statt irgendwo bei den Bauschritten
function bearbeitenZeigen(){ const m=state.kette.eingaben.find(e=>e.art==="masse"||e.art==="netz"), key=$("ketteAnpassen").querySelector('[data-anker="boxen"]')?"boxen":m&&m.id; if(!key||state.schritt!=="anpassen") return;
  kettenAnker={key,top:(parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop)||20)-1,bis:performance.now()+1500}; ankerLetzter=key; kettenAnkerHalten(); }
/* Prompt 218: Tastatur. Beim Neuzeichnen verschwand der Knopf, auf dem man stand (z. B. „+“ bei der Stückzahl), und Tab fing wieder
   ganz oben an. fokusMerken hält fest, wo man stand; danach steht man wieder dort oder auf dem nächstliegenden Knopf. */
function fokusMerken(box){ const e=document.activeElement; if(!e||e===box||!box.contains(e)||e.matches("input:not([type=range]):not([type=checkbox]),textarea,select")) return null;
  const anker=e.closest("[data-anker]"), name=x=>x.getAttribute("aria-label")||x.textContent.replace(/^[\s✓+−]+/,"").trim(), wort=name(e), key=anker&&anker.dataset.anker, katalog=!!e.closest(".katalog"), knoepfe=o=>[...o.querySelectorAll("button,summary,input,a[href]")].filter(x=>x.checkVisibility());
  let w={id:e.id,key,katalog,wort,gleiche:knoepfe(anker&&anker!==e?anker:box).filter(x=>name(x)===wort).indexOf(e),bis:performance.now()+1200};
  if(e._wunsch&&performance.now()<e._wunsch.bis) w=e._wunsch;   // mehrmals hintereinander neu gezeichnet: der ursprüngliche Knopf zählt, nicht der Ersatz
  return ()=>fokusSetzen(box,w,name,knoepfe); }
function fokusSetzen(box,{id,key,katalog,wort,gleiche,bis},name,knoepfe){ if(document.activeElement!==document.body) return; const a=key&&box.querySelector(`[data-anker="${CSS.escape(key)}"]`);
    let z=id&&document.getElementById(id); if(!z&&a&&a.matches("button")) z=a;
    if(!z){ const g=knoepfe(a||box).filter(x=>name(x)===wort); z=g[gleiche]||g[0]; }
    const genau=!!z;
    if(z&&z.disabled) z=knoepfe(z.parentElement).find(x=>!x.disabled);
    if(!z&&a) z=knoepfe(a)[0];
    if(!z&&katalog) z=box.querySelector('[data-anker="bauschritt-neu"]');
    if(z){ if(!genau) z._wunsch={id,key,katalog,wort,gleiche,bis}; z.focus({preventScroll:true}); } }
function renderKette(){
  const stand=ankerStand(); klappAbgleichen();   // Prompt 229
  normteilAbgleichen();   // Normteil kommt mit einer Bohrung in die Kette und geht ohne sie wieder
  { const kurz=$("ketteKurz"); if(kurz){ kurz.innerHTML=""; if(state.schritt==="wunsch") ketteKurzZeichnen(kurz); } }
  for(const [id,voll] of [["ketteWunsch",false],["ketteAnpassen",true]]){
    const box=$(id); if(!box) continue;
    const sichtbar=voll?state.schritt==="anpassen":state.schritt==="wunsch";
    const fokus=fokusMerken(box); box.innerHTML=""; if(sichtbar) ketteZeichnen(box,voll); if(fokus) fokus();
  }
  massWarnung(); kettenAnkerHalten(stand); schnittPruefen();   // Prompt 221
}
function ketteZeichnen(box,voll){
  const k=state.kette, pk=pruefeKette(k), g=grundVon(k);
  // Kopf
  const kopf=document.createElement("div"); kopf.className="kette-kopf";
  const t=document.createElement("span"); t.className="titel"; t.textContent="Bauplan";
  kopf.appendChild(t);
  // Prompt 173: Kein „+ Ergänzen“ mehr im Kopf – „+ Bauschritt hinzufügen“ steht unter den Bauschritten (siehe unten)
  /* Prompt 174: Im Schritt Anpassen beginnt die Spalte direkt mit „Eingaben“. Überschrift „Bauplan“, ihr Info-Text und die Zeile
     „Ausgangslage: …“ sagten nur, was man im Schritt Wunsch schon gewählt hat. Im Schritt Wunsch bleibt die Überschrift. */
  if(!voll) box.appendChild(kopf);

  const gruppe=txt=>{ const s=document.createElement("span"); s.className="group-label"; ueberschrift(s); s.textContent=txt; box.appendChild(s); };
  const liste=()=>{ const ol=document.createElement("ol"); ol.className="glieder"; box.appendChild(ol); return ol; };

  // Eingaben
  // Grenzen aus der letzten Chat-Antwort stehen unter der passenden Gruppe (Eingaben, Operationen, Ergebnis)
  const chatGrenzen=wo=>{ for(const f of (k.chatGrenzen||[]).filter(f=>f.glied===wo)) box.appendChild(grenzeKasten({...f,kopf:`Grenze vom Chat · ${({eingabe:"Eingabe",operation:"Bauschritt",ergebnis:"Ergebnis"})[wo]}`})); };
  gruppe("Eingaben"); if(voll) box.lastChild.classList.add("nur-breit");   // Prompt 260: am Handy beginnt gleich die Karte
  // Prompt 40: Im Schritt Anpassen stehen hier die Karten (Maße, Netz, Querschnitt, Normteil) – der frühere Schritt Eingaben
  if(voll&&k.eingaben.length){ const ek=document.createElement("div"); ek.className="eingabe-karten"; eingabenZeichnen(ek); box.appendChild(ek); }
  const le=voll&&k.eingaben.length?null:liste();
  if(le&&!k.eingaben.length){ const li=document.createElement("li"); li.className="glied fehlt"; li.textContent="Maße, Gegenstand oder Modell · noch nicht festgelegt"; le.appendChild(li); }
  if(le) for(const e of k.eingaben) le.appendChild(gliedZeile(e,null,voll,pk));
  chatGrenzen("eingabe");

  // Operationen und Bausteine
  /* Prompt 138: „Bauschritte“ statt „Operationen · Reihenfolge zählt“. Die Erklärung zur Reihenfolge steht nur dann hinter
     dem „i“, wenn sie wirklich etwas ändert (reihenfolgeWichtig in kette.js). */
  if(voll&&reihenfolgeWichtig(k)){ const s=document.createElement("span"); s.className="group-label"; ueberschrift(s); s.textContent="Bauschritte";
    const [z,ip]=mitInfo(s,"Bauschritte","Diese Schritte verändern das Modell nacheinander, von oben nach unten. Beispiel: Erst „Dicker oder dünner“, dann eine Bohrung ausschneiden – die Bohrung behält ihr Maß. Umgekehrt wird auch die Bohrung um den Betrag enger oder weiter. Mit ↑ ↓ stellst du die Reihenfolge um.","bauschritte");
    box.append(z,...(ip?[ip]:[])); }
  else gruppe("Bauschritte");
  const lo=liste();
  if(!k.glieder.length&&!voll){ const li=document.createElement("li"); li.className="glied fehlt"; li.textContent="Noch leer – wähle links, womit du anfangen möchtest"; lo.appendChild(li); }
  // Prompt 146: Das Fach hat keinen eigenen Bauschritt mehr – seine Einstellungen stehen in den Karten „Maße“ und bei jedem Gegenstand
  /* Prompt 189: Beim Weg „Modell ändern“ (z. B. „Fuß“ im Schritt Wunsch) stehen gewählte Bauschritte erst nach dem Laden als
     Zeile mit Reglern da – vorher nur als Hinweis, denn ohne Modell lässt sich nichts einstellen (wie der gesperrte Knopf, Prompt 177). */
  const mne0=!g&&netzEingabe(k), wartet=voll&&mne0&&mne0.rolle==="modell"&&!NETZE.has(mne0.id);
  k.glieder.filter(x=>!SAMMEL_OPS.includes(x.op)).forEach((x,i)=>{   // Prompt 232: auch Einlegen und Mulde am Boden stehen beim Gegenstand
    if(!wartet){ lo.appendChild(gliedZeile(x,i+1,voll,pk)); return; }
    const li=document.createElement("li"); li.className="glied fehlt"; let t; try{ t=gliedText(x); }catch(err){ t=(KG(x)||{}).name||"Bauschritt"; }
    li.textContent=`${t} · kommt dazu, sobald das Modell geladen ist`; lo.appendChild(li); });
  // Prompt 190: was die App selbst umgestellt hat (z. B. Deckel bei Stapelbar) – direkt unter den Bauschritten
  if(ketteHinweis&&hatZusatz(k,"deckel")){ const p=document.createElement("p"); p.className="selnote"; p.setAttribute("role","status"); p.textContent=ketteHinweis; box.appendChild(p); }
  /* Prompt 173: Der Knopf steht dort, wo der neue Bauschritt erscheint – am Ende der Bauschritte, die Auswahl klappt darunter auf.
     Vorher stand „+ Ergänzen“ oben neben „Bauplan“, die Bauschritte unten: Man sah nicht, dass beides zusammengehört. */
  /* Prompt 176: Beim Weg „Modell ändern“ erst die STL laden – vorher weiß die App nicht, was zum Modell passt (ein Deckel für ein
     oben geschlossenes Teil gab nach dem Laden eine Grenze). Bis dahin ist der Knopf gesperrt und sagt, warum. */
  const mne=!g&&netzEingabe(k), modellFehlt=voll&&mne&&mne.rolle==="modell"&&!NETZE.has(mne.id);
  if(modellFehlt){ katalogOffen=false; const p=document.createElement("button"); p.type="button"; p.className="eingabe-karte neu bauschritt-neu"; p.disabled=true; p.innerHTML='+ Bauschritt hinzufügen – erst Modell laden'; box.appendChild(p); }
  else if(voll){ const ohneAlles=!g&&!netzEingabe(k), wort=ohneAlles?"Grundkörper wählen":"Bauschritt hinzufügen";
    const plus=document.createElement("button"); plus.type="button"; plus.className="eingabe-karte neu bauschritt-neu"; plus.dataset.anker="bauschritt-neu"; plus.textContent=(katalogOffen?"− ":"+ ")+wort; plus.setAttribute("aria-expanded",String(katalogOffen));
    plus.addEventListener("click",()=>{ katalogOffen=!katalogOffen; renderKette(); }); box.appendChild(plus);
    if(katalogOffen) box.appendChild(katalogZeichnen()); }
  chatGrenzen("operation");

  // Ergebnis
  /* Prompt 137: Kein Kasten mehr – er sah aus wie ein anklickbarer Arbeitsschritt, war aber nur ein Hinweis.
     Im Schritt Anpassen steht hier die Stückzahl, darunter klein, was im Export besonders ist (Deckel, Beschriftung). */
  gruppe("Ergebnis");
  const v=state.v[state.type]||{};
  const ne=netzEingabe(k), mitTeil=!!g||!!(ne&&ne.rolle==="modell"), anz=ketteAnzahl(k);
  const extra=!g?"":boxenGlied(k)?`Jede Box${hatZusatz(k,"deckel")?" und jeder Deckel":""} wird ein eigenes Teil. Im Export lädst du sie einzeln oder alle zusammen herunter.`:hatZusatz(k,"deckel")?"Box und Deckel sind zwei Teile. Im Export lädst du sie einzeln herunter; passen sie nicht zusammen auf ein Druckbett, kommen sie auf zwei – du druckst sie nacheinander.":v.txt&&v.relief!=="vertieft"?"Die Beschriftung wird ein eigenes Teil in der 3MF-Datei – so lässt sie sich in einer zweiten Farbe drucken.":"";
  const kurz=!mitTeil?"–":(anz>1?`${anz} Teile`:"1 Teil")+(extra?" · "+(hatZusatz(k,"deckel")?"Box und Deckel als zwei Teile":"Beschriftung als eigenes Teil (3MF)"):"");
  const hinweis=t=>{ const p=document.createElement("p"); p.className="ergebnis-text"; p.textContent=t; box.appendChild(p); };
  if(!(voll&&mitTeil)) hinweis(kurz);
  // Prompt 104: Stückzahl – so oft kommt das Bauteil im Export aufs Druckbett. Prompt 207: liegt es im Kasten oder an der Wand, gilt die Anzahl dort
  if(voll&&mitTeil){ const z=document.createElement("div"); z.className="stueckzahl"; z.dataset.anker="stueckzahl"; z.setAttribute("role","group"); z.setAttribute("aria-label","Stückzahl");
    const l=document.createElement("span");
    const o=document.createElement("output"); o.setAttribute("aria-live","polite");
    const knopf=(t,d,lab)=>{ const b=document.createElement("button"); b.type="button"; b.className="btn small"; b.textContent=t; b.setAttribute("aria-label",lab);
      b.addEventListener("click",()=>{ const n=stueckzahlJetzt()+d; if(n<1||n>KETTE_ANZAHL_MAX) return; verlaufMerken(true); ketteMeldung="";
        if(gleicheTeile().length) stueckzahlSetzen(n); else { k.anzahl=n; if(n<=1) delete k.anzahl; renderAll(); } verlaufMerken(); }); return b; };
    z.append(l,knopf("−",-1,"Ein Stück weniger"),o,knopf("+",1,"Ein Stück mehr")); box.appendChild(z);
    if(extra) hinweis(extra); stueckzahlZeigen(); }
  chatGrenzen("ergebnis");
  // Fehler ohne eigenes Glied (z. B. fehlender Grundkörper) stehen am Ergebnis
  if(k.eingaben.length||k.glieder.length) for(const f of pk.fehler.filter(f=>!f.id)) box.appendChild(grenzeKasten(f));   // ganz am Anfang noch keine Grenze zeigen
  if(ketteMeldung){ const p=document.createElement("p"); p.className="selnote"; p.textContent=ketteMeldung; box.appendChild(p); }
}

// Prompt 207: auch nach jedem Neuberechnen (main.js), weil neue Maße das Teil von den übrigen unterscheiden können
function stueckzahlZeigen(){ for(const z of document.querySelectorAll(".stueckzahl")){ const da=gleicheTeile().length, n=stueckzahlJetzt(), [minus,plus]=z.querySelectorAll("button");
  const t=da?`Stückzahl ${planArt().ort}`:"Stückzahl"; z.setAttribute("aria-label",t); z.querySelector("span").textContent=t;
  const o=z.querySelector("output"); if(o.textContent!==String(n)) o.textContent=String(n); minus.disabled=n<=1; plus.disabled=n>=KETTE_ANZAHL_MAX;
  // Liegen auch andere Teile dort, erklärt eine Zeile, warum die Zahl kleiner ist als „Im Kasten (3)“
  const alle=da?plan().items.length:0; let p=z.nextElementSibling; if(!p||!p.classList.contains("stueck-info")){ p=document.createElement("p"); p.className="ergebnis-text stueck-info"; z.after(p); }
  p.hidden=alle<=da; p.textContent=p.hidden?"":`Gezählt sind nur gleiche Teile, insgesamt sind es ${alle}.`; } }

function grenzeKasten(f){
  const d=document.createElement("div"); d.className="grenze";
  const h=document.createElement("b"); h.textContent="! "+(f.kopf||`Grenze · ${({eingabe:"Eingabe",operation:"Bauschritt",ergebnis:"Ergebnis"})[f.glied]||"Bauplan"}`);
  const p=document.createElement("p"); p.textContent=f.text;
  d.append(h,p);
  if(f.alternative){ const a=document.createElement("p"); a.className="alt"; a.textContent="Stattdessen: "+f.alternative; d.appendChild(a); }
  return d;
}

/* Prompt 184: Beim Tippen (z. B. Text der Beschriftung) wird die Liste nicht neu gezeichnet, damit das Feld den Fokus behält.
   Die Titel der Zeilen („Beschriftung · „Schrauben M4““, „Deckel · Steckdeckel“) werden deshalb nach jeder Änderung nur
   im Text nachgeführt (aus update in main.js). */
function ketteTitelNachfuehren(){
  masseNachfuehren(); boxenNachfuehren();   // Prompt 232, 262
  const k=state.kette;
  for(const li of document.querySelectorAll("li.glied-wrap[data-anker]")){
    const e=[...k.eingaben,...k.glieder].find(x=>x.id===li.dataset.anker), t=li.querySelector(":scope > .glied .glied-text"); if(!e||!t) continue;
    const b=li.querySelector(":scope > .glied"), voll=b&&b.querySelector(".pfeil");
    let text; try{ text=gliedText(e); }catch(err){ continue; }
    if(voll&&e.b==="befestigung") text=text.replace(/^Befestigung/,"Befestigungsart wählen");
    const nr=(t.textContent.match(/^\d+\. /)||[""])[0], neu=nr+text; if(t.textContent!==neu) t.textContent=neu; } }
/* Prompt 248: Ein „i“ gibt es nur noch bei Bauschritten, deren Wirkung Titel und Felder nicht schon zeigen. Ist nichts einzustellen
   (z. B. Stapelrand, Fase), steht der Satz direkt im offenen Bauschritt. */
const GLIED_INFO=["vereinigen","unterteilen","uebergang","stapelrand"];
function gliedZeile(e,nr,voll,pk){
  const li=document.createElement("li"), istEingabe=!!e.art, k=state.kette, gewaehlt=voll&&(istEingabe?k.wahl===e.id:gliedOffen(e));
  li.className="glied-wrap"+(gewaehlt?" offen":""); li.dataset.anker=e.id;   // Prompt 175: bleibt beim Neuzeichnen an seinem Platz
  const b=document.createElement(voll?"div":"button"), kn=voll?document.createElement("button"):b; kn.type="button"; b.className="glied"+(gewaehlt?" gewaehlt":"")+(typeof chatNeu!=="undefined"&&chatNeu.has(e.id)?" neu":"");
  const fehler=pk.fehler.filter(f=>f.id===e.id); if(fehler.length) b.classList.add("bad");
  if(voll){ kn.className="glied-knopf"; kn.setAttribute("aria-expanded",String(gewaehlt)); b.appendChild(kn); }
  const sym=istEingabe?e.art:(e.op||e.b);
  kn.innerHTML=symbol(sym);
  // Prompt 142: Bei der Befestigung sagt die Zeile, dass man hier die Art wählt (vorher nur „Befestigung · Schrauben“)
  const text=voll&&e.b==="befestigung"?gliedText(e).replace(/^Befestigung/,"Befestigungsart wählen"):gliedText(e);
  const txt=document.createElement("span"); txt.className="glied-text"; txt.textContent=(nr?nr+". ":"")+text; kn.appendChild(txt);
  const h=document.createElement("span"); h.className="herkunft "+e.h; h.textContent=HERKUNFT[e.h]||""; b.appendChild(h);
  // Prompt 248: ✕ im Titel, sobald der Bauschritt offen ist und sich entfernen lässt; Reihenfolge wie bei den Karten: i, Herkunft, ✕, Pfeil
  const K=istEingabe?null:KG(e), hint=K&&K.hint?K.hint+(e.b==="stapelrand"&&!felderVon(e).length&&!gliedParams(e)?" Beides ist fest eingestellt, damit gleich große Boxen sicher ineinander greifen.":""):"";
  const zumEinstellen=!istEingabe&&(felderVon(e).length>0||!!gliedParams(e)||e.op==="aussparung"||e.op==="bohrung");
  const info=gewaehlt&&hint&&zumEinstellen&&GLIED_INFO.includes(e.op||e.b)?infoKnopf(K.name,hint,"glied-"+(e.op||e.b)):null; if(info) h.before(info[0]);
  if(gewaehlt&&!istEingabe&&!(K&&K.pflicht&&grundVon(k))){ const x=document.createElement("button"), name=e.b?K.name:"Bauschritt"; x.type="button"; x.className="karte-weg"; x.textContent="✕"; x.title=name+" entfernen"; x.setAttribute("aria-label",e.b?x.title:`Bauschritt „${K?K.name:text}“ entfernen`); x.addEventListener("click",()=>gliedEntfernen(e.id)); b.appendChild(x); }
  // Prompt 142: Pfeil wie bei den Eingabe-Karten – zeigt, dass sich die Zeile aufklappen lässt
  if(voll){ const p=document.createElement("i"); p.className="pfeil "+(gewaehlt?"unten":"rechts"); p.setAttribute("aria-hidden","true"); b.appendChild(p); }
  b.addEventListener("click",ev=>{ if(voll&&ev.target.closest(".info-knopf,.karte-weg")) return; if(!voll){ state.schritt="anpassen"; k.wahl=e.id; renderAll(); return; }
    if(breit.matches) klappen(e,!gewaehlt); else k.wahl=gewaehlt?null:e.id; renderKette(); });
  li.appendChild(b);
  for(const f of fehler) li.appendChild(grenzeKasten(f));
  if(gewaehlt){
    const body=document.createElement("div"); body.className="glied-body";
    body.addEventListener("pointerdown",()=>{ if(breit.matches&&state.kette.wahl!==e.id){ state.kette.wahl=klappWahl=e.id; schnittPruefen(); } });   // Prompt 229: der zuletzt benutzte zeigt sich in der Vorschau
    if(info) body.appendChild(info[1]);
    if(!istEingabe){
      if(reihenfolgeWichtig(k)){ const akt=document.createElement("div"); akt.className="glied-aktionen";
      const L=k.glieder.filter(x=>!SAMMEL_OPS.includes(x.op)), i=L.indexOf(e);
      const knopf=(t,label,on,aus)=>{ const x=document.createElement("button"); x.type="button"; x.className="btn small icon"; x.textContent=t; x.setAttribute("aria-label",label); x.title=label; x.disabled=!!aus; x.addEventListener("click",on); akt.appendChild(x); };   // Prompt 138: Pfeile nur, wenn die Reihenfolge etwas ändert
        knopf("↑","Nach oben",()=>gliedVerschieben(e.id,-1),i<=0);
        knopf("↓","Nach unten",()=>gliedVerschieben(e.id,1),i>=L.length-1); body.appendChild(akt); }
    } else if(e.art==="normteil") body.appendChild(normteilFelder(e));
    if(e.op||(!istEingabe&&gliedParams(e))){ const ob=document.createElement("div"); ob.className="felder"; opFelderZeichnen(ob,e); if(ob.children.length) body.appendChild(ob); }
    // Bohrung vergrößern: Liste der angeklickten Bohrungen, jede mit ✕
    if(e.op==="bohrung"){ const ne=normteilEingabe(k); if(ne){ const nb=document.createElement("div"); nb.className="felder"; nb.appendChild(normteilFelder(ne)); body.appendChild(nb); } }   // Prompt 224
    if(e.op==="bohrung"||e.op==="grundformen"){ const L=(e.p&&e.p.bohrungen)||[]; e.p=e.p||{};
      const ul=document.createElement("ul"); ul.className="bohr-liste"; L.forEach((B,i)=>{ const li=document.createElement("li"); const s=document.createElement("span"); s.textContent=`Bohrung ${i+1} · erkannt mit Ø ${mmDE(Math.round(B.r*20)/10)} mm`;
        const x=document.createElement("button"); x.type="button"; x.className="chip"; x.textContent="✕"; x.setAttribute("aria-label",`Bohrung ${i+1} entfernen`); x.addEventListener("click",()=>{ L.splice(i,1); renderAll(); });
        li.append(s,x); ul.appendChild(li); });
      // Prompt 196: die Anleitung steht im Bauschritt selbst, nicht nur unten in der Prüfung
      if(e.op==="bohrung"){ const p=document.createElement("p"); p.className="hint"; p.textContent=L.length?"Für eine weitere Bohrung in der Vorschau darauf tippen.":"Tipp in der Vorschau auf die Bohrung, die größer werden soll. Bohrungen, die schon groß genug sind, bleiben so."; body.appendChild(p); }
      body.appendChild(ul); }
    if(e.op==="aussparung") body.appendChild(aussparungFelder(e));
    const felder=felderVon(e), fb=document.createElement("div"); fb.className="felder";
    if(felder.length){ felderZeichnen(fb,felder); body.appendChild(fb); }
    if(!istEingabe&&hint&&!zumEinstellen){ const p=document.createElement("p"); p.className="hint"; p.textContent=hint; body.prepend(p); }
    if(body.children.length) li.appendChild(body); else li.classList.remove("offen");
  }
  return li;
}

/* Zusätze auf der Maße-Karte ein- und ausschalten; schaltet das Glied in der Kette ein oder aus.
   Prompt 206: Zusätze stehen nur noch hier, mit denselben Namen wie bei den Bauschritten. Unter „+ Bauschritt hinzufügen“ gibt es sie
   nur, wenn keine Maße-Karte zum Einstellen da ist (geladenes Modell, Normteil, Gegenstand – Prompt 234). */
const zusatzBeiMassen=k=>!!grundVon(k)&&k.eingaben.some(x=>x.art==="masse"&&!masseFest(x));
function zusatzSchalter(){
  const k=state.kette, g=grundVon(k), w=document.createElement("div"); w.className="zusatz-schalter"; if(!g) return w;
  if(!Object.values(KAT_B).some(Z=>Z.art==="zusatz"&&Z.bereit&&!Z.pflicht&&(Z.nurFuer||[]).includes(g.b))) return w;   // z. B. Übergang: keine Zusätze
  const t=document.createElement("span"); t.className="seg-label"; t.textContent="Zusätze"; w.append(...mitInfo(t,"Zusätze",BOX_GRUND.includes(g.b)?"Stapelrand: Ein Fuß unten greift in die Box darunter. Nur so lassen sich Boxen später im Kasten stapeln.":""));
  const chips=document.createElement("div"); chips.className="chips";
  for(const [id,Z] of Object.entries(KAT_B)){ if(Z.art!=="zusatz"||!Z.bereit||Z.pflicht||!Z.nurFuer.includes(g.b)||id==="beschriftung"&&boxenGlied(k)&&!hatZusatz(k,id)) continue;
    const an=hatZusatz(k,id), b=document.createElement("button"); b.type="button"; b.className="chip"; b.setAttribute("aria-pressed",String(an)); b.title=Z.hint;
    b.innerHTML=symbol(id); const s=document.createElement("span"); s.textContent=(an?"✓ ":"")+Z.name; b.appendChild(s);
    b.addEventListener("click",()=>{ const wahl=k.wahl; if(an) gliedEntfernen(k.glieder.find(x=>x.b===id).id); else zusatzHinzufuegen(id); k.wahl=klappWahl=wahl; { const z=k.glieder.find(x=>x.b===id); if(z&&!an) klapp.set(z.id,false); }
      // Prompt 196: Eine neue Beschriftung braucht einen Text – den Bauschritt gleich öffnen und zum Textfeld führen
      const neu=!an&&id==="beschriftung"&&k.glieder.find(x=>x.b===id); if(neu) k.wahl=neu.id;
      renderAll();
      if(neu) requestAnimationFrame(()=>{ const f=document.getElementById(`f-${state.type}-text`); if(!f) return;
        f.scrollIntoView({block:"center",behavior:"smooth"}); if(matchMedia("(min-width: 821px)").matches) f.focus({preventScroll:true}); }); });
    chips.appendChild(b); }
  w.appendChild(chips);
  return w;
}

/* Katalog: Bereichswahl Operationen | Bausteine, darunter Chips. Was es noch nicht gibt, ist gestrichelt mit „später“. */
function katalogZeichnen(){
  /* Nur, was zum gewählten Weg (Ausgangslage) und zum jetzigen Teil passt – kein Sprung in andere Wege.
     „Neues nach Maß“: Zusätze dazu, passende Operationen (z. B. Unterteilen); ein Grundkörper nur, wenn noch keiner da ist.
     „Bauteil für einen Gegenstand“: nur Zusätze zur gewählten Halte-Art (Kiste, Halter, Köcher).
     „Modell ändern“: nur, was zum geladenen Netz passt (Strecken, Stapelrand, Deckel).
     Andere Wege wählt man im Schritt Wunsch. */
  const box=document.createElement("div"); box.className="katalog";
  const k=state.kette, g=grundVon(k), lage=lageVon(k), netzModell=!g&&netzEingabe(k)&&netzEingabe(k).rolle==="modell";
  const gruppen=[];
  /* Prompt 168: „Ergänzen“ ergänzt nur noch. Den Grundkörper wechseln (Box → Köcher) gab es hier früher auch – das ersetzte das Teil
     und verwirrte. Ein anderes Teil wählt man im Schritt Wunsch. Nur wenn der Bauplan gar keinen Grundkörper hat, steht er hier zur Wahl. */
  if(!g&&!netzEingabe(k)) gruppen.push(["Grundkörper wählen",LAGE_GRUND.mass.filter(id=>KAT_B[id].bereit).map(id=>[id,KAT_B[id],"grund"])]);
  const zus=Object.entries(KAT_B).filter(([id,Z])=>Z.art==="zusatz"&&Z.bereit&&!Z.pflicht&&!hatZusatz(k,id)&&
    (g?Z.nurFuer&&Z.nurFuer.includes(g.b):netzModell&&Z.auchNetz&&netzPasst(id).ok));
  const oben=zusatzBeiMassen(k); if(!oben) gruppen.push(["Zusätze",zus.map(([id,Z])=>[id,Z,"zusatz"])]);
  const ops=Object.entries(KATALOG.operationen).filter(([id,O])=>O.bereit&&!O.erzeugt&&!opMoeglich(id)&&!k.glieder.some(x=>x.op===id)&&!["einlegen","gegenstueck","fach","lose","boxen","grundformen"].includes(id)&&!(id==="unterteilen"&&lage==="gegenstand"));   // Prompt 262: dort gibt es oben „Mehrere Boxen“
  // Prompt 173: „Grundformen finden“ ändert das Teil nicht (zeigt nur, was erkannt wird) – kein Bauschritt zum Hinzufügen
  gruppen.push(["Bauschritte",ops.map(([id,O])=>[id,O,"op"])]);   /* Prompt 157: wie die Überschrift in der Liste */
  let leer=true; const mehrere=gruppen.filter(([,l])=>l.length).length>1;
  for(const [titel,liste] of gruppen){ if(!liste.length) continue; leer=false;
    // Prompt 173: Die Auswahl steht schon unter „Bauschritte“ – Überschriften nur, wenn es mehrere Gruppen gibt
    if(mehrere){ const s=document.createElement("span"); s.className="group-label"; ueberschrift(s,3); s.textContent=titel; box.appendChild(s); }
    const w=document.createElement("div"); w.className="chips";
    for(const [id,E,art] of liste){ const b=document.createElement("button"); b.type="button"; b.className="chip"; b.title=E.hint||"";
      b.innerHTML=symbol(id); const t=document.createElement("span"); t.textContent=E.name; b.appendChild(t);
      /* Prompt 170: Fuß am Modell wie früher „Fuß darunter“ in der Modell-Karte: Modell bleibt aufrecht wie in der Datei (Prompt 96) */
      b.addEventListener("click",()=>{ const platz=kettenAnker&&kettenAnker.top; katalogOffen=false; if(art==="op"&&id==="vereinigen"&&netzModell) fussUnterModell(); else if(art==="op") opHinzufuegen(id); else if(art==="grund") grundWaehlen(id); else zusatzHinzufuegen(id);
        if(art!=="grund") neuenBauschrittZeigen(platz); });
      w.appendChild(b); }
    box.appendChild(w); }
  if(leer){ const p=document.createElement("p"); p.className="hint"; p.textContent="Für dieses Teil gibt es im Moment keine weiteren Bauschritte."; box.appendChild(p); }
  if(oben&&zus.length){ const N=zus.map(([,Z])=>Z.name), p=document.createElement("p"); p.className="hint"; p.textContent=`${N.length>1?N.slice(0,-1).join(", ")+" und "+N[N.length-1]+" stehen":N[0]+" steht"} oben bei „Maße“.`; box.appendChild(p); }
  /* Prompt 170: Warum etwas bei diesem Modell fehlt (vorher in der Modell-Karte), zugeklappt */
  const E=netzModell&&(netzDaten(netzEingabe(k))||{}).einordnung;
  if(E){ const nicht=["stapelrand","deckel","strecken","aussparung","bohrung"].filter(id=>E[id]&&!E[id].ok&&!k.glieder.some(x=>x.op===id||x.b===id));
    if(nicht.length){ const name=id=>(KAT_B[id]||KATALOG.operationen[id]).name, dt=document.createElement("details"); dt.className="info"; const su=document.createElement("summary");
      su.textContent="Warum nicht "+nicht.map(id=>"„"+name(id)+"“").join(", ")+"?"; dt.appendChild(su);
      const gesagt=new Set(); for(const id of nicht){ if(gesagt.has(E[id].grund)) continue; gesagt.add(E[id].grund); const p=document.createElement("p"); p.className="hint"; p.textContent=E[id].grund; dt.appendChild(p); }
      box.appendChild(dt); } }
  const h=document.createElement("span"); h.className="hint"; h.textContent="Anderes Teil?"; box.append(...mitInfo(h,"Anderes Teil","Einen anderen Weg, z. B. Halter statt Box, wählst du im Schritt Wunsch."));
  return box;
}
/* Prompt 267: Zahlenfelder am Handy. Lag das angetippte Feld unten, schob das Handy beim Öffnen der Tastatur die ganze Seite hoch, auch
   die mitlaufende Vorschau. Jetzt rückt das Feld vor dem Öffnen direkt unter die Vorschau; dann ist es über der Tastatur zu sehen, und
   nichts muss mehr geschoben werden. Schiebt das Handy trotzdem, wandert die Vorschau um dieses Stück mit (--oben in style.css). */
const TIPPFELD='.panel input[type="number"],.panel input[type="text"]', tippVV=window.visualViewport||null;
const tippAktiv=()=>{ const e=document.activeElement; return !breit.matches&&e&&e.matches&&e.matches(TIPPFELD)?e:null; };
function feldUnterVorschau(e){ const oben=tippVV?Math.max(0,tippVV.offsetTop):0, rand=(parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop)||20)+oben, r=(e.closest(".num")||e).getBoundingClientRect();
  const offen=tippVV&&tippVV.height<innerHeight*0.8, unten=offen?oben+tippVV.height-8:innerHeight*0.5; if(r.top>=rand-1&&r.bottom<=Math.max(unten,rand+r.height+2)) return;
  window.scrollBy({top:r.top-rand,behavior:"instant"}); }
{ let start=null, warte=0;
  document.addEventListener("touchstart",ev=>{ const t=ev.touches[0]; start=ev.touches.length===1?{x:t.clientX,y:t.clientY,zeit:performance.now()}:null; },{capture:true,passive:true});
  // Beim Loslassen selbst auswählen: So ist die Seite schon an ihrem Platz, bevor die Tastatur aufgeht
  document.addEventListener("touchend",ev=>{ const e=ev.target instanceof Element&&ev.target.matches(TIPPFELD)?ev.target:null, t=ev.changedTouches[0]; if(!e||!start||breit.matches||e.disabled||e===document.activeElement) return;
    if(!ev.cancelable||Math.hypot(t.clientX-start.x,t.clientY-start.y)>10||performance.now()-start.zeit>500) return;
    ev.preventDefault(); kettenAnker=null; feldUnterVorschau(e); e.focus({preventScroll:true}); if(e.type==="number") e.select(); },{capture:true,passive:false});
  const folgen=()=>{ const e=tippAktiv(), an=e&&tippVV&&Math.abs(tippVV.scale-1)<0.01; document.documentElement.style.setProperty("--oben",(an?Math.max(0,Math.round(tippVV.offsetTop)):0)+"px"); };
  if(tippVV){ tippVV.addEventListener("scroll",folgen); tippVV.addEventListener("resize",()=>{ folgen(); clearTimeout(warte); warte=setTimeout(()=>{ const e=tippAktiv(); if(e&&Math.abs(tippVV.scale-1)<0.01) feldUnterVorschau(e); folgen(); },150); }); }
  document.addEventListener("focusout",()=>setTimeout(folgen,0)); }
