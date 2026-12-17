/* ---------- Zustand ----------
   Wie in Fill the Space: aktuelle Bauteilart (type), Werte je Art (v), Anordnung (plan), Dateiformat, Farben, Druckbett.
   Neu: schritt (Wunsch, Eingaben, Anpassen, Export) und kette (siehe js/kette/kette.js). Gemerkt im Browser unter
   „fit-the-space-v1“. Der Drucker liegt getrennt davon (js/ui/drucker.js), weil er für alle Projekte gilt. */
const DEFAULTS={}; for(const k in HALTERUNGEN) DEFAULTS[k]=HALTERUNGEN[k].defaults;
const STORE="fit-the-space-v1";
const SCHRITT_IDS=["wunsch","anpassen","export"];   // Prompt 40: „eingaben“ gehört jetzt zu Anpassen
const state={schritt:"wunsch", kette:ketteLeer(), chat:[], page:"box", type:"sortierkasten", format:"stl", farben:{teil:"#a4d63a",text:"#111111"}, last:{halterung:"koecher", box:"sortierkasten"}, bed:{x:DRUCKBETT,y:DRUCKBETT,z:DRUCKBETT},
  // Anordnung: Wand (Halterungen) und Kasten (Boxen) mit den platzierten Teilen; on = Ansicht eingeschaltet, sel = ausgewähltes Teil
  plan:{halterung:{on:false,dims:{wand:{W:1000,H:600},skadis:{W:560,H:560},tuer:{W:450,H:700}},items:[],sel:null,n:0}, box:{on:false,L:500,B:400,H:200,items:[],sel:null,n:0}}, v:JSON.parse(JSON.stringify(DEFAULTS))};
// Gespeicherten Stand prüfen und übernehmen: aus dem Browser oder aus einem Projekt im Konto (Prompt 116)
function zustandLesen(sv){ if(sv&&sv.v){ if(HALTERUNGEN[sv.type]){ state.type=sv.type; state.page=bereichVon(sv.type); }
  if(SCHRITT_IDS.includes(sv.schritt)) state.schritt=sv.schritt; else if(sv.schritt==="eingaben") state.schritt="anpassen";
  if(sv.kette&&Array.isArray(sv.kette.glieder)&&Array.isArray(sv.kette.eingaben)){
    // Nur Glieder, die es im Katalog gibt: Bausteine (auch der Übergang, siehe KAT_B) und Operationen
    const k=sv.kette; k.glieder=k.glieder.filter(g=>g.op?KATALOG.operationen[g.op]:KAT_B[g.b]); k.n=+k.n||0;
    // Prompt 109: „größer als der Bauraum“ vom Chat nicht mehr übernehmen (prüft die App selbst)
    if(Array.isArray(k.chatGrenzen)) k.chatGrenzen=k.chatGrenzen.filter(f=>f&&f.text!==KATALOG.grenzen.ueber_bauraum.text);
    state.kette={...ketteLeer(),...k}; }
  // Chat-Verlauf (Etappe 4): nur Texte und Ergebnisse der Prüfung, bleibt im Browser
  if(Array.isArray(sv.chat)) state.chat=sv.chat.filter(m=>m&&typeof m.text==="string"&&(m.von==="du"||m.von==="app")).slice(-30);
  if(sv.format==="3mf") state.format="3mf";
  if(sv.farben) for(const k of ["teil","text"]) if(/^#[0-9a-f]{6}$/i.test(sv.farben[k]||"")) state.farben[k]=sv.farben[k];
  if(sv.plan) for(const p in state.plan) if(sv.plan[p]){ const P={...state.plan[p],...sv.plan[p]};
    if(state.plan[p].dims) P.dims={...state.plan[p].dims,...(sv.plan[p].dims||{})};
    P.items=(P.items||[]).filter(i=>HALTERUNGEN[i.type]&&bereichVon(i.type)===p).map(i=>({...i,v:{...DEFAULTS[i.type],...i.v}}));
    if(!P.items.some(i=>i.id===P.sel)) P.sel=null; if(!P.items.some(i=>i.id===P.edit)) P.edit=null; state.plan[p]=P; }
  for(const k in DEFAULTS) state.v[k]={...DEFAULTS[k],...(sv.v[k]||{})};
  if(sv.projekt&&/^[0-9a-f-]{36}$/.test(sv.projekt.id||"")) state.projekt={id:sv.projekt.id}; } }   // zuletzt geöffnetes Projekt im Konto
try{ zustandLesen(JSON.parse(localStorage.getItem(STORE)||"null")); }catch(e){}
// Ohne Grundkörper gibt es nichts zum Eingeben oder Anpassen
if(!grundVon(state.kette)&&!state.kette.eingaben.some(e=>e.art==="netz")) state.schritt="wunsch";
