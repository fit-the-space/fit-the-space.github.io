/* ---------- Operationen der Kette (Etappe 3) ----------
   Glieder mit „op“ statt „b“: {id, op, h, p:{…}}. Parameter und Grenzen stehen im Katalog (KATALOG.operationen[op].p);
   was vom Modell abhängt (z. B. wie weit sich strecken lässt), rechnet opGrenzen() hier.
   Zwei Wege:
   - Netz als Bauteil (ohne Grundkörper): netzErgebnis() wendet Strecken, Stapelrand und Deckel direkt auf das Dreiecksnetz an.
     So bleibt die volle Auflösung erhalten; Stapelrand und Deckel entstehen aus dem oberen Rand des Netzes.
   - Grundkörper aus Fill the Space: modellOps() verändert das Modell (Gegenstück, Unterteilen) über Abstandsfelder. */

/* ---------- Kette: Operationen ergänzen, prüfen, beschriften ---------- */
function opMoeglich(id){
  const k=state.kette, g=grundVon(k), ne=netzEingabe(k), O=KATALOG.operationen[id]; if(!O||!O.bereit) return "Kommt später";
  if(O.braucht.includes("netzModell")&&!(ne&&ne.rolle==="modell"&&!g)) return "Braucht ein Modell (im Schritt Wunsch: „Modell ändern“)";
  if(O.braucht.includes("netzModell")&&!netzPasst(id).ok) return netzPasst(id).grund;
  if(O.braucht.includes("netzGegenstand")&&!(ne&&ne.rolle==="gegenstand")) return "Braucht einen Gegenstand (Foto, Scan oder STL)";
  if(O.nurFuer&&!(g&&O.nurFuer.includes(g.b))) return g?`Passt nicht zu ${KAT_B[g.b].name}`:"Braucht einen Grundkörper";
  if(O.braucht.includes("netz")&&!ne) return "Braucht einen Scan oder eine STL";
  if(O.braucht.includes("teil")&&!g&&!(ne&&ne.rolle==="modell")) return "Braucht einen Grundkörper oder ein Modell";
  if(O.braucht.includes("ohneGegenstand")&&lageVon(k)==="gegenstand") return "Ein Teil für einen Gegenstand wird nicht gespiegelt – es muss zum Gegenstand passen";
  return "";
}
/* Normteil (Eingabe): Schraube für „Bohrung vergrößern“ und „Abziehen · Bohrung“. Steht in der Kette, sobald eine dieser
   Operationen darin ist, und verschwindet wieder ohne sie. Durchgangsloch nach ISO 273 mittel (KATALOG.normteile). */
const bohrungReicht=(B,dn)=>B.r*2>=dn-.05;   // Loch ist schon so weit wie gewünscht; 0,05 mm Spielraum, weil runde Löcher im Netz aus geraden Stücken bestehen
const normVon=k=>{ const e=k.eingaben.find(e=>e.art==="normteil"); return e&&KATALOG.normteile[e.norm]?e.norm:"M4"; };
function brauchtNormteil(k){ return k.glieder.some(x=>x.op==="bohrung"||(x.op==="abziehen"&&((x.p&&x.p.form)||"bohrung")==="bohrung")); }
function normteilAbgleichen(){
  const k=state.kette, e=k.eingaben.find(e=>e.art==="normteil"), noetig=brauchtNormteil(k);
  if(noetig&&!e){ const alt=k.glieder.find(x=>x.p&&x.p.norm);   // ältere Ketten: Schraube stand am Glied „Bohrung vergrößern“
    const op=k.glieder.find(x=>x.op==="bohrung"||x.op==="abziehen");
    k.eingaben.push({id:"e"+(++k.n),art:"normteil",norm:alt&&KATALOG.normteile[alt.p.norm]?alt.p.norm:"M4",h:op?op.h:"du"}); }
  if(!noetig&&e){ const op=k.glieder.find(x=>x.op==="abziehen"); if(op) op.p={...op.p,norm:e.norm};   // Prompt 224: kurz auf „Mulde“ und zurück – die gewählte Schraube bleibt
    k.eingaben=k.eingaben.filter(x=>x!==e); }
}
function normteilWaehlen(e,norm){ if(!KATALOG.normteile[norm]) return; e.norm=norm; e.h="du"; const nd=netzDaten(netzEingabe(state.kette)); if(nd) nd.ergKey=null; renderAll(); }
/* Auswahl M3 … M8. Prompt 224: steht direkt im Bauschritt mit der Bohrung, nicht mehr als Karte oben bei den Eingaben – dort fiel sie
   beim Einfügen nicht auf. Die Schraube bleibt eine Eingabe der Kette und gilt für alle Bohrungen im Bauplan. */
const normteilEingabe=k=>k.eingaben.find(e=>e.art==="normteil");
function normteilFelder(e){
  const dn=mmDE(KATALOG.normteile[normVon(state.kette)]);
  const w=document.createElement("div"); w.style.cssText="display:flex;flex-direction:column;gap:4px";
  const l=document.createElement("span"); l.className="seg-label"; l.textContent="Größe der Bohrung"; const s=document.createElement("div"); s.className="seg"; s.setAttribute("role","group"); s.setAttribute("aria-label","Größe der Bohrung, passend zur Schraube");
  for(const n of Object.keys(KATALOG.normteile)){ const b=document.createElement("button"); b.type="button"; b.textContent=n; b.setAttribute("aria-pressed",String(normVon(state.kette)===n)); b.addEventListener("click",()=>normteilWaehlen(e,n)); s.appendChild(b); }
  const g=document.createElement("small"); g.className="grenzen"; g.textContent=`Schraube ${normVon(state.kette)} → Loch ${dn} mm`;
  w.append(...mitInfo(l,"Größe der Bohrung","Wähl die Schraube, die hindurch soll. Das Loch wird etwas größer als die Schraube (ISO 273, mittel), damit sie leicht hindurchgeht. Die Größe gilt für alle Bohrungen im Bauplan."),s,g); return w;
}
function opHinzufuegen(id,h="du"){
  const grund=opMoeglich(id); if(grund){ ketteMeldung=`${KATALOG.operationen[id].name}: ${grund}.`; renderAll(); return; }
  const k=state.kette; let x=k.glieder.find(g=>g.op===id);
  if(!x){ x={id:"g"+(++k.n),op:id,h,p:{}}; k.glieder.push(x); }
  k.wahl=x.id; ketteMeldung=""; renderAll();
}
function opPruefen(x,k){ const grund=opMoeglich(x.op); return grund?{text:`${KATALOG.operationen[x.op].name}: ${grund}.`,alternative:"Bauschritt entfernen oder im Schritt Wunsch neu wählen."}:null; }
function opText(x){ const O=KATALOG.operationen[x.op]; if(!O) return x.op; const w=opWerte(x), n=v=>mmDE(Math.round(v*10)/10);
  if(x.op==="strecken"){ const s=current&&current.streckInfo; return s?`Strecken · ${s.achsName} ${n(s.alt)} → ${n(s.neu)} mm${s.weitere&&s.weitere.length?" · auch "+s.weitere.join(", "):""}`:"Strecken"; }
  if(x.op==="gegenstueck") return `Mulde am Boden · ${Math.round(w.tiefe)} % tief, Spiel ${n(w.spiel)} mm`;
  if(x.op==="einlegen"){ const anz=gegenstaende(state.kette).reduce((s,e)=>s+(e.anzahl||1),0); return `Einlegen · ${anz} Gegenst${anz>1?"ände":"and"}, Box ${w.groesse==="eigen"?"eigene Maße":"passend"}`; }
  if(x.op==="fach"&&gegenstaende(state.kette).length>1){ const G=gegenstaende(state.kette), anz=G.reduce((s,e)=>s+Math.max(1,Math.round(e.anzahl||1)),0); return `Fach · ${G.length} Fächer mit Trennwänden, ${anz} Stück, Box ${w.groesse==="eigen"?"eigene Maße":"passend"}`; }
  if(x.op==="fach"){ const e=gegenstaende(state.kette)[0]; return `Fach · ${e?fachKurz(e):"1 Stück"}, ${n(w.luft)} mm Luft`; }
  if(x.op==="boxen"){ const anz=gegenstaende(state.kette).reduce((s,e)=>s+dingZahl(e),0); return `Mehrere Boxen · ${w.nx} × ${w.ny}, ${anz} Gegenst${anz===1?"and":"ände"}`; }
  if(x.op==="lose"){ const G=gegenstaende(state.kette), anz=G.reduce((s,e)=>s+Math.max(1,Math.round(e.anzahl||1)),0); return `Lose im Köcher · ${G.length>1?G.length+" Fächer, ":""}${anz} Stück, ${Math.round(w.hoehe)} % hoch`; }
  if(x.op==="unterteilen") return `Unterteilen · ${w.nx} × ${w.ny} Teile`;
  // Prompt 196: Bohrungen, die schon größer als die Schraube sind, bleiben – dann nicht „auf M4“ schreiben
  if(x.op==="bohrung"){ const L=(x.p&&x.p.bohrungen)||[], norm=normVon(state.kette), dn=KATALOG.normteile[norm]||4.5, kl=L.filter(B=>!bohrungReicht(B,dn)).length, gr=L.length-kl;
    return `Bohrung vergrößern · ${!L.length?"noch keine gewählt":[kl?`${kl} × auf ${norm}`:"",gr?`${gr} × schon groß genug`:""].filter(Boolean).join(", ")}`; }
  if(x.op==="aussparung"){ const L=(x.p&&x.p.aussparungen)||[]; return `Aussparung ändern · ${!L.length?"noch keine gewählt":L.length>1?L.length+" Stellen":aussparungMass(L[0])+(aussparungGeaendert(L[0])?" → "+aussparungMass(L[0],true):"")}`; }
  if(x.op==="abziehen") return `Ausschneiden · ${({bohrung:`Bohrung ${normVon(state.kette)}`,mulde:`Mulde ${n(w.laenge)} × ${n(w.breite)} × ${n(w.tiefe)} mm`,kanal:`Kanal ${n(w.breite)} mm breit, ${n(w.tiefe)} mm tief`})[w.form]} von ${w.richtung}`;
  if(x.op==="versetzen") return `Dicker oder dünner · ${w.betrag>0?"+":""}${minus(n(w.betrag))} mm`;
  if(x.op==="grundformen"){ const b=((x.p&&x.p.bohrungen)||[]).length; return `Grundformen finden · Auflage, Rand, Schnittebene${b?`, ${b} Bohrung${b>1?"en":""}`:""}`; }
  if(x.op==="spiegeln") return `Spiegeln · ${w.achse==="y"?"vorne ↔\uFE0E hinten":"links ↔\uFE0E rechts"}`;
  if(x.op==="vereinigen") return w.mit==="fuss"?"Fuß darunter":"Wandplatte dahinter";
  if(x.op==="fase") return "Fase unter Überhängen";
  return O.name; }

/* Parameter eines Glieds: Operation → Katalog p; Stapelrand/Deckel am Netz → pNetz */
function gliedParams(x){
  // Prompt 262: Mehrere Boxen haben auch die Werte von Mulde und Fach, die für alle Boxen gelten
  if(x.op==="boxen"){ const O=KATALOG.operationen, fuerAlle=p=>Object.fromEntries(Object.entries(p).filter(([,d])=>d.typ==="range"&&!d.je)); return {...O.boxen.p,...fuerAlle(O.einlegen.p),...fuerAlle(O.fach.p)}; }
  if(x.op) return KATALOG.operationen[x.op].p||null;
  const B=KAT_B[x.b]; return B&&B.pNetz&&!grundVon(state.kette)?B.pNetz:null;
}
// Grenzen und Standardwerte, die vom Modell abhängen
function opGrenzen(x){
  const g={};
  if(x.op==="strecken"){ const s=current&&current.streckInfo; if(s){ g.mass={min:Math.max(1,Math.round((s.alt-s.bereich*0.9)*2)/2), max:Math.round(Math.min(s.alt*3,s.bauraum)*2)/2, std:Math.round(s.alt*2)/2}; g.lage={std:s.lageStd}; } }
  // Prompt 144: Fach – flache, lange Stücke (Besteck) liegen ineinander, alles andere aufeinander
  if(x.op==="fach"&&x.frei) g.richtung={std:"auto"};   // Prompt 267: bei mehreren Boxen verteilt die App, solange man nichts wählt
  if(x.op==="fach"){ const e=x.eingabe||gegenstaende(state.kette)[0], d=e&&NETZE.get(e.id); /* Prompt 146: je Gegenstand */ if(d){ const [lx,ly,lz]=d.dims, flach=lz<0.15*Math.max(lx,ly);
    g.stapel={std:flach?Math.max(2,Math.round(lz*0.25*2)/2):Math.round(lz*2)/2}; } }
  // Prompt 223: Fingermulde – für kleine Gegenstände kleiner, sonst 20 mm
  if(x.op==="einlegen"){ const d=x.eingabe&&NETZE.get(x.eingabe.id); g.griffGroesse={std:d?Math.max(10,Math.min(20,Math.round(0.8*Math.min(d.dims[0],d.dims[1])))):20}; }
  if(x.op==="unterteilen"){ const v=state.v[state.type]||{}, b=state.bed, nx=Math.max(1,Math.ceil(v.L/b.x-1e-9)), ny=Math.max(1,Math.ceil(v.B/b.y-1e-9));
    g.nx={std:nx===1&&ny===1?2:nx}; g.ny={std:ny}; }   // Prompt 198: Passt sie schon aufs Druckbett, sonst täte der Schritt erst einmal nichts
  return g;
}
function opWerte(x){ const P=gliedParams(x)||{}, G=opGrenzen(x), w={};
  for(const [k,d] of Object.entries(P)){ const gk=G[k]||{}, std=gk.std??d.std; let v=x.p&&x.p[k]!==undefined?x.p[k]:std; if(v==="auto"&&!x.frei) v=d.std;   // „Automatisch“ gibt es nur bei mehreren Boxen
    if(d.typ==="range"&&typeof v==="number"){ const mn=gk.min??d.min, mx=gk.max??d.max; if(mn!=null) v=Math.max(mn,v); if(mx!=null) v=Math.min(mx,v); }
    w[k]=v; }
  return w; }
