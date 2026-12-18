/* ---------- Drucker wählen ----------
   Vorlagen, eigene gespeicherte Drucker und eigene Maße. Die Wahl liegt unter einem eigenen Schlüssel im Browser und gilt
   damit für alle künftigen Projekte (unabhängig vom Projektzustand). state.bed wird daraus gesetzt; die Prüfung des
   Bauraums (bedAlert aus empfehlung.js) bleibt unverändert. Ohne Wahl gilt 250 × 250 × 250 mm wie in Fill the Space. */
const DRUCKER_SPEICHER="fit-the-space-drucker";
const drucker={gewaehlt:null, eigene:[], offen:false};
try{ const d=JSON.parse(localStorage.getItem(DRUCKER_SPEICHER)||"null");
  if(d){ if(Array.isArray(d.eigene)) drucker.eigene=d.eigene.filter(e=>e&&e.name&&e.x>0&&e.y>0&&e.z>0); if(d.gewaehlt) drucker.gewaehlt=d.gewaehlt; } }catch(e){}
const alleDrucker=()=>[...DRUCKER_VORLAGEN,...drucker.eigene];
const aktuellerDrucker=()=>drucker.gewaehlt&&(drucker.gewaehlt.id==="eigen"?drucker.gewaehlt:alleDrucker().find(d=>d.id===drucker.gewaehlt.id))||null;
function druckerSpeichern(){ try{ localStorage.setItem(DRUCKER_SPEICHER,JSON.stringify({gewaehlt:drucker.gewaehlt,eigene:drucker.eigene})); }catch(e){} }
function druckerSetzen(d){ drucker.gewaehlt=d; const a=aktuellerDrucker(); state.bed=a?{x:a.x,y:a.y,z:a.z}:{x:DRUCKBETT,y:DRUCKBETT,z:DRUCKBETT}; druckerSpeichern(); renderDrucker(); schedule(); }
const druckerText=()=>{ const a=aktuellerDrucker(), b=state.bed; return `${a?a.name:"Kein Drucker gewählt"} · ${mmDE(b.x)} × ${mmDE(b.y)} × ${mmDE(b.z)} mm`; };
// Beim Start: gewählten Drucker anwenden
{ const a=aktuellerDrucker(); if(a) state.bed={x:a.x,y:a.y,z:a.z}; }

function renderDrucker(){
  for(const el of document.querySelectorAll(".drucker-name")) el.textContent=druckerText();
  for(const b of document.querySelectorAll(".drucker-aendern")){ b.setAttribute("aria-expanded",String(drucker.offen)); b.textContent=drucker.offen?"Fertig":"Ändern"; }
  const box=$("druckerWahl"); box.hidden=!drucker.offen; if(!drucker.offen) return;
  box.innerHTML="";
  /* Prompt 129: eine schlichte Liste – je Drucker eine Zeile (Name links, Bauraum rechts), die gewählte grün mit Häkchen.
     Vorlagen nach Hersteller gruppiert; eigene Drucker mit einem kleinen „Löschen“ am Zeilenende. */
  const zeile=(d,name,loeschbar)=>{ const li=document.createElement("li"), b=document.createElement("button"), an=!!drucker.gewaehlt&&drucker.gewaehlt.id===d.id; b.type="button";
    b.setAttribute("aria-pressed",String(an)); b.className="drucker-eintrag";
    const n=document.createElement("span"); n.className="drucker-n"; n.textContent=name;
    const m=document.createElement("span"); m.className="drucker-m"; m.textContent=`${mmDE(d.x)} × ${mmDE(d.y)} × ${mmDE(d.z)} mm`;
    b.append(n,m); b.addEventListener("click",()=>druckerSetzen({id:d.id})); li.appendChild(b);
    if(loeschbar){ const x=document.createElement("button"); x.type="button"; x.className="drucker-weg"; x.textContent="Löschen"; x.setAttribute("aria-label",`${d.name} löschen`);
      x.addEventListener("click",()=>{ drucker.eigene=drucker.eigene.filter(e=>e!==d); if(drucker.gewaehlt&&drucker.gewaehlt.id===d.id) drucker.gewaehlt=null; druckerSetzen(drucker.gewaehlt); });
      li.appendChild(x); }
    return li; };
  const titel=t=>{ const h=document.createElement("span"); h.className="group-label"; h.textContent=t; box.appendChild(h); };
  if(drucker.eigene.length){ titel("Meine Drucker"); const ul=document.createElement("ul"); ul.className="drucker-liste"; for(const d of drucker.eigene) ul.appendChild(zeile(d,d.name,true)); box.appendChild(ul); }
  titel("Vorlagen");
  const HERSTELLER=["Bambu Lab","Prusa","Creality","Anycubic","Elegoo"], ul=document.createElement("ul"); ul.className="drucker-liste";
  let vorher="";
  for(const d of DRUCKER_VORLAGEN){ const h=HERSTELLER.find(x=>d.name.startsWith(x+" "))||"";
    if(h!==vorher&&h){ const k=document.createElement("li"); k.className="drucker-hersteller"; k.textContent=h; ul.appendChild(k); } vorher=h;
    ul.appendChild(zeile(d,h?d.name.slice(h.length+1):d.name,false)); }
  box.appendChild(ul);
  // Eigene Maße: wirken sofort, lassen sich unter einem Namen speichern
  const h=document.createElement("span"); h.className="group-label"; h.textContent="Eigene Maße"; box.appendChild(h);
  const nums=document.createElement("div"); nums.className="nums";
  const wert={...state.bed};
  for(const [k,l] of [["x","Länge"],["y","Breite"],["z","Höhe"]]){ const lab=document.createElement("label"); lab.className="num"; lab.textContent=l;
    const w=document.createElement("span"); w.className="inp"; w.dataset.u="mm"; const i=document.createElement("input"); i.type="number"; i.min=50; i.max=1000; i.step=1; i.value=wert[k]; i.inputMode="decimal";
    i.addEventListener("input",()=>{ const x=parseFloat(i.value); if(isFinite(x)&&x>=50){ wert[k]=Math.min(1000,x); drucker.gewaehlt={id:"eigen",name:"Eigene Maße",...wert}; state.bed={...wert}; druckerSpeichern(); for(const el of document.querySelectorAll(".drucker-name")) el.textContent=druckerText(); schedule(); } });
    w.appendChild(i); lab.appendChild(w); nums.appendChild(lab); }
  box.appendChild(nums);
  const f=document.createElement("form"); f.className="field-btn";
  const n=document.createElement("input"); n.type="text"; n.placeholder="Name, z. B. Mein Drucker"; n.maxLength=40; n.className="name-feld"; n.setAttribute("aria-label","Name des Druckers");
  const s=document.createElement("button"); s.type="submit"; s.className="btn small"; s.textContent="Als meinen Drucker speichern";
  f.addEventListener("submit",e=>{ e.preventDefault(); const name=n.value.trim()||"Mein Drucker", d={id:"eigen-"+Date.now(),name,...state.bed}; drucker.eigene.push(d); druckerSetzen({id:d.id}); });
  f.append(n,s); box.appendChild(f);
}
for(const b of document.querySelectorAll(".drucker-aendern")) b.addEventListener("click",()=>{ drucker.offen=!drucker.offen; renderDrucker(); if(drucker.offen) $("druckerWahl").scrollIntoView({block:"nearest",behavior:"smooth"}); });
