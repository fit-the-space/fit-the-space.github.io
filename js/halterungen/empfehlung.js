/* ---------- Druckempfehlung nach Gewicht des Bauteils ----------
   Grobe Schätzung, keine Statik: Was trägt die gewählte Befestigung dauerhaft, wenn sie aus PLA gedruckt ist,
   und welches Material reicht mit Sicherheitsabstand für das Gewicht des Bauteils.
   Werte in kg Dauerlast bei PLA (PLA gibt unter Dauerlast mit der Zeit nach, deshalb vorsichtig angesetzt). */
const TRAGKRAFT={schraube:4, skadisHaken:1, tuerHaken:2.5};   // Türhaken: je 50 mm Breite bei 3 mm Stärke
const MATERIALIEN=[
  {name:"PLA", kurz:"PLA", faktor:1, dichte:1.24},
  {name:"PETG", kurz:"PETG", faktor:1.3, dichte:1.27},
  {name:"PA-CF (Nylon mit Carbonfasern)", kurz:"PA-CF", faktor:2, dichte:1.2}
];
const SPANNUNG=6;      // N/mm², was ein PLA-Druck dauerhaft auf Biegung aushält (vorsichtig)
const DRUCKBETT=250;  // mm, übliche Druckbettgröße als Voreinstellung; einstellbar unter „Laufende Prüfung“

function mountCapacity(model){
  const i=model.mount||{kind:"schrauben"};
  if(i.kind==="tuer") return TRAGKRAFT.tuerHaken*(i.width/50)*(i.t/3)**2;
  if(i.kind==="skadis") return TRAGKRAFT.skadisHaken*i.hooks;
  return TRAGKRAFT.schraube*((model.screw&&model.screw.n)||0);
}

