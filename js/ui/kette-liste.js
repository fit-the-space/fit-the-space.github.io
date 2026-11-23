/* ---------- Ketten-Liste und Katalog-Auswahl ----------
   Zwei Plätze: im Schritt Wunsch rechts (kompakt, ohne Regler) und im Schritt Anpassen links (mit Reglern des gewählten Glieds,
   Verschieben, Entfernen und „+ Operation“). Regler gibt es nur an einer Stelle gleichzeitig, damit jede Feld-ID eindeutig bleibt. */
let katalogOffen=false, katalogBereich="bausteine";
const HERKUNFT={chat:"vom Chat",du:"von dir"};

function renderKette(){
  for(const [id,voll] of [["ketteWunsch",false],["ketteAnpassen",true]]){
    const box=$(id); if(!box) continue;
    const sichtbar=voll?state.schritt==="anpassen":state.schritt==="wunsch";
    box.innerHTML=""; if(sichtbar) ketteZeichnen(box,voll);
  }
}
function ketteZeichnen(box,voll){
  const k=state.kette, pk=pruefeKette(k), g=grundVon(k);
  // Kopf
  const kopf=document.createElement("div"); kopf.className="kette-kopf";
  const t=document.createElement("span"); t.className="titel"; t.textContent="Kette"; kopf.appendChild(t);
  if(voll){ const plus=document.createElement("button"); plus.type="button"; plus.className="btn small"; plus.textContent=katalogOffen?"Fertig":"+ Operation"; plus.setAttribute("aria-expanded",String(katalogOffen));
    plus.addEventListener("click",()=>{ katalogOffen=!katalogOffen; renderKette(); }); kopf.appendChild(plus); }
  box.appendChild(kopf);
  { const L=AUSGANGSLAGEN.find(x=>x.id===lageVon(k)); if(L){ const p=document.createElement("p"); p.className="lage-zeile"; p.textContent="Ausgangslage: "+L.name; box.appendChild(p); } }
  if(voll&&katalogOffen) box.appendChild(katalogZeichnen());

  const gruppe=txt=>{ const s=document.createElement("span"); s.className="group-label"; s.textContent=txt; box.appendChild(s); };
  const liste=()=>{ const ol=document.createElement("ol"); ol.className="glieder"; box.appendChild(ol); return ol; };

  // Eingaben
  gruppe("Eingaben"); const le=liste();
  if(!k.eingaben.length){ const li=document.createElement("li"); li.className="glied fehlt"; li.textContent="Maße oder Netz · noch nicht festgelegt"; le.appendChild(li); }
  for(const e of k.eingaben) le.appendChild(gliedZeile(e,null,voll,pk));

  // Operationen und Bausteine
  gruppe("Operationen · Reihenfolge zählt"); const lo=liste();
  if(!k.glieder.length){ const li=document.createElement("li"); li.className="glied fehlt"; li.textContent=voll?"Noch leer – über „+ Operation“ einen Grundkörper wählen":"Noch leer – wähle links, womit du anfangen möchtest"; lo.appendChild(li); }
  k.glieder.forEach((x,i)=>lo.appendChild(gliedZeile(x,i+1,voll,pk)));

  // Ergebnis
  gruppe("Ergebnis"); const lr=liste(), li=document.createElement("li"); li.className="glied ergebnis";
  const v=state.v[state.type]||{};
  li.textContent=!g?"–":hatZusatz(k,"deckel")?"1 Datei · Box und Deckel nebeneinander":v.txt&&v.relief!=="vertieft"?"1 Teil, Beschriftung als eigenes Teil (3MF)":"1 Teil";
  lr.appendChild(li);
  // Fehler ohne eigenes Glied (z. B. fehlender Grundkörper) stehen am Ergebnis
  if(k.eingaben.length||k.glieder.length) for(const f of pk.fehler.filter(f=>!f.id)) box.appendChild(grenzeKasten(f));   // ganz am Anfang noch keine Grenze zeigen
  if(ketteMeldung){ const p=document.createElement("p"); p.className="selnote"; p.textContent=ketteMeldung; box.appendChild(p); }
}

function grenzeKasten(f){
  const d=document.createElement("div"); d.className="grenze";
  const h=document.createElement("b"); h.textContent=`! Grenze · ${({eingabe:"Eingabe",operation:"Operation",ergebnis:"Ergebnis"})[f.glied]||"Kette"}`;
  const p=document.createElement("p"); p.textContent=f.text;
  d.append(h,p);
  if(f.alternative){ const a=document.createElement("p"); a.className="alt"; a.textContent="Stattdessen: "+f.alternative; d.appendChild(a); }
  return d;
}

