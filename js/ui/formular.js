/* ---------- Formular: Felder eines Glieds ----------
   Aus Fill the Space übernommen; statt aller Felder einer Bauteilart zeichnet felderZeichnen(box, felder) nur die Felder,
   die zu einem Glied der Kette gehören (siehe felderVon in kette.js). Werte stehen weiter in state.v[state.type].
   Wer einen Wert ändert, macht das Glied zu „von dir“ (feldGeaendert). */
let effMode="haengen";
// Grenzen der Regler, die von anderen Maßen abhängen; ändern sie sich, wird neu gezeichnet
let shownLimits="";
function rangeLimits(v){ const T=HALTERUNGEN[state.type]; return T?T.fields.filter(f=>f.c==="range"&&typeof f.min==="function").map(f=>f.min(v)+"-"+f.max(v)).join(","):""; }
/* Grenzmarke Bauraum (Prompt 30): Felder, die direkt ein Außenmaß des gedruckten Teils sind. "xy" = Grundfläche (das Teil darf
   gedreht werden, also gilt die größere Seite des Druckbetts), "z" = Höhe. Wandplatte und Fuß liegen beim Druck flach. */
const BAU_ACHSEN={sortierkasten:{L:"xy",B:"xy",H:"z"}, deckelbox:{L:"xy",B:"xy",H:"z"}, wandplatte:{W:"xy",Hp:"xy"}, fuss:{L:"xy",B:"xy"}, koecher:{hs:"z"}};
function bauGrenze(k){ const a=(BAU_ACHSEN[state.type]||{})[k]; if(!a) return null; const b=state.bed; return a==="z"?b.z:Math.max(b.x,b.y); }
/* Prompt 157: Unmögliche Zahlen (leer, 0, negativ, zu groß, halbe Fächer) werden beim Verlassen des Felds sichtbar korrigiert:
   Das Feld zeigt danach den Wert, mit dem die App rechnet, und darunter steht kurz, warum. Der Hinweis hängt an der id des
   Felds und übersteht so das Neuzeichnen; er verschwindet, sobald im Feld wieder getippt wird. */
let zahlHinweis=null;   // {id, text}
// Prompt 244: Grenzen der Regler als „−3 bis 5 mm“, mit echtem Minuszeichen
const minus=t=>String(t).replace(/^-/,"−");
const spanne=(a,b,u)=>`${[a,b].map(x=>minus((+x).toLocaleString("de-DE",{maximumFractionDigits:2}))).join(" bis ")}${u?" "+u:""}`;
const zahlText=(x,u)=>`${(Math.round(x*10)/10).toLocaleString("de-DE")}${u?" "+u:""}`;
function zahlKorrigiert(roh,alt,min,max,u,ganz){
  const t=String(roh).trim(), x=parseFloat(t.replace(",","."));
  if(!t||!isFinite(x)) return {wert:alt,grund:`Keine Zahl – es bleibt bei ${zahlText(alt,u)}.`};
  if(x<min) return {wert:min,grund:`Mindestens ${zahlText(min,u)} – auf ${zahlText(min,u)} gesetzt.`};
  if(x>max) return {wert:max,ueber:true,grund:`Höchstens ${zahlText(max,u)} – auf ${zahlText(max,u)} gesetzt.`};
  if(ganz&&Math.round(x)!==x){ const r=Math.min(max,Math.max(min,Math.round(x))); return {wert:r,grund:`Nur ganze Zahlen – auf ${zahlText(r,u)} gesetzt.`}; }
  return {wert:x,grund:null};
}
function zahlHinweisSetzen(i,grund){ zahlHinweis=grund&&i.id?{id:i.id,text:grund}:null; zahlHinweisZeigen(); }
function zahlHinweisZeigen(){
  for(const e of document.querySelectorAll(".zahl-korrektur")) e.remove();
  const i=zahlHinweis&&document.getElementById(zahlHinweis.id); if(!i) return;
  const p=document.createElement("p"); p.className="hint zahl-korrektur"; p.setAttribute("role","status"); p.textContent=zahlHinweis.text;
  (i.closest(".nums")||i.closest("label")||i).after(p);
}
// Für alle Zahlenfelder: beim Tippen Hinweis weg, beim Verlassen (change) prüfen; uebernehmen(wert) setzt den korrigierten Wert
/* Prompt 192: bau = Maß, das auf das Druckbett muss. Wird es auf die Feldgrenze gesetzt (z. B. 400 mm) und ist auch das zu groß
   für den Drucker, klang „Höchstens 400 mm“ wie erlaubt – direkt neben „Länge zu groß: max. 220 mm“. Dann ein Satz, der beides sagt. */
