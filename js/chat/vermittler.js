/* ---------- Anfrage an den Vermittler ----------
   An den Vermittler gehen nur: der Wunschtext, die letzten 6 Chat-Texte und Eckdaten – Eingabe-Arten und Rollen, gerundete
   Außenmaße geladener Netze, die Kette (IDs und Werte als Zahlen oder feste Auswahlwerte) und der Bauraum.
   Keine Netze, keine Dateinamen, kein Druckername, kein Beschriftungstext. */
const CHAT_TEXT_WERTE=["lid","mount","shape","norm","achse","mit","groesse","relief","aForm","bForm","aArt","bArt","form","richtung"];

function eckdatenSammeln(ort){
  const k=state.kette, v=state.v[state.type]||{}, rund=x=>Math.round(x);
  const eingaben=k.eingaben.map(e=>{ const o={art:e.art};
    if(e.art==="netz"){ o.rolle=e.rolle; const d=NETZE.get(e.id); if(d) o.masse=d.dims.map(rund); if(e.anzahl>1) o.anzahl=e.anzahl; }
    return o; });
  const glieder=k.glieder.map(x=>{ const werte={}, P=gliedParams(x);
    const keys=P?Object.keys(P):eigeneFelder(KAT_B[x.b]);
    const quelle=P?opWerte(x):v;
    for(const key of keys){ const w=quelle[key];
      if(typeof w==="number"&&isFinite(w)) werte[key]=Math.round(w*10)/10;
      else if(typeof w==="boolean") werte[key]=w;
      else if(typeof w==="string"&&CHAT_TEXT_WERTE.includes(key)) werte[key]=w; }
    return {id:x.op==="boxen"?"unterteilen":x.op||x.b, werte}; });   // Prompt 262: Das Sprachmodell kennt „Mehrere Boxen“ als Unterteilen
  // modus: Im Schritt Wunsch ist der Text ein neuer Wunsch (die Kette ist nur Hintergrund), im Schritt Anpassen eine Änderung
  // Bei einem neuen Wunsch geht die bisherige Kette nicht mit – sonst übernimmt das Sprachmodell sie oft unverändert
  // (Abnahme Beispiel 4); geladene Netze (eingaben) und die letzten Chat-Texte bleiben als Hintergrund.
  const neu=ort!=="anpassen";
  return {modus:neu?"wunsch":"aenderung", lage:neu?null:lageVon(k)||null, eingaben:eingaben.filter(e=>!neu||e.art==="netz"), glieder:neu?[]:glieder, bauraum:[state.bed.x,state.bed.y,state.bed.z].map(rund)};
}

/* → {ok:true, d} oder {ok:false, art:"ausfall"|"limit"|"zu_lang"|"leer", text} */
async function vermittlerFragen(wunsch,verlauf,ort){
  if(!KONFIG.vermittlerUrl) return {ok:false,art:"ausfall"};
  const strg=new AbortController(), uhr=setTimeout(()=>strg.abort(),KONFIG.zeitlimitMs);
  try{
    const r=await fetch(KONFIG.vermittlerUrl.replace(/\/$/,"")+"/kette",{method:"POST",headers:{"Content-Type":"application/json"},
      body:JSON.stringify({wunsch,verlauf,eckdaten:eckdatenSammeln(ort)}),signal:strg.signal,cache:"no-store",credentials:"omit"});
    const d=await r.json().catch(()=>null);
    if(r.ok&&d&&d.ok&&d.kette) return {ok:true,d};
    if(d&&["limit","zu_lang","leer"].includes(d.fehler)) return {ok:false,art:d.fehler,text:String(d.text||"")};
    return {ok:false,art:"ausfall",versuche:d&&Array.isArray(d.versuche)?d.versuche.slice(0,6):undefined};
  }catch(e){ return {ok:false,art:"ausfall"}; }
  finally{ clearTimeout(uhr); }
}
