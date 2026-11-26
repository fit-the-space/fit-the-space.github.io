/* ---------- Formular: Felder eines Glieds ----------
   Aus Fill the Space übernommen; statt aller Felder einer Bauteilart zeichnet felderZeichnen(box, felder) nur die Felder,
   die zu einem Glied der Kette gehören (siehe felderVon in kette.js). Werte stehen weiter in state.v[state.type].
   Wer einen Wert ändert, macht das Glied zu „von dir“ (feldGeaendert). */
let effMode="haengen";
// Grenzen der Regler, die von anderen Maßen abhängen; ändern sie sich, wird neu gezeichnet
let shownLimits="";
function rangeLimits(v){ const T=HALTERUNGEN[state.type]; return T?T.fields.filter(f=>f.c==="range"&&typeof f.min==="function").map(f=>f.min(v)+"-"+f.max(v)).join(","):""; }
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
      w.append(l,s);
      const nt=f.note&&f.note(v); if(nt){ const p=document.createElement("p"); p.className="hint"; p.textContent=nt; w.appendChild(p); }
      return w; }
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
      i.addEventListener("input",()=>{ v[f.k]=i.value; feldGeaendert(f.k); schedule(); }); w.appendChild(i); l.appendChild(w); return l; }
    if(f.c==="check"){ const l=document.createElement("label"); l.className="check"; const i=document.createElement("input"); i.type="checkbox"; i.id=id; i.checked=!!v[f.k];
      i.addEventListener("change",()=>{ v[f.k]=i.checked; if(f.on) f.on(v); feldGeaendert(f.k); if(f.on||T.fields.some(x=>x.show||x.oShow)) renderFields(); schedule(); }); l.append(i,document.createTextNode(" "+f.l)); return l; }
    if(f.c==="range"){ const w=document.createElement("div"); w.className="slider"; const sp=document.createElement("span"); sp.textContent=f.l; const o=document.createElement("output"); o.id=id+"-out";
      const i=document.createElement("input"); i.type="range"; i.id=id; i.min=typeof f.min==="function"?f.min(v):f.min; i.max=typeof f.max==="function"?f.max(v):f.max; i.step=f.step; i.value=v[f.k];
      i.setAttribute("aria-label",f.l);
      const upd=()=>{ o.textContent = f.fmt ? f.fmt(+v[f.k],v) : `${(+v[f.k]).toLocaleString("de-DE",{maximumFractionDigits:1})} ${f.u}`; };
      i.addEventListener("input",()=>{ v[f.k]=parseFloat(i.value); upd(); feldGeaendert(f.k); schedule(); }); upd(); w.append(sp,o,i);
      // Grenzen aus dem Katalog bzw. der Bauteilart sichtbar unter dem Regler
      const g=document.createElement("small"); g.className="grenzen"; g.textContent=`${(+i.min).toLocaleString("de-DE")} – ${(+i.max).toLocaleString("de-DE")} ${f.u}`; w.appendChild(g);
      return w; }
  };
  for(const f of felder){
    if(f.row){ if(f.show&&!f.show(v)) continue; if(f.l){ const h=document.createElement("span"); h.className="seg-label"; h.textContent=f.l; box.appendChild(h); }
      const r=document.createElement("div"); r.className="nums"+(f.row.filter(c=>!c.show||c.show(v)).length===2?" two":"");
      f.row.forEach(c=>{ if(c.show&&!c.show(v)) return; const l=document.createElement("label"); l.className="num"; const u=c.u??"mm"; l.textContent=c.lab?c.lab(v):c.l;
        const i=document.createElement("input"); i.type="number"; i.id=`f-${state.type}-${c.k}`; i.min=c.min; i.max=c.max; i.step=c.step||0.5; i.value=v[c.k]; i.inputMode="decimal";
        i.addEventListener("input",()=>{ const x=parseFloat(i.value); if(isFinite(x)&&x>0){ v[c.k]=Math.min(c.max,Math.max(c.min,x)); feldGeaendert(c.k); schedule(); } });
        const w=document.createElement("span"); w.className="inp"; if(u) w.dataset.u=u; w.appendChild(i); l.appendChild(w); r.appendChild(l); });
      box.appendChild(r); continue; }
    const el=mk(f); if(el) box.appendChild(el);
  }
}
// Felder neu zeichnen, ohne den Fokus zu verlieren (beim Tippen in Feldern)
function renderFields(){
  const focus=document.activeElement&&document.activeElement.id&&document.activeElement.closest(".panel")?document.activeElement.id:null;
  renderKette(); renderEingaben();
  if(focus&&$(focus)) $(focus).focus();
}
function renderAll(){
  ketteAbgleichen();
  $("legendModel").textContent="Bauteil"; $("legendGhost").hidden=state.page==="box";
  renderSchritte(); renderFields(); renderPlanPanel(); renderDrucker(); renderChat(); schedule();
  document.body.classList.toggle("bohrung-waehlen",typeof bohrungWaehlen==="function"&&bohrungWaehlen());
}
