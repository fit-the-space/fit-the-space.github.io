/* ---------- Übergang: Adapter zwischen zwei Anschlüssen (F23, vor der Abnahme vorgezogen) ----------
   Beispiel 3 im Lastenheft: Die alte Düse (Ø 32 mm) passt nicht an den neuen Sauger (Ø 35 mm).
   Zwei Eingaben „Querschnitt“ (A unten, B oben): Form Kreis, Rechteck oder Langloch und das gemessene Maß des Anschlusses.
   Je Anschluss: Steckt der Adapter außen über den Anschluss (gemessen wird außen) oder in ihn hinein (gemessen wird innen)?
   Dazwischen ein Übergang, dessen Schräge höchstens 45° hat – so lässt er sich stehend ohne Stützmaterial drucken.
   Gerechnet als Abstandsfeld wie die Bauteile aus Fill the Space: 2D-Profil je Höhe, zwischen A und B gleitend.
   Querschnitt aus dem Scan folgt später (FRAGE 15). In der Kette ist der Übergang der Grundkörper (siehe kette.js). */
const UEBERGANG_FORMEN=[["kreis","Kreis"],["rechteck","Rechteck"],["langloch","Langloch"]];
const UEBERGANG_ART=[["ueber","Außen drüber"],["in","Innen hinein"]];
const querschnittFelder=(s,titel)=>[
  {k:s+"Form",c:"seg",l:`${titel}: Form`,o:UEBERGANG_FORMEN},
  {row:[{k:s+"B",l:"Durchmesser",lab:v=>v[s+"Form"]==="kreis"?"Durchmesser":"Breite",min:3,max:200,step:0.1},
        {k:s+"H",l:"Höhe",min:3,max:200,step:0.1,show:v=>v[s+"Form"]!=="kreis"}],l:`${titel}: gemessenes Maß`},
  {k:s+"Art",c:"seg",l:`${titel}: Adapter steckt …`,o:UEBERGANG_ART,
   note:v=>v[s+"Art"]==="ueber"?"Miss den Anschluss außen. Der Adapter wird innen so groß plus Spiel.":"Miss den Anschluss innen. Der Adapter wird außen so groß minus Spiel."},
  {k:s+"L",c:"range",l:`${titel}: Länge des Steckendes`,u:"mm",min:5,max:80,step:1}
];
HALTERUNGEN.adapter = {
  name:"Adapter", bereich:"box",
  hint:"Rohrstück zwischen zwei Anschlüssen mit verschiedenem Querschnitt.",
  defaults:{aForm:"kreis",aB:35,aH:20,aArt:"ueber",aL:25, bForm:"kreis",bB:32,bH:20,bArt:"in",bL:25, ue:15,t:2,s:0.2, txt:false},
  fields:[
    ...querschnittFelder("a","Anschluss A (unten)"),
    ...querschnittFelder("b","Anschluss B (oben)"),
    {k:"ue",c:"range",l:"Länge des Übergangs",u:"mm",min:0,max:150,step:1,fmt:(x,v)=>`${mmDE(x)} mm`},
    {k:"t",c:"range",l:"Wandstärke",u:"mm",min:1.2,max:5,step:0.2},
    {k:"s",c:"range",l:"Spiel pro Seite",u:"mm",min:0,max:1,step:0.05,fmt:x=>`${mmDE(x)} mm`}
  ],
  build:p=>buildAdapter(p)
};

/* Innen- und Außenprofil eines Anschlusses: halbe Breite, halbe Höhe, Eckenradius */
function adapterProfil(p,s,warn){
  const form=p[s+"Form"], w=p[s+"B"], h=form==="kreis"?w:p[s+"H"], sp=p.s, t=p.t, ueber=p[s+"Art"]!=="in";
  const r0=form==="kreis"?Infinity:form==="langloch"?Infinity:1;   // rr2 begrenzt den Radius auf die halbe kleinere Seite
  let iw,ih,aw,ah;
  if(ueber){ iw=w/2+sp; ih=h/2+sp; aw=iw+t; ah=ih+t; }
  else { aw=w/2-sp; ah=h/2-sp; iw=aw-t; ih=ah-t; }
  const name=s==="a"?"Anschluss A":"Anschluss B";
  if(iw<1||ih<1){ warn.push(`${name} ist zu klein für ein Steckende mit ${mmDE(t)} mm Wand – innen bliebe kaum Platz. Wandstärke verringern oder „Außen drüber“ wählen.`); iw=Math.max(iw,1); ih=Math.max(ih,1); aw=Math.max(aw,iw+0.8); ah=Math.max(ah,ih+0.8); }
  return {innen:{hw:iw,hh:ih,r:r0===Infinity?Math.min(iw,ih):r0}, aussen:{hw:aw,hh:ah,r:r0===Infinity?Math.min(aw,ah):r0+t}, w, h, ueber, form};
}

function buildAdapter(p){
  const warn=[], A=adapterProfil(p,"a",warn), B=adapterProfil(p,"b",warn);
  // Übergang mindestens so lang wie die größte seitliche Änderung (45°), sonst bräuchte er Stützmaterial
  const delta=Math.max(Math.abs(A.aussen.hw-B.aussen.hw),Math.abs(A.aussen.hh-B.aussen.hh),Math.abs(A.innen.hw-B.innen.hw),Math.abs(A.innen.hh-B.innen.hh));
  const ueMin=Math.ceil(delta*1.05*2)/2;
  let ue=p.ue;
  if(ue<ueMin){ ue=ueMin; warn.push(`Übergang auf ${mmDE(ueMin)} mm verlängert, damit die Schräge höchstens 45° hat und ohne Stützmaterial druckbar bleibt.`); }
  const LA=p.aL, LB=p.bL, H=LA+ue+LB;
  const W=2*Math.max(A.aussen.hw,B.aussen.hw), D=2*Math.max(A.aussen.hh,B.aussen.hh), cx=W/2, cy=D/2;
  const prof=(x,y,q)=>rr2(x,y,cx,cy,q.hw,q.hh,q.r);
  const anteil=z=>z<=LA?0:z>=LA+ue?1:ue>0?(z-LA)/ue:0;
  const f=(x,y,z)=>{
    const a=anteil(z);
    const aussen=a===0?prof(x,y,A.aussen):a===1?prof(x,y,B.aussen):(1-a)*prof(x,y,A.aussen)+a*prof(x,y,B.aussen);
    const innen=a===0?prof(x,y,A.innen):a===1?prof(x,y,B.innen):(1-a)*prof(x,y,A.innen)+a*prof(x,y,B.innen);
    return ext(Math.max(aussen,-innen),z,0,H); };
  const beschr=q=>q.form==="kreis"?`Ø ${mmDE(q.w)} mm`:`${mmDE(q.w)} × ${mmDE(q.h)} mm`;
  return {f,bb:[0,W,0,D,0,H],dims:[W,D,H],dir:"Boden unten",warn,ghost:[],minWand:p.t,
    adapter:{a:beschr(A),b:beschr(B),ue,aUeber:A.ueber,bUeber:B.ueber}};
}