/* Prompt 217: Beim Tippen zeichnet die App die Felder manchmal neu (Grenzen der Regler hängen von den Maßen ab). Dabei stand im Feld
   plötzlich das Minimum, und die nächste Ziffer hängte sich daran: aus „150“ wurde 300 oder 400. tippFeld merkt sich, was gerade getippt
   ist, und setzt genau das wieder ein. Unter dem Minimum rechnet die App erst beim Verlassen. basis: Regler (z. B. Eckenradius), die
   ein Zwischenstand wie „15“ kleiner machen würde, bekommen mit der nächsten Ziffer ihren Wert zurück. */
let tippFeld=null, felderNeu=false;   // {id, roh, basis}
function tippMerken(i,v){ const T=HALTERUNGEN[state.type], R=T?T.fields.filter(f=>f.c==="range"&&typeof f.min==="function"):[];
  if(!tippFeld||tippFeld.id!==i.id) tippFeld={id:i.id,basis:{...v}}; else for(const f of R){ const fk=f.follow==="@wand"?T.wall:f.follow, b=tippFeld.basis; if(!(fk&&b[f.k]===b[fk])) v[f.k]=b[f.k]; }
  tippFeld.roh=i.value; }
function zahlFeld(i,{alt,min,max,u="mm",ganz=false,uebernehmen,bau=null}){
  i.addEventListener("input",()=>{ if(zahlHinweis&&zahlHinweis.id===i.id){ zahlHinweis=null; zahlHinweisZeigen(); } });
  const fertig=()=>{ if(felderNeu) return; tippFeld=null; const k=zahlKorrigiert(i.value,alt(),min,max,u,ganz), g=bau&&bauGrenze(bau);
    if(k.ueber&&g&&max>g) k.grund=`Mehr als ${zahlText(max,u)} rechnet die App nicht – auf ${zahlText(max,u)} gesetzt. Für deinen Drucker ist auch das zu groß, siehe gelben Hinweis.`;
    i.value=String(Math.round(k.wert*10)/10); zahlHinweisSetzen(i,k.grund); uebernehmen(k.wert); };
  i.addEventListener("change",fertig); i.addEventListener("blur",()=>{ if(tippFeld&&tippFeld.id===i.id) fertig(); });   // nach dem Neuzeichnen meldet der Browser kein change
  i.addEventListener("keydown",ev=>{ if(ev.key==="Enter"){ ev.preventDefault(); i.blur(); } });
}
function felderZeichnen(box,felder){
  const v=state.v[state.type]; shownLimits=rangeLimits(v);
  const T=HALTERUNGEN[state.type], neuZeichnen=()=>{ renderFields(); schedule(); };
  const mk=(f)=>{
    if(f.show&&!f.show(v)) return null;
    const id=`f-${state.type}-${f.k}`;
    if(f.c==="seg"){ const w=document.createElement("div"); w.style.cssText="display:flex;flex-direction:column;gap:4px";
      const l=document.createElement("span"); l.className="seg-label"; l.textContent=f.l; const s=document.createElement("div"); s.className="seg"; s.setAttribute("role","group"); s.setAttribute("aria-label",f.l);
      const fest=f.fest&&f.fest(v);
      if(fest){ l.textContent=`${f.l}: ${(f.o.find(([val])=>val===fest)||[0,fest])[1]}`; s.className="seg back"; const b=document.createElement("button"); b.type="button"; b.id=id+"-zurueck"; b.textContent=f.zurueck.text;
        b.addEventListener("click",f.zurueck.tun); s.appendChild(b); w.append(l,s); return w; }
      (f.oShow?f.o.filter(([val])=>f.oShow(val,v)):f.o).forEach(([val,lab])=>{ const b=document.createElement("button"); b.type="button"; b.id=id+"-"+val; b.textContent=lab; if(f.oStyle) b.style.fontFamily=f.oStyle(val); b.setAttribute("aria-pressed",String(v[f.k]===val));
        b.addEventListener("click",()=>{ v[f.k]=val; feldGeaendert(f.k); neuZeichnen(); }); s.appendChild(b); });
      w.append(...mitInfo(l,f.l,f.note&&f.note(v),id),s); return w; }
    if(f.c==="image"){ const w=document.createElement("div"); w.className="field-btn"; const inp=document.createElement("input"); inp.type="file"; inp.accept="image/*,.svg"; inp.id=id; inp.hidden=true;
      const lab=document.createElement("label"); lab.className="btn small"; lab.htmlFor=id; lab.textContent=v[f.k]?"Bild ersetzen":"Bild hinzufügen";
      const msg=document.createElement("span"); msg.className="hint";
      inp.addEventListener("change",async()=>{ const file=inp.files[0]; if(!file) return; msg.textContent="Bild wird gelesen …";
        try{ const m=await bildMaske(file); if(!m){ msg.textContent="Im Bild wurde kein Motiv gefunden. Am besten ein dunkles Motiv auf hellem oder durchsichtigem Hintergrund."; return; } v[f.k]=m; feldGeaendert(f.k); neuZeichnen(); }
        catch(e){ msg.textContent="Das Bild konnte nicht gelesen werden."; } });
      w.append(lab,inp);
      if(v[f.k]){ const cv=document.createElement("canvas"), m=v[f.k], s=Math.min(1,36/m.h); cv.width=Math.ceil(m.w*s); cv.height=Math.ceil(m.h*s); cv.className="img-mini"; cv.setAttribute("aria-label","Vorschau des Bilds");
        const c=cv.getContext("2d"), bin=atob(m.b); c.fillStyle=getComputedStyle(document.body).color;
        for(let y=0;y<m.h;y++) for(let x=0;x<m.w;x++){ const i=y*m.w+x; if(bin.charCodeAt(i>>3)&(128>>(i&7))) c.fillRect(x*s,y*s,Math.max(1,s),Math.max(1,s)); }
        const rm=document.createElement("button"); rm.type="button"; rm.className="btn small"; rm.textContent="Bild entfernen"; rm.addEventListener("click",()=>{ v[f.k]=null; feldGeaendert(f.k); neuZeichnen(); });
        w.append(cv,rm); }
      w.appendChild(msg); return w; }
    if(f.c==="text"){ const l=document.createElement("label"); l.className="num"; l.textContent=f.l; const w=document.createElement("span"); w.className="inp";
      const i=document.createElement("input"); i.type="text"; i.id=id; i.value=v[f.k]||""; i.maxLength=f.max||40; i.placeholder=f.ph||""; i.autocomplete="off";
      i.addEventListener("input",()=>{ v[f.k]=i.value; feldGeaendert(f.k); schedule(); });
      i.addEventListener("focus",()=>{ if(i.value===SCHILD_TEXT) i.select(); });   // Platzhalter des Schilds: lostippen ersetzt ihn
      w.appendChild(i); l.appendChild(w); return l; }
    if(f.c==="check"){ const l=document.createElement("label"); l.className="check"; const i=document.createElement("input"); i.type="checkbox"; i.id=id; i.checked=!!v[f.k];
      i.addEventListener("change",()=>{ v[f.k]=i.checked; if(f.on) f.on(v); feldGeaendert(f.k); if(f.on||T.fields.some(x=>x.show||x.oShow)) renderFields(); schedule(); }); l.append(i,document.createTextNode(" "+f.l)); return l; }
    if(f.c==="range"){ const w=document.createElement("div"); w.className="slider"; const sp=document.createElement("span"); sp.textContent=f.l; const o=document.createElement("output"); o.id=id+"-out";
      const i=document.createElement("input"); i.type="range"; i.id=id; i.min=typeof f.min==="function"?f.min(v):f.min; i.max=typeof f.max==="function"?f.max(v):f.max; i.step=f.step; i.value=v[f.k];
      i.setAttribute("aria-label",f.l);
      const upd=()=>{ o.textContent = f.fmt ? f.fmt(+v[f.k],v) : `${minus((+v[f.k]).toLocaleString("de-DE",{maximumFractionDigits:1}))} ${f.u}`; };
      i.addEventListener("input",()=>{ v[f.k]=parseFloat(i.value); upd(); feldGeaendert(f.k); schedule();
        const gm=w.querySelector(".grenzmarke"), bg=bauGrenze(f.k); if(gm){ gm.classList.toggle("drueber",v[f.k]>bg); gm.firstChild.textContent=`${v[f.k]>bg?"! ":""}Bauraum ${mmDE(bg)} mm`; } }); upd(); w.append(sp,o,i);
      // Grenzen aus dem Katalog bzw. der Bauteilart sichtbar unter dem Regler
      const g=document.createElement("small"); g.className="grenzen"; g.textContent=spanne(i.min,i.max,f.u); w.appendChild(g);
      // Grenzmarke: Bauraum liegt innerhalb des Wertebereichs → Strich in Gelb an dieser Stelle
      const bg=bauGrenze(f.k), mn=+i.min, mx=+i.max; if(bg!=null) w.dataset.mass=f.k;
      if(bg!=null&&bg>mn&&bg<mx){ const m=document.createElement("div"); m.className="grenzmarke"+(v[f.k]>bg?" drueber":""); m.style.setProperty("--pos",`${(bg-mn)/(mx-mn)*100}%`);
        const s=document.createElement("span"); s.textContent=`${v[f.k]>bg?"! ":""}Bauraum ${mmDE(bg)} mm`; m.appendChild(s); w.appendChild(m); }
      return w; }
  };
  for(const f of felder){
    if(f.row){ if(f.show&&!f.show(v)) continue; if(f.l){ const h=document.createElement("span"); h.className="seg-label"; h.textContent=typeof f.l==="function"?f.l(v):f.l; box.appendChild(h); }
      const r=document.createElement("div"); r.className="nums"+(f.row.filter(c=>!c.show||c.show(v)).length===2?" two":"");
      f.row.forEach(c=>{ if(c.show&&!c.show(v)) return; const l=document.createElement("label"); l.className="num"; const u=c.u??"mm"; l.textContent=c.lab?c.lab(v):c.l;
        const i=document.createElement("input"); i.type="number"; i.id=`f-${state.type}-${c.k}`; i.min=c.min; i.max=c.max; i.step=c.step||0.5; i.value=tippFeld&&tippFeld.id===i.id?tippFeld.roh:v[c.k]; i.inputMode="decimal";
        const ganz=u===""&&c.step===1;   /* Anzahlen (Fächer, Löcher) nur ganz */
        i.addEventListener("input",()=>{ const x=parseFloat(i.value); if(isFinite(x)&&x>=c.min){ tippMerken(i,v); const y=Math.min(c.max,x); v[c.k]=ganz?Math.round(y):y; feldGeaendert(c.k); schedule(); } });
        zahlFeld(i,{alt:()=>v[c.k],min:c.min,max:c.max,u,ganz,bau:c.k,uebernehmen:w=>{ if(v[c.k]!==w){ v[c.k]=w; feldGeaendert(c.k); schedule(); } }});
        const w=document.createElement("span"); w.className="inp"; if(u) w.dataset.u=u; w.appendChild(i); l.appendChild(w); r.appendChild(l);
        if(bauGrenze(c.k)!=null) l.dataset.mass=c.k; });
      box.appendChild(r);
      continue; }
    const el=mk(f); if(el) box.appendChild(el);
  }
}
/* Prompt 56: Passt das Teil nicht auf den Drucker, wird das zu große Maß gelb, und direkt darunter steht der gelbe Balken mit der
   Erklärung zum Aufklappen. Die gleiche Zeile der Laufenden Prüfung (li.bett) ist dann versteckt. Liegt es an keinem sichtbaren
   Maß (Netz, Deckel daneben, zugeklappte Karte), bleibt sie dort stehen. Läuft nach jedem Zeichnen und jeder Berechnung. */