function gliedZeile(e,nr,voll,pk){
  const li=document.createElement("li"), istEingabe=!!e.art, k=state.kette, gewaehlt=voll&&k.wahl===e.id;
  li.className="glied-wrap"+(gewaehlt?" offen":"");
  const b=document.createElement("button"); b.type="button"; b.className="glied"+(gewaehlt?" gewaehlt":"");
  const fehler=pk.fehler.filter(f=>f.id===e.id); if(fehler.length) b.classList.add("bad");
  b.setAttribute("aria-expanded",String(gewaehlt));
  const sym=istEingabe?e.art:(e.op||e.b);
  b.innerHTML=symbol(sym);
  const txt=document.createElement("span"); txt.className="glied-text"; txt.textContent=(nr?nr+". ":"")+gliedText(e); b.appendChild(txt);
  const h=document.createElement("span"); h.className="herkunft "+e.h; h.textContent=HERKUNFT[e.h]||""; b.appendChild(h);
  b.addEventListener("click",()=>{ if(!voll){ state.schritt=istEingabe?"eingaben":"anpassen"; k.wahl=e.id; renderAll(); return; }
    k.wahl=gewaehlt?null:e.id; renderKette(); });
  li.appendChild(b);
  for(const f of fehler) li.appendChild(grenzeKasten(f));
  if(gewaehlt){
    const body=document.createElement("div"); body.className="glied-body";
    if(!istEingabe){
      const akt=document.createElement("div"); akt.className="glied-aktionen";
      const L=k.glieder, i=L.indexOf(e);
      const knopf=(t,label,on,aus)=>{ const x=document.createElement("button"); x.type="button"; x.className="btn small icon"; x.textContent=t; x.setAttribute("aria-label",label); x.title=label; x.disabled=!!aus; x.addEventListener("click",on); akt.appendChild(x); };
      knopf("↑","Nach oben",()=>gliedVerschieben(e.id,-1),i<=0);
      knopf("↓","Nach unten",()=>gliedVerschieben(e.id,1),i>=L.length-1);
      knopf("✕","Entfernen",()=>gliedEntfernen(e.id),!!(KG(e)&&KG(e).pflicht)&&!!grundVon(k));
      const hint=document.createElement("span"); hint.className="hint"; hint.textContent=KG(e)?KG(e).hint:""; akt.appendChild(hint);
      body.appendChild(akt);
    } else { const hint=document.createElement("p"); hint.className="hint"; hint.textContent=KATALOG.eingaben[e.art].hint; body.appendChild(hint);
      if(e.art==="netz"){ const b=document.createElement("button"); b.type="button"; b.className="btn small"; b.textContent="Netz im Schritt Eingaben bearbeiten"; b.addEventListener("click",()=>schrittWechseln("eingaben")); body.appendChild(b); } }
    if(!istEingabe&&!e.op&&KAT_B[e.b].art==="grundkoerper") body.appendChild(zusatzSchalter());
    if(e.op||(!istEingabe&&gliedParams(e))){ const ob=document.createElement("div"); ob.className="felder"; opFelderZeichnen(ob,e); body.appendChild(ob); }
    const felder=felderVon(e), fb=document.createElement("div"); fb.className="felder";
    if(felder.length) felderZeichnen(fb,felder);
    else if(e.b==="stapelrand"){ const p=document.createElement("p"); p.className="hint"; p.textContent="Fußhöhe 3 mm und Spiel 0,3 mm sind fest eingestellt, damit gleich große Boxen sicher ineinander greifen."; fb.appendChild(p); }
    body.appendChild(fb); li.appendChild(body);
  }
  return li;
}

/* Zusätze direkt am Grundkörper ein- und ausschalten (z. B. „Stapelbar“), ohne den Katalog zu öffnen.
   Schaltet das Glied in der Kette ein oder aus – gleiche Wirkung wie „+ Operation“ bzw. „✕“. */
