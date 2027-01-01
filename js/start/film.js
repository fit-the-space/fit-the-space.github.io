/* ---------- Filme im Startbild: Abspieler ----------
   Vier Videos (filme/*.mp4, H.264, 1280 × 720, ohne Ton). Sie ersetzen die gezeichneten Comic-Filme (Prompt 41 bis 272).
   Geladen wird ein Film erst beim Ansehen. szenen: ab = Beginn in Sekunden, name und text stehen auch im Video; unter dem Film
   stehen sie noch einmal, weil die Schrift im Video am Handy klein ist und Vorleseprogramme sie sonst nicht kennen. */
const FILME={
  halter:{name:"Wandhalter", datei:"filme/halter.mp4", bild:"filme/start-halter.webp", dauer:64.42, szenen:[
    {ab:0.0, name:"Immer verlegt?", text:"Gib deiner Fernbedienung einen festen Platz an der Wand."},
    {ab:3.58, name:"Kein Messschieber?", text:"Kein Problem. Tippe auf „Gegenstand fotografieren“."},
    {ab:8.83, name:"Ab aufs Papier", text:"Leg sie auf ein weißes Blatt, Handy darüber und „Foto aufnehmen“ tippen."},
    {ab:15.67, name:"Rahmen ans Blatt ziehen", text:"Zieh die vier Punkte auf die Ecken. So stimmt die Größe."},
    {ab:24.67, name:"Nur die Tiefe fehlt", text:"Miss mit dem Lineal, wie dick sie ist. Eintragen und „Übernehmen“."},
    {ab:29.58, name:"Da ist dein Halter!", text:"Zu hoch? Zieh am Regler, bis er dir gefällt."},
    {ab:35.92, name:"Gefällt er dir an der Wand?", text:"Tippe auf „Mit der Kamera ansehen“."},
    {ab:41.58, name:"In echter Größe", text:"Schieb den Halter mit dem Finger an seinen Platz."},
    {ab:47.42, name:"Ab zum Drucker", text:"Erst „Zum Export“, dann „Speichern“. Die Datei ist für deinen 3D-Drucker."},
    {ab:52.67, name:"Jetzt wird gedruckt", text:"Den Rest macht dein 3D-Drucker."},
    {ab:57.58, name:"Nie wieder suchen!", text:"Anschrauben, hineinstecken, fertig."}]},
  box:{name:"Ordnung nach Maß", datei:"filme/box.mp4", bild:"filme/start-box.webp", dauer:69.54, szenen:[
    {ab:0.0, name:"Chaos im Karton?", text:"Bau dir Boxen, die genau zu deinem Spiel passen."},
    {ab:4.08, name:"Sag, was du brauchst", text:"Schreib deinen Wunsch in den Chat. Die App baut die Box für dich."},
    {ab:13.08, name:"Maße anpassen", text:"Zu flach? Tippe auf „Höhe“ und trag dein Maß ein."},
    {ab:19.38, name:"Eine Mulde für die Figur", text:"Lade sie als STL. Die App formt die passende Mulde."},
    {ab:27.42, name:"Name drauf", text:"Tippe auf „Beschriftung“ und schreib, was hineinkommt."},
    {ab:34.42, name:"Passt alles hinein?", text:"Stell deine Boxen im „Kasten“ zusammen und schieb sie zurecht."},
    {ab:41.29, name:"Ab zum Drucker", text:"Alle Boxen liegen auf einem Druckbett. Einmal speichern genügt."},
    {ab:46.71, name:"Jetzt wird gedruckt", text:"Den Rest macht dein 3D-Drucker."},
    {ab:51.62, name:"Alles hat sein Fach", text:"Figuren, Häuser und Plättchen: schön sortiert."},
    {ab:56.04, name:"Jedes an seinem Platz", text:"Die Figur in der Mulde, Würfel und Münzen in eigenen Boxen."},
    {ab:60.71, name:"Ordnung nach Maß", text:"Alles drin, Deckel drauf, fertig zum Spielen."}]},
  adapter:{name:"Adapter für Rohre", datei:"filme/adapter.mp4", bild:"filme/start-adapter.webp", dauer:34.96, szenen:[
    {ab:0.0, name:"Passt nicht zusammen!", text:"Das Rohr ist zu dick für die neue Düse."},
    {ab:4.08, name:"Adapter auswählen", text:"Klick rechts auf „Neu bauen“ und dann auf „Adapter“."},
    {ab:10.92, name:"Maße eintragen", text:"Das Rohr hat außen 35 mm, die Düse innen 30 mm."},
    {ab:18.5, name:"Ab zum Drucker", text:"Erst „Zum Export“, dann „Speichern“."},
    {ab:23.04, name:"Jetzt wird gedruckt", text:"Den Rest macht dein 3D-Drucker."},
    {ab:27.96, name:"Alles verbunden", text:"Rohr, Adapter, Düse. Und weiter geht’s."}]},
  aendern:{name:"Modell ändern", datei:"filme/aendern.mp4", bild:"filme/start-aendern.webp", dauer:68.12, szenen:[
    {ab:0.0, name:"Kein Platz mehr!", text:"Alle Löcher sind belegt. Und der neue Schraubendreher ist zu dick."},
    {ab:4.08, name:"Hol dir ein fertiges Teil", text:"Tippe auf „Datenbank und meine Projekte“ und such die Werkzeugleiste."},
    {ab:13.92, name:"Länger ziehen", text:"Wähl „Strecken“ und trag das neue Maß ein. Die Löcher bleiben rund."},
    {ab:23.75, name:"Ein Loch dazu", text:"Wähl „Loch oder Mulde ausschneiden“ und schieb es an die freie Stelle."},
    {ab:39.79, name:"Ein Loch größer", text:"Wähl „Aussparung ändern“, tippe auf das Loch und trag den Durchmesser ein."},
    {ab:50.96, name:"Ab zum Drucker", text:"Erst „Zum Export“, dann „Speichern“."},
    {ab:56.38, name:"Jetzt wird gedruckt", text:"Den Rest macht dein 3D-Drucker."},
    {ab:61.29, name:"Alles hat seinen Platz", text:"Ein Loch mehr, und der Dicke passt auch."}]}
};
const CF_WUNSCH="Box mit 12 Fächern für mein Brettspiel";   // Satz aus dem Film „Ordnung nach Maß“, für „Selbst ausprobieren“

