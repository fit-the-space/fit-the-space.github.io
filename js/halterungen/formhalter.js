/* ---------- Halter um den Gegenstand (Fit the Space) ----------
   Eine Hülle legt sich um den geladenen Gegenstand (Scan oder STL): Wandstärke t und Spiel s rundum, oben offen und senkrecht
   herausnehmbar, so hoch wie „Höhe der Halterung“ (Prozent der Gegenstandshöhe). Dahinter eine Rückwand, die über die Hülle
   hinausragt bzw. bei Schrauben seitlich Flügel hat; dort sitzen die Schraublöcher (von vorne erreichbar), sonst Türhaken oder
   SKÅDIS-Haken wie bei Fill the Space.
   Der Gegenstand kommt aus NETZE (v.netzId); seine Form ist das Abstandsfeld, nach oben „ausgefegt“ (senkrechtesFeld), damit
   keine Hinterschnitte entstehen. Koordinaten wie bei den anderen Halterungen: Rückwand bei y = 0, Teil ragt nach +y. */
HALTERUNGEN.formhalter = {
  name:"Halter um den Gegenstand",
  hint:"Eine Hülle in der Form deines Gegenstands mit Rückwand zum Befestigen. Der Gegenstand wird von oben hineingestellt.",
  defaults:{hoehe:60,t:2,s:0.3,netzId:"",...SCHRAUB_STANDARD,...TEXT_STANDARD,mass:300,hookT:2.4},
  fields:[
    {k:"hoehe",c:"range",l:"Höhe der Halterung",u:"%",min:20,max:100,step:5,fmt:x=>`${x} % der Gegenstandshöhe`},
    {k:"t",c:"range",l:"Wandstärke",u:"mm",min:1.2,max:4,step:0.2},
    {k:"s",c:"range",l:"Spiel pro Seite",u:"mm",min:0.1,max:1.5,step:0.05},
    ...SCHRAUB_FELDER
  ],
  wall:"t",
  build:p=>buildFormhalter(p)
};
function buildFormhalter(p){
  const warn=[], d=NETZE.get(p.netzId);
  // Ohne geladenen Gegenstand (z. B. nach dem Neuladen der Seite): nur eine flache Platte als Platzhalter
  if(!d||!d.feld){ warn.push(d?"Die Form des Gegenstands wird noch berechnet …":"Der Gegenstand ist nicht geladen. STL im Schritt Eingaben laden.");
    const f=(x,y,z)=>box3(x,y,z,0,40,0,3,0,40); return {f,bb:[0,40,0,3,0,40],dims:[40,3,40],ghost:[],dir:"Rückwand unten",warn,schilder:{},minWand:3}; }
  // Umriss des Gegenstands von oben (Löcher gefüllt): Die Hülle ist ein Becher in dieser Form, senkrecht offen
  const S=feldSilhouette(d.feld), [gx,gy,gz]=d.dims, t=p.t, s=p.s;
  const sc=screwSpec(p), tb=Math.max(t+1,p.holes?screwWall(sc):3);
  // Schrauben: Die Rückwand bekommt links und rechts neben der Hülle je einen Flügel, darin sitzen die Schraublöcher –
  // von vorne gut erreichbar und ohne zusätzliche Fläche über der Hülle. Türhaken und SKÅDIS brauchen keine Flügel.
  const ww=p.holes?Math.ceil(sc.dk+16):0;
  const ox=ww+s+t, oy=tb+s, oz=t, Wh=gx+2*(s+t), W=Wh+2*ww, D=oy+gy+s+t, zTop=oz+gz*p.hoehe/100;
  const zPlatte=p.mount==="skadis"?Math.max(zTop,20):zTop;     // SKÅDIS-Haken brauchen mindestens 17 mm Rückwand
  // Schraublöcher in den Flügeln: je Seite eine (bei 4 Schrauben und genug Höhe zwei übereinander)
  const proSeite=(+p.sn>=3&&zTop>=3*sc.dk+12)?2:1, zs=proSeite===2?[zTop/3,zTop*2/3]:[zTop/2];
  const holes=p.holes?[ww/2,W-ww/2].flatMap(x=>zs.map(z=>[x,Math.max(sc.dk/2+3,z)])):[];
  const plan={pts:holes, avail:p.holes?[2,4]:[1,2,3,4], n:holes.length};
  if(p.holes&&zTop<sc.dk+6) warn.push("Die Halterung ist sehr niedrig für Schraublöcher. Höhe der Halterung erhöhen.");
  const f=(x,y,z)=>{
    const g=S(x-ox,y-oy);                                // Abstand zum Umriss des Gegenstands (von oben)
    let h=Math.max(g-(s+t),z-zTop,-z);                   // Hülle außen: Umriss + Spiel + Wand, Boden ab z = 0, bis zur Haltehöhe
    h=Math.min(h,box3(x,y,z,0,W,0,tb,0,zPlatte));        // Rückwand (mit Flügeln bei Schrauben)
    h=Math.max(h,-Math.max(g-s,oz-z));                   // Innenraum: Umriss + Spiel, über dem Boden (Stärke t) offen
    return screwCut(h,x,y,z,holes,sc,-5,tb+0.01,tb);
  };
  if(zTop-oz<gz*0.2) warn.push("Die Halterung ist sehr niedrig – der Gegenstand kann herausfallen.");
  const ghost=[{k:"netz",d,x:ox,y:oy,z:oz,z0:oz}];
  return mountApply({f,bb:[0,W,0,D,0,zPlatte],dims:[W,D,zPlatte],ghost,dir:"Boden unten",warn,screw:plan,arm:oy+gy/2,schilder:{},minWand:t,
    beam:{Wsec:W*t*t/6,name:"Die Halterung",tipp:"Wandstärke erhöhen oder die Halterung höher machen."}},mountParts(p,0,W,zPlatte,tb,warn,oy+gy/2));}