// Regler und Schalter für die Parameter eines Glieds (Stil wie die Felder aus Fill the Space)
function opFelderZeichnen(box,x,nur){
  const P=gliedParams(x); if(!P) return; const G=opGrenzen(x), w=opWerte(x); x.p=x.p||{};
  const setze=(k,v,neu)=>{ x.p[k]=v; x.h="du"; if(x.eingabe){ const y=state.kette.glieder.find(g=>g.op===x.op); if(y) y.h="du"; } if(neu) renderKette(); schedule(); };
  for(const [k,d] of Object.entries(P)){
    if(d.nur&&!(w.richtung==="auto"&&k!=="stapelzahl")&&Object.entries(d.nur).some(([nk,werte])=>!werte.includes(w[nk]))) continue;   // z. B. Länge nur bei der Mulde
    // Prompt 145/146: „karte“ steht in der Karte „Maße“, „je“ in der Karte jedes Gegenstands (Fach); nur = Auswahl dafür
    if(nur?!nur(d):(d.karte||d.je)) continue;
    if(d.typ==="seg"){ const O=k==="richtung"&&x.frei?[["auto","Automatisch"],...d.o]:d.o, wr=document.createElement("div"); wr.style.cssText="display:flex;flex-direction:column;gap:4px";
      const l=document.createElement("span"); l.className="seg-label"; l.textContent=d.l; const s=document.createElement("div"); s.className="seg"+(O.length>2&&O.some(([,l])=>l.length>11)?" lang":"")+(O!==d.o?" vier":"");
      for(const [val,lab] of O){ const b=document.createElement("button"); b.type="button"; b.textContent=lab; b.setAttribute("aria-pressed",String(w[k]===val));
        b.addEventListener("click",()=>{ if(x.op==="strecken"&&k==="achse"&&val!==x.p.achse){   /* Prompt 164: Maß der bisherigen Richtung merken statt löschen */
            const s=current&&current.streckInfo;
            if(s&&(x.p.mass!==undefined||x.p.lage!==undefined)){ x.p.weitere={...(x.p.weitere||{}),[s.achse]:{mass:x.p.mass,lage:x.p.lage}}; }
            delete x.p.mass; delete x.p.lage; }
          x.p[k]=val; setze(k,val,true); }); s.appendChild(b); }
      wr.append(l,s); box.appendChild(wr);
      if(x.op==="abziehen"&&k==="form"&&w.form==="bohrung"){ const e=normteilEingabe(state.kette); if(e) box.appendChild(normteilFelder(e)); }   // Prompt 224
      continue; }
    if(d.typ==="check"){ const l=document.createElement("label"); l.className="check"; const i=document.createElement("input"); i.type="checkbox"; i.checked=!!w[k];
      i.addEventListener("change",()=>setze(k,i.checked,true)); l.append(i,document.createTextNode(" "+d.l)); box.appendChild(l); continue; }
    const gk=G[k]||{}, mn=gk.min??d.min, mx=gk.max??d.max; if(mn==null||mx==null) continue;
    const wr=document.createElement("div"); wr.className="slider"; const name=d.lVon&&d.lVon[w.richtung]||d.l, sp=document.createElement("span"); sp.textContent=name; const o=document.createElement("output");
    const i=document.createElement("input"); i.type="range"; i.min=mn; i.max=mx; i.step=d.step||1; i.value=w[k]; i.setAttribute("aria-label",name); i.id=`op-${x.id}-${k}`;
    const fmt=d.rundum?v=>fingerWo(x,v):v=>`${minus((+v).toLocaleString("de-DE",{maximumFractionDigits:2}))}${d.u?" "+d.u:""}`; o.textContent=fmt(w[k]);
    i.addEventListener("input",()=>{ o.textContent=fmt(i.value); setze(k,parseFloat(i.value),false); });
    i.addEventListener("change",()=>renderKette());
    const [kopf,text]=mitInfo(sp,name,x.op==="strecken"&&k==="mass"?"Gesamtmaß in der gewählten Richtung. Kürzer geht nur im gleichbleibenden Bereich, länger bis zum Bauraum.":d.hilfe,`op-${x.op||x.b}-${k}`);
    // Prompt 198: Das neue Maß beim Strecken auch genau eintippen (wie die Maße), statt nur mit dem Regler
    let rechts=o;
    if(x.op==="strecken"&&k==="mass"){ const z=document.createElement("input"); z.type="number"; z.inputMode="decimal"; z.min=mn; z.max=mx; z.step=d.step||0.5; z.value=Math.round(w[k]*10)/10;
      z.id=`op-${x.id}-${k}-zahl`; z.setAttribute("aria-label",d.l+" in mm"); rechts=document.createElement("span"); rechts.className="inp zahl-klein"; rechts.dataset.u="mm"; rechts.appendChild(z);
      zahlFeld(z,{alt:()=>w[k],min:+mn,max:+mx,u:"mm",uebernehmen:val=>{ i.value=val; setze(k,val,false); renderKette(); }});
      i.addEventListener("input",()=>{ z.value=i.value; }); }
    wr.append(kopf,rechts); if(text) wr.appendChild(text); wr.appendChild(i);
    const gr=document.createElement("small"); gr.className="grenzen"+(d.rundum?" rundum":""); gr.textContent=d.rundum?"links herum ← vorne → rechts herum":spanne(mn,mx,d.u); wr.appendChild(gr);
    box.appendChild(wr); }
  // Prompt 223: Fingermulde je Gegenstand – jeder hat eine andere Form; bei mehreren steht der Name darüber
  if(x.op==="einlegen"&&!x.eingabe&&!nur){ const G=gegenstaende(state.kette).filter(e=>NETZE.has(e.id));
    for(const e of G){ if(G.length>1){ const h=document.createElement("span"); h.className="group-label"; ueberschrift(h,3); h.textContent=(e.name||"Gegenstand").replace(/\.stl$/i,""); box.appendChild(h); } opFelderZeichnen(box,fachGliedVon(x,e),d=>d.je); } }
}
/* Prompt 223: Fingermulde. Bisher lag sie vorne in der Mitte des Rechtecks um den Gegenstand – bei schmalen oder geschwungenen Formen
   ohne Kontakt zu ihm. Jetzt wandert sie auf der Umrisslinie: lage in Prozent des Umfangs, 0 = vorne, + rechts herum, − links herum.
   So ist jede Stelle erreichbar, auch bei langen oder winkligen Teilen. Liefert {x,y} im Maß des Gegenstands und die Richtung nach außen. */
function umrissLinie(d){
  const F=d.feld; if(F.umrissLinie) return F.umrissLinie;
  const S=feldSilhouette(F), [L,B]=d.dims, g=Math.max(0.5,Math.max(L,B)/250), nx=Math.ceil(L/g)+5, ny=Math.ceil(B/g)+5, W=new Float32Array(nx*ny), X=i=>(i-2)*g;
  for(let j=0;j<ny;j++) for(let i=0;i<nx;i++) W[j*nx+i]=i&&j&&i<nx-1&&j<ny-1?(S(X(i),X(j))||1e-6):1;
  // Schnittpunkte der Linie mit den Gitterkanten (2c = waagerecht, 2c+1 = senkrecht), je Zelle verbunden
  const P=new Map(), N=new Map(), kante=(id,a,b,ax,ay,bx,by)=>{ if((W[a]<0)===(W[b]<0)) return null; if(!P.has(id)){ const t=W[a]/(W[a]-W[b]); P.set(id,[ax+(bx-ax)*t,ay+(by-ay)*t]); N.set(id,[]); } return id; };
  for(let j=0;j<ny-1;j++) for(let i=0;i<nx-1;i++){ const c=j*nx+i, x=X(i), y=X(j), K=[kante(2*c,c,c+1,x,y,x+g,y),kante(2*c+3,c+1,c+nx+1,x+g,y,x+g,y+g),kante(2*(c+nx),c+nx,c+nx+1,x,y+g,x+g,y+g),kante(2*c+1,c,c+nx,x,y,x,y+g)].filter(k=>k!==null);
    for(let k=0;k+1<K.length;k+=2){ N.get(K[k]).push(K[k+1]); N.get(K[k+1]).push(K[k]); } }
  let best=[], bl=0; const da=new Set();
  for(const s of P.keys()){ if(da.has(s)) continue; const l=[]; let k=s; while(k!==undefined){ da.add(k); l.push(P.get(k)); k=N.get(k).find(n=>!da.has(n)); }
    let u=0; l.forEach((p,i)=>{ const q=l[(i+1)%l.length]; u+=Math.hypot(q[0]-p[0],q[1]-p[1]); }); if(u>bl){ bl=u; best=l; } }
  let fl=0, sx=0; best.forEach((p,i)=>{ const q=best[(i+1)%best.length], k=p[0]*q[1]-q[0]*p[1]; fl+=k/2; sx+=(p[0]+q[0])*k/6; });
  if(fl<0) best.reverse();   // gegen den Uhrzeigersinn: von vorne nach rechts
  const mx=fl?sx/fl:L/2; let start=0, w=1e9; best.forEach((p,i)=>{ const v=Math.abs(p[0]-mx)*3+p[1]; if(v<w){ w=v; start=i; } });   // vorne unter dem Schwerpunkt
  return F.umrissLinie={punkte:[...best.slice(start),...best.slice(0,start)],umfang:bl};
}
function fingerPunkt(d,lage,sp){
  const {punkte:l,umfang}=umrissLinie(d), n=l.length; if(!n) return {x:d.dims[0]/2,y:-sp,ux:0,uy:-1};
  const bei=s=>{ s=((s%umfang)+umfang)%umfang; for(let i=0;i<n;i++){ const p=l[i], q=l[(i+1)%n], k=Math.hypot(q[0]-p[0],q[1]-p[1]); if(s<=k) return [p[0]+(q[0]-p[0])*(k?s/k:0),p[1]+(q[1]-p[1])*(k?s/k:0)]; s-=k; } return l[0]; };
  const s=umfang*lage/100, e=Math.min(3,umfang/20), [x,y]=bei(s), a=bei(s-e), b=bei(s+e), k=Math.hypot(b[0]-a[0],b[1]-a[1])||1, ux=(b[1]-a[1])/k, uy=(a[0]-b[0])/k;
  return {x:x+ux*sp,y:y+uy*sp,ux,uy};
}
// Wo die Fingermulde gerade liegt, in Worten: nach der Seite des Gegenstands, an der sie sitzt
const fingerWo=(x,v)=>{ const d=x.eingabe&&NETZE.get(x.eingabe.id); if(!d||!d.feld) return "vorne"; const P=fingerPunkt(d,+v,0), w=Math.atan2(P.ux,-P.uy);
  return ["vorne","vorne rechts","rechts","hinten rechts","hinten","hinten links","links","vorne links"][(Math.round(w/(Math.PI/4))+8)%8]; };

/* Prompt 276: Gewählte Bohrungen wandern mit. punkt und achse gelten für das Modell, wie es beim Antippen stand; B.weg sind die
   Schritte, die es bis dahin verschoben hatten: ["d",Achse,Ebene,Zugabe] gestreckt, ["s",Achse,Summe] gespiegelt, ["h",Höhe] angehoben.
   Sind es jetzt andere (weg), geht es über die alten zurück zum geladenen Modell und über die neuen wieder vor.
   fort = true: Die Stelle fehlt, weil das Modell dort gekürzt ist. */
function bohrungJetzt(B,weg){
  const alt=B.weg||weg; if(JSON.stringify(alt)===JSON.stringify(weg)) return B;
  const p=B.punkt.slice(), a=B.achse.slice(); let fort=false;
  for(const [art,i,e,d] of alt.slice().reverse()){
    if(art==="d") p[i]=d>=0?(p[i]>e+d?p[i]-d:Math.min(p[i],e)):(p[i]>e?p[i]-d:p[i]);
    else if(art==="s"){ p[i]=e-p[i]; a[i]=-a[i]; }
    else p[2]-=i; }
  for(const [art,i,e,d] of weg){
    if(art==="d"){ if(p[i]>e){ if(p[i]+d<e) fort=true; p[i]=Math.max(e,p[i]+d); } }
    else if(art==="s"){ p[i]=e-p[i]; a[i]=-a[i]; }
    else p[2]+=i; }
  return {...B,punkt:p,achse:a,fort}; }

/* Prompt 277: Beim Kürzen wird ein Streifen zusammengeschoben. Er lag immer rechts der Schnittebene und reichte so bis ins nächste Loch.
   Jetzt liegt er mittig um die Ebene und bleibt ganz im gleichbleibenden Bereich. Liefert, wo der Streifen beginnt. */
const schnittAb=(ber,pos,delta)=>delta<0&&ber&&pos>=ber.von-1e-6&&pos<=ber.bis+1e-6?Math.max(ber.von,Math.min(pos+delta/2,ber.bis+delta)):pos;

// Netz an der Ebene q quer zur Achse teilen: Jedes Dreieck liegt danach ganz auf einer Seite. Gemeinsame Kanten bekommen denselben neuen Punkt.
function netzTeilen(m,ax,q){ const p=Array.from(m.pos), t=m.idx, n=p.length/3, S=new Int8Array(n), idx=[], K=new Map();
  for(let i=0;i<n;i++){ const d=p[3*i+ax]-q; S[i]=Math.abs(d)<1e-5?0:Math.sign(d); }
  const neu=(a,b)=>{ if(a>b) [a,b]=[b,a]; const k=a*n+b; let i=K.get(k); if(i===undefined){ const s=(q-p[3*a+ax])/(p[3*b+ax]-p[3*a+ax]); K.set(k,i=p.length/3); for(let j=0;j<3;j++) p.push(j===ax?q:p[3*a+j]+s*(p[3*b+j]-p[3*a+j])); } return i; };
  for(let j=0;j<t.length;j+=3){ const V=[t[j],t[j+1],t[j+2]], s=V.map(i=>S[i]); if(!(s.includes(1)&&s.includes(-1))){ idx.push(...V); continue; }
    const e=s.indexOf(0); if(e>=0){ const a=V[e], b=V[(e+1)%3], c=V[(e+2)%3], x=neu(b,c); idx.push(a,b,x,a,x,c); continue; }
    const o=s.findIndex((w,i)=>w!==s[(i+1)%3]&&w!==s[(i+2)%3]), a=V[o], b=V[(o+1)%3], c=V[(o+2)%3], x=neu(a,b), y=neu(a,c); idx.push(a,x,y,x,b,c,x,c,y); }
  return {pos:new Float32Array(p),idx:new Uint32Array(idx),zahl:m.zahl||t.length/3}; }