/* Abspieler: das Video gibt die Zeit vor, film.zeigen() zeichnet Text, Szenenleiste und Knopf dazu. */
const film={id:"halter",szenen:[],dauer:0,szene:-1,laeuft:false,fehler:false,
  ruhig:()=>matchMedia("(prefers-reduced-motion:reduce)").matches,
  video:()=>$("filmBild"),
  waehle(id){ const F=FILME[id], v=film.video(); film.id=id; film.szenen=F.szenen; film.dauer=F.dauer; film.szene=-1; film.fehler=false; film.laeuft=false;
    if(!v.src.endsWith(F.datei)){ v.poster=F.bild; v.src=F.datei; } v.setAttribute("aria-label","Film: "+F.name);
    const l=$("filmLeiste"); l.innerHTML=""; film.szenen.forEach((f,i)=>{ const b=document.createElement("button"); b.type="button"; b.title=f.name; b.setAttribute("aria-label",`Szene ${i+1}: ${f.name}`); b.addEventListener("click",()=>film.springe(i)); l.appendChild(b); }); },
  ende:i=>i+1<film.szenen.length?film.szenen[i+1].ab:film.dauer,
  zeigen(){ const v=film.video(), t=v.currentTime||0; let i=0; while(i<film.szenen.length-1&&t>=film.szenen[i+1].ab-.02) i++;
    const F=film.szenen[i]; if(!F) return;
    if(i!==film.szene&&!film.fehler){ film.szene=i; $("filmText").textContent=F.text; }
    document.querySelectorAll("#filmLeiste button").forEach((b,j)=>{ b.style.setProperty("--voll",j<i?1:j>i?0:Math.max(0,Math.min(1,(t-F.ab)/(film.ende(i)-F.ab)))); if(j===i) b.setAttribute("aria-current","true"); else b.removeAttribute("aria-current"); });
    const aus=v.ended; $("startbild").classList.toggle("film-ende",aus);
    const k=$("filmPause"), z=aus?"ende":film.laeuft?"pause":"weiter"; if(k.dataset.zustand!==z){ k.dataset.zustand=z; k.innerHTML=aus?"↻ Nochmal":film.laeuft?"❚❚ Pause":SYMBOL_PLAY+" Weiter"; } },
  tick(){ if(!film.laeuft) return; film.zeigen(); requestAnimationFrame(film.tick); },
  start(t){ const v=film.video(); if(t!==undefined) v.currentTime=t; else if(v.ended) v.currentTime=0;
    if(film.fehler){ film.fehler=false; film.szene=-1; v.load(); }
    const p=v.play(); if(p) p.catch(()=>film.zeigen()); },   // Abspielen nicht erlaubt (z. B. Stromsparmodus): „Weiter“ bleibt stehen
  halt(){ film.video().pause(); },
  umschalten(){ film.laeuft?film.halt():film.start(); },
  springe(i){ const v=film.video(); v.currentTime=film.szenen[Math.max(0,Math.min(film.szenen.length-1,i))].ab; if(film.ruhig()) film.zeigen(); else film.start(); }
};
{ const v=$("filmBild"), an=(e,f)=>v.addEventListener(e,f);
  an("play",()=>{ film.laeuft=true; requestAnimationFrame(film.tick); });
  an("pause",()=>{ film.laeuft=false; film.zeigen(); });
  an("ended",()=>{ film.laeuft=false; film.zeigen(); });
  an("seeked",film.zeigen);
  an("error",()=>{ film.laeuft=false; film.fehler=true; film.szene=-1; $("filmText").textContent="Der Film lässt sich gerade nicht laden. Prüfe deine Internetverbindung."; film.zeigen(); }); }
