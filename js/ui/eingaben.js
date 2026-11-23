/* ---------- Schritt Eingaben ----------
   Eine Karte je Eingabe der Kette. In Etappe 1 gibt es nur „Maße“; Netz und Normteil folgen und stehen gestrichelt da. */
function renderEingaben(){
  const box=$("eingabeKarten"); if(!box) return; box.innerHTML="";
  if(state.schritt!=="eingaben") return;
  const k=state.kette, g=grundVon(k);
  for(const e of k.eingaben){
    const c=document.createElement("div"); c.className="eingabe-karte";
    const h=document.createElement("div"); h.className="karte-kopf"; h.innerHTML=symbol(e.art);
    const t=document.createElement("b"); t.textContent=KATALOG.eingaben[e.art].name+(g?` · ${KAT_B[g.b].name}`:""); h.appendChild(t);
    const hk=document.createElement("span"); hk.className="herkunft "+e.h; hk.textContent=HERKUNFT[e.h]||""; h.appendChild(hk);
    c.appendChild(h);
    const p=document.createElement("p"); p.className="hint";
    p.textContent=g&&KAT_B[g.b].halter?"Maße des Gegenstands, der in den Halter soll. Spiel und Wand rechnet die Kette dazu.":"Außenmaße des Grundkörpers. Wand, Boden und Fächer stellst du im Schritt Anpassen ein.";
    c.appendChild(p);
    const f=document.createElement("div"); f.className="felder"; felderZeichnen(f,felderVon(e)); c.appendChild(f);
    // Zusätze wie „Stapelbar“ schon hier festlegen (nicht erst in der Anordnung)
    c.appendChild(zusatzSchalter());
    box.appendChild(c);
  }
  for(const [art,txt] of [["netz","Netz (STL) laden · kommt in Etappe 2"],["normteil","Normteil, z. B. Schraube M4 · kommt in Etappe 3"]]){
    const c=document.createElement("div"); c.className="eingabe-karte spaeter"; c.innerHTML=symbol(art); const s=document.createElement("span"); s.textContent=txt; c.appendChild(s); box.appendChild(c); }
}
