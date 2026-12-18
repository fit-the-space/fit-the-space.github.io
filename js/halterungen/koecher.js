HALTERUNGEN.koecher = {
  name:"Köcher",
  hint:"Das Bauteil steht in einer Schale, z. B. eine Fernbedienung, ein Handy, eine Dose oder ein Flakon.",
  defaults:{shape:"eckig",B:45,T:22,H:170,r:6,hs:170,lip:18,closed:false,t:2.4,s:0.5,slot:false,...SCHRAUB_STANDARD,...TEXT_STANDARD,mass:200,hookT:2.4},
  fields:[
    {k:"shape",c:"seg",l:"Querschnitt",o:[["eckig","Eckig"],["abgerundet","Abgerundet"]]},
    {row:[{k:"B",l:"Breite",min:10,max:300},{k:"T",l:"Tiefe",min:5,max:250},{k:"H",l:"Höhe",min:20,max:400}],l:"Maße des Bauteils"},
    {k:"r",c:"range",l:"Eckenradius",u:"mm",min:1,max:60,step:0.5,show:v=>v.shape!=="eckig"},
    // Standard: Schale so hoch wie das Bauteil und wandert mit, solange man sie nicht selbst verstellt; niedriger oder höher geht auch
    {k:"hs",c:"range",l:"Höhe der Schale",u:"mm",min:()=>10,max:v=>v.H+100,step:1,follow:"H"},
    {k:"lip",c:"range",l:"Lippe vorne",u:"mm",min:4,max:80,step:1,show:v=>v.mount==="schrauben"||!v.closed},
    {k:"t",c:"range",l:"Wandstärke",u:"mm",min:1,max:4,step:0.2},
    {k:"s",c:"range",l:"Spiel pro Seite",u:"mm",min:0,max:2,step:0.1},
    // Ohne Schrauben muss man nicht durch die Vorderseite an die Rückwand, dann darf sie ganz zu sein
    {k:"closed",c:"check",l:"Vorne ganz geschlossen",show:v=>v.mount!=="schrauben"},
    {k:"slot",c:"check",l:"Kabelschlitz im Boden"},
    ...textFelder([["vorne","Vorne"],["links","Links"],["rechts","Rechts"]]),
    ...SCHRAUB_FELDER
  ],
  wall:"t",   // Hakenstärke des Türhakens folgt der Wandstärke
  build:p=>buildKoecher(p)
};

