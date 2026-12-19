/* ---------- Modelle online suchen (Prompt 69, F20) ----------
   Datenbank: Wikimedia Commons (rund 12.000 STL-Dateien). Ohne Anmeldung und ohne Schlüssel; die Anfrage geht direkt
   aus dem Browser an Commons (origin=*), der Vermittler ist nicht beteiligt. Commons nimmt nur freie Lizenzen an; Lizenz,
   Urheber und Seite des Modells kommen mit und landen in der Netz-Eingabe (Export schreibt sie in die Datei).
   Findet Commons nichts, öffnen Knöpfe die Suche bei MyMiniFactory, Printables und Thingiverse in einem neuen Tab.
   Dort lädt man selbst herunter (dort ist eine Anmeldung nötig oder es gibt keine offene Schnittstelle).
   Gesendet wird nur der Suchbegriff – nie ein Netz.
   Prompt 73: zweite Quelle MyMiniFactory über den Vermittler (Weg /suche, Schlüssel nur dort). Nur kostenlose Modelle,
   die verändert werden dürfen. Die Kacheln öffnen die Modellseite (Herunterladen dort nur mit Konto, laut API-Richtlinien),
   darunter ein Link zum Profil des Urhebers. Ist /suche nicht eingerichtet, fehlt der Abschnitt einfach.
   Prompt 80: Websuche über den Vermittler (Weg /websuche, Tavily) auf MakerWorld, Printables, Thingiverse, Cults und
   Thangs. Nur auf Knopfdruck, weil das kostenlose Kontingent knapp ist (1000 Suchen im Monat). Die Kacheln öffnen die
   Modellseite; die Lizenz kennt die Suchmaschine nicht, deshalb steht „Lizenz dort prüfen“ dabei. */
const SUCHE={begriff:"",treffer:null,laeuft:false,fehler:"",weiter:null,laedt:"",mmf:null,web:null};
const MMF_SEITE=24;
const COMMONS_API="https://commons.wikimedia.org/w/api.php";
const SUCHE_SEITEN=[
  ["MyMiniFactory",b=>"https://www.myminifactory.com/search/?query="+encodeURIComponent(b)],
  ["Printables",b=>"https://www.printables.com/search/models?q="+encodeURIComponent(b)],
  ["Thingiverse",b=>"https://www.thingiverse.com/search?type=things&q="+encodeURIComponent(b)]];
