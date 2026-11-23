/* ---------- Schritt Eingaben ----------
   Eine Karte je Eingabe der Kette: „Maße“ (Felder der Bauteilart) und „Netz“ (STL laden, Ergebnis der Aufbereitung,
   Rolle, Lizenz). Ohne Netz gibt es eine gestrichelte Karte zum Hinzufügen. Normteile folgen in Etappe 3. */
let netzMeldung="";
function renderEingaben(){
  const box=$("eingabeKarten"); if(!box) return; box.innerHTML="";
  if(state.schritt!=="eingaben") return;
  const k=state.kette, g=grundVon(k);
  if(ketteMeldung){ const p=document.createElement("p"); p.className="selnote"; p.textContent=ketteMeldung; box.appendChild(p); }
  for(const e of k.eingaben){
    if(e.art==="netz"){ box.appendChild(netzKarte(e)); continue; }
    const c=document.createElement("div"); c.className="eingabe-karte";
    c.appendChild(karteKopf(e,KATALOG.eingaben[e.art].name+(g?` · ${KAT_B[g.b].name}`:"")));
    const p=document.createElement("p"); p.className="hint";
    p.textContent=g&&KAT_B[g.b].halter?"Maße des Gegenstands, der in den Halter soll. Spiel und Wand rechnet die Kette dazu.":"Außenmaße des Grundkörpers. Wand, Boden und Fächer stellst du im Schritt Anpassen ein.";
    c.appendChild(p);
    const f=document.createElement("div"); f.className="felder"; felderZeichnen(f,felderVon(e)); c.appendChild(f);
    // Zusätze wie „Stapelbar“ schon hier festlegen (nicht erst in der Anordnung)
    c.appendChild(zusatzSchalter());
    box.appendChild(c);
  }
  if(!netzEingabe(k)){ const c=document.createElement("button"); c.type="button"; c.className="eingabe-karte neu";
    c.innerHTML=symbol("netz"); const s=document.createElement("span"); s.textContent=g?"+ Gegenstand als STL laden (Scan oder Online-Modell)":"+ Netz (STL) laden"; c.appendChild(s);
    c.addEventListener("click",()=>{ netzHinzufuegen(g?"gegenstand":"modell"); renderAll(); setTimeout(()=>{ const i=document.querySelector(".netz-datei"); if(i) i.click(); },50); });
    box.appendChild(c); }
  { const c=document.createElement("div"); c.className="eingabe-karte spaeter"; c.innerHTML=symbol("normteil"); const s=document.createElement("span"); s.textContent="Normteil, z. B. Schraube M4 · kommt in Etappe 3"; c.appendChild(s); box.appendChild(c); }
}
function karteKopf(e,titel){
  const h=document.createElement("div"); h.className="karte-kopf"; h.innerHTML=symbol(e.art);
  const t=document.createElement("b"); t.textContent=titel; h.appendChild(t);
  const hk=document.createElement("span"); hk.className="herkunft "+e.h; hk.textContent=HERKUNFT[e.h]||""; h.appendChild(hk);
  return h;
}
function segment(label,optionen,wert,on){
  const w=document.createElement("div"); w.style.cssText="display:flex;flex-direction:column;gap:4px";
  const l=document.createElement("span"); l.className="seg-label"; l.textContent=label; w.appendChild(l);
  // Viele Möglichkeiten (Lizenz): als Chips, die umbrechen; sonst Segmentschalter wie in Fill the Space
  const viele=optionen.length>4, s=document.createElement("div"); s.className=viele?"chips":"seg"; s.setAttribute("role","group"); s.setAttribute("aria-label",label);
  for(const [val,lab] of optionen){ const b=document.createElement("button"); b.type="button"; b.textContent=lab; if(viele) b.className="chip"; b.setAttribute("aria-pressed",String(val===wert)); b.addEventListener("click",()=>on(val)); s.appendChild(b); }
  w.appendChild(s); return w;
}
function netzKarte(e){
  const d=netzDaten(e), g=grundVon(state.kette), c=document.createElement("div"); c.className="eingabe-karte netz-karte";
  c.appendChild(karteKopf(e,"Netz"+(d?` · ${d.name}`:"")));
  const inp=document.createElement("input"); inp.type="file"; inp.accept=".stl,model/stl"; inp.hidden=true; inp.className="netz-datei";
  const laden=async datei=>{ if(!datei) return; netzMeldung="";
    try{ await netzLaden(e,datei,t=>{ netzMeldung=t; const m=c.querySelector(".netz-status"); if(m) m.textContent=t; }); netzMeldung=""; e.h="du"; }
    catch(err){ netzMeldung="Fehler: "+err.message; }
    renderAll(); verlaufMerken(); };
  inp.addEventListener("change",()=>laden(inp.files[0]));
  // Ablegen per Ziehen auf die Karte
  c.addEventListener("dragover",ev=>{ ev.preventDefault(); c.classList.add("ziel"); });
  c.addEventListener("dragleave",()=>c.classList.remove("ziel"));
  c.addEventListener("drop",ev=>{ ev.preventDefault(); c.classList.remove("ziel"); laden(ev.dataTransfer.files[0]); });
  c.appendChild(inp);
  if(!d){ const z=document.createElement("label"); z.className="ablage"; z.textContent=e.name?`„${e.name}“ neu laden: STL hier ablegen oder auswählen`:"STL hier ablegen oder auswählen"; z.addEventListener("click",()=>inp.click()); c.appendChild(z);
    const hp=document.createElement("p"); hp.className="hint"; hp.textContent="Die Datei wird nur in deinem Browser verarbeitet und nicht hochgeladen. Große Scans werden auf höchstens 100.000 Dreiecke ausgedünnt."; c.appendChild(hp); }
  const st=document.createElement("p"); st.className="netz-status"; st.setAttribute("role","status"); st.textContent=netzMeldung; c.appendChild(st);
  if(d){
    const ul=document.createElement("ul"); ul.className="erkannt";
    const zeile=(ok,t)=>{ const li=document.createElement("li"); li.className=ok?"ok":"warn"; li.textContent=t; ul.appendChild(li); };
    zeile(true,`${d.dims.map(x=>mmDE(x)).join(" × ")} mm`);
    zeile(true,d.n0>d.n?`${d.n0.toLocaleString("de-DE")} → ${d.n.toLocaleString("de-DE")} Dreiecke (ausgedünnt, Details unter ${mmDE(Math.round(d.zelle*10)/10)} mm gehen verloren)`:`${d.n.toLocaleString("de-DE")} Dreiecke`);
    zeile(true,d.lage.gedreht?"Ausgerichtet: steht auf seiner größten ebenen Fläche":"Lage passt: steht auf seiner größten ebenen Fläche");
    if(d.einordnung) zeile(true,d.einordnung.text);
    if(d.loch.geschlossen) zeile(true,`${d.loch.geschlossen} kleine${d.loch.geschlossen>1?" Löcher":"s Loch"} geschlossen`);
    if(d.loch.offen.length) zeile(false,`${d.loch.offen.length} größere offene Stelle${d.loch.offen.length>1?"n":""} – unsicher gescannt`);
    if(d.wand) zeile(d.wand.mm>=KATALOG.wandMin,isFinite(d.wand.mm)?`Dünnste Wand etwa ${mmDE(Math.round(d.wand.mm*10)/10)} mm`:`Wände mindestens ${mmDE(Math.round(d.wand.grenze*10)/10)} mm dick`);
    else zeile(true,d.feldFehler?`Wandstärke nicht messbar: ${d.feldFehler}`:"Wandstärke wird gemessen …");
    c.appendChild(ul);
    c.appendChild(segment("Rolle",[["modell","Wird verändert"],["gegenstand","Gegenstand (nur Bezug)"]],e.rolle,v=>{ if(v==="modell") netzAlsBauteil(); else { e.rolle=v; state.kette.lage="gegenstand"; } e.h="du"; renderAll(); }));
    const rh=document.createElement("p"); rh.className="hint"; rh.textContent=e.rolle==="modell"?"Das Netz selbst wird zum Bauteil (grün) und lässt sich als Druckdatei speichern.":`Das Netz zeigt den Gegenstand (grau), für den das Bauteil gemacht wird – in der Vorschau unten links zwischen „Beides“, „Bauteil“ und „Gegenstand“ wechseln.${g?` Soll das Netz selbst das Bauteil sein, „Wird verändert“ wählen; ${KAT_B[g.b].name} wird dann aus der Kette genommen.`:""}`; c.appendChild(rh);
    if(g&&e.rolle==="gegenstand"&&(g.b==="koecher"||BOX_GRUND.includes(g.b))){ const b=document.createElement("button"); b.type="button"; b.className="btn small"; b.textContent=`Abmessungen für ${KAT_B[g.b].name} übernehmen`;   // kein „ß“: Knöpfe stehen in Großbuchstaben
      b.title=g.b==="koecher"?"Breite, Tiefe und Höhe des Gegenstands werden die Maße des Köchers":"Die Box wird so groß, dass der Gegenstand mit 1 mm Luft hineinpasst";
      b.addEventListener("click",()=>masseAusNetz(e)); c.appendChild(b); }
    // Was sich am Netz machen lässt: direkt ergänzen (wie „+ Operation“) und weiter zum Anpassen
    // Nur anbieten, was zu diesem Teil passt (einordnen.js): Stapelrand und Deckel nur bei Behältern, Strecken nur mit gleichbleibendem Querschnitt
    if(e.rolle==="modell"&&!g){ const E=d.einordnung, w=document.createElement("div"); w.className="zusatz-schalter vorschlag"; const s=document.createElement("span"); s.className="seg-label";
      const alle=[["stapelrand","Stapelbar machen",()=>zusatzHinzufuegen("stapelrand")],["deckel","Deckel dazu",()=>zusatzHinzufuegen("deckel")],["strecken","Strecken",()=>opHinzufuegen("strecken")]];
      const passend=alle.filter(([id])=>!E||E[id].ok), nicht=alle.filter(([id])=>E&&!E[id].ok);
      s.textContent=E&&E.behaelter?"Das sieht aus wie ein Kasten – soll er stapelbar werden oder einen Deckel bekommen?":"Passt zu diesem Teil"; w.appendChild(s);
      const ch=document.createElement("div"); ch.className="chips";
      for(const [id,name,tun] of passend){
        const da=state.kette.glieder.some(x=>x.op===id||x.b===id), b=document.createElement("button"); b.type="button"; b.className="chip"; b.setAttribute("aria-pressed",String(da));
        b.innerHTML=symbol(id); const sp=document.createElement("span"); sp.textContent=(da?"✓ ":"")+name; b.appendChild(sp);
        b.addEventListener("click",()=>{ if(!da) tun(); state.schritt="anpassen"; renderAll(); window.scrollTo({top:0,behavior:"smooth"}); }); ch.appendChild(b); }
      if(passend.length) w.appendChild(ch); else { const p=document.createElement("p"); p.className="hint"; p.textContent="Für dieses Teil passen weder Stapelrand, Deckel noch Strecken. Du kannst es so speichern."; w.appendChild(p); }
      // Warum etwas fehlt, steht zugeklappt darunter
      if(nicht.length){ const dt=document.createElement("details"); dt.className="info"; const su=document.createElement("summary"); su.textContent="Warum nicht "+nicht.map(([,n])=>"„"+n+"“").join(", ")+"?"; dt.appendChild(su);
        for(const [id] of nicht){ const p=document.createElement("p"); p.className="hint"; p.textContent=E[id].grund; dt.appendChild(p); } w.appendChild(dt); }
      c.appendChild(w); }
    c.appendChild(segment("Darf ich das Modell ändern? (Lizenz)",LIZENZEN,e.lizenz,v=>{ e.lizenz=v; e.h="du"; renderAll(); }));
    const lh=document.createElement("p"); lh.className="hint"; lh.textContent=LIZENZ_TEXT[e.lizenz]||""; c.appendChild(lh);
    if(/^cc-by/.test(e.lizenz)){ const l=document.createElement("label"); l.className="num"; l.textContent="Wer hat das Modell gemacht? (wird in der Datei genannt)"; const w=document.createElement("span"); w.className="inp";
      const i=document.createElement("input"); i.type="text"; i.id="netzUrheber"; i.value=e.urheber||""; i.maxLength=80; i.placeholder="z. B. Name auf Printables"; i.autocomplete="off";
      i.addEventListener("input",()=>{ e.urheber=i.value; speichern(); }); w.appendChild(i); l.appendChild(w); c.appendChild(l); }
  }
  const akt=document.createElement("div"); akt.className="field-btn";
  if(d){ const r=document.createElement("button"); r.type="button"; r.className="btn small"; r.textContent="Ersetzen"; r.addEventListener("click",()=>inp.click()); akt.appendChild(r); }
  const x=document.createElement("button"); x.type="button"; x.className="btn small"; x.textContent="Netz entfernen";
  x.addEventListener("click",()=>{ const k=state.kette; k.eingaben=k.eingaben.filter(y=>y!==e); if(!grundVon(k)&&!k.eingaben.length) state.schritt="wunsch"; renderAll(); });
  akt.appendChild(x); c.appendChild(akt);
  return c;
}