/* Liefert {text, detail, mat, walls, infill} und legt Warnhinweise in model.alerts ab */
function recommend(type,v,model){
  const alerts=model.alerts=[];
  // Boxen: keine Last an der Wand, PLA reicht; nur Druckraum prüfen und Innenmaß nennen
  if(model.box){ bedAlert(model,alerts); const [a,b,h]=model.box.innen;
    return {mat:MATERIALIEN[0], walls:3, infill:0.15, text:"PLA · 3 Wände, 15 % Füllung",
      detail:`Innenmaß ${mmDE(a)} × ${mmDE(b)} × ${mmDE(h)} mm, fasst etwa ${model.box.liter.toLocaleString("de-DE",{maximumFractionDigits:model.box.liter<1?2:1})} l.${model.box.lid?" Box und Deckel sind zwei Teile: im Export einzeln herunterladen, nacheinander drucken.":""}`}; }
  // Adapter (Fit the Space): keine Last, aber dicht – genug Wände, damit keine Luft durch die Wand zieht
  if(model.adapter){ bedAlert(model,alerts); const a=model.adapter;
    return {mat:MATERIALIEN[0], walls:3, infill:0.15, text:"PLA · 3 Wände, 15 % Füllung",
      detail:`Anschluss A ${a.a} (${a.aUeber?"außen drüber":"innen hinein"}), Anschluss B ${a.b} (${a.bUeber?"außen drüber":"innen hinein"}), Übergang ${mmDE(a.ue)} mm${a.anschlag?`, Anschlag ${mmDE(a.anschlag)} mm`:""}. Stehend drucken. Für Geräte, die warm werden, PETG nehmen. Am besten erst einen Probedruck machen und das Spiel anpassen.`}; }
  if(model.fuss){ bedAlert(model,alerts); return {mat:MATERIALIEN[0], walls:3, infill:0.15, text:"PLA · 3 Wände, 15 % Füllung",
      detail:model.gegenstueck?"Ständer mit Mulde: stehend drucken, die Mulde oben. Für schwere Gegenstände mehr Füllung (30 %).":"Standfläche ohne Last – PLA reicht."}; }
  const kg=(+v.mass||0)/1000, i=model.mount||{kind:"schrauben"}, haken=i.kind!=="schrauben";
  // Hebel: Je weiter das Bauteil vor der Wand hängt und je tiefer die Befestigung sitzt, desto stärker zieht es an ihr
  const pts=(model.screw&&model.screw.pts)||[], zFix=haken ? i.zFix : pts.length ? pts.reduce((a,q)=>a+q[1],0)/pts.length : 0;
  const hebel=Math.hypot(1,(model.arm||0)/Math.max(zFix,10)), last=kg*hebel, cap=mountCapacity(model);
  // Biegung der Halterung selbst (Konsole, Leiste, Ablage): Spannung an der Rückwand in N/mm²
  const sigma=model.beam&&model.beam.Wsec>0 ? kg*9.81*(model.arm||0)/model.beam.Wsec : 0;
  if(!cap) bedAlert(model,alerts);   // Prompt 218: Druckbett auch ohne Befestigung prüfen
  if(!cap) return {text:"–", detail:"Ohne Befestigung lässt sich nichts abschätzen.", mat:MATERIALIEN[0], walls:3, infill:0.15};
  // Material: das einfachste, bei dem Befestigung (höchstens 60 % der Tragkraft) und Halterung (Biegung) reichen
  const ausl=m=>Math.max(last/(cap*m.faktor), 0.6*sigma/(SPANNUNG*m.faktor));
  const mat=MATERIALIEN.find(m=>ausl(m)<=0.6)||MATERIALIEN[MATERIALIEN.length-1], u=ausl(mat);
  const [walls,infill] = u<=0.3 ? [3,0.15] : u<=0.45 ? [4,0.3] : [5,0.5], druck=`${walls} Wände, ${Math.round(infill*100)} % Füllung`;
  const art={schrauben:"die Schrauben",tuer:"der Türhaken",skadis:"die SKÅDIS-Haken"}[i.kind], wer={schrauben:"die Schrauben",tuer:"den Türhaken",skadis:"die SKÅDIS-Haken"}[i.kind];

  // Warnhinweise: kurze Überschrift plus Einzelheiten zum Aufklappen
  const mountU=last/(cap*mat.faktor), beamU=0.6*sigma/(SPANNUNG*mat.faktor);
  if(beamU>0.6) alerts.push({id:"biegung",kurz:`${model.beam.name} biegt sich durch`, lang:`Bei ${mmDE(kg)} kg und ${mmDE(model.arm)} mm Abstand zur Wand wird ${model.beam.name.toLowerCase()} selbst zu stark belastet und biegt sich auf Dauer durch oder bricht, auch in ${mat.name}. ${model.beam.tipp}`});
  if(mountU>0.6) alerts.push({id:"gewicht",kurz:`Zu schwer für ${wer}`, lang:`Für ${mmDE(kg)} kg ist die Befestigung auch in ${mat.name} an der Grenze.`+(i.kind==="skadis"?" Die Halterung breiter machen, dann passen mehr SKÅDIS-Haken, oder „Schrauben“ wählen.":haken?" Besser „Schrauben“ als Befestigung wählen.":" Mehr Schrauben wählen. Hilfreich ist auch eine höhere Rückwand (die Schrauben sitzen dann höher und der Hebel wird kleiner) oder eine weniger tiefe Halterung.")});
  else if(mat.name!=="PLA"&&haken&&last>0.6*cap) alerts.push({id:"gewicht",kurz:`Zu schwer für ${wer} in PLA`, lang:`Für ${mmDE(kg)} kg ${art==="der Türhaken"?"hält":"halten"} ${art} in PLA auf Dauer voraussichtlich nicht. Entweder in ${mat.name} drucken oder „Schrauben“ als Befestigung wählen.`});
  // Verdrehen: nur ein Befestigungspunkt
  if(!haken&&model.screw&&model.screw.n===1) alerts.push({id:"drehen",kurz:"Kann sich verdrehen", lang: model.screw.avail.includes(2)
    ? "Mit nur einer Schraube kann sich die Halterung um die Schraube drehen. Besser 2 Schrauben wählen."
    : "Mit nur einer Schraube kann sich die Halterung um die Schraube drehen. Für eine zweite Schraube ist die Rückwand zu klein: Halterung breiter oder höher machen oder SKÅDIS-Haken verwenden."});
  if(i.kind==="skadis"&&i.hooks===1&&!i.pin) alerts.push({id:"drehen",kurz:"Kann sich verdrehen", lang:"Es passt nur ein SKÅDIS-Haken und darunter kein Stift. Die Halterung kann sich am Haken drehen. Halterung mindestens 56 mm breit oder 60 mm hoch machen."});
  // Lange Halterungen: zu großer Abstand zwischen den Schrauben oder bis zum Rand
  const xs=(haken?[]:pts.map(q=>q[0])).sort((a,b)=>a-b), W=model.bb[1]-model.bb[0];
  if(xs.length){ const spans=[2*xs[0],2*(W-xs[xs.length-1])].concat(xs.slice(1).map((x,k)=>x-xs[k]));
    if(Math.max(...spans)>300) alerts.push({id:"laenge",kurz:"Zu lang für die Schrauben", lang:`Die Halterung ist ${mmDE(W)} mm breit. Zwischen den Schrauben oder am Rand ist zu viel Abstand, dort hängt sie durch oder steht von der Wand ab. Mehr Schrauben wählen oder die Halterung kürzer machen.`}); }
  // Druckbett
  bedAlert(model,alerts);

  const traegt=(art[0].toUpperCase()+art.slice(1))+(art==="der Türhaken"?" trägt":" tragen");
  return {mat, walls, infill, text:`${mat.name} · ${druck}`, detail:`Geschätzte Last ${mmDE(last)} kg${hebel>1.05?" (mit Hebelwirkung)":""}. ${traegt} in PLA dauerhaft etwa ${mmDE(cap)} kg.`};
}