// Lizenz von Commons → Schlüssel der App (LIZENZEN in netze.js). Gemeinfrei zählt wie CC0. Andere (z. B. GFDL) fallen weg.
function commonsLizenz(m){
  const l=((m.License&&m.License.value)||"").toLowerCase(), k=((m.LicenseShortName&&m.LicenseShortName.value)||"").toLowerCase();
  if(l==="cc0"||/^cc0|^pd|public domain|gemeinfrei/.test(l+" "+k)) return "cc0";
  if(/^cc-by-sa/.test(l)) return "cc-by-sa";
  if(/^cc-by(-\d|$)/.test(l)) return "cc-by";
  return null;
}
// Urheber steht bei Commons als HTML (oft mit Links): nur den Text, erste Zeile, kurz
function commonsUrheber(m){
  const h=(m.Artist&&m.Artist.value)||""; if(!h) return "";
  const t=new DOMParser().parseFromString(h,"text/html").body.textContent||"";
  const z=t.split("\n").map(s=>s.trim()).filter(Boolean)[0]||"";
  // Web-Adressen und leere Klammern weg („Jeff Chen (https://…)“ → „Jeff Chen“)
  return z.replace(/https?:\/\/[^\s)]+/g,"").replace(/\(\s*\)/g,"").replace(/\s{2,}/g," ").replace(/[\s,;:–-]+$/,"").trim().slice(0,60);
}
const sucheName=t=>t.replace(/^File:/,"").replace(/\.stl$/i,"").replace(/_/g," ");
async function commonsSuchen(begriff,weiter){
  const p=new URLSearchParams({action:"query",format:"json",formatversion:"2",origin:"*",generator:"search",gsrnamespace:"6",gsrlimit:"30",
    gsrsearch:"filemime:application/sla "+begriff,prop:"imageinfo",iiprop:"url|size|extmetadata",iiurlwidth:"240",iiextmetadatafilter:"LicenseShortName|License|Artist"});
  if(weiter) p.set("gsroffset",String(weiter));
  const ctl=new AbortController(), t=setTimeout(()=>ctl.abort(),12000);
  let r; try{ r=await fetch(COMMONS_API+"?"+p,{signal:ctl.signal}); } finally{ clearTimeout(t); }
  if(!r.ok) throw new Error("Die Datenbank antwortet gerade nicht.");
  const j=await r.json(), seiten=(j.query&&j.query.pages)||[];
  const treffer=seiten.sort((a,b)=>a.index-b.index).map(s=>{ const i=s.imageinfo&&s.imageinfo[0]; if(!i) return null;
    const lizenz=commonsLizenz(i.extmetadata||{}); if(!lizenz) return null;
    return {titel:s.title, name:sucheName(s.title), url:i.url, bild:i.thumburl||"", seite:i.descriptionurl, groesse:i.size, lizenz, urheber:commonsUrheber(i.extmetadata||{})}; }).filter(Boolean);
  return {treffer, weiter:j.continue&&j.continue.gsroffset||null};
}
async function sucheStarten(begriff,mehr=false){
  begriff=(begriff||"").trim().slice(0,80); if(!begriff) return;
  if(!mehr){ const aus=SUCHE.web&&SUCHE.web.aus; SUCHE.begriff=begriff; SUCHE.treffer=null; SUCHE.weiter=null; SUCHE.mmf=null; SUCHE.web=aus?{aus:true}:null; mmfSuchen(begriff,1); }
  SUCHE.laeuft=true; SUCHE.fehler=""; renderAll();
  try{ const r=await commonsSuchen(begriff,mehr?SUCHE.weiter:null);
    SUCHE.treffer=(mehr&&SUCHE.treffer?SUCHE.treffer:[]).concat(r.treffer); SUCHE.weiter=r.weiter; }
  catch(err){ SUCHE.fehler=err.name==="AbortError"?"Die Datenbank hat zu lange gebraucht. Versuch es gleich noch einmal.":"Die Datenbank ist gerade nicht erreichbar. Prüf die Internetverbindung."; }
  SUCHE.laeuft=false; renderAll();
}
/* MyMiniFactory über den Vermittler. SUCHE.mmf = {laeuft, treffer, gesamt, seite, fehler, aus}; aus = nicht eingerichtet */
async function mmfSuchen(begriff,seite){
  if(!KONFIG.vermittlerUrl) return;
  const alt=SUCHE.mmf&&seite>1?SUCHE.mmf.treffer:[];
  SUCHE.mmf={laeuft:true,treffer:alt,gesamt:SUCHE.mmf?SUCHE.mmf.gesamt:0,seite,fehler:""}; if(seite>1) renderAll();
  const ctl=new AbortController(), uhr=setTimeout(()=>ctl.abort(),12000); let m=SUCHE.mmf;
  try{ const r=await fetch(KONFIG.vermittlerUrl.replace(/\/$/,"")+"/suche",{method:"POST",headers:{"Content-Type":"application/json"},
      body:JSON.stringify({q:begriff,seite}),signal:ctl.signal,cache:"no-store",credentials:"omit"});
    const d=await r.json().catch(()=>null);
    if(SUCHE.begriff!==begriff) return;   // inzwischen neu gesucht
    if(r.ok&&d&&d.ok){ m.treffer=alt.concat((d.treffer||[]).filter(t=>!alt.some(a=>a.id===t.id))); m.gesamt=d.gesamt||0; }
    else if(d&&["nicht_eingerichtet","schluessel","gesperrt"].includes(d.fehler)) m.aus=true;   // Einrichtung fehlt oder Schlüssel ungültig: Abschnitt ausblenden
    else m.fehler=d&&d.fehler==="limit"?String(d.text||"Zu viele Suchen. Bitte kurz warten."):"MyMiniFactory ist gerade nicht erreichbar.";
  }catch(err){ if(SUCHE.begriff===begriff) m.fehler="MyMiniFactory ist gerade nicht erreichbar."; }
  finally{ clearTimeout(uhr); }
  if(SUCHE.begriff===begriff){ m.laeuft=false; renderAll(); }
}
/* Websuche über den Vermittler (Prompt 80). SUCHE.web = {laeuft, treffer, fehler, aus}; aus = nicht eingerichtet oder
   Schlüssel abgelehnt (dann fehlt der Knopf für den Rest der Sitzung) */
