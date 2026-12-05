/* ---------- Modelle online suchen (Prompt 69, F20) ----------
   Datenbank: Wikimedia Commons (rund 12.000 STL-Dateien). Ohne Anmeldung und ohne Schlüssel; die Anfrage geht direkt
   aus dem Browser an Commons (origin=*), der Vermittler ist nicht beteiligt. Commons nimmt nur freie Lizenzen an; Lizenz,
   Urheber und Seite des Modells kommen mit und landen in der Netz-Eingabe (Export schreibt sie in die Datei).
   Findet Commons nichts, öffnen Knöpfe die Suche bei MyMiniFactory, Printables und Thingiverse in einem neuen Tab.
   Dort lädt man selbst herunter (dort ist eine Anmeldung nötig oder es gibt keine offene Schnittstelle).
   Gesendet wird nur der Suchbegriff – nie ein Netz. */
const SUCHE={begriff:"",treffer:null,laeuft:false,fehler:"",weiter:null,laedt:""};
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
  if(!mehr){ SUCHE.begriff=begriff; SUCHE.treffer=null; SUCHE.weiter=null; }
  SUCHE.laeuft=true; SUCHE.fehler=""; renderAll();
  try{ const r=await commonsSuchen(begriff,mehr?SUCHE.weiter:null);
    SUCHE.treffer=(mehr&&SUCHE.treffer?SUCHE.treffer:[]).concat(r.treffer); SUCHE.weiter=r.weiter; }
  catch(err){ SUCHE.fehler=err.name==="AbortError"?"Die Datenbank hat zu lange gebraucht. Versuch es gleich noch einmal.":"Die Datenbank ist gerade nicht erreichbar. Prüf die Internetverbindung."; }
  SUCHE.laeuft=false; renderAll();
}
// Modell aus der Suche laden: Datei holen, wie eine eigene STL aufbereiten, Lizenz und Urheber übernehmen
async function sucheLaden(e,t,melde){
  SUCHE.laedt=t.titel; melde(`„${t.name}“ wird heruntergeladen …`);
  try{ const r=await fetch(t.url); if(!r.ok) throw new Error("Download fehlgeschlagen.");
    const datei=new File([await r.blob()],t.name.replace(/[\\/:*?"<>|]/g,"")+".stl");
    await netzLaden(e,datei,melde);
    e.lizenz=t.lizenz; e.urheber=t.urheber; e.quelle=t.seite; e.h="du"; }
  finally{ SUCHE.laedt=""; }
}
const groesseText=b=>b>=1e6?`${(b/1e6).toLocaleString("de-DE",{maximumFractionDigits:1})} MB`:`${Math.max(1,Math.round(b/1e3))} KB`;
// Block in der Netz-Karte: Suchfeld, Treffer als Kacheln, bei keinem Treffer die anderen Seiten
function sucheBlock(e,laden){
  const w=document.createElement("div"); w.className="suche";
  const kopf=document.createElement("span"); kopf.className="seg-label"; kopf.textContent="Oder ein Modell online suchen";
  w.append(...mitInfo(kopf,"Modell online suchen","Gesucht wird in Wikimedia Commons, ohne Anmeldung. Dort stehen nur Modelle, die man ändern darf; Lizenz und Urheber übernimmt die App. Englische Suchwörter finden meist mehr (z. B. „holder“, „box“, „hook“)."));
  const f=document.createElement("form"); f.className="suche-feld"; f.setAttribute("role","search");
  const i=document.createElement("input"); i.type="search"; i.placeholder="z. B. holder, box, hook"; i.value=SUCHE.begriff; i.setAttribute("aria-label","Suchbegriff"); i.maxLength=80; i.enterKeyHint="search";
  const b=document.createElement("button"); b.type="submit"; b.className="btn small"; b.textContent=SUCHE.laeuft?"Sucht …":"Suchen"; b.disabled=SUCHE.laeuft;
  f.append(i,b); f.addEventListener("submit",ev=>{ ev.preventDefault(); sucheStarten(i.value); }); w.appendChild(f);
  if(SUCHE.fehler){ const p=document.createElement("p"); p.className="hint"; p.setAttribute("role","alert"); p.textContent=SUCHE.fehler; w.appendChild(p); }
  const T=SUCHE.treffer;
  if(T&&T.length){
    const ul=document.createElement("ul"); ul.className="suche-treffer"; ul.setAttribute("aria-label",`Treffer für „${SUCHE.begriff}“`);
    for(const t of T){ const li=document.createElement("li");
      const k=document.createElement("button"); k.type="button"; k.className="treffer"; k.disabled=!!SUCHE.laedt;
      if(t.bild){ const im=document.createElement("img"); im.src=t.bild; im.alt=""; im.loading="lazy"; im.width=120; im.height=120; k.appendChild(im); }
      const n=document.createElement("b"); n.textContent=t.name; const m=document.createElement("small");
      m.textContent=`${LIZENZ_KURZ[t.lizenz]}${t.urheber?" · "+t.urheber:""} · ${groesseText(t.groesse)}`;
      k.append(n,m); k.setAttribute("aria-label",`${t.name} laden, ${m.textContent}`);
      if(SUCHE.laedt===t.titel) k.classList.add("laedt");
      k.addEventListener("click",()=>laden(t)); li.appendChild(k); ul.appendChild(li); }
    w.appendChild(ul);
    if(SUCHE.weiter){ const mehr=document.createElement("button"); mehr.type="button"; mehr.className="btn small"; mehr.textContent=SUCHE.laeuft?"Sucht …":"Mehr Treffer"; mehr.disabled=SUCHE.laeuft;
      mehr.addEventListener("click",()=>sucheStarten(SUCHE.begriff,true)); w.appendChild(mehr); }
  }
  if(T&&!T.length&&!SUCHE.laeuft){ const p=document.createElement("p"); p.className="hint"; p.textContent=`In Commons nichts zu „${SUCHE.begriff}“ gefunden. Versuch ein einzelnes englisches Wort (z. B. „holder“) – oder such auf einer dieser Seiten, lade dort herunter und zieh die Datei hierher:`; w.appendChild(p); }
  // Andere Seiten: immer, sobald gesucht wurde (dort gibt es mehr Modelle; Lizenz dort selbst prüfen)
  if(T&&!SUCHE.laeuft){
    if(T.length){ const p=document.createElement("p"); p.className="hint"; p.textContent="Nichts Passendes? Auf diesen Seiten gibt es mehr. Lade dort herunter und zieh die Datei hierher:"; w.appendChild(p); }
    const z=document.createElement("div"); z.className="chips suche-seiten";
    for(const [name,url] of SUCHE_SEITEN){ const a=document.createElement("a"); a.className="chip"; a.href=url(SUCHE.begriff); a.target="_blank"; a.rel="noopener noreferrer"; a.textContent=name+" ↗"; z.appendChild(a); }
    w.appendChild(z); }
  return w;
}
// Aus dem Chat: Netz-Eingabe anlegen (falls nötig), zu Anpassen wechseln und gleich suchen
function sucheAusChat(begriff){
  const k=state.kette; let e=netzEingabe(k);
  if(!e){ const g=grundVon(k); e=netzHinzufuegen(g?"gegenstand":"modell"); if(!g) e.rolle="modell"; }
  k.wahl=e.id; if(state.schritt!=="anpassen") schrittWechseln("anpassen"); sucheStarten(begriff);
  setTimeout(()=>{ const s=document.querySelector(".suche"); if(s) s.scrollIntoView({behavior:"smooth",block:"start"}); },80);
}