/* Um delta länger oder kürzer: Nur der schmale Streifen um die Schnittebene wird gedehnt oder gestaucht, alles dahinter rückt als Ganzes.
   Prompt 277: Vorher wurde an den Rändern des Streifens geteilt – sonst legen sich lange Dreiecke schräg über die Löcher daneben. */
function netzStrecken(m,ax,ab,delta){ const b=netzBox(m), r=Math.min(.25,(b[2*ax+1]-b[2*ax])/40), a=ab-r, e=(delta<0?ab-delta:ab)+r, f=(e+delta-a)/(e-a);
  const N=netzTeilen(netzTeilen(m,ax,a),ax,e), p=N.pos; for(let i=ax;i<p.length;i+=3){ const x=p[i]; if(x>=e-1e-5) p[i]=x+delta; else if(x>a) p[i]=a+(x-a)*f; } return N; }

/* ---------- Netz als Bauteil: Strecken, Stapelrand, Deckel ---------- */
const AXN=["Länge","Breite","Höhe"];
/* Ergebnis der Kette für ein Netz. Liefert {mesh, teile:[{name,mesh}], bb, dims, info, ebene} und merkt Infos fürs Strecken. */
function netzErgebnis(nd,glieder){
  let m=nd.netz, info=[], ebene=null, streck=null, grundEbene=null; const teile=[], weg=[];
  for(const x of glieder){
    if(x.op==="grundformen"){ const g=grundformenErkennen(m,nd,x); info.push(...g.info); grundEbene=g.ebene; continue; }
    if(x.op==="strecken"){ const w=opWerte(x); let b0=netzBox(m);
      let ax=w.achse==="auto"?(nd.einordnung&&nd.einordnung.strecken.ok?nd.einordnung.strecken.achse:null):ACHSE[w.achse];
      if(ax==null){ const d=[b0[1]-b0[0],b0[3]-b0[2],b0[5]-b0[4]]; ax=d.indexOf(Math.max(...d)); }
      /* Prompt 164: Jede Richtung behält ihr Maß. Die anderen Richtungen (x.p.weitere) werden zuerst gestreckt; die gewählte
         Richtung zuletzt, damit Regler und Anzeige für sie gelten. Strecken in verschiedenen Richtungen stört sich nicht. */
      const W=x.p&&x.p.weitere;
      if(W&&W[ax]){ if(x.p.mass===undefined&&x.p.lage===undefined){ if(W[ax].mass!==undefined) x.p.mass=W[ax].mass; if(W[ax].lage!==undefined) x.p.lage=W[ax].lage; } delete W[ax]; }
      if(W) for(const a of [0,1,2]){ const v=W[a]; if(!v||a===ax) continue;
        const bA=netzBox(m), altA=bA[2*a+1]-bA[2*a], L0A=bA[2*a];
        const berA=nd.bereiche?.[a]??(nd.bereiche=nd.bereiche||{}, nd.bereiche[a]=konstanterBereich(m,a));
        const lageA=v.lage!==undefined?v.lage:(berA?Math.round((berA.mitte-L0A)/altA*100):50);
        const neuA=Math.max(altA-(berA?berA.laenge*0.9:0),Math.min(Math.min(altA*3,[state.bed.x,state.bed.y,state.bed.z][a]),v.mass!==undefined?v.mass:altA)), dA=neuA-altA, posA=schnittAb(berA,L0A+altA*lageA/100,dA);
        if(Math.abs(dA)>1e-6){ weg.push(["d",a,posA,dA]); m=netzStrecken(m,a,posA,dA);
          info.push([true,`Gestreckt in ${AXN[a]}: ${mmDE(Math.round(altA*10)/10)} → ${mmDE(Math.round(neuA*10)/10)} mm`]); } }
      b0=netzBox(m);
      const ber=nd.bereiche?.[ax]??(nd.bereiche=nd.bereiche||{}, nd.bereiche[ax]=konstanterBereich(m,ax));
      const alt=b0[2*ax+1]-b0[2*ax], L0=b0[2*ax];
      const lageStd=ber?Math.round((ber.mitte-L0)/alt*100):50;
      const lage=x.p&&x.p.lage!==undefined?x.p.lage:lageStd, pos=L0+alt*lage/100;
      const bauraum=[state.bed.x,state.bed.y,state.bed.z][ax];
      streck={achse:ax, achsName:AXN[ax], alt, bereich:ber?ber.laenge:0, lageStd, bauraum, weitere:W?Object.keys(W).filter(a=>+a!==ax&&W[a]&&W[a].mass!==undefined).map(a=>AXN[a]):[]};
      current&&(current.streckInfo=streck);
      let neu=x.p&&x.p.mass!==undefined?x.p.mass:alt; neu=Math.max(alt-(ber?ber.laenge*0.9:0),Math.min(Math.min(alt*3,bauraum),neu));
      const delta=neu-alt; streck.neu=neu;
      const ab=schnittAb(ber,pos,delta);
      if(Math.abs(delta)>1e-6){ weg.push(["d",ax,ab,delta]); m=netzStrecken(m,ax,ab,delta); }
      ebene={ax,pos:ab,neu};
      const imBereich=ber&&pos>=ber.von-1e-6&&pos<=ber.bis+1e-6;
      info.push(imBereich?[true,`Gestreckt an einer Ebene mit gleichbleibendem Querschnitt (${AXN[ax]} ${mmDE(Math.round((pos-L0)*10)/10)} mm von der Kante) – Bohrungen bleiben rund`]
        :[false,`Die Schnittebene liegt außerhalb des gleichbleibenden Bereichs`,`Dort ändert sich der Querschnitt; Bohrungen oder Rundungen an dieser Stelle werden verzerrt. Lage der Schnittebene auf ${lageStd} % stellen.`]);
    }
    else if(x.op==="spiegeln"){ const w=opWerte(x), i=w.achse==="y"?1:0, b=netzBox(m), s=b[2*i]+b[2*i+1], p=new Float32Array(m.pos), idx=new Uint32Array(m.idx);
      for(let j=i;j<p.length;j+=3) p[j]=s-p[j];
      for(let j=0;j<idx.length;j+=3){ const t=idx[j+1]; idx[j+1]=idx[j+2]; idx[j+2]=t; }   // Umlaufsinn umdrehen, sonst zeigen die Flächen nach innen
      m={pos:p,idx,zahl:m.zahl}; weg.push(["s",i,s]); info.push([true,`Gespiegelt (${w.achse==="y"?"vorne ↔\uFE0E hinten":"links ↔\uFE0E rechts"})`]); }
    else if(!x.op&&x.b==="stapelrand"){ const w=opWerte(x), r=randOben(m);
      if(!r||!r.innen){ info.push([false,"Stapelrand: kein oberer Rand mit Öffnung gefunden","Der Fuß wird aus der Öffnung oben abgeleitet. Das geht bei Boxen, die oben offen sind."]); continue; }
      const innen=versetzePolygon(r.innen,-w.spiel), H=w.hoehe;
      const f=(px,py,pz)=>ext(poly2(px,py,innen),pz,-H,0.4), bb=polyBox(innen,-H,0.4);
      const fuss=polygonize(f,bb,Math.max(0.25,Math.min(0.6,polyKleinsteBreite(innen)/40)));
      // Netz und Fuß um die Fußhöhe anheben, damit alles auf z ≥ 0 steht
      const zahl=m.zahl&&m.zahl+fuss.idx.length/3; m=netzVerbindenVerschoben(m,fuss,[0,0,H]); if(zahl) m.zahl=zahl; weg.push(["h",H]);
      info.push([true,`Stapelrand: Fuß ${mmDE(H)} mm hoch aus der Öffnung oben (${mmDE(Math.round(polyMasse(r.innen)[0]))} × ${mmDE(Math.round(polyMasse(r.innen)[1]))} mm) mit ${mmDE(w.spiel)} mm Spiel`]);
    }
    else if(!x.op&&x.b==="deckel"){ const w=opWerte(x), r=randOben(m);
      if(!r){ info.push([false,"Deckel: kein oberer Rand gefunden","Der Deckel wird aus dem Umriss oben abgeleitet."]); continue; }
      const aussen=r.aussen, steck=r.innen?versetzePolygon(r.innen,-w.spiel):null, d=w.dicke, R=w.rand, wand=1.6;
      // Platte in Größe des Außenumrisses, darunter (beim Druck oben) ein Steckrand, der in die Öffnung greift
      const f=(px,py,pz)=>{ let s=ext(poly2(px,py,aussen),pz,0,d);
        if(steck){ const ring=Math.max(poly2(px,py,steck),-poly2(px,py,steck)-wand); s=Math.min(s,ext(ring,pz,d-0.3,d+R)); } return s; };
      const bb=polyBox(aussen,0,d+R), dk=polygonize(f,bb,Math.max(0.25,Math.min(0.6,polyKleinsteBreite(aussen)/60)));
      const b=netzBox(m), dx=b[1]-bb[0]+10;   // neben das Netz legen
      teile.push({name:"Deckel",mesh:verschieben(dk,[dx,0,0])});
      info.push([true,`Deckel aus dem Umriss oben, Steckrand ${mmDE(R)} mm mit ${mmDE(w.spiel)} mm Spiel – liegt neben dem Teil`]);
    }
  }
  for(const x of glieder) for(const B of (x.p&&x.p.bohrungen)||[]) if(!B.weg) B.weg=weg;   // Projekte von vor Prompt 276: gilt so, wie es gespeichert ist
  // Etappe 3, Teil 2: Fuß/Wandplatte, Bohrungen und Fase über das Abstandsfeld des bisherigen Ergebnisses (dazu Abziehen, Versetzen)
  const sdf=glieder.filter(x=>["vereinigen","bohrung","aussparung","fase","abziehen","versetzen"].includes(x.op)), vorSdf=m;
  if(sdf.length) m=netzSdfOps(nd,m,sdf,info,JSON.stringify(glieder.filter(x=>!sdf.includes(x)).map(x=>[x.op||x.b,x.p])),weg);
  const alle=teile.reduce((a,t)=>netzeVerbinden(a,t.mesh),m), bb=netzBox(alle);
  return {mesh:m, alle, teile, bb, dims:[bb[1]-bb[0],bb[3]-bb[2],bb[5]-bb[4]], info, ebene, streck, grundEbene, vorSdf, weg};
}
function verschieben(m,d){ const p=new Float32Array(m.pos); for(let i=0;i<p.length;i+=3){ p[i]+=d[0]; p[i+1]+=d[1]; p[i+2]+=d[2]; } return {pos:p,idx:m.idx}; }
function netzVerbindenVerschoben(a,b,d){ return netzeVerbinden(verschieben(a,d),verschieben(b,d)); }
function polyBox(l,z0,z1){ let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9; for(const [x,y] of l){ x0=Math.min(x0,x); x1=Math.max(x1,x); y0=Math.min(y0,y); y1=Math.max(y1,y); } return [x0,x1,y0,y1,z0,z1]; }
function polyMasse(l){ const b=polyBox(l,0,0); return [b[1]-b[0],b[3]-b[2]]; }
function polyKleinsteBreite(l){ const m=polyMasse(l); return Math.min(m[0],m[1]); }
/* Umriss um d nach außen (d > 0) oder innen (d < 0) versetzen: je Punkt entlang der gemittelten Normalen der Nachbarkanten */
function versetzePolygon(l,d){ const n=l.length, s=flaeche2(l)>0?1:-1, out=[];
  for(let i=0;i<n;i++){ const a=l[(i-1+n)%n], b=l[i], c=l[(i+1)%n];
    const n1=[(b[1]-a[1]),-(b[0]-a[0])], n2=[(c[1]-b[1]),-(c[0]-b[0])], l1=Math.hypot(...n1)||1, l2=Math.hypot(...n2)||1;
    let nx=n1[0]/l1+n2[0]/l2, ny=n1[1]/l1+n2[1]/l2; const L=Math.hypot(nx,ny)||1; nx/=L; ny/=L;
    out.push([b[0]+s*d*nx, b[1]+s*d*ny]); }
  return out; }

/* ---------- Grundkörper: Gegenstück und Unterteilen ---------- */
/* Gegenstück: Grundkörper innen bis zur Einlegetiefe auffüllen und den Gegenstand mit Spiel abziehen.
   Senkrecht herausnehmbar: Über jedem Punkt des Gegenstands wird alles bis oben freigeräumt (keine Hinterschnitte). */
function senkrechtesFeld(F){ if(F.senkrecht) return F.senkrecht;
  const {feld,nx,ny,nz}=F, s=new Float32Array(feld.length), sxy=nx*ny;
  for(let j=0;j<ny;j++) for(let i=0;i<nx;i++){ let mn=Infinity; for(let k=0;k<nz;k++){ const c=k*sxy+j*nx+i; mn=Math.min(mn,feld[c]); s[c]=mn; } }
  F.senkrecht={...F,feld:s}; return F.senkrecht; }
/* ---------- Grundformen finden (Prompt 31) ----------
   Ändert die Form nicht, zeigt aber, was im Netz erkannt wird – dieselben Erkennungen, die Strecken, Stapelrand, Deckel und
   Bohrung intern nutzen: Auflage (größte ebene Fläche unten, beim Laden ausgerichtet), oberer Rand mit Öffnung, Schnittebene
   (längster Bereich mit gleichbleibendem Querschnitt) und angeklickte Bohrungen (Zylinder). Liefert {info, ebene}. */
