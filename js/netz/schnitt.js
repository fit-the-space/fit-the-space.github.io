/* ---------- Schnitt durch ein Netz ----------
   Idee aus Shape the Scan (zeigeSchnitt): Jedes Dreieck, dessen Ecken auf verschiedenen Seiten der Ebene liegen, liefert
   eine Strecke. Hier zusätzlich: Strecken zu geschlossenen Umrissen verbinden (für poly2 aus formen.js) und den
   Querschnitt entlang einer Achse abtasten, um den Bereich mit gleichbleibendem Querschnitt zu finden (für Strecken). */
const ACHSE={x:0,y:1,z:2};
function schnittStrecken(m,ax,pos){
  const p=m.pos, t=m.idx, [u,w]=[0,1,2].filter(i=>i!==ax), out=[];
  for(let q=0;q<t.length;q+=3){ const pts=[];
    for(let j=0;j<3;j++){ const a=3*t[q+j], b=3*t[q+(j+1)%3], da=p[a+ax]-pos, db=p[b+ax]-pos;
      if((da<0)!==(db<0)){ const s=da/(da-db); pts.push([p[a+u]+s*(p[b+u]-p[a+u]), p[a+w]+s*(p[b+w]-p[a+w])]); } }
    if(pts.length===2) out.push(pts); }
  return out;
}
// Umfang des Querschnitts (Summe der Strecken) – Maß für „gleichbleibend“
function schnittUmfang(m,ax,pos){ let s=0; for(const [a,b] of schnittStrecken(m,ax,pos)) s+=Math.hypot(b[0]-a[0],b[1]-a[1]); return s; }
/* Längster Bereich entlang der Achse, in dem der Querschnitt gleich bleibt (Umfang ±2 %). Liefert {von, bis, mitte}
   in mm (absolut) oder null. Stichproben alle (Länge/80), Ränder (je 2 %) ausgenommen. */
function konstanterBereich(m,ax){
  const b=netzBox(m), L=b[2*ax+1]-b[2*ax], n=80, werte=[];
  for(let i=1;i<n;i++){ const pos=b[2*ax]+L*i/n; werte.push({pos,u:schnittUmfang(m,ax,pos)}); }
  let best=null;
  for(let i=0;i<werte.length;i++){ let j=i; const u0=werte[i].u; if(u0<=0) continue;
    while(j+1<werte.length&&Math.abs(werte[j+1].u-u0)<=0.02*u0) j++;
    const len=werte[j].pos-werte[i].pos; if(!best||len>best.len) best={von:werte[i].pos,bis:werte[j].pos,len}; }
  if(!best||best.len<L/n*1.5) return null;
  return {von:best.von, bis:best.bis, mitte:(best.von+best.bis)/2, laenge:best.len};
}
/* Strecken zu geschlossenen Umrissen verbinden (Endpunkte mit Toleanz tol zusammenführen). Liefert [[ [x,y], … ], …] */
function umrisse(strecken,tol=1e-3){
  const key=pt=>Math.round(pt[0]/tol)+","+Math.round(pt[1]/tol), nach=new Map();
  const add=(a,b)=>{ const k=key(a); if(!nach.has(k)) nach.set(k,[]); nach.get(k).push(b); };
  for(const [a,b] of strecken){ add(a,b); add(b,a); }
  const benutzt=new Set(), loops=[];
  for(const [a,b] of strecken){ const sk=key(a)+"|"+key(b); if(benutzt.has(sk)) continue;
    const loop=[a]; let prev=a, cur=b; benutzt.add(sk); benutzt.add(key(b)+"|"+key(a));
    for(let i=0;i<200000;i++){ loop.push(cur); if(key(cur)===key(a)) break;
      const nb=(nach.get(key(cur))||[]).find(x=>!benutzt.has(key(cur)+"|"+key(x))); if(!nb) break;
      benutzt.add(key(cur)+"|"+key(nb)); benutzt.add(key(nb)+"|"+key(cur)); prev=cur; cur=nb; }
    if(loop.length>3&&key(loop[loop.length-1])===key(a)) loops.push(loop.slice(0,-1)); }
  return loops;
}
const flaeche2=l=>{ let s=0; for(let i=0,j=l.length-1;i<l.length;j=i,i++) s+=(l[j][0]+l[i][0])*(l[j][1]-l[i][1]); return s/2; };
function punktInUmriss(pt,l){ let c=false; for(let i=0,j=l.length-1;i<l.length;j=i,i++){ const a=l[i],b=l[j]; if((a[1]>pt[1])!==(b[1]>pt[1])&&pt[0]<(b[0]-a[0])*(pt[1]-a[1])/(b[1]-a[1])+a[0]) c=!c; } return c; }
/* Oberer Rand eines Kastens: Schnitt knapp unter der Oberkante. Außenumriss = größte Fläche, Innenumriss = größter Umriss,
   der darin liegt (die Öffnung). Vereinfacht auf höchstens 400 Punkte. */
function randOben(m){
  const b=netzBox(m), H=b[5]-b[4];
  for(const tief of [0.6,1.2,2,3]){ if(tief>H/3) break;
    const loops=umrisse(schnittStrecken(m,2,b[5]-tief),0.02).map(l=>vereinfachen2(l,400)).filter(l=>Math.abs(flaeche2(l))>1);
    if(!loops.length) continue;
    loops.sort((x,y)=>Math.abs(flaeche2(y))-Math.abs(flaeche2(x)));
    const aussen=loops[0], innen=loops.slice(1).find(l=>punktInUmriss(l[0],aussen))||null;
    return {aussen, innen, z:b[5]-tief, top:b[5]}; }
  return null;
}
function vereinfachen2(l,max){ if(l.length<=max) return l; const s=Math.ceil(l.length/max), o=[]; for(let i=0;i<l.length;i+=s) o.push(l[i]); return o; }