/* Filamentverbrauch mit den empfohlenen Einstellungen: Außenhaut (Wände, Boden, Deckel je 0,45 mm) voll, Inneres mit Füllung.
   Ohne Stützmaterial. Liefert Gramm und Meter bei 1,75-mm-Filament. */
function filamentUse(vol,area,rec){
  const shell=Math.min(vol,area*rec.walls*0.45), cm3=(shell+(vol-shell)*rec.infill)/1000;
  return {g:cm3*rec.mat.dichte, m:cm3*1000/(Math.PI*0.875*0.875)/1000};
}

/* Druckraum in der empfohlenen Druckrichtung: Grundfläche a × b (auch um 90° gedreht) und Höhe c.
   printDims: was tatsächlich gedruckt wird (z. B. Box und Deckel nebeneinander) */
/* Prompt 194 (Wortliste): ein Wort für ein zu großes Teil, in Anpassen und Export gleich */
const bettKurz=(flaeche,hoehe)=>!flaeche&&!hoehe?"Größer als das Druckbett und zu hoch":!flaeche?"Größer als das Druckbett":"Zu hoch für den Drucker";
function bedAlert(model,alerts){
  /* Prompt 180: Box und Deckel sind zwei eigene Teile. Im Export kommen sie einzeln aufs Druckbett – passen sie nicht
     zusammen auf eines, auf zwei (nacheinander drucken). Deshalb wird hier jedes Teil für sich geprüft, nicht beide nebeneinander. */
  const T=model.teile||[];
  if(model.box&&model.box.lid&&!model.unterteilt&&T.length>1){ const {x:L,y:B,z:Hd}=state.bed;
    model.bettStuecke=T.map((t,i)=>({name:i?"der Deckel":"die Box",dims:i?[t.bb[1]-t.bb[0],t.bb[3]-t.bb[2],t.bb[5]-t.bb[4]]:model.dims}));
    const zuGross=model.bettStuecke.map(s=>{ const [a,b,c]=s.dims, flaeche=(a<=L&&b<=B)||(a<=B&&b<=L), hoehe=c<=Hd; return {...s,flaeche,hoehe}; }).filter(s=>!s.flaeche||!s.hoehe);
    if(!zuGross.length) return;
    const s=zuGross[0], [a,b,c]=s.dims, beide=zuGross.length>1;
    alerts.push({id:"bett",kurz:bettKurz(s.flaeche,s.hoehe), lang:
      `Box und Deckel werden einzeln gedruckt. ${s.name[0].toUpperCase()+s.name.slice(1)} braucht beim Drucken (${model.dir}) eine Fläche von ${mmDE(a)} × ${mmDE(b)} mm und ist ${mmDE(c)} mm hoch${beide?", der Deckel ist ebenfalls zu groß":""}. Dein Drucker ist auf ${mmDE(L)} × ${mmDE(B)} mm und ${mmDE(Hd)} mm Höhe eingestellt. Kleiner machen, in Teilen drucken oder unter „Laufende Prüfung“ deinen Drucker wählen.`});
    return; }
  model.bettStuecke=null;
  const [dx,dy,dz]=model.printDims||model.dims, [a,b,c]=model.dir==="Boden unten"||model.dir==="Oberseite unten"?[dx,dy,dz]:model.dir==="Rückwand unten"?[dx,dz,dy]:[dy,dz,dx], {x:L,y:B,z:Hd}=state.bed;
  const flaeche=(a<=L&&b<=B)||(a<=B&&b<=L), hoehe=c<=Hd;
  if(!flaeche||!hoehe) alerts.push({id:"bett",kurz:bettKurz(flaeche,hoehe), lang:
    `Beim Drucken (${model.dir}) braucht ${model.box?(model.box.lid?"die Box mit Deckel":"die Box"):"die Halterung"} eine Fläche von ${mmDE(a)} × ${mmDE(b)} mm und ist ${mmDE(c)} mm hoch. Dein Drucker ist auf ${mmDE(L)} × ${mmDE(B)} mm und ${mmDE(Hd)} mm Höhe eingestellt. Kleiner machen, in Teilen drucken oder unter „Laufende Prüfung“ deinen Drucker wählen.`});
}