const ACHS_NAME=["Länge (x)","Breite (y)","Höhe (z)"];
function grundformenErkennen(m,nd,x){
  const info=[], n=v=>mmDE(Math.round(v*10)/10), b=netzBox(m);
  const af=nd&&nd.lage&&nd.lage.auflage||0;
  info.push(af>=20?[true,`Auflage: ebene Fläche ${n(af)} mm² unten – so liegt das Teil auf dem Druckbett`]:[false,"Auflage: keine größere ebene Fläche gefunden","Das Teil steht auf seiner größten Fläche; es kann beim Druck kippeln oder Stützen brauchen."]);
  const r=randOben(m);
  // Ein Kastenrand hat eine große Öffnung; eine kleine Öffnung in einer Fläche ist eher ein Loch (z. B. eine Bohrung)
  const anteil=r&&r.innen?Math.abs(flaeche2(r.innen))/Math.abs(flaeche2(r.aussen)):0;
  if(r&&r.innen&&anteil>=0.3){ const [ia,ib]=polyMasse(r.innen), [aa,ab]=polyMasse(r.aussen);
    info.push([true,`Rand oben in ${n(r.top-b[4])} mm Höhe: Öffnung ${n(ia)} × ${n(ib)} mm, außen ${n(aa)} × ${n(ab)} mm, Rand etwa ${n(Math.min(aa-ia,ab-ib)/2)} mm`]); }
  else if(r&&r.innen){ const [ia,ib]=polyMasse(r.innen); info.push([true,`Oben eine Fläche mit Öffnung ${n(ia)} × ${n(ib)} mm (eher ein Loch als ein Kastenrand)`]); }
  else info.push([true,r?"Oben geschlossen – kein offener Rand (Stapelrand und Steckdeckel brauchen eine Öffnung)":"Kein oberer Rand erkannt"]);
  // Schnittebene: Richtung wie beim Strecken (aus der Einordnung, sonst die längste Seite)
  const d=[b[1]-b[0],b[3]-b[2],b[5]-b[4]], ax=nd&&nd.einordnung&&nd.einordnung.strecken&&nd.einordnung.strecken.ok?nd.einordnung.strecken.achse:d.indexOf(Math.max(...d));
  const kb=konstanterBereich(m,ax); let ebene=null;
  if(kb){ ebene={ax,pos:kb.mitte}; info.push([true,`Schnittebene: in ${ACHS_NAME[ax]} gleichbleibender Querschnitt über ${n(kb.laenge)} mm (${n(kb.von-b[2*ax])} bis ${n(kb.bis-b[2*ax])} mm), Mitte bei ${n(kb.mitte-b[2*ax])} mm – dort lässt sich strecken, ohne Bohrungen zu verzerren`]); }
  else info.push([false,`Schnittebene: in ${ACHS_NAME[ax]} kein gleichbleibender Bereich`,"Strecken würde hier Rundungen oder Bohrungen verzerren."]);
  const L=(x&&x.p&&x.p.bohrungen)||[];
  if(!L.length) info.push([true,nd&&lageVon(state.kette)==="modell"?"Bohrungen: in der Vorschau auf die Innenwand einer Bohrung klicken":"Bohrungen anklicken geht nur bei „Modell ändern“"]);
  L.forEach((B,i)=>{ const a=B.achse.map(Math.abs), k=a.indexOf(Math.max(...a)), gerade=a[k]>0.98;
    info.push([true,`Bohrung ${i+1}: Ø ${n(B.r*2)} mm, Achse ${gerade?ACHS_NAME[k]:"schräg"}`]); });
  return {info,ebene};
}

/* ---------- Abziehen, Versetzen, Spiegeln (Prompt 30) ----------
   Abziehen: Schnittkörper relativ zur Begrenzung bb des Teils; „vorne“ ist die Seite mit dem größten y (wie bei der Beschriftung).
   Liefert {f} (negativ = im Schnittkörper), bei der Bohrung zusätzlich Durchmesser, Punkt und Achse für die Randprüfung. */
/* Prompt 221: Den Ausschnitt in der Vorschau zeigen. Quader {x0…z1} zum Zeichnen, r = Eckenradius, achse = Schnittrichtung; bei der
   Bohrung rund = true. auf: offene Seite an der Schnittrichtung (+1 oben bzw. vorne, −1 nach dem Spiegeln). nichts: Der Ausschnitt trifft das Bauteil nirgends (f0 = Teil vor dem Schneiden). */
function schnittBild(id,w,bb,f0,ak){
  const [x0,x1,y0,y1,z0,z1]=bb, oben=w.richtung!=="vorne", L=x1-x0, px=(x0+x1)/2+w.x/100*L, q=oben?(y0+y1)/2+w.y/100*(y1-y0):(z0+z1)/2+w.y/100*(z1-z0);
  const rund=w.form==="bohrung", kanal=w.form==="kanal", mx=kanal?(x0+x1)/2:px, hl=rund?ak.dn/2:kanal?L/2+1:w.laenge/2, hb=rund?ak.dn/2:w.breite/2;
  const a=oben?z0:y0, b=oben?z1:y1, t0=rund?a-1:b-w.tiefe, t1=b+1;
  const K=oben?{x0:mx-hl,x1:mx+hl,y0:q-hb,y1:q+hb,z0:t0,z1:t1}:{x0:mx-hl,x1:mx+hl,y0:t0,y1:t1,z0:q-hb,z1:q+hb};
  return {id,rund,kanal,auf:1,achse:oben?"z":"y",r:rund||kanal?0:Math.min(2,hb),...K,nichts:!trifft(f0,ak.f,K)};
}
/* Gibt es einen Punkt, der im Teil und im Ausschnitt liegt? Beide Funktionen sind Abstände: Ist der größere Wert in der Mitte einer
   Zelle größer als ihr halber Durchmesser, kann darin nichts liegen. Sonst wird die Zelle geteilt, bis 0,3 mm. */
function trifft(f0,fs,K){ let n=0;
  const suche=(x,y,z,a,b,c)=>{ const r=Math.hypot(a,b,c), d=Math.max(f0(x,y,z),fs(x,y,z)); if(d<-0.02) return true; if(d>r||r<0.3||++n>30000) return false;
    const g=Math.max(a,b,c); if(a===g){ a/=2; return suche(x-a,y,z,a,b,c)||suche(x+a,y,z,a,b,c); } if(b===g){ b/=2; return suche(x,y-b,z,a,b,c)||suche(x,y+b,z,a,b,c); } c/=2; return suche(x,y,z-c,a,b,c)||suche(x,y,z+c,a,b,c); };
  return suche((K.x0+K.x1)/2,(K.y0+K.y1)/2,(K.z0+K.z1)/2,(K.x1-K.x0)/2,(K.y1-K.y0)/2,(K.z1-K.z0)/2)||n>30000; }
const schnittRuecken=(g,dx,dy=0,dz=0)=>({...g,x0:g.x0+dx,x1:g.x1+dx,y0:g.y0+dy,y1:g.y1+dy,z0:g.z0+dz,z1:g.z1+dz});
function abziehKoerper(w,bb){
  const [x0,x1,y0,y1,z0,z1]=bb, L=x1-x0, B=y1-y0, H=z1-z0, oben=w.richtung!=="vorne";
  const px=(x0+x1)/2+w.x/100*L, q=oben?(y0+y1)/2+w.y/100*B:(z0+z1)/2+w.y/100*H;
  if(w.form==="bohrung"){ const dn=KATALOG.normteile[normVon(state.kette)]||4.5, r=dn/2;
    return {dn, punkt:oben?[px,q,(z0+z1)/2]:[px,(y0+y1)/2,q], achse:oben?[0,0,1]:[0,1,0],
      f:oben?(x,y,z)=>ext(hyp(x-px,y-q)-r,z,z0-1,z1+1):(x,y,z)=>ext(hyp(x-px,z-q)-r,y,y0-1,y1+1)}; }
  const kanal=w.form==="kanal", lang=kanal?L+2:w.laenge, mx=kanal?(x0+x1)/2:px, br=w.breite, rr=kanal?0:Math.min(2,br/2);
  return {f:oben?(x,y,z)=>ext(rr2(x,y,mx,q,lang/2,br/2,rr),z,z1-w.tiefe,z1+1):(x,y,z)=>ext(rr2(x,z,mx,q,lang/2,br/2,rr),y,y1-w.tiefe,y1+1)};
}
function abziehInfo(w,ak,f0,info,nichts){
  if(nichts){ const n=({bohrung:"Die Bohrung",mulde:"Die Mulde",kanal:"Der Kanal"})[w.form];
    info.push([false,`${n} schneidet das Bauteil nicht`,`${n} liegt dort, wo kein Material ist – in der Vorschau dunkel zu sehen. Mit den Reglern verschieben${w.form==="bohrung"?"":", tiefer machen"} oder „Von“ umstellen.`]); return; }
  if(w.form!=="bohrung"){ info.push([true,w.form==="kanal"?`Kanal ${mmDE(w.breite)} mm breit, ${mmDE(w.tiefe)} mm tief von ${w.richtung}`:`Mulde ${mmDE(w.laenge)} × ${mmDE(w.breite)} mm, ${mmDE(w.tiefe)} mm tief von ${w.richtung}`]); return; }
  // Randabstand (Abnahme F16): Achse ↔ Außenfläche mindestens 1,5 × Durchmesser, sonst kann das Teil dort ausbrechen
  const rand=randAbstand(f0,ak.punkt,ak.achse,ak.dn/2), achsAbstand=rand+ak.dn/2, norm=normVon(state.kette);
  info.push(achsAbstand>=1.5*ak.dn||!isFinite(rand)?[true,`Bohrung für ${norm} (Ø ${mmDE(ak.dn)} mm), Rand ${isFinite(rand)?mmDE(Math.round(rand*10)/10)+" mm":"ausreichend"}`]
    :[false,`Bohrung für ${norm}: Rand nur ${mmDE(Math.round(Math.max(0,rand)*10)/10)} mm`,`Von der Mitte der Bohrung bis zur Außenseite sind es ${mmDE(Math.round(achsAbstand*10)/10)} mm, empfohlen sind mindestens ${mmDE(1.5*ak.dn)} mm (1,5 × Ø). Bohrung weiter nach innen legen oder eine kleinere Schraube wählen.`]);
}
// Ganzes Modell (alle Teile, Beschriftung, Platzhalter) verschieben bzw. spiegeln
function modellVerschieben(model,d){
  const um=f=>(x,y,z)=>f(x-d,y-d,z-d), bbV=b=>b.map(v=>v+d);
  if(model.schnitte) model.schnitte=model.schnitte.map(g=>schnittRuecken(g,d,d,d));
  model.f=um(model.f); model.bb=bbV(model.bb); if(model.teile) model.teile=model.teile.map(t=>({...t,f:um(t.f),bb:bbV(t.bb)}));
  for(const k of ["text","textPreview"]) if(model[k]) model[k]={...model[k],f:um(model[k].f),cut:model[k].cut&&um(model[k].cut),bb:bbV(model[k].bb)};
  model.ghost=(model.ghost||[]).map(g=>{ const o={...g}; for(const s of ["x","y","z","z0","z1","cx","cy","x0","x1","y0","y1"]) if(typeof o[s]==="number") o[s]+=d; return o; });
}
function modellSpiegeln(model,achse){
  const i=achse==="y"?2:0, s=model.bb[i]+model.bb[i+1], sp=f=>achse==="y"?(x,y,z)=>f(x,s-y,z):(x,y,z)=>f(s-x,y,z);
  model.f=sp(model.f); if(model.teile) model.teile=model.teile.map(t=>({...t,f:sp(t.f),bb:achse==="y"?[t.bb[0],t.bb[1],s-t.bb[3],s-t.bb[2],t.bb[4],t.bb[5]]:[s-t.bb[1],s-t.bb[0],...t.bb.slice(2)]}));
  // Beschriftung bleibt lesbar: Sie wird nicht gespiegelt, sondern nur an die gespiegelte Stelle verschoben
  for(const k of ["text","textPreview"]) if(model[k]){ const t=model[k], b=t.bb, lo=achse==="y"?b[2]:b[0], hi=achse==="y"?b[3]:b[1], dv=s-lo-hi;
    model[k]={...t,cut:null,dir:t.achse===achse?-t.dir:t.dir,f:achse==="y"?(x,y,z)=>t.f(x,y-dv,z):(x,y,z)=>t.f(x-dv,y,z),bb:achse==="y"?[b[0],b[1],b[2]+dv,b[3]+dv,b[4],b[5]]:[b[0]+dv,b[1]+dv,...b.slice(2)]}; }
  const ks=achse==="y"?["y","cy"]:["x","cx"], paar=achse==="y"?["y0","y1"]:["x0","x1"];
  const u=paar[0], o1=paar[1]; if(model.schnitte) model.schnitte=model.schnitte.map(g=>({...g,[u]:s-g[o1],[o1]:s-g[u],...(g.finger?{["m"+u[0]]:-g["m"+u[0]]}:{}),...(g.achse===u[0]?{auf:-g.auf}:{})}));
  model.ghost=(model.ghost||[]).map(g=>{ const o={...g}; for(const k of ks) if(typeof o[k]==="number") o[k]=s-o[k];
    if(typeof o[paar[0]]==="number"){ const a=o[paar[0]]; o[paar[0]]=s-o[paar[1]]; o[paar[1]]=s-a; } return o; });
}

