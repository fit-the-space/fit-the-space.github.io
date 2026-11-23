/* ---------- Laufende Prüfung ----------
   Nach jeder Neuberechnung: Drucker, Wandstärke, Bauraum, Überhang, weitere Hinweise der Bauteilart (Tragkraft, Biegung …)
   und immer die Zeile „Nicht geprüft“. Grüne Zeilen mit ✓, Warnungen orange mit „!“ zum Aufklappen (wie in Fill the Space). */

/* Überhang: Dreiecke, deren Außenseite steiler als 45° nach unten zeigt (bezogen auf die empfohlene Druckrichtung),
   und die nicht auf dem Druckbett liegen. Zusammenhängende Dreiecke bilden eine Stelle. Kleine Stellen (in beiden
   waagerechten Richtungen höchstens KLEIN mm, z. B. die Oberseite eines Schraublochs) druckt jeder Drucker ohne Stütze –
   sie werden nur gezählt, nicht gemeldet. Liefert die gemeldeten Stellen {flaeche, hoehe, breite, tiefe}, deren Dreiecke
   (für die Vorschau) und die Zahl der kleinen Stellen. */
const UEBERHANG_KLEIN=10;
function ueberhang(mesh,model,h){
  const dir=model.dir==="Boden unten"?[0,0,-1]:model.dir==="Rückwand unten"?[0,-1,0]:[-1,0,0];
  // Am Druckbett liegt die Unterkante; das Rechenraster rundet sie leicht ab, deshalb erst ab 1,5 Rasterweiten zählen
  const ax=dir.findIndex(x=>x!==0), [u,w]=[0,1,2].filter(i=>i!==ax), b=model.bb, bett=b[2*ax]+Math.max(0.3,1.5*(h||0)), c=Math.cos(KATALOG.ueberhangWinkel*Math.PI/180)+0.02;
  const p=mesh.pos, t=mesh.idx, tri=[], fl=[];
  for(let q=0;q<t.length;q+=3){ const A=3*t[q],B=3*t[q+1],C=3*t[q+2];
    const ux=p[B]-p[A],uy=p[B+1]-p[A+1],uz=p[B+2]-p[A+2],vx=p[C]-p[A],vy=p[C+1]-p[A+1],vz=p[C+2]-p[A+2];
    const nx=uy*vz-uz*vy, ny=uz*vx-ux*vz, nz=ux*vy-uy*vx, L=Math.hypot(nx,ny,nz); if(L<1e-9) continue;
    const d=(nx*dir[0]+ny*dir[1]+nz*dir[2])/L; if(d<=c) continue;
    const m=Math.min(p[A+ax],p[B+ax],p[C+ax]); if(m<bett) continue;
    tri.push(q/3); fl.push(L/2); }
  // Stellen: Dreiecke, die einen Eckpunkt teilen, gehören zusammen (Union-Find über die Eckpunkte)
  const eltern=new Map(), finde=x=>{ let r=x; while(eltern.get(r)!==r) r=eltern.get(r); while(eltern.get(x)!==r){ const n=eltern.get(x); eltern.set(x,r); x=n; } return r; };
  for(const k of tri) for(let j=0;j<3;j++){ const vi=t[3*k+j]; if(!eltern.has(vi)) eltern.set(vi,vi); }
  for(const k of tri){ const a=finde(t[3*k]); eltern.set(finde(t[3*k+1]),a); eltern.set(finde(t[3*k+2]),a); }
  const stellen=new Map();
  tri.forEach((k,i)=>{ const r=finde(t[3*k]); let s=stellen.get(r); if(!s){ s={tri:[],flaeche:0,min:[1e9,1e9,1e9],max:[-1e9,-1e9,-1e9]}; stellen.set(r,s); }
    s.tri.push(k); s.flaeche+=fl[i]; for(let j=0;j<3;j++) for(let a=0;a<3;a++){ const x=p[3*t[3*k+j]+a]; if(x<s.min[a]) s.min[a]=x; if(x>s.max[a]) s.max[a]=x; } });
  const gross=[], klein=[];
  for(const s of stellen.values()){ const e={flaeche:s.flaeche, hoehe:s.min[ax]-b[2*ax], breite:s.max[u]-s.min[u], tiefe:s.max[w]-s.min[w], tri:s.tri};
    (e.breite<=UEBERHANG_KLEIN&&e.tiefe<=UEBERHANG_KLEIN||e.flaeche<2?klein:gross).push(e); }
  gross.sort((x,y)=>y.flaeche-x.flaeche);
  return {stellen:gross, tri:gross.flatMap(s=>s.tri), klein:klein.length};
}
function zeile(ok,text,lang){
  if(ok){ const li=document.createElement("li"); li.className="ok"; li.textContent=text; return li; }
  const li=document.createElement("li"), d=document.createElement("details"); d.className="alert"; d.dataset.id=text;
  const s=document.createElement("summary"); s.textContent=text; d.appendChild(s);
  if(lang){ const p=document.createElement("p"); p.textContent=lang; d.appendChild(p); }
  li.appendChild(d); return li;
}
let letzteWarnungen=0;
function zeigePruefung(model,mesh,v,extra){
  const listen=document.querySelectorAll(".pruefung"), offen=new Set([...document.querySelectorAll(".pruefung details[open]")].map(d=>d.dataset.id));
  const zeilen=[], mmT=x=>mmDE(x);
  // Kette selbst
  const pk=pruefeKette(state.kette); for(const f of pk.fehler) zeilen.push([false,f.text,f.alternative]);
  // Ergebnisse der Operationen (Strecken, Gegenstück, Unterteilen, Rand) – dort, wo sie auftreten
  for(const z of (extra||[])) zeilen.push(z);
  if(model){
    const wand=Math.min(...[v.t,v.tb,v.P].filter(x=>typeof x==="number"));
    // Netz: am Abstandsfeld gemessen (5-%-Wert der dünnsten Stellen)
    if(model.istNetz){ const w=model.netzWand;
      zeilen.push(!w?[true,"Wandstärke wird gemessen …"]:!isFinite(w.mm)?[true,`Wände mindestens ${mmT(Math.round(w.grenze*10)/10)} mm dick (gemessen)`]:w.mm>=KATALOG.wandMin?[true,`Dünnste Wand etwa ${mmT(Math.round(w.mm*10)/10)} mm (gemessen)`]:
        [false,`Dünnste Wand etwa ${mmT(Math.round(w.mm*10)/10)} mm`,`Am Netz gemessen: Einige Stellen sind dünner als ${mmT(KATALOG.wandMin)} mm und können brüchig werden oder im Slicer verschwinden. Bei Scans können auch Rauschen und dünne Scan-Fehler der Grund sein.`]); }
    else if(isFinite(wand)) zeilen.push(wand>=KATALOG.wandMin-1e-9?[true,`Wandstärke ${mmT(wand)} mm`]:[false,`Wandstärke ${mmT(wand)} mm ist sehr dünn`,`Unter ${mmT(KATALOG.wandMin)} mm (drei Bahnen mit 0,4-mm-Düse) wird die Wand leicht brüchig oder bekommt Lücken. Wandstärke erhöhen.`]);
    const bett=(model.alerts||[]).find(a=>a.id==="bett"), d=model.printDims||model.dims;
    zeilen.push(bett?[false,bett.kurz,bett.lang]:[true,`Außenmaß ${d.map(mmT).join(" × ")} mm passt in den Bauraum`]);
    if(mesh){ const u=ueberhang(mesh,model,current&&current.h); model.ueberhang=u;
      const kleinTxt=u.klein?` Kleine Stellen bis ${UEBERHANG_KLEIN} mm (z. B. die Oberseite von Schraub- oder Steck­löchern) druckt der Drucker ohne Stütze, sie zählen nicht.`:"";
      if(!u.stellen.length) zeilen.push([true,`Kein Überhang, der Stützen braucht`+(u.klein?` (${u.klein} kleine Stelle${u.klein>1?"n":""} unbedenklich)`:"")]);
      else { const s=u.stellen[0], mehr=u.stellen.length>1?` und ${u.stellen.length-1} weitere Stelle${u.stellen.length>2?"n":""}`:"";
        zeilen.push([false,`Überhang in ${mmT(Math.round(s.hoehe*10)/10)} mm Höhe, Bereich ${mmT(Math.round(s.breite))} × ${mmT(Math.round(s.tiefe))} mm${mehr}`,
          `Beim Drucken (Lage: ${model.dir}) hängt hier eine Fläche steiler als ${KATALOG.ueberhangWinkel}° über – in der Vorschau orange; von unten ansehen. Schmale Stufen von 2–3 mm wie am Stapelfuß druckt der Drucker meist noch sauber, breite Überhänge brauchen Stützmaterial.${kleinTxt} Die Operation „Fase“, die solche Stellen durch eine 45°-Schräge ersetzt, kommt in einer späteren Etappe.`]); } }
    for(const a of (model.alerts||[])) if(a.id!=="bett") zeilen.push([false,a.kurz,a.lang]);
  }
  letzteWarnungen=zeilen.filter(z=>!z[0]).length;
  for(const ul of listen){ ul.innerHTML="";
    for(const [ok,t,l] of zeilen){ const li=zeile(ok,t,l); const d=li.querySelector("details"); if(d&&offen.has(d.dataset.id)) d.open=true; ul.appendChild(li); }
    const n=document.createElement("li"); n.className="nicht"; n.textContent=`Nicht geprüft: ${KATALOG.nichtGeprueft}`; ul.appendChild(n); }
  for(const el of document.querySelectorAll(".pruefung-kurz")){ const ok=zeilen.filter(z=>z[0]).length; el.textContent=`✓ ${ok} · ! ${letzteWarnungen}`; el.classList.toggle("warn",letzteWarnungen>0); }
}