async function webSuchen(begriff){
  if(!KONFIG.vermittlerUrl||!begriff) return;
  const m=SUCHE.web={laeuft:true,treffer:[],fehler:""}; renderAll();
  const ctl=new AbortController(), uhr=setTimeout(()=>ctl.abort(),12000);
  try{ const r=await fetch(KONFIG.vermittlerUrl.replace(/\/$/,"")+"/websuche",{method:"POST",headers:{"Content-Type":"application/json"},
      body:JSON.stringify({q:begriff}),signal:ctl.signal,cache:"no-store",credentials:"omit"});
    const d=await r.json().catch(()=>null);
    if(SUCHE.begriff!==begriff||SUCHE.web!==m) return;
    if(r.ok&&d&&d.ok) m.treffer=Array.isArray(d.treffer)?d.treffer:[];
    else if(d&&["nicht_eingerichtet","schluessel"].includes(d.fehler)) m.aus=true;
    else m.fehler=d&&["limit","kontingent"].includes(d.fehler)?String(d.text||"Gerade keine Websuche möglich."):"Die Websuche ist gerade nicht erreichbar.";
  }catch(err){ if(SUCHE.web===m) m.fehler="Die Websuche ist gerade nicht erreichbar."; }
  finally{ clearTimeout(uhr); }
  if(SUCHE.web===m){ m.laeuft=false; m.fertig=true; renderAll(); }
}
// Lizenz einer MyMiniFactory-Kachel in Worten (alle hier sind veränderbar und kostenlos)
const mmfLizenz=t=>["veränderbar",t.nennung?"Namensnennung":"",t.gewerblich?"":"nicht verkaufen"].filter(Boolean).join(" · ");
// Modell aus der Suche laden: Datei holen, wie eine eigene STL aufbereiten, Lizenz und Urheber übernehmen
/* Prompt 95: Sofort nach dem Klick zeigt die Kachel selbst, dass geladen wird – beim Herunterladen mit Prozent,
   danach (Ausdünnen, Ausrichten) mit laufendem Balken. Vorher stand der Hinweis nur unter allen Treffern, außer Sicht. */
function ladenZeigen(text,anteil){ SUCHE.laedtText=text; SUCHE.laedtAnteil=anteil;
  const el=document.querySelector(".treffer.laedt .treffer-laden"); if(!el) return;
  el.querySelector("span").textContent=text; el.classList.toggle("unbestimmt",anteil==null); if(anteil!=null) el.style.setProperty("--anteil",String(anteil)); }