function modellOps(model,v,glieder,ne,nd,vor){
  const info=[];
  if(vor) einlegenAnwenden(model,v,vor,info);
  for(const x of glieder){ if(!x.op) continue; const w=opWerte(x);
    if(x.op==="grundformen"){ if(nd&&nd.netz) info.push(...grundformenErkennen(nd.netz,nd,x).info.map(z=>[z[0],"Gegenstand · "+z[1],z[2]])); else info.push([true,"Grundformen: wartet auf den Gegenstand …"]); continue; }
    // Prompt 218: Lage je Teil messen, nicht über Box und danebenliegenden Deckel zusammen – „Mitte“ lag sonst zwischen beiden.
    // Unterteilt: jede Schale bekommt den Ausschnitt, Deckel nie.
    if(x.op==="abziehen"){ const T0=model.teile?model.teile[0]:model, ak=abziehKoerper(w,T0.bb), f0=T0.f;
      const bilder=(model.teile||[T0]).filter((t,i)=>i===0||model.unterteilt&&!t.deckel).map(t=>schnittBild(x.id,w,t.bb,t.f,abziehKoerper(w,t.bb)));
      model.schnitte=[...(model.schnitte||[]),...bilder];
      const raus=(f,cut)=>(a,b,c)=>Math.max(f(a,b,c),-cut(a,b,c));
      if(model.teile){ model.teile=model.teile.map((t,i)=>i===0||model.unterteilt&&!t.deckel?{...t,f:raus(t.f,abziehKoerper(w,t.bb).f)}:t); const T=model.teile; model.f=(a,b,c)=>Math.min(...T.map(t=>t.f(a,b,c))); }
      else model.f=raus(f0,ak.f);
      abziehInfo(w,ak,f0,info,bilder.every(g=>g.nichts)); }
    if(x.op==="versetzen"){ const d=w.betrag; if(!d) continue;
      const fa=model.f; model.f=(a,b,c)=>fa(a,b,c)-d; if(model.teile) model.teile=model.teile.map(t=>{ const g=t.f; return {...t,f:(a,b,c)=>g(a,b,c)-d,bb:t.bb.map((v,i)=>v+(i%2?Math.max(d,0):-Math.max(d,0)))}; });
      model.bb=model.bb.map((v,i)=>v+(i%2?Math.max(d,0):-Math.max(d,0)));
      // Prompt 218: Die Beschriftung wandert mit der Oberfläche nach außen bzw. innen, sonst verschwindet sie in der dickeren Wand.
      // Eingelassene Schrift wird an der neuen Stelle noch einmal ausgeschnitten.
      for(const k of ["text","textPreview"]) if(model[k]&&model[k].achse){ const t=model[k], a={x:0,y:1,z:2}[t.achse], s=t.dir*d, um=f=>f&&((x,y,z)=>f(x-(a===0?s:0),y-(a===1?s:0),z-(a===2?s:0)));
        model[k]={...t,f:um(t.f),cut:um(t.cut),bb:t.bb.map((q,i)=>i>>1===a?q+s:q)};
        if(t.cut&&d>0){ const c=model[k].cut, raus=f=>(x,y,z)=>Math.max(f(x,y,z),-c(x,y,z)); model.f=raus(model.f); if(model.teile) model.teile=model.teile.map(q=>({...q,f:raus(q.f)})); }
        if(t.cut&&d<0) info.push([false,"Die eingelassene Schrift wird durch „Dünner“ breiter","Die Vertiefung wächst mit, schmale Buchstaben können zulaufen. Bei der Beschriftung „Erhaben“ wählen oder den Betrag verkleinern."]); }
      if(d>0) modellVerschieben(model,d);   // damit das Teil wieder auf z = 0 steht
      model.dims=model.dims.map(v=>v+2*d); if(model.printDims) model.printDims=model.printDims.map(v=>v+2*d);
      if(model.minWand) model.minWand=Math.max(0,model.minWand+2*d); model.versetzt=(model.versetzt||0)+d;
      info.push(model.minWand!=null&&model.minWand<KATALOG.wandMin?[false,`„Dicker oder dünner“ um ${mmDE(d)} mm macht die Wände zu dünn`,`Die dünnste Wand wäre etwa ${mmDE(Math.round(model.minWand*10)/10)} mm. Einen kleineren Betrag wählen oder die Wandstärke erhöhen.`]
        :[true,`${d>0?"Dicker":"Dünner"} um ${d>0?"+":""}${mmDE(d)} mm – ${d>0?"Wände dicker, Öffnungen enger":"Wände dünner, Öffnungen weiter"}`]); }
    if(x.op==="spiegeln"){ modellSpiegeln(model,w.achse); info.push([true,`Gespiegelt (${w.achse==="y"?"vorne ↔\uFE0E hinten":"links ↔\uFE0E rechts"})${model.text?", Beschriftung bleibt lesbar":""}`]); }
    if(x.op==="gegenstueck"){
      if(!nd||!nd.feld){ info.push([true,"Gegenstück wartet auf das Abstandsfeld des Gegenstands …"]); continue; }
      const S2=feldSilhouette(nd.feld), sp=w.spiel;
      const [gx,gy,gz0]=gegenstandLage(model,nd), H=nd.dims[2], tief=H*w.tiefe/100;
      const boden=innenBoden(model,v), gz=boden+w.boden;               // Gegenstand steht auf dem neuen Boden
      const fuellOben=gz+tief, fuell=innenFuellung(model,v,boden,model.fuss?fuellOben:Math.min(fuellOben,model.bb[5]-(model.box&&model.box.lid?3:0)));
      if(model.fuss){ model.bb[5]=Math.max(model.bb[5],fuellOben); model.dims[2]=model.bb[5]; }   // Fuß wächst zum Block mit Mulde
      if(!fuell){ info.push([false,"Gegenstück: kein Innenraum zum Auffüllen gefunden"]); continue; }
      // Nur das erste Teil (die Box selbst, nicht der danebenliegende Deckel) bekommt die Mulde
      const f0=model.teile?model.teile[0].f:model.f, mulde=(x_,y_,z_)=>Math.max(S2(x_-gx,y_-gy)-sp,gz-z_);   // Umriss von oben, nach oben offen
      const fNeu=(x_,y_,z_)=>Math.max(Math.min(f0(x_,y_,z_),fuell(x_,y_,z_)),-mulde(x_,y_,z_));
      if(model.teile){ model.teile[0]={...model.teile[0],f:fNeu}; const rest=model.teile.slice(1); model.f=(x_,y_,z_)=>Math.min(fNeu(x_,y_,z_),...rest.map(t=>t.f(x_,y_,z_))); }
      else model.f=fNeu;
      model.ghost=[{k:"netz",d:nd,x:gx,y:gy,z:gz,z0:gz}];
      model.gegenstueck={gz,fuellOben};
      const zuHoch=!model.fuss&&fuellOben>model.bb[5]-0.5;
      info.push(zuHoch?[false,`Einlegetiefe ragt über den Rand (${mmDE(Math.round(fuellOben*10)/10)} mm bei ${mmDE(Math.round(model.bb[5]*10)/10)} mm Höhe)`,"Grundkörper höher machen oder die Einlegetiefe verringern."]
        :[true,`Mulde am Boden: ${mmDE(Math.round(tief*10)/10)} mm tief in der Form des Gegenstands, ${mmDE(sp)} mm Spiel`]);
    }
    if(x.op==="unterteilen"){ const nx=Math.max(1,Math.round(w.nx)), ny=Math.max(1,Math.round(w.ny));
      if(nx*ny>1){ const T=HALTERUNGEN[state.type], fuge=w.fuge, teile=[], L=v.L, B=v.B, lx=(L-(nx-1)*fuge)/nx, ly=(B-(ny-1)*fuge)/ny;
        if(model.gegenstueck){
          // Mit Inlay (Abnahme, Beispiel 4 Brettspiel): das fertige Teil mit Mulden in Kacheln schneiden; jede Kachel bekommt
          // ringsum eine eigene Wand und wird so eine einzelne Schale. Die Gegenstände sind schon je Kachel angeordnet (kisteLayout).
          const f0=model.teile?model.teile[0].f:model.f, t=v.t, H=model.bb[5];
          for(let i=0;i<nx;i++) for(let j=0;j<ny;j++){ const x0=i*(lx+fuge), y0=j*(ly+fuge), dx=i*8, dy=j*8;
            const zelle=(px,py,pz)=>box3(px,py,pz,x0,x0+lx,y0,y0+ly,-1,H+1), rahmen=(px,py,pz)=>Math.max(box3(px,py,pz,x0,x0+lx,y0,y0+ly,0,H),-box3(px,py,pz,x0+t,x0+lx-t,y0+t,y0+ly-t,-1,H+1));
            const fz=(px,py,pz)=>Math.min(Math.max(f0(px,py,pz),zelle(px,py,pz)),rahmen(px,py,pz));
            teile.push({nr:teile.length+1,f:(px,py,pz)=>fz(px-dx,py-dy,pz), bb:[x0+dx,x0+lx+dx,y0+dy,y0+ly+dy,0,H]}); }
          model.ghost=(model.ghost||[]).map(g=>{ const i=Math.min(nx-1,Math.floor(g.x/(lx+fuge))), j=Math.min(ny-1,Math.floor(g.y/(ly+fuge))); return {...g,x:g.x+i*8,y:g.y+j*8}; });
        }
        else for(let i=0;i<nx;i++) for(let j=0;j<ny;j++){ const m=T.build({...v,L:lx,B:ly,holes:false,txt:false}), p=m.plan||m; (model.planStuecke=model.planStuecke||[]).push({f:p.f,bb:p.bb,x:i*(lx+fuge),y:j*(ly+fuge),gleich:"leer"});
          const dx=i*(Math.max(lx+fuge,m.bb[1]-m.bb[0])+8), dy=j*(Math.max(ly+fuge,m.bb[3]-m.bb[2])+8);   // mit Deckel braucht jede Schale mehr Platz
          const ts=(m.teile||[{f:m.f,bb:m.bb}]).map((t,q)=>({nr:i*ny+j+1,deckel:q>0,f:(px,py,pz)=>t.f(px-dx,py-dy,pz), bb:[t.bb[0]+dx,t.bb[1]+dx,t.bb[2]+dy,t.bb[3]+dy,t.bb[4],t.bb[5]]})); teile.push(...ts); }
        const bb=[Math.min(...teile.map(t=>t.bb[0])),Math.max(...teile.map(t=>t.bb[1])),Math.min(...teile.map(t=>t.bb[2])),Math.max(...teile.map(t=>t.bb[3])),Math.min(...teile.map(t=>t.bb[4])),Math.max(...teile.map(t=>t.bb[5]))];
        model.teile=teile; model.f=(px,py,pz)=>Math.min(...teile.map(t=>t.f(px,py,pz))); model.bb=bb;
        model.printDims=[lx,ly,model.dims[2]]; model.unterteilt={nx,ny,lx,ly};
        // Prompt 218: sagen, was beim Unterteilen wegfällt
        if(model.text||(model.textPreview&&!model.gegenstueck)) info.push([false,"Unterteilt ohne Beschriftung","Die einzelnen Boxen bekommen keine Schrift. Für eine Beschriftung „Unterteilen“ entfernen oder mehrere kleine Boxen bauen."]);
        const vorher=model.gegenstueck?[]:glieder.slice(0,glieder.indexOf(x)).filter(y=>y.op==="abziehen"||y.op==="versetzen"&&opWerte(y).betrag);
        if(vorher.length) info.push([false,`Unterteilt ohne „${KATALOG.operationen[vorher[0].op].name}“`,"Die Boxen werden neu gebaut, der Bauschritt davor geht dabei verloren. Den Bauschritt entfernen und nach „Unterteilen“ neu hinzufügen, dann gilt er für jede Box."]);
        model.text=null; model.textPreview=null;
        // Prompt 221: Mit Inlay bleibt der Ausschnitt und wird mit den Kacheln auseinandergerückt, sonst geht er verloren
        model.schnitte=model.gegenstueck?(model.schnitte||[]).flatMap(g=>{ const aus=[]; if(g.finger){ const n=(a,l,q)=>Math.max(0,Math.min(q-1,Math.floor(a/(l+fuge)))); return [schnittRuecken(g,n((g.x0+g.x1)/2,lx,nx)*8,n((g.y0+g.y1)/2,ly,ny)*8)]; } for(let i=0;i<nx;i++) for(let j=0;j<ny;j++){ const X=i*(lx+fuge), Y=j*(ly+fuge), k={...g,x0:Math.max(g.x0,X),x1:Math.min(g.x1,X+lx),y0:Math.max(g.y0,Y),y1:Math.min(g.y1,Y+ly)}; if(k.x1>k.x0&&k.y1>k.y0) aus.push(schnittRuecken(k,i*8,j*8)); } return aus; }):[];
        info.push([true,`Unterteilt in ${nx} × ${ny} = ${nx*ny} Teile zu je ${mmDE(Math.round(lx))} × ${mmDE(Math.round(ly))} mm${teile.some(t=>t.deckel)?", jedes mit eigenem Deckel":""} – jedes passt einzeln in den Bauraum, zusammen füllen sie ${mmDE(L)} × ${mmDE(B)} mm`]); }
    }
  }
  return info;
}
/* ---------- Bauteil für einen Gegenstand: Kiste (Inlay), Halter, Köcher ---------- */
const gegenstaende=k=>k.eingaben.filter(e=>e.art==="netz"&&e.rolle==="gegenstand");
/* Anordnung der Gegenstände in der Kiste (von oben gesehen, Maße in mm, ohne Wand):
   „Passend“: Raster mit möglichst quadratischem Seitenverhältnis, Kiste wächst mit.
   „Eigene Maße“: Reihen von links nach rechts in den Innenraum; was nicht passt, wird gemeldet. */
