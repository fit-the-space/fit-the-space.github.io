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
// Prompt 220: Das Maß bricht nicht mitten in der Zeile um
function druckerZeigen(){ for(const el of document.querySelectorAll(".drucker-name")){ const [n,...m]=druckerText().split(" · ").reverse(), s=document.createElement("span"); s.className="drucker-mass"; s.textContent=n; el.replaceChildren(m.reverse().join(" · ")+" · ",s); } }
const druckerText=()=>{ const a=aktuellerDrucker(), b=state.bed; return `${a?a.name:"Kein Drucker gewählt"} · ${mmDE(b.x)} × ${mmDE(b.y)} × ${mmDE(b.z)} mm`; };
// Beim Start: gewählten Drucker anwenden
{ const a=aktuellerDrucker(); if(a) state.bed={x:a.x,y:a.y,z:a.z}; }

function renderDrucker(){
  druckerZeigen();
  for(const b of document.querySelectorAll(".drucker-aendern")){ b.setAttribute("aria-expanded",String(drucker.offen)); b.textContent=drucker.offen?"Fertig":aktuellerDrucker()?"Ändern":"Drucker wählen"; }
  const box=$("druckerWahl"); box.hidden=!drucker.offen; if(!drucker.offen) return;
  box.innerHTML="";
  /* Prompt 129: eine schlichte Liste – je Drucker eine Zeile (Name links, Bauraum rechts), die gewählte grün mit Häkchen.
     Vorlagen nach Hersteller gruppiert; eigene Drucker mit einem kleinen „Löschen“ am Zeilenende. */
  const zeile=(d,name,loeschbar)=>{ const li=document.createElement("li"), b=document.createElement("button"), an=!!drucker.gewaehlt&&drucker.gewaehlt.id===d.id; b.type="button";
    b.setAttribute("aria-pressed",String(an)); b.className="drucker-eintrag";
    const n=document.createElement("span"); n.className="drucker-n"; n.textContent=name;
    const m=document.createElement("span"); m.className="drucker-m"; m.textContent=`${mmDE(d.x)} × ${mmDE(d.y)} × ${mmDE(d.z)} mm`;
    b.append(n,m); b.addEventListener("click",()=>{ druckerSetzen({id:d.id}); druckerZu(); }); li.appendChild(b);
    if(loeschbar){ const x=document.createElement("button"); x.type="button"; x.className="drucker-weg"; x.textContent="Löschen"; x.setAttribute("aria-label",`${d.name} löschen`);
      x.addEventListener("click",()=>{ drucker.eigene=drucker.eigene.filter(e=>e!==d); if(drucker.gewaehlt&&drucker.gewaehlt.id===d.id) drucker.gewaehlt=null; druckerSetzen(drucker.gewaehlt); });
      li.appendChild(x); }
    return li; };
  const titel=(t,zu=box)=>{ const h=document.createElement("span"); h.className="group-label"; ueberschrift(h,3); h.textContent=t; zu.appendChild(h); };
  /* Prompt 134: Eigene Maße stehen gleich oben unter der Druckerzeile (eingeklappt), damit „Fertig“ und „Speichern“
     zusammen zu sehen sind. Vorlagen je Hersteller in einem eigenen Kasten. */
  const HERSTELLER=["Bambu Lab","Prusa","Creality","Anycubic","Elegoo"], hersteller=d=>HERSTELLER.find(x=>d.name.startsWith(x+" "))||"";
  const eigenBox=document.createElement("details"); eigenBox.className="drucker-eigen"; eigenBox.open=!!drucker.eigenOffen||(drucker.gewaehlt&&drucker.gewaehlt.id==="eigen");
  eigenBox.addEventListener("toggle",()=>{ drucker.eigenOffen=eigenBox.open; });
  const sum=document.createElement("summary"); sum.textContent="Eigene Maße eingeben"; eigenBox.appendChild(sum);
  box.appendChild(eigenBox);
  if(drucker.eigene.length){ const k=document.createElement("div"); k.className="drucker-gruppe drucker-meine"; titel("Meine Drucker",k); const ul=document.createElement("ul"); ul.className="drucker-liste"; for(const d of drucker.eigene) ul.appendChild(zeile(d,d.name,true)); k.appendChild(ul); box.appendChild(k); }
  // Je Hersteller ein Kasten mit Kopfzeile, die Kästen nebeneinander, soweit Platz ist
  const raster=document.createElement("div"); raster.className="drucker-raster";
  let ul=null, vorher=null;
  for(const d of DRUCKER_VORLAGEN){ const h=hersteller(d);
    if(h!==vorher){ const k=document.createElement("div"); k.className="drucker-gruppe"; const kopf=document.createElement("span"); kopf.className="drucker-hersteller"; kopf.textContent=h||"Weitere"; ul=document.createElement("ul"); ul.className="drucker-liste"; k.append(kopf,ul); raster.appendChild(k); vorher=h; }
    ul.appendChild(zeile(d,h?d.name.slice(h.length+1):d.name,false)); }
  box.appendChild(raster);
  // Eigene Maße: wirken sofort, lassen sich unter einem Namen speichern
  const nums=document.createElement("div"); nums.className="nums";
  const wert={...state.bed};
  for(const [k,l] of [["x","Länge"],["y","Breite"],["z","Höhe"]]){ const lab=document.createElement("label"); lab.className="num"; lab.textContent=l;
    const w=document.createElement("span"); w.className="inp"; w.dataset.u="mm"; const i=document.createElement("input"); i.type="number"; i.min=50; i.max=1000; i.step=1; i.value=wert[k]; i.inputMode="decimal"; i.id="drucker-eigen-"+k;
    const setze=x=>{ wert[k]=x; drucker.gewaehlt={id:"eigen",name:"Eigene Maße",...wert}; state.bed={...wert}; druckerSpeichern(); druckerZeigen(); schedule(); };
    i.addEventListener("input",()=>{ const x=parseFloat(i.value); if(isFinite(x)&&x>=50) setze(Math.min(1000,x)); });
    zahlFeld(i,{alt:()=>wert[k],min:50,max:1000,uebernehmen:x=>{ if(x!==wert[k]) setze(x); }});   /* Prompt 157 */
    w.appendChild(i); lab.appendChild(w); nums.appendChild(lab); }
  eigenBox.appendChild(nums);
  const f=document.createElement("form"); f.className="field-btn";
  const n=document.createElement("input"); n.type="text"; n.placeholder="Name, z. B. Mein Drucker"; n.maxLength=40; n.className="name-feld"; n.setAttribute("aria-label","Name des Druckers");
  const s=document.createElement("button"); s.type="submit"; s.className="btn small"; s.textContent="Als meinen Drucker speichern";
  f.addEventListener("submit",e=>{ e.preventDefault(); const name=n.value.trim()||"Mein Drucker", d={id:"eigen-"+Date.now(),name,...state.bed}; drucker.eigene.push(d); druckerSetzen({id:d.id}); });
  f.append(n,s); eigenBox.appendChild(f);
}
/* Prompt 186: Die Liste ist lang und schob die Warnung „Größer als das Druckbett“ aus dem Bild. Sie geht deshalb auch zu, wenn
   ein Drucker gewählt ist, ein anderer Grundkörper kommt oder der Schritt wechselt (aus grundWaehlen und schrittWechseln).
   Danach steht die Prüfung mit dem neuen Bauraum wieder im Blick. */
function druckerZu(){ if(!drucker.offen) return; drucker.offen=false; renderDrucker(); }
for(const b of document.querySelectorAll(".drucker-aendern")) b.addEventListener("click",()=>{ drucker.offen=!drucker.offen; renderDrucker(); if(drucker.offen) $("druckerWahl").scrollIntoView({block:"nearest",behavior:"smooth"}); });
