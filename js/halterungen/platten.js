/* ---------- Schild (intern „wandplatte“) und Fuß als Grundkörper (Prompt 30, Muss-Bausteine aus dem Katalog) ----------
   Schild (Prompt 65, vorher „Wandplatte“): Platte zum Anschrauben mit Beschriftung, die gleich einen Platzhaltertext trägt
   (SCHILD_TEXT, gesetzt in grundWaehlen). Befestigung wie bei den Haltern: Schrauben, Türhaken, SKÅDIS. Ohne Schrift auch
   als Grundlage für „Abziehen“ (Mulde, Kanal). Gedruckt liegend (Rückwand unten).
   Fuß: Standfläche; mit einem Gegenstand und „Mulde am Boden“ ein Ständer mit Mulde in seiner Form. Die Maße kommen dann
   aus dem Gegenstand plus Rand (gegenstandVorbereiten in operationen.js). */
const SCHILD_TEXT="Dein Text", SCHILD_SCHRIFT=14;   // Platzhalter und Schriftgröße (mm) eines neuen Schilds
const SCHILD_RAND=8;   // mm vom Bohrloch bis zur Kante: Ein Schild trägt nichts, die Löcher dürfen weiter außen sitzen als bei den Haltern (Prompt 67)
HALTERUNGEN.wandplatte = {
  name:"Schild",
  hint:"Platte mit deinem Text zum Anschrauben.",
  defaults:{W:120,Hp:80,P:5,r:4,...SCHRAUB_STANDARD,...TEXT_STANDARD,mass:200,hookT:5},
  fields:[
    {row:[{k:"W",l:"Breite",min:30,max:400},{k:"Hp",l:"Höhe",min:25,max:400}],l:"Maße der Platte"},
    {k:"P",c:"range",l:"Stärke",u:"mm",min:3,max:12,step:0.5},
    {k:"r",c:"range",l:"Eckenradius",u:"mm",min:0,max:30,step:0.5},
    ...textFelder([["vorne","Vorderseite"]]),
    ...SCHRAUB_FELDER
  ],
  wall:"P",
  build:p=>buildWandplatte(p)
};
function buildWandplatte(p){
  const warn=[], sc=screwSpec(p), P=Math.max(3,p.P,p.holes?screwWall(sc):0), W=p.W, H=p.Hp, r=Math.min(p.r,W/2,H/2);
  if(P>p.P) warn.push(`Stärke auf ${mmDE(P)} mm erhöht, damit der Senkkopf ganz in der Platte verschwindet.`);
  // Mit Schrift nur Schrauben an den Seiten (2) oder in den Ecken (4): In einer Reihe säßen sie mitten im Text (Prompt 67)
  const plane=(sn,w)=>screwPlan({...p,sn},sc,0,W,0,H,w,null,SCHILD_RAND); let plan=plane(p.sn,warn);
  if(p.txt&&plan.n){ const reihe=n=>{ const q=plane(n,[]).pts; return q.every(a=>a[1]===q[0][1]); }, avail=plan.avail.filter(n=>n<3||(n===4&&!reihe(4)));
    if(!avail.includes(plan.n)) plan=plane(2,[]);
    plan={...plan,avail}; }
  const holes=plan.pts;
  const f=(x,y,z)=>{ let d=ext(rr2(x,z,W/2,H/2,W/2,H/2,r),y,0,P); return screwCut(d,x,y,z,holes,sc,-5,P+5,P); };
  const schilder={vorne:{ax:"y",dir:1,p:P,t:P,u0:Math.max(2,r),u1:W-Math.max(2,r),z0:Math.max(2,r*0.6),z1:H-Math.max(2,r*0.6),
    avoid:holes.map(([x,z])=>({u0:x-sc.dk/2-1.5,u1:x+sc.dk/2+1.5,z0:z-sc.dk/2-1.5,z1:z+sc.dk/2+1.5}))}};
  // Keine Schraubenköpfe als Andeutung mehr: Sie hatten die Farbe der Schrift und sahen aus wie gefüllte Löcher (Prompt 67)
  return mountApply({f,bb:[0,W,0,P,0,H],dims:[W,P,H],dir:"Rückwand unten",warn,ghost:[],screw:plan,arm:P/2,schilder,minWand:P,
    beam:{Wsec:W*P*P/6,name:"Die Platte",tipp:"Stärke erhöhen."}},mountParts(p,0,W,H,P,warn,P/2));
}

HALTERUNGEN.fuss = {
  name:"Fuß", bereich:"box",
  hint:"Standfläche, mit einem Gegenstand ein Ständer mit Mulde.",
  defaults:{L:80,B:60,t:4,r:6,rand:6,_gw:0,_gd:0,_gh:0,txt:false},
  fields:[
    {row:[{k:"L",l:"Länge",min:10,max:400},{k:"B",l:"Breite",min:10,max:400}],l:"Maße des Fußes"},
    {k:"t",c:"range",l:"Stärke",u:"mm",min:1.2,max:20,step:0.2},
    {k:"r",c:"range",l:"Eckenradius",u:"mm",min:0,max:60,step:0.5},
    {k:"rand",c:"range",l:"Rand um den Gegenstand",u:"mm",min:2,max:40,step:1,show:v=>v._gw>0}
  ],
  build:p=>buildFuss(p)
};
function buildFuss(p){
  const L=p.L, B=p.B, t=p.t, r=Math.min(p.r,L/2,B/2), cx=L/2, cy=B/2;
  const f=(x,y,z)=>ext(rr2(x,y,cx,cy,L/2,B/2,r),z,0,t);
  // Platzhalter des Gegenstands (für Lage und Mulde, wie beim Köcher); ohne Gegenstand steht eine Beispiel-Figur darauf (Prompt 60)
  const ghost=p._gw>0?[{k:"rr",cx,cy,w:p._gw,d:p._gd,r:0,z0:t,z1:t+p._gh}]:[{k:"figur",x:cx,y:cy,z:t,z0:t,r:Math.min(L,B)*0.36}];
  return {...(p._gw>0?{}:{ghostName:"Beispiel"}),f,bb:[0,L,0,B,0,t],dims:[L,B,t],dir:"Boden unten",warn:[],ghost,minWand:t,fuss:{cx,cy,L,B,r,t}};
}