function kisteLayout(w,v,zellen){
  const items=[];
  for(const e of gegenstaende(state.kette)){ const d=NETZE.get(e.id); if(!d||!d.feld) continue; for(let i=0;i<Math.max(1,Math.round(e.anzahl||1));i++) items.push({d,e}); }
  const sp=w.spiel, a=w.rand, fx=it=>it.d.dims[0]+2*sp+it.ex[0]+it.ex[1], fy=it=>it.d.dims[1]+2*sp+it.ex[2]+it.ex[3], pos=[];
  // Prompt 223: Wächst die Box mit, bekommt die Fingermulde Platz (ex = links, rechts, vorne, hinten), sonst schnitte sie die Außenwand an
  const ein=state.kette.glieder.find(x=>x.op==="einlegen");
  for(const it of items){ const we=ein?fachWerteVon(ein,it.e):{}; it.ex=[0,0,0,0]; it.finger=null; if(!we.griff) continue;
    const r=we.griffGroesse/2, P=fingerPunkt(it.d,we.griffLage,sp), [dx,dy]=it.d.dims, b=r-sp-a; it.finger={...P,r};
    if(w.groesse!=="eigen") it.ex=[b-P.x,b-(dx-P.x),b-P.y,b-(dy-P.y)].map(z=>Math.max(0,z)); }
  let nicht=0, innenL, innenB; const weg=[];
  if(!items.length) return {pos,innenL:0,innenB:0,maxH:0,nicht,n:0};
  if(w.groesse!=="eigen"){ const cols=Math.ceil(Math.sqrt(items.length)), rows=Math.ceil(items.length/cols), cw=Array(cols).fill(0), rh=Array(rows).fill(0);
    items.forEach((it,i)=>{ cw[i%cols]=Math.max(cw[i%cols],fx(it)); rh[Math.floor(i/cols)]=Math.max(rh[Math.floor(i/cols)],fy(it)); });
    const cx=[a], ry=[a]; for(let c=1;c<cols;c++) cx[c]=cx[c-1]+cw[c-1]+a; for(let r=1;r<rows;r++) ry[r]=ry[r-1]+rh[r-1]+a;
    items.forEach((it,i)=>{ const c=i%cols, r=Math.floor(i/cols); pos.push({...it,x:cx[c]+(cw[c]-fx(it))/2+sp+it.ex[0],y:ry[r]+(rh[r]-fy(it))/2+sp+it.ex[2]}); });
    innenL=cx[cols-1]+cw[cols-1]+a; innenB=ry[rows-1]+rh[rows-1]+a; }
  else if(zellen){
    // Unterteilt (Brettspiel): Gegenstände Kachel für Kachel anordnen, damit keine Mulde über einen Schnitt läuft
    const {nx,ny,fuge}=zellen, t=v.t, lx=(v.L-(nx-1)*fuge)/nx, ly=(v.B-(ny-1)*fuge)/ny; innenL=v.L-2*t; innenB=v.B-2*t;
    const cells=[]; for(let j=0;j<ny;j++) for(let i=0;i<nx;i++) cells.push({X0:i*(lx+fuge),Y0:j*(ly+fuge),W:lx-2*t,H:ly-2*t});
    let c=0, x=a, y=a, zeile=0;
    for(const it of items){
      while(c<cells.length){ const C=cells[c]; if(x+fx(it)>C.W-a+1e-6){ x=a; y+=zeile+a; zeile=0; }
        if(x+fx(it)<=C.W-a+1e-6&&y+fy(it)<=C.H-a+1e-6) break; c++; x=a; y=a; zeile=0; }
      if(c>=cells.length){ nicht++; weg.push(it.d); continue; }
      const C=cells[c]; pos.push({...it,x:C.X0+x+sp,y:C.Y0+y+sp}); x+=fx(it)+a; zeile=Math.max(zeile,fy(it)); } }
  else { innenL=v.L-2*v.t; innenB=v.B-2*v.t; let x=a, y=a, zeile=0;
    for(const it of items){ if(x+fx(it)>innenL-a+1e-6){ x=a; y+=zeile+a; zeile=0; }
      if(x+fx(it)>innenL-a+1e-6||y+fy(it)>innenB-a+1e-6){ nicht++; weg.push(it.d); continue; }
      pos.push({...it,x:x+sp,y:y+sp}); x+=fx(it)+a; zeile=Math.max(zeile,fy(it)); } }
  return {pos,innenL,innenB,maxH:Math.max(...items.map(it=>it.d.dims[2])),nicht,weg,n:items.length};
}
/* Vor dem Bauen: Maße aus den Gegenständen übernehmen (Köcher immer, Kiste bei „Passend“), Halter kennt seinen Gegenstand */
function gegenstandVorbereiten(v){
  const k=state.kette, g=grundVon(k); delete v._zu;   // Prompt 149: Köcher vorne zu nur bei „Lose im Köcher“
  if(g&&g.b==="fuss"&&lageVon(k)!=="gegenstand") v._gw=0;   // Fuß ohne Gegenstand: kein Platzhalter
  if(!g||lageVon(k)!=="gegenstand") return null;
  const e=gegenstaende(k)[0], d=e&&NETZE.get(e.id);
  if(g.b==="formhalter"){ v.teile=gegenstaende(k).map(x=>({id:x.id,n:Math.max(1,Math.round(x.anzahl||1))})); return null; }
  // Prompt 148: Köcher „Lose“ – offen, ohne Mulde, für ein oder mehrere Stücke nebeneinander (mehrere Gegenstände: Trennwände)
  const lx=k.glieder.find(x=>x.op==="lose");
  if(g.b==="koecher"&&lx) return koecherLoseLayout(lx,v,k);
  if(g.b==="koecher"&&d){ const [x,y,z]=d.dims; v.B=Math.ceil(x); v.T=Math.ceil(y); const H=Math.ceil(z); if(v.hs===v.H) v.hs=H; v.H=H; v.hs=Math.min(v.hs,H+100); v._H=H; return null; }   // Prompt 218: selbst eingestellte Höhe der Schale bleibt
  if(g.b==="fuss"){ if(d){ const [x,y,z]=d.dims; v._gw=x; v._gd=y; v._gh=z; v.L=Math.ceil(x+2*v.rand); v.B=Math.ceil(y+2*v.rand); } else v._gw=0; return null; }
  // Prompt 144: Fach – leere Box um die Stücke, Innenmaß = Gegenstand (mal Anzahl) plus Luft
  const fx=k.glieder.find(x=>x.op==="fach");
  if(g.b==="box"&&fx) return fachLayout(fx,v,k);   // im Fach liegen die Stücke flach (lageArtVon in netze.js)
  const bx=boxenGlied(k); if(g.b==="box"&&bx) return boxenVorbereiten(bx,v,k);   // Prompt 262
  const x=k.glieder.find(x=>x.op==="einlegen"); if(g.b!=="box"||!x) return null;
  const w=opWerte(x), u=k.glieder.find(y=>y.op==="unterteilen"), wu=u&&opWerte(u);
  const zellen=wu&&w.groesse==="eigen"&&Math.round(wu.nx)*Math.round(wu.ny)>1?{nx:Math.round(wu.nx),ny:Math.round(wu.ny),fuge:wu.fuge}:null;
  const L=kisteLayout(w,v,zellen);
  const basis=(v.stack?BOX_FUSS:0)+v.tb, gz=basis+w.boden, fuellOben=gz+L.maxH*w.tiefe/100;
  // Prompt 196: Mit Deckel muss der ganze Gegenstand in die Box passen (nicht nur die Mulde), dazu 3 mm unter dem Deckel
  const oben=hatZusatz(k,"deckel")?gz+L.maxH+3:fuellOben;
  if(w.groesse!=="eigen"&&L.n){ v.L=Math.ceil(L.innenL+2*v.t); v.B=Math.ceil(L.innenB+2*v.t); v.H=Math.max(10,Math.ceil(oben)); v.r=Math.min(v.r,6); }
  return {L,w,gz,fuellOben,id:x.id};
}
/* Prompt 144/145: Fach – leere Box; jeder Gegenstand bekommt ein eigenes Fach, die Fächer liegen nebeneinander (in y)
   und sind durch Trennwände (so dick wie die Wand) getrennt – wie ein Besteckeinsatz.
   Je Fach: Stapel nebeneinander (sp) × Lagen übereinander; Fach-Breite = Stapel + Abstand + Luft, Länge = Gegenstand + Luft.
   „Passend“: die Box wächst mit; „Eigene Maße“ (z. B. Schublade): übriger Platz wird auf die Fächer verteilt, was nicht passt, gemeldet. */
// Prompt 146: Einstellungen eines Gegenstands im Fach – ein Schein-Glied, dessen p die Werte des Gegenstands (e.fach) sind
// Prompt 148: auch für „Lose im Köcher“ (op lose); die Werte je Gegenstand stehen je Operation getrennt (e.fach / e.lose)
function fachGliedVon(fx,e){ const op=fx.op; if(!e[op]){ e[op]={}; for(const [k,d] of Object.entries(KATALOG.operationen[op].p)) if(d.je&&fx.p&&fx.p[k]!==undefined) e[op][k]=fx.p[k]; }
  return {id:op+"-"+e.id,op,eingabe:e,p:e[op]}; }
const fachWerteVon=(fx,e)=>opWerte(fachGliedVon(fx,e));
const sammelGlied=k=>k.glieder.find(x=>x.op==="fach"||x.op==="lose");
// Glied, nach dem sich dieser Gegenstand richtet: bei mehreren Boxen das seiner Box (nur „Fach“, sonst null)
const sammelGliedFuer=e=>{ const x=boxenGlied(state.kette); return x?(boxArt(x,boxVon(e))==="fach"?boxGlied(x,boxVon(e)):null):sammelGlied(state.kette); };
function fachKurz(e){ const fx=sammelGliedFuer(e); if(!fx) return `${dingZahl(e)} Stück`; const w=opWerte({...fachGliedVon(fx,e),frei:fx.frei}), n=Math.max(1,Math.round(e.anzahl||1));
  if(fx.op==="lose"){ const reihen=w.richtung==="hinter"?n:w.richtung==="beides"?Math.min(n,Math.round(w.reihen)):1; return `${n} Stück${n>1?" "+koecherWie({n,reihen,spalten:Math.ceil(n/reihen)}):""}`; }
  return `${n} Stück${n>1?({neben:" nebeneinander",stapel:" übereinander",beides:` in ${Math.min(n,Math.round(w.stapelzahl))} Stapeln`})[w.richtung]||"":""}`; }
/* Prompt 148: Lose im Köcher. Jeder Gegenstand bekommt ein Fach (nebeneinander in x, Trennwand so dick wie die Wand), darin
   stehen seine Stücke nebeneinander. Innenmaß = Fächer plus Luft; über p.B/p.T (plus Spiel) an buildKoecher, Höhe der Schale
   = Prozent des höchsten Gegenstands. */
const koecherWie=f=>f.reihen===1?"nebeneinander":f.spalten===1?"hintereinander":`in ${f.reihen} Reihen hintereinander`;
function koecherLoseLayout(lx,v,k){
  const w=opWerte(lx), G=gegenstaende(k).map(e=>({e,d:NETZE.get(e.id)})).filter(x=>x.d); if(!G.length) return null;
  const wand=v.t;
  // Prompt 150: je Gegenstand nebeneinander (eine Reihe), hintereinander (eine Spalte) oder beides (Reihen × Spalten)
  const F=G.map(({e,d})=>{ const n=Math.max(1,Math.round(e.anzahl||1)), we=fachWerteVon(lx,e), ab=we.abstand, [dx,dy,dz]=d.dims;
    const reihen=we.richtung==="hinter"?n:we.richtung==="beides"?Math.min(n,Math.round(we.reihen)):1, spalten=Math.ceil(n/reihen);
    return {e,d,n,ab,reihen,spalten,breite:spalten*dx+(spalten-1)*ab+2*w.luft,tiefe:reihen*dy+(reihen-1)*ab+2*w.luft,hoehe:dz}; });
  const innenB=F.reduce((s,f)=>s+f.breite,0)+(F.length-1)*wand, innenT=Math.max(...F.map(f=>f.tiefe)), maxH=Math.max(...F.map(f=>f.hoehe));
  let x=0; for(const f of F){ f.x0=x; x+=f.breite+wand; }
  v.B=Math.ceil(innenB-2*v.s); v.T=Math.ceil(innenT-2*v.s); v.H=Math.ceil(maxH); v.hs=Math.max(10,Math.round(maxH*w.hoehe/100)); v._H=v.H; v._zu=true;
  return {koecherLose:{w,F,innenB,innenT,maxH,wand}}; }
function koecherLoseAnwenden(model,v,A,info){
  const {w,F,wand}=A, g=(model.ghost||[]).find(x=>x.k==="rr"); if(!g){ info.push([true,"Köcher wartet auf den Grundkörper …"]); return; }
  const iw=v.B+2*v.s, id=v.T+2*v.s, x0=g.cx-iw/2, y0=g.cy-id/2, z0=g.z0, oben=v.t+v.hs, zeigMax=24;
  model.ghost=[]; for(const f of F){ const [dx,dy]=f.d.dims, belegt=f.reihen*dy+(f.reihen-1)*f.ab, yA=g.cy-belegt/2;
    for(let i=0;i<Math.min(f.n,zeigMax);i++){ const sp=i%f.spalten, r=Math.floor(i/f.spalten); model.ghost.push({k:"netz",d:f.d,x:x0+f.x0+w.luft+sp*(dx+f.ab),y:yA+r*(dy+f.ab),z:z0,z0}); } }
  if(F.length>1){ const waende=F.slice(1).map(f=>x0+f.x0-wand);
    const f0=model.teile?model.teile[0].f:model.f, fNeu=(x,y,z)=>{ let s=f0(x,y,z); for(const xw of waende) s=Math.min(s,box3(x,y,z,xw,xw+wand,y0-0.5,y0+id+0.5,z0-0.5,oben)); return s; };
    if(model.teile){ model.teile[0]={...model.teile[0],f:fNeu}; const rest=model.teile.slice(1); model.f=(x,y,z)=>Math.min(fNeu(x,y,z),...rest.map(q=>q.f(x,y,z))); } else model.f=fNeu; }
  const n=F.reduce((s,f)=>s+f.n,0), m=x=>mmDE(Math.round(x));
  info.push([true,`${F.length>1?`${F.length} Fächer mit Trennwänden, `:""}${n} Stück${F.length===1&&n>1?" "+koecherWie(F[0]):""}: innen ${m(iw)} × ${m(id)} mm, Köcher ${m(v.hs)} mm hoch (${Math.round(w.hoehe)} % des Gegenstands)`]); }