/* Prompt 220: Passt die Beschriftung nur kleiner, steht das direkt unter dem Regler „Schriftgröße“. Ist der Regler zugeklappt, bleibt
   der Hinweis bei den anderen unter dem Bauplan. */
function schriftHinweis(){
  for(const e of document.querySelectorAll(".schrift-hinweis")) e.remove();
  const m=current&&current.model, w=$("warn"), s=m&&m.schriftKlein; if(!s) return;
  const i=document.getElementById(`f-${state.type}-th`), da=i&&i.closest(".slider"), rest=m.warn.filter(x=>!da||x!==s.text);
  w.textContent=rest.join(" "); w.hidden=!rest.length;
  if(da){ const p=document.createElement("p"); p.className="hint schrift-hinweis"; p.textContent=`Gebaut mit ${mmDE(s.ist)} mm – größer passt der Text nicht auf die Fläche.`; da.after(p); }
}
let massOffen=false;
function massWarnung(){ schriftHinweis();
  for(const e of document.querySelectorAll(".mass-alert")) e.remove();
  const bett=current&&current.model&&(current.model.alerts||[]).find(a=>a.id==="bett"), v=state.v[state.type]||{}, A=BAU_ACHSEN[state.type]||{}, zuGross={};
  if(bett){ const b=state.bed, xy=Object.keys(A).filter(k=>A[k]==="xy").sort((p,q)=>v[q]-v[p]);
    // Das Teil darf gedreht liegen: größeres Maß an die lange, kleineres an die kurze Seite des Druckbetts
    xy.forEach((k,i)=>{ const g=i?Math.min(b.x,b.y):Math.max(b.x,b.y); if(v[k]>g) zuGross[k]=g; });
    for(const k in A) if(A[k]==="z"&&v[k]>b.z) zuGross[k]=b.z; }
  const stellen=new Map();   // Zeile mit Zahlenfeldern oder Regler → zu große Maße darin
  for(const el of document.querySelectorAll("[data-mass]")){ const g=zuGross[el.dataset.mass], i=el.querySelector("input");
    el.classList.toggle("ueber-bauraum",g!=null); if(g!=null) i.setAttribute("aria-invalid","true"); else i.removeAttribute("aria-invalid");
    if(g!=null){ const ort=el.closest(".nums")||el; stellen.set(ort,[...(stellen.get(ort)||[]),[el.firstChild.textContent,g]]); } }
  for(const [ort,m] of stellen){ const grenzen=new Set(m.map(x=>x[1]));
    const d=zeile(false,grenzen.size===1?`${m.map(x=>x[0]).join(", ").replace(/, ([^,]*)$/," und $1")} zu groß: max. ${mmDE(m[0][1])} mm`:`Zu groß: ${m.map(([n,g])=>`${n} max. ${mmDE(g)} mm`).join(", ")}`,bett.lang).firstChild;
    d.classList.add("mass-alert"); d.open=massOffen; d.firstChild.addEventListener("click",()=>{ massOffen=!d.open; }); ort.after(d); }
  for(const li of document.querySelectorAll(".pruefung li.bett")) li.hidden=stellen.size>0;
}
// Felder neu zeichnen, ohne den Fokus zu verlieren (beim Tippen in Feldern)
function renderFields(){
  const focus=document.activeElement&&document.activeElement.id&&document.activeElement.closest(".panel")?document.activeElement.id:null;
  felderNeu=true; try{ renderKette(); }finally{ felderNeu=false; }   // zeichnet auch die Eingaben-Karten (Prompt 40)
  if(focus&&$(focus)) $(focus).focus(); else tippFeld=null;
  zahlHinweisZeigen();
}
function renderAll(){
  if(typeof standAbgleichen==="function") standAbgleichen();   // Prompt 96: Lage des Netzes passend zur Eingabe
  ketteAbgleichen(); unterteilenAbgleichen();   // Prompt 252
  $("legendModel").textContent="Bauteil"; $("legendGhost").hidden=state.page==="box";
  renderSchritte(); renderFields(); renderPlanPanel(); renderDrucker(); renderChat(); schedule();
  document.body.classList.toggle("bohrung-waehlen",typeof bohrungWaehlen==="function"&&bohrungWaehlen()||typeof standKlick!=="undefined"&&standKlick);
}