const SCHALTER_NAME={stapelrand:"Stapelbar (Stapelrand)",deckel:"Mit Deckel",beschriftung:"Beschriftung"};
function zusatzSchalter(){
  const k=state.kette, g=grundVon(k), w=document.createElement("div"); w.className="zusatz-schalter"; if(!g) return w;
  const t=document.createElement("span"); t.className="seg-label"; t.textContent="Zusätze"; w.appendChild(t);
  const chips=document.createElement("div"); chips.className="chips";
  for(const [id,Z] of Object.entries(KAT_B)){ if(Z.art!=="zusatz"||!Z.bereit||Z.pflicht||!Z.nurFuer.includes(g.b)) continue;
    const an=hatZusatz(k,id), b=document.createElement("button"); b.type="button"; b.className="chip"; b.setAttribute("aria-pressed",String(an)); b.title=Z.hint;
    b.innerHTML=symbol(id); const s=document.createElement("span"); s.textContent=(an?"✓ ":"")+(SCHALTER_NAME[id]||Z.name); b.appendChild(s);
    b.addEventListener("click",()=>{ const wahl=k.wahl; if(an) gliedEntfernen(k.glieder.find(x=>x.b===id).id); else zusatzHinzufuegen(id); k.wahl=wahl; renderAll(); });
    chips.appendChild(b); }
  w.appendChild(chips);
  if(BOX_GRUND.includes(g.b)){ const p=document.createElement("p"); p.className="hint"; p.textContent="Stapelbar: Ein Fuß unten greift in die Box darunter. Nur so lassen sich Boxen später im Kasten stapeln."; w.appendChild(p); }
  return w;
}

/* Katalog: Bereichswahl Operationen | Bausteine, darunter Chips. Was es noch nicht gibt, ist gestrichelt mit „später“. */
function katalogZeichnen(){
  const box=document.createElement("div"); box.className="katalog";
  const seg=document.createElement("div"); seg.className="seg"; seg.setAttribute("role","group"); seg.setAttribute("aria-label","Katalog");
  for(const [id,name] of [["operationen","Operationen"],["bausteine","Bausteine"]]){ const b=document.createElement("button"); b.type="button"; b.textContent=name; b.setAttribute("aria-pressed",String(katalogBereich===id));
    b.addEventListener("click",()=>{ katalogBereich=id; renderKette(); }); seg.appendChild(b); }
  box.appendChild(seg);
  const g=grundVon(state.kette);
  const chips=(titel,eintraege)=>{ const s=document.createElement("span"); s.className="group-label"; s.textContent=titel; box.appendChild(s);
    const w=document.createElement("div"); w.className="chips";
    for(const [id,E] of eintraege){ const b=document.createElement("button"); b.type="button"; b.className="chip";
      const istOp=!!KATALOG.operationen[id]&&!KAT_B[id], netzModell=!g&&netzEingabe(state.kette)&&netzEingabe(state.kette).rolle==="modell";
      const opGrund=istOp?opMoeglich(id):"", netzGrund=!istOp&&netzModell&&E.auchNetz&&!netzPasst(id).ok?netzPasst(id).grund:"", passt=istOp?!opGrund:!netzGrund&&!(E.nurMitGegenstand&&!gegenstaende(state.kette).length)&&(!E.nurFuer||(g&&E.nurFuer.includes(g.b))||(E.auchNetz&&netzModell)), da=istOp?state.kette.glieder.some(x=>x.op===id):(g&&g.b===id)||hatZusatz(state.kette,id);
      b.innerHTML=symbol(id); const t=document.createElement("span"); t.textContent=E.name+(E.bereit?"":" · später"); b.appendChild(t);
      if(!E.bereit){ b.disabled=true; b.classList.add("spaeter"); b.title=E.stufe==="spaeter"?"Kommt in einer späteren Ausbaustufe":"Kommt in einer der nächsten Etappen"; }
      else if(!passt){ b.disabled=true; b.title=istOp?opGrund:netzGrund?netzGrund:g?`Passt nicht zu ${KAT_B[g.b].name}`:"Braucht zuerst einen Grundkörper"; }
      b.setAttribute("aria-pressed",String(!!da));
      b.addEventListener("click",()=>{ if(istOp) opHinzufuegen(id); else if(E.art==="grundkoerper") grundWaehlen(id); else zusatzHinzufuegen(id); });
      w.appendChild(b); }
    box.appendChild(w); };
  if(katalogBereich==="bausteine"){
    chips(g?"Grundkörper (ersetzt den jetzigen)":"Grundkörper",Object.entries(KAT_B).filter(([,B])=>B.art==="grundkoerper"));
    chips("Zusätze",Object.entries(KAT_B).filter(([,B])=>B.art==="zusatz"));
  } else chips("Operationen",Object.entries(KATALOG.operationen));
  return box;
}
