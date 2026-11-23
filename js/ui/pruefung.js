/* ---------- Laufende Prüfung ----------
   Nach jeder Neuberechnung: Drucker, Wandstärke, Bauraum, Überhang, weitere Hinweise der Bauteilart (Tragkraft, Biegung …)
   und immer die Zeile „Nicht geprüft“. Grüne Zeilen mit ✓, Warnungen orange mit „!“ zum Aufklappen (wie in Fill the Space). */

/* Überhang: Dreiecke, deren Außenseite steiler als 45° nach unten zeigt (bezogen auf die empfohlene Druckrichtung),
   und die nicht auf dem Druckbett liegen. Liefert Fläche in mm², Höhe der niedrigsten Stelle und die Dreiecke (für die Vorschau). */
function ueberhang(mesh,model,h){
  const dir=model.dir==="Boden unten"?[0,0,-1]:model.dir==="Rückwand unten"?[0,-1,0]:[-1,0,0];
  // Am Druckbett liegt die Unterkante; das Rechenraster rundet sie leicht ab, deshalb erst ab 1,5 Rasterweiten zählen
  const ax=dir.findIndex(x=>x!==0), b=model.bb, bett=b[2*ax]+Math.max(0.3,1.5*(h||0)), c=Math.cos(KATALOG.ueberhangWinkel*Math.PI/180)+0.02;
  const p=mesh.pos, t=mesh.idx, tri=[]; let flaeche=0, tief=Infinity;
  for(let q=0;q<t.length;q+=3){ const A=3*t[q],B=3*t[q+1],C=3*t[q+2];
    const ux=p[B]-p[A],uy=p[B+1]-p[A+1],uz=p[B+2]-p[A+2],vx=p[C]-p[A],vy=p[C+1]-p[A+1],vz=p[C+2]-p[A+2];
    const nx=uy*vz-uz*vy, ny=uz*vx-ux*vz, nz=ux*vy-uy*vx, L=Math.hypot(nx,ny,nz); if(L<1e-9) continue;
    const d=(nx*dir[0]+ny*dir[1]+nz*dir[2])/L; if(d<=c) continue;
    const m=Math.min(p[A+ax],p[B+ax],p[C+ax]); if(m<bett) continue;
    flaeche+=L/2; tief=Math.min(tief,m-b[2*ax]); tri.push(q/3); }
  return {flaeche,tief,tri};
}
function zeile(ok,text,lang){
  if(ok){ const li=document.createElement("li"); li.className="ok"; li.textContent=text; return li; }
  const li=document.createElement("li"), d=document.createElement("details"); d.className="alert"; d.dataset.id=text;
  const s=document.createElement("summary"); s.textContent=text; d.appendChild(s);
  if(lang){ const p=document.createElement("p"); p.textContent=lang; d.appendChild(p); }
  li.appendChild(d); return li;
}
let letzteWarnungen=0;
function zeigePruefung(model,mesh,v){
  const listen=document.querySelectorAll(".pruefung"), offen=new Set([...document.querySelectorAll(".pruefung details[open]")].map(d=>d.dataset.id));
  const zeilen=[], mmT=x=>mmDE(x);
  // Kette selbst
  const pk=pruefeKette(state.kette); for(const f of pk.fehler) zeilen.push([false,f.text,f.alternative]);
  if(model){
    const wand=Math.min(...[v.t,v.tb,v.P].filter(x=>typeof x==="number"));
    if(isFinite(wand)) zeilen.push(wand>=KATALOG.wandMin-1e-9?[true,`Wandstärke ${mmT(wand)} mm`]:[false,`Wandstärke ${mmT(wand)} mm ist sehr dünn`,`Unter ${mmT(KATALOG.wandMin)} mm (drei Bahnen mit 0,4-mm-Düse) wird die Wand leicht brüchig oder bekommt Lücken. Wandstärke erhöhen.`]);
    const bett=(model.alerts||[]).find(a=>a.id==="bett"), d=model.printDims||model.dims;
    zeilen.push(bett?[false,bett.kurz,bett.lang]:[true,`Außenmaß ${d.map(mmT).join(" × ")} mm passt in den Bauraum`]);
    if(mesh){ const u=ueberhang(mesh,model,current&&current.h); model.ueberhang=u;
      zeilen.push(u.flaeche<4?[true,`Kein Überhang über ${KATALOG.ueberhangWinkel}°`]:[false,`Überhang ${u.flaeche>=100?mmT(Math.round(u.flaeche/10)*10):mmT(Math.round(u.flaeche))} mm² ab ${mmT(u.tief)} mm Höhe`,
        `Diese Flächen hängen beim Drucken (Lage: ${model.dir}) steiler als ${KATALOG.ueberhangWinkel}° über und sind in der Vorschau orange markiert. Kleine Überhänge druckt der Drucker meist sauber, größere brauchen Stützmaterial. Die Operation „Fase“, die solche Stellen durch eine 45°-Schräge ersetzt, kommt in einer späteren Etappe.`]); }
    for(const a of (model.alerts||[])) if(a.id!=="bett") zeilen.push([false,a.kurz,a.lang]);
  }
  letzteWarnungen=zeilen.filter(z=>!z[0]).length;
  for(const ul of listen){ ul.innerHTML="";
    for(const [ok,t,l] of zeilen){ const li=zeile(ok,t,l); const d=li.querySelector("details"); if(d&&offen.has(d.dataset.id)) d.open=true; ul.appendChild(li); }
    const n=document.createElement("li"); n.className="nicht"; n.textContent=`Nicht geprüft: ${KATALOG.nichtGeprueft}`; ul.appendChild(n); }
  for(const el of document.querySelectorAll(".pruefung-kurz")){ const ok=zeilen.filter(z=>z[0]).length; el.textContent=`✓ ${ok} · ! ${letzteWarnungen}`; el.classList.toggle("warn",letzteWarnungen>0); }
}
