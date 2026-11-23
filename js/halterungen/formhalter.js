/* ---------- Halter um den Gegenstand (Fit the Space) ----------
   Eine Hülle legt sich um den geladenen Gegenstand (Scan oder STL): Wandstärke t und Spiel s rundum, oben offen und senkrecht
   herausnehmbar, so hoch wie „Höhe der Halterung“ (Prozent der Gegenstandshöhe). Dahinter eine Rückwand, die über die Hülle
   hinausragt; dort sitzen die Schraublöcher (von vorne erreichbar) bzw. Türhaken oder SKÅDIS-Haken wie bei Fill the Space.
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
    ...textFelder([["vorne","Rückwand"]]),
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
  // Lage des Gegenstands: Rückseite mit Spiel an der Rückwand, Boden auf einer Wand der Stärke t
  const ox=s+t, oy=tb+s, oz=t, W=gx+2*(s+t), D=oy+gy+s+t, zTop=oz+gz*p.hoehe/100;
  // Rückwand ragt über die Hülle hinaus: Platz für die Schrauben (RAND Abstand oben und unten) bzw. die Haken
  const lasche=p.holes?2*(RAND*0.6+sc.hole/2):12, zPlatte=zTop+lasche;
  const acc={x0:-1e9,x1:1e9,z0:zTop+2,z1:1e9,msg:"Über der Hülle ist kein Platz für Schraublöcher."};
  const plan=screwPlan({...p},sc,0,W,0,zPlatte,warn,acc), holes=plan.pts;
  const f=(x,y,z)=>{
    const g=S(x-ox,y-oy);                                // Abstand zum Umriss des Gegenstands (von oben)
    let h=Math.max(g-(s+t),z-zTop,-z);                   // Hülle außen: Umriss + Spiel + Wand, Boden ab z = 0, bis zur Haltehöhe
    h=Math.min(h,box3(x,y,z,0,W,0,tb,0,zPlatte));        // Rückwand
    h=Math.max(h,-Math.max(g-s,oz-z));                   // Innenraum: Umriss + Spiel, über dem Boden (Stärke t) offen
    return screwCut(h,x,y,z,holes,sc,-5,tb+0.01,tb);
  };
  if(zTop-oz<gz*0.2) warn.push("Die Halterung ist sehr niedrig – der Gegenstand kann herausfallen.");
  const ghost=[{k:"netz",d,x:ox,y:oy,z:oz,z0:oz}];
  const schilder={vorne:zPlatte-zTop>8?{ax:"y",dir:1,p:tb,t:tb,u0:2,u1:W-2,z0:zTop+1,z1:zPlatte-1.5,avoid:holes.map(([x,z])=>({u0:x-sc.dk/2-1.5,u1:x+sc.dk/2+1.5,z0:z-sc.dk/2-1.5,z1:z+sc.dk/2+1.5}))}:null};
  return mountApply({f,bb:[0,W,0,D,0,zPlatte],dims:[W,D,zPlatte],ghost,dir:"Boden unten",warn,screw:plan,arm:oy+gy/2,schilder,minWand:t,
    beam:{Wsec:W*t*t/6,name:"Die Halterung",tipp:"Wandstärke erhöhen oder die Halterung höher machen."}},mountParts(p,0,W,zPlatte,tb,warn,oy+gy/2));
}