async function sucheLaden(e,t,melde){
  SUCHE.laedt=t.titel; SUCHE.laedtText="Wird heruntergeladen …"; SUCHE.laedtAnteil=0; renderAll(); melde(`„${t.name}“ wird heruntergeladen …`);
  try{ let blob;
    // Prompt 130: Teil aus der eigenen Datenbank – holt die Datei mit der Anmeldung (t.holen), sonst wie bisher per Adresse
    if(t.holen){ ladenZeigen("Wird geladen …",null); blob=await t.holen(); }
    else{ const r=await fetch(t.url); if(!r.ok) throw new Error("Download fehlgeschlagen.");
    const gesamt=parseInt(r.headers.get("Content-Length")||"0",10)||t.groesse||0;
    if(r.body&&gesamt){ const leser=r.body.getReader(), teile=[]; let n=0, zuletzt=0;
      for(;;){ const {done,value}=await leser.read(); if(done) break; teile.push(value); n+=value.length;
        const jetzt=performance.now(); if(jetzt-zuletzt>120){ zuletzt=jetzt; const a=Math.min(0.99,n/gesamt); ladenZeigen(`Herunterladen … ${Math.round(a*100)} % von ${groesseText(gesamt)}`,a); } }
      blob=new Blob(teile); }
    else blob=await r.blob(); }
    const datei=new File([blob],t.name.replace(/[\\/:*?"<>|]/g,"")+".stl");
    await netzLaden(e,datei,m=>{ ladenZeigen(m,null); melde(m); });
    e.lizenz=t.lizenz; e.urheber=t.urheber; e.quelle=t.seite; e.h="du"; }
  finally{ SUCHE.laedt=""; SUCHE.laedtText=""; }
}
const groesseText=b=>b>=1e6?`${(b/1e6).toLocaleString("de-DE",{maximumFractionDigits:1})} MB`:`${Math.max(1,Math.round(b/1e3))} KB`;
// Block in der Netz-Karte: Suchfeld, Treffer als Kacheln, bei keinem Treffer die anderen Seiten
function sucheBlock(e,laden){
  const w=document.createElement("div"); w.className="suche";
  const kopf=document.createElement("span"); kopf.className="seg-label"; kopf.textContent="Oder in der Datenbank und online suchen";
  w.append(...mitInfo(kopf,"In der Datenbank und online suchen","Fit the Space – Datenbank: geprüfte Teile, die zur App passen; ein Klick lädt das Teil. Hier helfen deutsche Suchwörter (z. B. „Box“, „Haken“, „Profil“). Wikimedia Commons: ein Klick lädt das Modell direkt, mit Lizenz und Urheber. MyMiniFactory (nur Modelle, die man verändern darf; Lizenz steht beim Darüberfahren): ein Klick öffnet die Modellseite, dort mit kostenlosem Konto herunterladen und die Datei hierher ziehen. „Auch im Web suchen“ findet Modellseiten auf MakerWorld, Printables, Thingiverse, Cults und Thangs; deren Lizenz kennt die App nicht – auf der Seite prüfen, ob man das Modell verändern darf. Englische Suchwörter finden meist mehr (z. B. „holder“, „box“, „hook“)."));
  const f=document.createElement("form"); f.className="suche-feld"; f.setAttribute("role","search");
  const i=document.createElement("input"); i.type="search"; i.placeholder="z. B. Haken, hook"; i.value=SUCHE.begriff; i.setAttribute("aria-label","Suchbegriff"); i.maxLength=80; i.enterKeyHint="search";
  const b=document.createElement("button"); b.type="submit"; b.className="btn small"; b.textContent=SUCHE.laeuft?"Sucht …":"Suchen"; b.disabled=SUCHE.laeuft;
  f.append(i,b); f.addEventListener("submit",ev=>{ ev.preventDefault(); sucheStarten(i.value); }); w.appendChild(f);
  if(SUCHE.fehler){ const p=document.createElement("p"); p.className="hint"; p.setAttribute("role","alert"); p.textContent=SUCHE.fehler; w.appendChild(p); }
  const T=SUCHE.treffer, M=SUCHE.mmf, mmfDa=M&&!M.aus;
  /* Prompt 132: Überschrift je Quelle deutlicher – eigene Zeile mit Trennlinie, rechts die Zahl der Treffer */
  const titel=(t,info,anzahl)=>{ const h=document.createElement("p"); h.className="suche-quelle"; const s=document.createElement("b"); s.textContent=t; h.appendChild(s);
    const zusatz=[anzahl?`${anzahl} Treffer`:"",info||""].filter(Boolean).join(" · ");
    if(zusatz){ const i2=document.createElement("span"); i2.textContent=zusatz; h.appendChild(i2); } w.appendChild(h); };
  // Ohne Bild: gestrichelte Fläche „Kein Bild“ (Prompt 250, vorher der Name der Plattform in 8 px), damit alle Kacheln gleich aufgebaut sind (Prompt 82)
  const platz=a=>{ const d=document.createElement("span"); d.className="treffer-platz"; d.setAttribute("aria-hidden","true"); d.textContent="Kein Bild"; a.appendChild(d); };
  if(SUCHE.begriff&&dbBereit()) sucheDatenbank(w,titel,laden);
  if(T) titel("Wikimedia Commons","",T.length+(SUCHE.weiter?"+":""));
  if(T&&T.length){
    const ul=document.createElement("ul"); ul.className="suche-treffer"; ul.setAttribute("aria-label",`Treffer für „${SUCHE.begriff}“`);
    for(const t of T){ const li=document.createElement("li");
      const k=document.createElement("button"); k.type="button"; k.className="treffer"; k.disabled=!!SUCHE.laedt;
      if(t.bild){ const im=document.createElement("img"); im.src=t.bild; im.alt=""; im.loading="lazy"; im.width=120; im.height=120; k.appendChild(im); } else platz(k);
      const n=document.createElement("b"); n.textContent=t.name; const m=document.createElement("small");
      m.textContent=`${LIZENZ_KURZ[t.lizenz]}${t.urheber?" · "+t.urheber:""} · ${groesseText(t.groesse)}${t.groesse>40e6?" – groß, lädt länger":""}`;
      k.append(n,m); k.setAttribute("aria-label",`${t.name} laden, ${m.textContent}`);
      if(SUCHE.laedt===t.titel){ k.classList.add("laedt"); k.setAttribute("aria-busy","true");
        const z=document.createElement("span"), s=document.createElement("span"), bal=document.createElement("i"); z.className="treffer-laden"; z.setAttribute("aria-hidden","true");
        s.textContent=SUCHE.laedtText||"Wird geladen …"; z.append(s,bal); z.classList.toggle("unbestimmt",SUCHE.laedtAnteil==null); z.style.setProperty("--anteil",String(SUCHE.laedtAnteil||0)); k.appendChild(z); }
      k.addEventListener("click",()=>laden(t)); li.appendChild(k); ul.appendChild(li); }
    w.appendChild(ul);
    if(SUCHE.weiter){ const mehr=document.createElement("button"); mehr.type="button"; mehr.className="btn small"; mehr.textContent=SUCHE.laeuft?"Sucht …":"Mehr Treffer"; mehr.disabled=SUCHE.laeuft;
      mehr.addEventListener("click",()=>sucheStarten(SUCHE.begriff,true)); w.appendChild(mehr); }
  }
  if(T&&!T.length&&!SUCHE.laeuft&&mmfDa){ const p=document.createElement("p"); p.className="hint"; p.textContent=`In Commons nichts zu „${SUCHE.begriff}“.`; w.appendChild(p); }
  if(T&&!T.length&&!SUCHE.laeuft&&!mmfDa){ const p=document.createElement("p"); p.className="hint"; p.textContent=`In Commons nichts zu „${SUCHE.begriff}“. Englische Wörter finden mehr (z. B. „holder“).`; w.appendChild(p); }
  // MyMiniFactory (Prompt 73): Kachel öffnet die Modellseite, darunter der Urheber mit Link zum Profil
  if(mmfDa){
    titel("MyMiniFactory","",M.treffer.length?(M.gesamt>M.treffer.length?M.gesamt:M.treffer.length):0);
    if(M.fehler){ const p=document.createElement("p"); p.className="hint"; p.setAttribute("role","alert"); p.textContent=M.fehler; w.appendChild(p); }
    if(M.treffer.length){ const ul=document.createElement("ul"); ul.className="suche-treffer"; ul.setAttribute("aria-label",`Treffer bei MyMiniFactory für „${SUCHE.begriff}“`);
      for(const t of M.treffer){ const li=document.createElement("li"); li.className="treffer-mmf";
        const a=document.createElement("a"); a.className="treffer"; a.href=t.url; a.target="_blank"; a.rel="noopener noreferrer";
        if(t.bild){ const im=document.createElement("img"); im.src=t.bild; im.alt=""; im.loading="lazy"; im.width=120; im.height=120; im.referrerPolicy="no-referrer"; a.appendChild(im); }
        else platz(a);
        // Kachel knapp: Name und Maße; die Lizenz steht im Tooltip und für Screenreader (Prompt 82)
        const n=document.createElement("b"); n.textContent=t.name+" ↗\uFE0E"; a.appendChild(n);
        if(t.masse){ const s=document.createElement("small"); s.textContent=t.masse; a.appendChild(s); }
        a.title=t.name+" – "+mmfLizenz(t); a.setAttribute("aria-label",`${t.name} bei MyMiniFactory öffnen, ${mmfLizenz(t)}${t.masse?", "+t.masse:""}`); li.appendChild(a);
        if(t.urheber){ const u=document.createElement(t.urheberUrl?"a":"span"); u.className="treffer-urheber"; u.textContent="von "+t.urheber;
          if(t.urheberUrl){ u.href=t.urheberUrl; u.target="_blank"; u.rel="noopener noreferrer"; } li.appendChild(u); }
        ul.appendChild(li); }
      w.appendChild(ul); }
    else if(!M.laeuft&&!M.fehler){ const p=document.createElement("p"); p.className="hint"; p.textContent=`Bei MyMiniFactory nichts zu „${SUCHE.begriff}“.`; w.appendChild(p); }
    if(M.laeuft&&!M.treffer.length){ const p=document.createElement("p"); p.className="hint"; p.textContent="Sucht bei MyMiniFactory …"; w.appendChild(p); }
    if(M.treffer.length&&M.seite*MMF_SEITE<M.gesamt){ const mehr=document.createElement("button"); mehr.type="button"; mehr.className="btn small"; mehr.textContent=M.laeuft?"Sucht …":"Mehr von MyMiniFactory"; mehr.disabled=M.laeuft;
      mehr.addEventListener("click",()=>mmfSuchen(SUCHE.begriff,M.seite+1)); w.appendChild(mehr); }
  }
  // Websuche (Prompt 80): erst ein Knopf, nach dem Klick die Treffer als Kacheln, die die Modellseite öffnen
  const W=SUCHE.web;
  if(T&&!SUCHE.laeuft&&KONFIG.vermittlerUrl&&!(W&&W.aus)){
    if(!W){ const k=document.createElement("button"); k.type="button"; k.className="btn small suche-web-knopf"; k.textContent="Auch im Web suchen";
      k.setAttribute("aria-label","Im Web suchen: MakerWorld, Printables, Thingiverse, Cults und Thangs");
      k.addEventListener("click",()=>webSuchen(SUCHE.begriff)); w.appendChild(k); }
    else{
      titel("Im Web","Lizenz dort prüfen",W.treffer.length);
      if(W.laeuft){ const p=document.createElement("p"); p.className="hint"; p.textContent="Sucht im Web …"; w.appendChild(p); }
      if(W.fehler){ const p=document.createElement("p"); p.className="hint"; p.setAttribute("role","alert"); p.textContent=W.fehler; w.appendChild(p); }
      if(W.treffer.length){ const ul=document.createElement("ul"); ul.className="suche-treffer"; ul.setAttribute("aria-label",`Treffer im Web für „${SUCHE.begriff}“`);
        for(const t of W.treffer){ const li=document.createElement("li"); li.className="treffer-mmf";
          const a=document.createElement("a"); a.className="treffer"; a.href=t.url; a.target="_blank"; a.rel="noopener noreferrer";
          if(t.bild){ const im=document.createElement("img"); im.src=t.bild; im.alt=""; im.loading="lazy"; im.width=120; im.height=120; im.referrerPolicy="no-referrer";
            im.addEventListener("error",()=>{ im.remove(); platz(a); a.prepend(a.lastChild); }); a.appendChild(im); }
          else platz(a);
          const n=document.createElement("b"); n.textContent=t.name+" ↗\uFE0E"; const s=document.createElement("small"); s.textContent=t.plattform;
          a.append(n,s); a.title=t.name+(t.urheber?" – von "+t.urheber:""); a.setAttribute("aria-label",`${t.name} bei ${t.plattform} öffnen${t.urheber?", von "+t.urheber:""}. Lizenz auf der Seite prüfen.`); li.appendChild(a); ul.appendChild(li); }
        w.appendChild(ul); }
      else if(W.fertig&&!W.fehler){ const p=document.createElement("p"); p.className="hint"; p.textContent=`Im Web keine Modellseiten zu „${SUCHE.begriff}“ gefunden.`; w.appendChild(p); }
    }
  }
  // Andere Seiten: immer, sobald gesucht wurde (dort gibt es mehr Modelle; Lizenz dort selbst prüfen)
  if(T&&!SUCHE.laeuft){
    if(T.length||mmfDa){ const p=document.createElement("p"); p.className="hint"; p.textContent="Selbst suchen auf:"; w.appendChild(p); }
    const z=document.createElement("div"); z.className="chips suche-seiten";
    for(const [name,url] of SUCHE_SEITEN){ const a=document.createElement("a"); a.className="chip"; a.href=url(SUCHE.begriff); a.target="_blank"; a.rel="noopener noreferrer"; a.textContent=name+" ↗\uFE0E"; z.appendChild(a); }
    w.appendChild(z); }
  return w;
}
/* Prompt 130: Teile aus der eigenen Datenbank stehen in der Suche ganz oben – sie passen am besten zur App.
   Gesucht wird nur im Browser in der schon geladenen Liste (Name, Kategorie, Beschreibung); jedes Wort muss vorkommen.
   Prompt 238: geht ohne Anmeldung. Nur wenn die Datenbank das nicht freigibt, steht dort ein Hinweis mit „Anmelden“. */
const DB_SUCHE={laedt:false};
function sucheDatenbankLaden(){
  if(KONTO.teile||DB_SUCHE.laedt||DB_SUCHE.fehler===SUCHE.begriff) return; DB_SUCHE.laedt=true; DB_SUCHE.fehler="";
  // Fehlschlag merken (je Suchbegriff), sonst würde jedes Neuzeichnen wieder laden
  (DB.sitzung?dbLesen("teile","select=*&order=kategorie,name").then(t=>{ KONTO.teile=t; }):teileOffenLaden()).catch(()=>{ DB_SUCHE.fehler=SUCHE.begriff; }).finally(()=>{ DB_SUCHE.laedt=false; renderAll(); });
}
function sucheDatenbank(w,titel,laden){
  // Nach Anmeldung oder Abmeldung im Konto-Fenster die Suche neu zeichnen (einmal anmelden, beim ersten Zeichnen)
  if(!DB_SUCHE.horcht){ DB_SUCHE.horcht=true; $("konto").addEventListener("close",()=>{ if(SUCHE.begriff) renderAll(); }); }
  const p=t=>{ const x=document.createElement("p"); x.className="hint"; x.textContent=t; w.appendChild(x); return x; };
  if(!DB.sitzung&&KONTO.offen===false){ titel("Fit the Space – Datenbank");
    // Prompt 132: Anmelden als richtiger Knopf in einem eigenen Kasten, damit man es sieht
    const k=document.createElement("div"); k.className="suche-anmelden";
    const x=document.createElement("p"); x.textContent="Geprüfte Teile, die zur App passen – mit kostenlosem Konto.";
    const a=document.createElement("button"); a.type="button"; a.className="btn small"; a.textContent="Anmelden"; a.addEventListener("click",()=>kontoOeffnen("teile",true));
    k.append(x,a); w.appendChild(k); return; }
  if(!KONTO.teile){ titel("Fit the Space – Datenbank"); sucheDatenbankLaden(); p(DB_SUCHE.fehler===SUCHE.begriff?"Die Datenbank ist gerade nicht erreichbar.":"Sucht in der Datenbank …"); return; }
  const woerter=SUCHE.begriff.toLowerCase().split(/\s+/).filter(Boolean);
  const T=KONTO.teile.filter(t=>{ const s=[t.name,t.kategorie,t.beschreibung].join(" ").toLowerCase(); return woerter.every(x=>s.includes(x)); });
  titel("Fit the Space – Datenbank","",T.length);
  if(!T.length){ p(`In der Datenbank nichts zu „${SUCHE.begriff}“.`); return; }
  const ul=document.createElement("ul"); ul.className="suche-treffer"; ul.setAttribute("aria-label",`Treffer in der Datenbank für „${SUCHE.begriff}“`);
  for(const t of T){ const li=document.createElement("li"), k=document.createElement("button"), id="db:"+t.datei; k.type="button"; k.className="treffer treffer-db"; k.disabled=!!SUCHE.laedt;
    k.appendChild(vorschauFeld(t));
    const n=document.createElement("b"); n.textContent=t.name; const m=document.createElement("small"); m.textContent=[t.kategorie,kontoMasse(t.masse)].filter(Boolean).join(" · ");
    k.append(n,m); k.title=t.beschreibung||t.name; k.setAttribute("aria-label",`${t.name} laden, ${m.textContent}`);
    if(SUCHE.laedt===id){ k.classList.add("laedt"); k.setAttribute("aria-busy","true"); const z=document.createElement("span"), s=document.createElement("span"), bal=document.createElement("i"); z.className="treffer-laden unbestimmt"; z.setAttribute("aria-hidden","true"); s.textContent=SUCHE.laedtText||"Wird geladen …"; z.append(s,bal); k.appendChild(z); }
    k.addEventListener("click",()=>laden({titel:id,name:t.name,groesse:t.groesse,lizenz:t.lizenz,urheber:t.urheber,seite:"",holen:()=>dbDateiLaden("teile",t.datei)}));
    li.appendChild(k); ul.appendChild(li); }
  w.appendChild(ul);
}
// Aus dem Chat: Netz-Eingabe anlegen (falls nötig), zu Anpassen wechseln und gleich suchen
function sucheAusChat(begriff){
  const k=state.kette; let e=netzEingabe(k);
  if(!e){ const g=grundVon(k); e=netzHinzufuegen(g?"gegenstand":"modell"); if(!g) e.rolle="modell"; }
  k.wahl=e.id; if(state.schritt!=="anpassen") schrittWechseln("anpassen"); sucheStarten(begriff);
  setTimeout(()=>{ const s=document.querySelector(".suche"); if(s) s.scrollIntoView({behavior:"smooth",block:"start"}); },80);
}