/* ---------- Köcher ---------- */
function buildKoecher(p){
  const iw=p.B+2*p.s, id=p.T+2*p.s, t=p.t;
  const ri = p.shape==="eckig" ? 0 : Math.min(p.r+p.s,Math.min(iw,id)/2);
  // low: Schale höchstens so hoch wie das Bauteil (Individuell „Hineinstellen“)
  const warn=[], hs=p.low ? Math.min(p.hs,p.H) : p.hs;
  // Rückwand so dick, dass der Senkkopf ganz darin verschwindet
  const sc=screwSpec(p), tb=Math.max(t,p.holes?screwWall(sc):0);
  const Wo=iw+2*t, Do=id+2*t, Ho=t+hs, cx=Wo/2, cy=tb+id/2, Dt=cy+Do/2;
  /* Prompt 149: _zu (Lose im Köcher) – vorne ganz geschlossen, damit nichts herausfällt. Die Schrauben erreicht man dann
     durch runde Zugangslöcher in der Vorderwand, genau gegenüber jedem Schraubloch (Kopf und Schraubendreher passen durch). */
  const zu=!!p._zu, zug=(sc.dk+2)/2;
  const lip=zu||(p.closed&&!p.holes) ? Ho-t : Math.min(p.lip,Ho-t), m=Math.max(3,Math.min(10,p.B*0.15));
  const win = lip < Ho-t-1;
  const cw=Math.min(12,p.B*0.4);
  // Löcher nur dort, wo man von vorne durch das Sichtfenster über der Lippe herankommt (Kopf passt durch, 2 mm Luft)
  const acc = zu ? {x0:cx-iw/2+zug+1, x1:cx+iw/2-zug-1, z0:t+zug+2, z1:Ho-zug-2, msg:"Der Köcher ist zu klein für Schraublöcher mit Zugang von vorne. Größer machen oder anders befestigen."}
    : win ? {x0:cx-(iw/2-m)+sc.dk/2+2, x1:cx+(iw/2-m)-sc.dk/2-2, z0:t+lip+sc.dk/2+2, z1:Ho,
    msg:"Die Lippe vorne würde die Schraublöcher verdecken, man käme mit dem Schraubendreher nicht heran. Lippe niedriger oder die Schale höher machen."}
    : {x0:1,x1:0,z0:1,z1:0,msg:"Die Vorderwand ist ganz geschlossen und würde die Schraublöcher verdecken. Lippe niedriger oder die Schale höher machen."};
  const plan=screwPlan(p,sc,0,Wo,0,Ho,warn,acc), holes=plan.pts;
  const f=(x,y,z)=>{
    let d=ext(Math.min(rr2(x,y,cx,cy,Wo/2,Do/2,ri+t), rr2(x,y,cx,cy/2,Wo/2,cy/2,0)),z,0,Ho);
    d=Math.max(d,-ext(rr2(x,y,cx,cy,iw/2,id/2,ri),z,t,Ho+5));
    if(win) d=Math.max(d,-box3(x,y,z,cx-(iw/2-m),cx+(iw/2-m),cy,Do+5,t+lip,Ho+5));
    d=screwCut(d,x,y,z,holes,sc,-5,cy,tb);
    if(zu) for(const [hx,hz] of holes) d=Math.max(d,-Math.max(Math.hypot(x-hx,z-hz)-zug,cy-y,y-Dt-5));
    if(p.slot) d=Math.max(d,-box3(x,y,z,cx-cw/2,cx+cw/2,cy-id*0.15,Do+5,-5,t+0.01));
    return d; };
  const rs=Math.max(0.01,Math.min(ri,Math.min(iw,id)/2-0.01));
  const L=[`// FILL THE SPACE – Köcher (${p.shape==="eckig"?"eckig":"abgerundet"})`,`// Bauteil ${f2(p.B)} x ${f2(p.T)} x ${f2(p.H)} mm, Spiel ${f2(p.s)} mm`,`$fn = 96;`,
    `wand = ${f2(t)}; rueck = ${f2(tb)}; iw = ${f2(iw)}; id = ${f2(id)}; ri = ${f2(rs)};`,`Wo = ${f2(Wo)}; Do = ${f2(Do)}; Ho = ${f2(Ho)}; cx = ${f2(cx)}; cy = ${f2(cy)};`,``,
    `module rr(w, d, rad) { if (rad > 0.05) offset(r = rad) square([max(w - 2*rad, 0.02), max(d - 2*rad, 0.02)], center = true); else square([w, d], center = true); }`,``,
    `difference() {`,`  linear_extrude(Ho) union() { translate([cx, cy]) rr(Wo, Do, ri + wand); square([Wo, cy]); }`,
    `  translate([0, 0, wand]) linear_extrude(Ho) translate([cx, cy]) rr(iw, id, ri);`];
  if(win) L.push(`  // Sichtfenster vorne, Lippe ${f2(lip)} mm`,`  translate([cx - ${f2(iw/2-m)}, cy, wand + ${f2(lip)}]) cube([${f2(iw-2*m)}, Do, Ho]);`);
  L.push(...screwSCAD(holes,sc,"cy + 1","rueck","cy - rueck"));
  if(zu&&holes.length){ L.push(`  // Zugang zu den Schrauben durch die Vorderwand`); for(const [hx,hz] of holes) L.push(`  translate([${f2(hx)}, cy, ${f2(hz)}]) rotate([-90, 0, 0]) cylinder(d = ${f2(2*zug)}, h = Do);`); }
  if(p.slot) L.push(`  // Kabelschlitz`,`  translate([cx - ${f2(cw/2)}, cy - ${f2(id*0.15)}, -1]) cube([${f2(cw)}, Do, wand + 1.01]);`);
  L.push(`}`);
  const ghost=[{k:"rr",cx,cy,w:p.B,d:p.T,r:Math.max(0,ri-p.s),z0:t,z1:t+p.H}];
  // Flächen für die Beschriftung: vorne auf der Lippe (bzw. der ganzen Vorderwand, wenn sie geschlossen ist) oder seitlich
  const sy1=cy+Do/2-(ri+t)-1.5, schilder={vorne:{ax:"y",dir:1,p:Dt,u0:Math.max(1.5,ri+t),u1:Wo-Math.max(1.5,ri+t),z0:1.5,z1:(win?t+lip:Ho)-1.5,t},
    links:{ax:"x",dir:-1,p:0,u0:1.5,u1:sy1,z0:1.5,z1:Ho-1.5,t}, rechts:{ax:"x",dir:1,p:Wo,u0:1.5,u1:sy1,z0:1.5,z1:Ho-1.5,t}};
  return mountApply({f,bb:[0,Wo,0,Dt,0,Ho],dims:[Wo,Dt,Ho],scad:L.join("\n"),ghost,dir:"Boden unten",warn,screw:plan,arm:cy,schilder,minWand:t},mountParts(p,0,Wo,Ho,tb,warn,cy));
}