function fachLayout(fx,v,k){
  const w=opWerte(fx), G=gegenstaende(k).map(e=>({e,d:NETZE.get(e.id)})).filter(x=>x.d); if(!G.length) return null;
  const wand=v.t, boden=(v.stack?BOX_FUSS:0)+v.tb, deckel=hatZusatz(k,"deckel")?3:0;
  const F=G.map(({e,d})=>{ const n=Math.max(1,Math.round(e.anzahl||1)), [lx,ly,lz]=d.dims;
    // Prompt 146: Richtung, Stapel, Höhe je Stück und Abstand je Gegenstand (e.fach); Luft und Größe für die ganze Box
    const we=fachWerteVon(fx,e);
    const sp=we.richtung==="neben"?n:we.richtung==="beides"?Math.min(n,Math.round(we.stapelzahl)):1, lagen=Math.ceil(n/sp), st=we.stapel;
    return {e,d,n,sp,lagen,st,ab:we.abstand,laenge:lx+2*w.luft,breite:sp*ly+(sp-1)*we.abstand+2*w.luft,hoehe:lz+(lagen-1)*st+w.oben}; });
  const summeB=F.reduce((s,f)=>s+f.breite,0)+(F.length-1)*wand, maxL=Math.max(...F.map(f=>f.laenge)), maxH=Math.max(...F.map(f=>f.hoehe));
  const warn=[]; let innen;
  if(w.groesse!=="eigen"){ innen=[maxL,summeB,maxH];
    v.L=Math.ceil(innen[0]+2*v.t); v.B=Math.ceil(innen[1]+2*v.t); v.H=Math.ceil(innen[2]+boden+deckel); v.r=Math.min(v.r,6); }
  else { innen=[v.L-2*v.t,v.B-2*v.t,v.H-boden-deckel]; const mm=x=>mmDE(Math.round(x));
    if(summeB>innen[1]+0.01) warn.push([false,`Die Fächer brauchen ${mm(summeB)} mm Breite, innen sind nur ${mm(innen[1])} mm`,"Box breiter machen, weniger Stücke nebeneinander, mehr übereinander oder weniger Luft."]);
    if(maxL>innen[0]+0.01) warn.push([false,`Der längste Gegenstand braucht ${mm(maxL)} mm, innen sind nur ${mm(innen[0])} mm`,"Box länger machen oder weniger Luft rundum."]);
    if(maxH>innen[2]+0.01) warn.push([false,`Der höchste Stapel braucht ${mm(maxH)} mm, innen sind nur ${mm(innen[2])} mm`,"Box höher machen oder mehr Stücke nebeneinander statt übereinander."]); }
  // übrige Breite gleichmäßig auf die Fächer verteilen
  const extra=Math.max(0,innen[1]-summeB)/F.length; let y=0;
  for(const f of F){ f.y0=y; f.breite+=extra; y+=f.breite+wand; }
  return {fach:{w,F,innen,boden,wand,deckel,warn}};
}
// Ragt ein loses Stück (mit Luft rundum und oben) aus dem Innenraum?
const fachZu=(d,x,y,z,t,IL,IB,oben,w)=>x-w.luft<t-0.02||x+d.dims[0]+w.luft>t+IL+0.02||y-w.luft<t-0.02||y+d.dims[1]+w.luft>t+IB+0.02||z+d.dims[2]+w.oben>oben+0.02;
function fachAnwenden(model,v,A,info){
  const {w,F,innen,boden,wand,deckel,warn}=A, t=v.t, zeigMax=24;
  model.ghost=[]; for(const f of F){ const [lx,ly]=f.d.dims, belegt=f.sp*ly+(f.sp-1)*f.ab, y0=t+f.y0+(f.breite-belegt)/2, x0=t+(innen[0]-lx)/2;
    for(let i=0;i<Math.min(f.n,zeigMax);i++) { const y=y0+(i%f.sp)*(ly+f.ab), z=boden+Math.floor(i/f.sp)*f.st; model.ghost.push({k:"netz",d:f.d,x:x0,y,z,z0:boden,zu:fachZu(f.d,x0,y,z,t,innen[0],innen[1],boden+innen[2],w)}); } }
  // Trennwände: von Wand zu Wand in x, vom Boden bis zur Oberkante (mit Deckel 3 mm tiefer)
  if(F.length>1){ const oben=v.H-deckel, waende=F.slice(1).map(f=>t+f.y0-wand);
    const quader=(x,y,z,x0,x1,y0,y1,z0,z1)=>{ const qx=Math.max(x0-x,x-x1), qy=Math.max(y0-y,y-y1), qz=Math.max(z0-z,z-z1), m=Math.max(qx,qy,qz);
      return m>0?Math.hypot(Math.max(qx,0),Math.max(qy,0),Math.max(qz,0)):m; };
    const f0=model.teile?model.teile[0].f:model.f;
    const fNeu=(x,y,z)=>{ let s=f0(x,y,z); for(const yw of waende) s=Math.min(s,quader(x,y,z,t-0.5,v.L-t+0.5,yw,yw+wand,boden-0.5,oben)); return s; };
    if(model.teile){ model.teile[0]={...model.teile[0],f:fNeu}; const rest=model.teile.slice(1); model.f=(x,y,z)=>Math.min(fNeu(x,y,z),...rest.map(q=>q.f(x,y,z))); } else model.f=fNeu; }
  const m=x=>mmDE(Math.round(x));
  const wie=f=>f.n<2?"":f.sp===1?" übereinander":f.lagen===1?" nebeneinander":` in ${f.sp} Stapeln`;
  if(F.length===1) info.push([true,`Fach für ${F[0].n} Stück${wie(F[0])}: innen ${m(innen[0])} × ${m(innen[1])} × ${m(innen[2])} mm, Box ${mmDE(v.L)} × ${mmDE(v.B)} × ${mmDE(v.H)} mm`]);
  else info.push([true,`${F.length} Fächer mit Trennwänden: ${F.map(f=>`${f.n} × ${f.e.name.replace(/\.stl$/i,"").replace(/^gegenstand_/,"").replace(/_/g," ")} (${m(f.breite)} mm breit)`).join(", ")} – Box ${mmDE(v.L)} × ${mmDE(v.B)} × ${mmDE(v.H)} mm`]);
  info.push(...warn);
  const n=F.reduce((s,f)=>s+f.n,0), gezeigt=F.reduce((s,f)=>s+Math.min(f.n,zeigMax),0); if(n>gezeigt) info.push([true,`In der Vorschau stehen ${gezeigt} von ${n} Stücken`]);
}
/* Prompt 270: Was nicht hineinpasst, fehlte in der Vorschau ganz (nur der gelbe Hinweis darunter). Jetzt ist es rot zu sehen (zu:true):
   in einer leeren Box mitten auf dem Boden, so dass es durch die Wände ragt; liegt schon etwas darin, schwebt es darüber. */
function zuGrossZeigen(model,v,weg,boden){ const voll=(model.ghost||[]).some(g=>g.k==="netz"); if(!voll) model.ghost=[]; let z=voll?Math.max(v.H,...model.ghost.map(g=>g.z+g.d.dims[2]))+4:boden;
  for(const d0 of weg.slice(0,6)){ const d=(d0.dims[0]>=d0.dims[1])===(v.L>=v.B)?d0:querVon(d0); model.ghost.push({k:"netz",d,x:(v.L-d.dims[0])/2,y:(v.B-d.dims[1])/2,z,z0:boden,zu:true}); z+=d.dims[2]+4; } }
function einlegenAnwenden(model,v,vor,info){
  if(vor.boxen) return boxenAnwenden(model,v,vor.boxen,info);
  if(vor.fach) return fachAnwenden(model,v,vor.fach,info);
  if(vor.koecherLose) return koecherLoseAnwenden(model,v,vor.koecherLose,info);
  const {L,w,gz}=vor; if(!L.pos.length&&L.n){ info.push([false,L.n>1?"Die Gegenstände passen nicht in die Box":"Der Gegenstand passt nicht in die Box",`Innen ist die Box ${mmDE(Math.round(L.innenL))} × ${mmDE(Math.round(L.innenB))} mm groß. Box größer machen, den Rand verkleinern – oder „Größe der Box: Passend“ wählen.`]); zuGrossZeigen(model,v,L.weg||[],(v.stack?BOX_FUSS:0)+v.tb); return; }
  if(!L.pos.length){ info.push([true,"Einlegen wartet auf geladene Gegenstände …"]); return; }
  const boden=(v.stack?BOX_FUSS:0)+v.tb, fuellOben=Math.min(vor.fuellOben,model.box&&model.box.lid?v.H-3:v.H), fuell=innenFuellung(model,v,boden,fuellOben);
  // Mulde = Umriss des Gegenstands von oben (Löcher gefüllt), senkrecht nach oben offen, flacher Boden auf Höhe gz
  const mulden=L.pos.map(p=>({S:feldSilhouette(p.d.feld),x:v.t+p.x,y:v.t+p.y,d:p.d,e:p.e,finger:p.finger&&{...p.finger,x:v.t+p.x+p.finger.x,y:v.t+p.y+p.finger.y}}));
  const sp=w.spiel, F=mulden.map(m=>m.finger).filter(Boolean), innen=(x,y)=>rr2(x,y,v.L/2,v.B/2,v.L/2-v.t,v.B/2-v.t,Math.max(0,v.r-v.t));
  const f0=model.teile?model.teile[0].f:model.f;
  const fNeu=(x,y,z)=>{ let s=Math.min(f0(x,y,z),fuell(x,y,z));
    for(const m of mulden){ s=Math.max(s,-Math.max(m.S(x-m.x,y-m.y)-sp,gz-z));
    }
    // Fingermulde: halbe Kugel an der Kante des Gegenstands, höchstens so tief wie die Mulde; die Außenwand bleibt stehen
    for(const q of F) s=Math.max(s,-Math.max(Math.hypot(x-q.x,y-q.y,z-fuellOben)-q.r,gz-z,innen(x,y)));
    return s; };
  if(model.teile){ model.teile[0]={...model.teile[0],f:fNeu}; const rest=model.teile.slice(1); model.f=(x,y,z)=>Math.min(fNeu(x,y,z),...rest.map(t=>t.f(x,y,z))); } else model.f=fNeu;
  const grenze=vor.grenze||(model.box&&model.box.lid?v.H-3:Infinity); model.ghost=mulden.map(m=>({k:"netz",d:m.d,x:m.x,y:m.y,z:gz,z0:gz,zu:gz+m.d.dims[2]>grenze+0.01})); if(!vor.grenze) zuGrossZeigen(model,v,L.weg||[],boden); model.gegenstueck={gz,fuellOben};
  model.schnitte=[...(model.schnitte||[]),...F.map(q=>{ const x0=Math.max(v.t,q.x-q.r), x1=Math.min(v.L-v.t,q.x+q.r), y0=Math.max(v.t,q.y-q.r), y1=Math.min(v.B-v.t,q.y+q.r);   // an der Wand abgeschnitten; mx/my = Mitte der Kugel, gemessen von der Mitte des Kastens
    return {id:vor.id,finger:true,r:q.r,x0,x1,y0,y1,mx:q.x-(x0+x1)/2,my:q.y-(y0+y1)/2,z0:Math.max(gz,fuellOben-q.r),z1:fuellOben}; })];
  // Bei eigenen Maßen kann die Wand so nah sein, dass kein Finger daneben passt
  for(const m of mulden){ const q=m.finger; if(!q) continue; let t=0; while(t<q.r&&innen(q.x+q.ux*t,q.y+q.uy*t)<0) t+=0.5; if(t>=Math.min(8,q.r)-0.6) continue;
    info.push([false,`Fingermulde: neben dem Gegenstand sind nur ${mmDE(Math.round(t))} mm Platz`,"Die Wand der Box ist hier zu nah. Die Lage der Fingermulde ändern, „Rand und Abstand“ vergrößern oder die Box größer machen."]); break; }
  info.push([true,`Inlay: ${L.pos.length} Gegenst${L.pos.length>1?"ände":"and"} in passenden Mulden (${mmDE(sp)} mm Spiel, ${Math.round(w.tiefe)} % tief), Box ${mmDE(v.L)} × ${mmDE(v.B)} × ${mmDE(v.H)} mm`]);
  const ueber=gz+L.maxH-(v.H-3);
  if(model.box&&model.box.lid&&ueber>0.01) info.push([false,`Der Gegenstand ragt ${mmDE(Math.ceil(ueber))} mm zu hoch, der Deckel schließt nicht`,"Box höher machen oder „Größe der Box: Passend“ wählen."]);
  if(L.nicht) info.push([false,`${L.nicht} Gegenst${L.nicht>1?"ände passen":"and passt"} nicht in die Box`,"Box größer machen, den Rand verkleinern, die Anzahl verringern – oder „Größe der Box: Passend“ wählen."]);
}

// Innenboden und Innenraum des Grundkörpers (Box/Schale aus grundform.js, Köcher aus dem Platzhalter des Bauteils)
function innenBoden(model,v){ if(model.fuss) return model.fuss.t; if(model.box) return (v.stack?BOX_FUSS:0)+v.tb; const g=model.ghost&&model.ghost.find(g=>g.k==="rr"); return g?g.z0:v.t||2; }
function innenFuellung(model,v,z0,z1){
  // Fuß: die ganze Standfläche wird bis zur Einlegetiefe aufgefüllt (ein Block mit Mulde)
  if(model.fuss){ const F=model.fuss; return (x,y,z)=>ext(rr2(x,y,F.cx,F.cy,F.L/2,F.B/2,F.r),z,z0-0.2,z1); }
  if(model.box){ const t=v.t, r=Math.max(0,(v.r||0)-t); return (x,y,z)=>ext(rr2(x,y,v.L/2,v.B/2,v.L/2-t+0.2,v.B/2-t+0.2,r),z,z0-0.2,z1); }
  const g=model.ghost&&model.ghost.find(g=>g.k==="rr"); if(!g) return null;
  const s=(v.s||0)+0.2; return (x,y,z)=>ext(rr2(x,y,g.cx,g.cy,g.w/2+s,g.d/2+s,g.r+s),z,z0-0.2,z1);
}

/* Prompt 79: Standfestigkeit mit Fuß. Schwerpunkt des Netzes (Volumen, über Tetraeder zum Ursprung; die Platte zählt
   nicht mit – sie liegt unten und macht es nur sicherer). Kippen beginnt, wenn der Schwerpunkt über die nächste Plattenkante
   wandert: Winkel = atan(Abstand zur Kante / Höhe des Schwerpunkts über der Platte). Unter FUSS_KIPP Grad: Warnung mit
   dem Überstand, der dafür reicht, und einem Knopf, der ihn einstellt. */
const FUSS_KIPP=15, FUSS_RAND_MAX=60;
function schwerpunkt(m){ const p=m.pos, t=m.idx; let V=0, sx=0, sy=0, sz=0;
  for(let q=0;q<t.length;q+=3){ const A=3*t[q],B=3*t[q+1],C=3*t[q+2];
    const v=(p[A]*(p[B+1]*p[C+2]-p[B+2]*p[C+1])-p[A+1]*(p[B]*p[C+2]-p[B+2]*p[C])+p[A+2]*(p[B]*p[C+1]-p[B+1]*p[C]))/6;
    V+=v; sx+=v*(p[A]+p[B]+p[C])/4; sy+=v*(p[A+1]+p[B+1]+p[C+1])/4; sz+=v*(p[A+2]+p[B+2]+p[C+2])/4; }
  return Math.abs(V)>1e-6?[sx/V,sy/V,sz/V]:null; }
