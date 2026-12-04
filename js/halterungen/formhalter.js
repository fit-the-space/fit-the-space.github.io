/* ---------- Halter um den Gegenstand (Fit the Space) ----------
   Für jeden geladenen Gegenstand (Scan oder STL, auch mehrere verschiedene und jeweils mehrfach) eine Hülle in der Form seines
   Umrisses von oben: Wandstärke t und Spiel s rundum, oben offen, so hoch wie „Höhe der Halterung“ (Prozent der jeweiligen
   Gegenstandshöhe). Alle Hüllen stehen nebeneinander auf EINER Rückwand (Abstand einstellbar).
   Befestigung: Schrauben in seitlichen Flügeln der Rückwand (von vorne erreichbar), sonst Türhaken oder SKÅDIS wie bei
   Fill the Space. Die Gegenstände kommen aus NETZE (v.teile = [{id, n}], gesetzt in gegenstandVorbereiten).
   Koordinaten wie bei den anderen Halterungen: Rückwand bei y = 0, Teil ragt nach +y. */
HALTERUNGEN.formhalter = {
  name:"Halter um den Gegenstand",
  hint:"Hüllen in der Form deiner Gegenstände nebeneinander auf einer Rückwand. Die Gegenstände werden von oben hineingestellt.",
  defaults:{hoehe:60,t:2,s:0.3,abstand:4,teile:[],...SCHRAUB_STANDARD,...TEXT_STANDARD,mass:300,hookT:2.4},
  fields:[
    {k:"hoehe",c:"range",l:"Höhe der Halterung",u:"%",min:20,max:100,step:5,fmt:x=>`${x} % der Gegenstandshöhe`},
    {k:"abstand",c:"range",l:"Abstand zwischen den Hüllen",u:"mm",min:0,max:40,step:1,show:v=>(v.teile||[]).reduce((s,x)=>s+(x.n||1),0)>1},
    {k:"t",c:"range",l:"Wandstärke",u:"mm",min:1.2,max:4,step:0.2},
    {k:"s",c:"range",l:"Spiel pro Seite",u:"mm",min:0.1,max:1.5,step:0.05},
    ...SCHRAUB_FELDER
  ],
  wall:"t",
  build:p=>buildFormhalter(p)
};
// Beispiel-Gegenstand: Tasse (Ø 80, 95 hoch) mit Henkel nach rechts; S = Umriss von oben, gezeichnet in vorschau3d.js („tasse“)
const BEISPIEL_TASSE={dims:[106,80,95], S:(x,y)=>Math.min(Math.hypot(x-40,y-40)-40,Math.max(Math.abs(x-88)-18,Math.abs(y-40)-7))};
function buildFormhalter(p){
  const warn=[], liste=[];
  for(const x of (p.teile||[])){ const d=NETZE.get(x.id); if(d&&d.feld) for(let i=0;i<Math.max(1,Math.round(x.n||1));i++) liste.push(d); }
  // Ohne geladenen Gegenstand (auch nach dem Neuladen der Seite): Beispiel mit einer Tasse (Prompt 60), damit man sieht, was
  // entsteht. model.beispiel: wird nicht geprüft und nicht exportiert. Solange die Form noch rechnet: flache Platte.
  const beispiel=!liste.length&&!(p.teile||[]).some(x=>NETZE.has(x.id));
  if(beispiel){ warn.push("Beispiel mit einer Tasse – deine STL ersetzt sie."); liste.push(BEISPIEL_TASSE); }
  if(!liste.length){ warn.push("Die Form des Gegenstands wird noch berechnet …");
    const f=(x,y,z)=>box3(x,y,z,0,40,0,3,0,40); return {f,bb:[0,40,0,3,0,40],dims:[40,3,40],ghost:[],dir:"Boden unten",warn,schilder:{},minWand:3}; }
  const t=p.t, s=p.s, a=p.abstand, sc=screwSpec(p), tb=Math.max(t+1,p.holes?screwWall(sc):3);
  // Schrauben: Flügel links und rechts an der Rückwand (Schraubloch von vorne erreichbar). Türhaken und SKÅDIS ohne Flügel.
  const ww=p.holes?Math.ceil(sc.dk+16):0, oz=t;
  // Hüllen in einer Reihe: jede so breit wie ihr Gegenstand plus Spiel und Wand, dazwischen der Abstand
  let x0=ww; const huellen=liste.map(d=>{ const S=d.S||feldSilhouette(d.feld), [gx,gy,gz]=d.dims, h={d,S,ox:x0+s+t,oy:tb+s,zTop:oz+gz*p.hoehe/100,b:gx+2*(s+t),gy};
    h.x0=x0; h.x1=x0+h.b; x0+=h.b+a; return h; });
  const W=x0-a+ww, D=tb+s+Math.max(...huellen.map(h=>h.gy))+s+t, zMax=Math.max(...huellen.map(h=>h.zTop));
  const zPlatte=p.mount==="skadis"?Math.max(zMax,20):zMax;     // SKÅDIS-Haken brauchen mindestens 17 mm Rückwand
  // Schraublöcher in den Flügeln: je Seite eine (bei 4 Schrauben und genug Höhe zwei übereinander)
  const proSeite=(+p.sn>=3&&zMax>=3*sc.dk+12)?2:1, zs=proSeite===2?[zMax/3,zMax*2/3]:[zMax/2];
  const holes=p.holes?[ww/2,W-ww/2].flatMap(x=>zs.map(z=>[x,Math.max(sc.dk/2+3,z)])):[];
  const plan={pts:holes, avail:p.holes?[2,4]:[1,2,3,4], n:holes.length};
  if(p.holes&&zMax<sc.dk+6) warn.push("Die Halterung ist sehr niedrig für Schraublöcher. Höhe der Halterung erhöhen.");
  if(p.holes&&W>250) warn.push("Die Rückwand ist sehr lang und nur an den Enden verschraubt. Lieber zwei Halter mit weniger Gegenständen machen.");
  const f=(x,y,z)=>{
    let h=box3(x,y,z,0,W,0,tb,0,zPlatte);                 // Rückwand (mit Flügeln bei Schrauben)
    for(const q of huellen){ if(x<q.x0-1||x>q.x1+1) continue; const g=q.S(x-q.ox,y-q.oy);
      h=Math.min(h,Math.max(g-(s+t),z-q.zTop,-z)); }        // Hülle außen: Umriss + Spiel + Wand, bis zur jeweiligen Haltehöhe
    for(const q of huellen){ if(x<q.x0-1||x>q.x1+1) continue; const g=q.S(x-q.ox,y-q.oy);
      h=Math.max(h,-Math.max(g-s,oz-z)); }                 // Innenraum: Umriss + Spiel, über dem Boden (Stärke t) offen
    return screwCut(h,x,y,z,holes,sc,-5,tb+0.01,tb);
  };
  if(huellen.some(q=>q.zTop-oz<q.d.dims[2]*0.2)) warn.push("Die Halterung ist sehr niedrig – Gegenstände können herausfallen.");
  const ghost=huellen.map(q=>beispiel?{k:"tasse",x:q.ox,y:q.oy,z:oz,z0:oz}:{k:"netz",d:q.d,x:q.ox,y:q.oy,z:oz,z0:oz});
  return mountApply({...(beispiel?{beispiel,ghostName:"Beispiel"}:{}),f,bb:[0,W,0,D,0,zPlatte],dims:[W,D,zPlatte],ghost,dir:"Boden unten",warn,screw:plan,arm:D/2,schilder:{},minWand:t,
    beam:{Wsec:W*t*t/6,name:"Die Halterung",tipp:"Wandstärke erhöhen oder die Halterung höher machen."}},mountParts(p,0,W,zPlatte,tb,warn,D/2));
}