function fussKippen(m,b,x,r,d){
  const text=`Fuß darunter: ${mmDE(d)} mm stark, ${mmDE(r)} mm Überstand`, s=schwerpunkt(m); if(!s) return [[true,text]];
  const hoch=s[2]-(b[4]-d), kante=Math.min(s[0]-(b[0]-r),(b[1]+r)-s[0],s[1]-(b[2]-r),(b[3]+r)-s[1]);
  if(hoch<=0||kante<=0) return [[true,text]];
  const grad=Math.round(Math.atan(kante/hoch)*180/Math.PI);
  if(grad>=FUSS_KIPP) return [[true,`${text} – steht sicher, kippt erst bei etwa ${grad}° Neigung`]];
  const noetig=Math.min(FUSS_RAND_MAX,Math.ceil(r+hoch*Math.tan(FUSS_KIPP*Math.PI/180)-kante));
  return [[false,`Fuß zu klein – das Teil kippt schon bei etwa ${grad}° Neigung`,
    `Der Schwerpunkt liegt etwa ${mmDE(Math.round(hoch))} mm über der Platte und nur ${mmDE(Math.round(kante))} mm von ihrer Kante entfernt. `+
    (noetig>r?`Mit ${mmDE(noetig)} mm „Überstand rundum“ kippt es erst ab etwa ${FUSS_KIPP}°.`:"Eine größere Platte hilft hier kaum – das Teil ist sehr hoch und schmal. Eine Wandplatte oder ein Köcher hält es besser."),
    noetig>r?[`Überstand auf ${mmDE(noetig)} mm`,()=>{ x.p={...(x.p||{}),rand:noetig}; x.h="du"; renderAll(); }]:null]];
}
/* Netz → Abstandsfeld (im Hintergrund, zwischengespeichert je Stand der Kette davor) → Fuß/Wandplatte vereinigen,
   Bohrungen vergrößern, Fase → wieder Dreiecke. Solange das Feld noch rechnet, bleibt das bisherige Netz sichtbar. */
function netzSdfOps(nd,m,sdf,info,schluessel,weg){
  nd.sdfFelder=nd.sdfFelder||{};
  let F=nd.sdfFelder[schluessel];
  if(!F){ const b=netzBox(m), h=Math.max(0.3,Math.max(b[1]-b[0],b[3]-b[2],b[5]-b[4])/220);
    nd.sdfFelder[schluessel]="rechnet"; feldBerechnen(m,h).then(E=>{ nd.sdfFelder[schluessel]=E; nd.ergKey=null; schedule(); }).catch(()=>{ nd.sdfFelder[schluessel]="fehler"; schedule(); });
    info.push([true,"Bauschritt wird berechnet …"]); return m; }
  if(F==="rechnet"){ info.push([true,"Bauschritt wird berechnet …"]); return m; }
  if(F==="fehler"){ info.push([false,"Bauschritt konnte nicht berechnet werden","Die Hintergrund-Rechnung ist fehlgeschlagen. Seite neu laden und erneut versuchen."]); return m; }
  const f0=feldFunktion(F), b=netzBox(m); let f=f0, bb=b.slice();
  for(const x of sdf){ const w=opWerte(x);
    if(x.op==="vereinigen"){ const r=w.rand, d=w.dicke;
      if(w.mit==="fuss"){ const pl=[b[0]-r,b[1]+r,b[2]-r,b[3]+r,b[4]-d,b[4]+0.3]; const g=f; f=(X,Y,Z)=>Math.min(g(X,Y,Z),box3(X,Y,Z,...pl)); bb[4]=Math.min(bb[4],b[4]-d); bb[0]=Math.min(bb[0],pl[0]); bb[1]=Math.max(bb[1],pl[1]); bb[2]=Math.min(bb[2],pl[2]); bb[3]=Math.max(bb[3],pl[3]);
        info.push(...fussKippen(m,b,x,r,d)); }
      else { const pl=[b[0]-r,b[1]+r,b[2]-d,b[2]+0.3,b[4],b[5]+r]; const sc=screwSpec({sd:4}), loch=r>=12?[[b[0]-r/2,(b[4]+b[5])/2],[b[1]+r/2,(b[4]+b[5])/2]]:[]; const g=f;
        f=(X,Y,Z)=>{ let v=Math.min(g(X,Y,Z),box3(X,Y,Z,...pl)); for(const [hx,hz] of loch) v=Math.max(v,-screw(X,Y,Z,hx,hz,pl[2]-1,pl[3]+0.1,pl[3],sc.hole,sc.depth)); return v; };
        bb[2]=Math.min(bb[2],pl[2]); bb[0]=Math.min(bb[0],pl[0]); bb[1]=Math.max(bb[1],pl[1]); bb[5]=Math.max(bb[5],pl[5]);
        info.push(loch.length?[true,`Wandplatte dahinter: ${mmDE(d)} mm stark, 2 Senklöcher für 4-mm-Schrauben links und rechts`]:[false,"Wandplatte ohne Schraublöcher",`Für Schraublöcher den Überstand auf mindestens 12 mm stellen (jetzt ${mmDE(r)} mm).`]); } }
    if(x.op==="abziehen"){ const ak=abziehKoerper(w,bb), g=f; bild=schnittBild(x.id,w,bb,g,ak); (info.schnitte=info.schnitte||[]).push(bild); f=(X,Y,Z)=>Math.max(g(X,Y,Z),-ak.f(X,Y,Z)); abziehInfo(w,ak,g,info,bild.nichts); }
    if(x.op==="versetzen"){ const d=w.betrag, g=f; f=(X,Y,Z)=>g(X,Y,Z)-d; if(d>0) bb=bb.map((v,i)=>v+(i%2?d:-d));
      info.push([true,`${d>0?"Dicker":"Dünner"} um ${d>0?"+":""}${mmDE(d)} mm – ${d>0?"Wände dicker, Öffnungen enger":"Wände dünner, Öffnungen weiter"}`]);
      // Prompt 198: Kommt der Schritt nach „Aussparung ändern“ oder „Bohrung vergrößern“, stimmt deren eingestelltes Maß am Ende nicht mehr
      const vor=d?sdf.slice(0,sdf.indexOf(x)).find(y=>["aussparung","bohrung"].includes(y.op)&&((y.p&&(y.p.aussparungen||y.p.bohrungen))||[]).length):null;
      if(vor){ const bo=vor.op==="bohrung";
        info.push([false,`„Dicker oder dünner“ ändert ${bo?"die Bohrungen":"die Aussparung"} noch einmal`,`Der Schritt kommt nach „${KATALOG.operationen[vor.op].name}“. ${bo?"Die Bohrungen werden":"Die Aussparung wird"} dadurch rundum ${mmDE(Math.abs(d))} mm ${d>0?"enger":"weiter"} als eingestellt. Soll das eingestellte Maß bleiben: „Dicker oder dünner“ mit dem Pfeil nach oben davor schieben.`]); } }
    if(x.op==="bohrung"){ const lst=(x.p&&x.p.bohrungen)||[], norm=normVon(state.kette), dn=KATALOG.normteile[norm]||4.5; w.norm=norm;
      if(!lst.length) info.push([true,"Bohrung vergrößern: In der Vorschau auf eine Bohrung klicken"]);
      for(const [i,B0] of lst.entries()){ const B=bohrungJetzt(B0,weg);
        if(B.fort){ info.push([false,`Bohrung ${i+1} fehlt`,"Das Modell wurde an dieser Stelle kürzer gemacht. Mit „Strecken“ wieder länger machen oder die Bohrung mit ✕ entfernen."]); continue; }
        const bleibt=bohrungReicht(B,dn), rn=bleibt?B.r:dn/2, rand=randAbstand(f0,B.punkt,B.achse,rn), g=f, P=B.punkt, A=B.achse, rr=rn+F.h*F.h/(6*rn);   // Im Raster werden Rundungen aus geraden Stücken etwas enger; das gleicht rr aus (nachgemessen bei 5,5 und 9 mm)
        // Prompt 275: Der neue Zylinder ist enger als eine Senkung, sie bleibt deshalb stehen. Was schon weit genug ist, wird nicht angefasst.
        if(!bleibt) f=(X,Y,Z)=>{ const dx=X-P[0],dy=Y-P[1],dz=Z-P[2], s=dx*A[0]+dy*A[1]+dz*A[2]; return Math.max(g(X,Y,Z),-(Math.hypot(dx-s*A[0],dy-s*A[1],dz-s*A[2])-rr)); };
        // Spezifikation 3.3 / F16: Achse ↔ Außenfläche mindestens 1,5 × Ø (wie beim Abziehen). Prompt 196: Eine Bohrung, die schon
        // groß genug ist, ändert die App nicht – dann auch keine Warnung. Überschrift und Text nennen dieselbe Zahl (Material bis außen).
        const ok=bleibt||!isFinite(rand)||rand+rn>=1.5*dn;
        const alt=mmDE(Math.round(B.r*20)/10), was=bleibt?`Ø ${alt} mm bleibt (schon groß genug für ${w.norm} mit ${mmDE(dn)} mm)`:`Ø ${alt} → ${mmDE(dn)} mm (${w.norm})${B.senk?dn/2<B.senk-.3?", Senkung bleibt":", die Senkung geht darin auf":""}`;
        const randT=mmDE(Math.round(Math.max(0,rand)*10)/10);
        info.push(ok?[true,`Bohrung ${i+1}: ${was}, Rand ${isFinite(rand)?randT+" mm":"ausreichend"}`]
          :[false,`Bohrung ${i+1}: Rand nur ${randT} mm`,`Nach dem Vergrößern auf ${w.norm} (${mmDE(dn)} mm) bleiben zwischen Bohrung und Außenseite nur ${randT} mm Material. Empfohlen sind von der Mitte der Bohrung bis zur Außenseite mindestens ${mmDE(1.5*dn)} mm (1,5 × Ø), hier sind es ${mmDE(Math.round((rand+rn)*10)/10)} mm – das Teil kann dort ausbrechen. Kleinere Schraube wählen.`]); } }
    if(x.op==="aussparung") f=aussparungenRechnen(f,m,x,F.h,info);
    if(x.op==="fase"){ const mm0=polygonize(f,bb,F.h), r=faseAnwenden(f,mm0,{dir:"Boden unten",bb},F.h);
      f=r.f; info.push(...faseInfo(r)); }
  }
  info.push([true,`Neu berechnet mit ${mmDE(Math.round(F.h*100)/100)} mm Rasterweite – feinere Details des Modells können dabei weicher werden`]);
  return polygonize(f,bb,F.h);
}
/* Bohrung auswählen: aktiv, solange im Schritt Anpassen das Glied „Bohrung vergrößern“ aufgeklappt ist */
// Bohrungen anklicken: bei „Bohrung vergrößern“ und bei „Grundformen finden“ (nur wenn das Netz das Bauteil ist)
function bohrungGlied(){ const k=state.kette; return state.schritt==="anpassen"?offenesGlied(x=>x.op==="bohrung"||x.op==="aussparung"||(x.op==="grundformen"&&lageVon(k)==="modell")):null; }
function bohrungWaehlen(){ return !!bohrungGlied(); }
function vorschauKlick(P){
  const x=bohrungGlied(), nd=netzDaten(netzEingabe(state.kette)); if(!x||!nd) return;
  if(x.op==="aussparung") return aussparungKlick(x,nd,P);
  /* Prompt 275: Am Netz vor dem Vergrößern messen. Das Ergebnis ist nach der ersten Bohrung neu gerechnet und gröber, die nächste käme
     ungenau heraus. Ändert ein Schritt davor das Loch selbst (dicker, ausgeschnitten …), zählt das sichtbare Ergebnis. */
  const E=nd.erg, dn=KATALOG.normteile[normVon(state.kette)]||4.5, weg=(E&&E.weg)||[], L=(x.p.bohrungen||[]).map(B=>bohrungJetzt(B,weg)).filter(B=>!B.fort), da=x.op==="bohrung"&&L.find(o=>{ const d=[0,1,2].map(i=>P[i]-o.punkt[i]), s=d[0]*o.achse[0]+d[1]*o.achse[1]+d[2]*o.achse[2]; return Math.hypot(d[0]-s*o.achse[0],d[1]-s*o.achse[1],d[2]-s*o.achse[2])<Math.max(o.r,dn/2)+.3; });
  if(da){ ketteMeldung="Diese Bohrung ist schon ausgewählt."; renderKette(); return; }
  const genau=x.op==="bohrung"&&E&&E.vorSdf&&!state.kette.glieder.some(g=>["abziehen","versetzen","aussparung"].includes(g.op)); let B=genau?bohrungFinden(E.vorSdf,P):{fehler:"-"};
  if(B.fehler&&(!genau||E.vorSdf!==E.alle)) B=bohrungFinden((E&&E.alle)||nd.netz,P);
  if(B.fehler){ ketteMeldung=B.fehler; renderKette(); return; }
  x.p.bohrungen=x.p.bohrungen||[];
  // dieselbe Bohrung nicht zweimal (Achsen fast gleich)
  const gleich=L.find(o=>{ const d=[0,1,2].map(i=>B.punkt[i]-o.punkt[i]), s=d[0]*o.achse[0]+d[1]*o.achse[1]+d[2]*o.achse[2]; return Math.hypot(d[0]-s*o.achse[0],d[1]-s*o.achse[1],d[2]-s*o.achse[2])<Math.max(o.r,1.5); });
  if(gleich){ ketteMeldung="Diese Bohrung ist schon ausgewählt."; renderKette(); return; }
  x.p.bohrungen.push({...B,weg}); x.h="du"; ketteMeldung=`Bohrung erkannt: Ø ${mmDE(Math.round(B.r*20)/10)} mm.`; nd.ergKey=null; renderAll();
}