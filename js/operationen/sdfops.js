/* ---------- Operationen über das Abstandsfeld (Etappe 3, Teil 2): Fase, Bohrung, Fuß/Wandplatte ----------
   Netze (Scans, STL) werden dafür im Hintergrund in ein Abstandsfeld umgerechnet (feld-worker.js) und nach der Operation
   wieder in Dreiecke (polygonize). Die Genauigkeit hängt an der Rasterweite (meist 0,35–1 mm) – das sagt die Prüfung. */

/* Fase unter Überhängen: nur unter den gemeldeten Überhang-Stellen (ueberhang() in pruefung.js, kleine Stellen wie die
   Oberseite von Löchern zählen dort nicht). Je Stelle wird ihre Fläche von oben gesehen auf ein Raster gelegt. Von der
   freien Kante (dort, wo darunter nichts ist) wird nach innen gemessen; unter jeder Rasterzelle entsteht ein Keil, der
   1,3-mal so tief reicht wie dieser Abstand (gut 50°) – an der Wand am tiefsten, an der freien Kante null. Stellen ohne freie Kante sind
   Brücken über einen Spalt (z. B. Türhaken über der Tür) und bekommen keine Fase, sonst würde der Spalt zugefüllt.
   Druckrichtung: nur „Boden unten“. Liefert {f, stellen, bruecken}. */
function faseAnwenden(f,mesh,model,hRaster,maxTief=40){
  if(model.dir!=="Boden unten") return {f,stellen:0,bruecken:0,nichtBoden:true};
  const u=ueberhang(mesh,model,hRaster); if(!u.stellen.length) return {f,stellen:0,bruecken:0};
  const p=mesh.pos, t=mesh.idx, keile=[], ungeeignet=[]; let bruecken=0;
  for(const s of u.stellen){
    // Raster über die Stelle (von oben gesehen), Weite h
    let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9; for(const k of s.tri) for(let j=0;j<3;j++){ const A=3*t[3*k+j]; x0=Math.min(x0,p[A]); x1=Math.max(x1,p[A]); y0=Math.min(y0,p[A+1]); y1=Math.max(y1,p[A+1]); }
    const h=Math.max(0.3,Math.min(hRaster,Math.max(x1-x0,y1-y0)/200)), nx=Math.ceil((x1-x0)/h)+3, ny=Math.ceil((y1-y0)/h)+3, ox=x0-h, oy=y0-h;
    const zl=new Float32Array(nx*ny).fill(NaN);
    // Dreiecke von oben auf das Raster legen (Schwerpunkt-Test je Zelle), Höhe der Unterseite merken
    for(const k of s.tri){ const A=3*t[3*k],B=3*t[3*k+1],C=3*t[3*k+2];
      const bx0=Math.floor((Math.min(p[A],p[B],p[C])-ox)/h), bx1=Math.ceil((Math.max(p[A],p[B],p[C])-ox)/h), by0=Math.floor((Math.min(p[A+1],p[B+1],p[C+1])-oy)/h), by1=Math.ceil((Math.max(p[A+1],p[B+1],p[C+1])-oy)/h);
      const d=(p[B+1]-p[C+1])*(p[A]-p[C])+(p[C]-p[B])*(p[A+1]-p[C+1]); if(Math.abs(d)<1e-12) continue;
      for(let j=Math.max(0,by0);j<=Math.min(ny-1,by1);j++) for(let i=Math.max(0,bx0);i<=Math.min(nx-1,bx1);i++){ const X=ox+i*h, Y=oy+j*h;
        const l1=((p[B+1]-p[C+1])*(X-p[C])+(p[C]-p[B])*(Y-p[C+1]))/d, l2=((p[C+1]-p[A+1])*(X-p[C])+(p[A]-p[C])*(Y-p[C+1]))/d, l3=1-l1-l2;
        if(l1<-0.2||l2<-0.2||l3<-0.2) continue; const z=l1*p[A+2]+l2*p[B+2]+l3*p[C+2], c=j*nx+i; if(isNaN(zl[c])||z<zl[c]) zl[c]=z; } }
    // Freie Kante: Zelle der Stelle, deren Nachbar nicht zur Stelle gehört und unter dem kein Material ist
    const dist=new Float32Array(nx*ny).fill(1e9); let frei=0;
    for(let j=0;j<ny;j++) for(let i=0;i<nx;i++){ const c=j*nx+i; if(isNaN(zl[c])) continue;
      for(const [di,dj] of [[1,0],[-1,0],[0,1],[0,-1]]){ const a=i+di,b=j+dj, n=b*nx+a; if(a>=0&&b>=0&&a<nx&&b<ny&&!isNaN(zl[n])) continue;
        // frei nur, wenn auch ein Stück weiter und etwas tiefer kein Material ist (sonst gilt die Wand knapp daneben als frei)
        // und nur, wenn dort auch darüber nichts ist – sonst ist es bloß eine Lücke im Raster mitten in der Stelle
        let leer=f(ox+a*h,oy+b*h,zl[c]+Math.max(h,0.5))>0; if(leer) for(const s of [1,2,3]) for(const dz of [0.5,1,2]) if(f(ox+(i+s*di)*h,oy+(j+s*dj)*h,zl[c]-Math.max(h*dz,0.4))<=0) leer=false;
        if(leer){ dist[c]=h/2; frei++; break; } } }
    if(!frei){ bruecken++; continue; }
    // Abstand von der freien Kante innerhalb der Stelle (2D-Chamfer)
    const nb=[[-1,0,h],[0,-1,h],[-1,-1,h*Math.SQRT2],[1,-1,h*Math.SQRT2]];
    for(let j=0;j<ny;j++) for(let i=0;i<nx;i++){ const c=j*nx+i; if(isNaN(zl[c])) continue; for(const [di,dj,w] of nb){ const a=i+di,b=j+dj; if(a<0||b<0||a>=nx) continue; const n=b*nx+a; if(!isNaN(zl[n])&&dist[n]+w<dist[c]) dist[c]=dist[n]+w; } }
    for(let j=ny-1;j>=0;j--) for(let i=nx-1;i>=0;i--){ const c=j*nx+i; if(isNaN(zl[c])) continue; for(const [di,dj,w] of nb){ const a=i-di,b=j-dj; if(a<0||b>=ny||a>=nx) continue; const n=b*nx+a; if(!isNaN(zl[n])&&dist[n]+w<dist[c]) dist[c]=dist[n]+w; } }
    // Prompt 78: Nur sinnvolle Fasen. (1) Liegt im Keil schon Material (z. B. der Boden unter dem Deckel einer offenen
    // Kartenbox), würde die Fase den Hohlraum ausfüllen. (2) Bräuchte die Schräge mehr als maxTief, ist der Überhang zu
    // breit – der Keil würde abgeschnitten und ein Klotz. Beides: keine Fase, die Prüfung rät zu Stützen im Slicer.
    let dmax=0, proben=0, treffer=0; const schritt=Math.max(1,Math.round(2/h));
    for(let j=0;j<ny;j++) for(let i=0;i<nx;i++){ const c=j*nx+i; if(isNaN(zl[c])||dist[c]>=1e8) continue; if(dist[c]>dmax) dmax=dist[c];
      if(i%schritt||j%schritt) continue; const tief=Math.min(dist[c]*1.3,maxTief); if(tief<Math.max(3*h,2)) continue; proben++;
      for(const a of [0.35,0.6,0.85,1]){ const z=zl[c]-tief*a; if(zl[c]-z<Math.max(2*h,1.2)) continue; if(f(ox+i*h,oy+j*h,z)<=0){ treffer++; break; } } }
    const breite=dmax*1.3>maxTief, hohl=proben>=4&&treffer/proben>0.15;
    if(hohl||breite){ ungeeignet.push({grund:hohl?"hohl":"breit", frei:dmax}); continue; }
    keile.push({ox,oy,h,nx,ny,zl,dist,x0:ox,x1:ox+(nx-1)*h,y0:oy,y1:oy+(ny-1)*h});
  }
  if(!keile.length) return {f,stellen:0,bruecken,ungeeignet};
  // Keil als Abstandsfunktion: innen, wenn 0 ≤ (Unterseite − z) ≤ Abstand zur freien Kante (höchstens maxTief)
  const g=(x,y,z)=>{ let best=1e9;
    for(const K of keile){ if(x<K.x0||x>K.x1||y<K.y0||y>K.y1) continue; const i=Math.round((x-K.ox)/K.h), j=Math.round((y-K.oy)/K.h), c=j*K.nx+i;
      // 1,3 × Abstand ≈ 52° statt genau 45°: sonst zählt die Fasenfläche durch das Rechenraster selbst als Überhang
      if(isNaN(K.zl[c])) continue; const tief=Math.min(K.dist[c]*1.3,maxTief), d=K.zl[c]-z;
      const v=Math.max(d-tief,-d-0.3)*Math.SQRT1_2; if(v<best) best=v; }
    return best; };
  return {f:(x,y,z)=>Math.min(f(x,y,z),g(x,y,z)), stellen:keile.length, bruecken, ungeeignet};
}
/* Zeilen für die Prüfung zum Ergebnis von faseAnwenden (Box und Netz gleich) */
function faseInfo(r){
  if(r.nichtBoden) return [[false,"Fase nur bei Druck mit dem Boden unten","Dieses Teil wird anders gedruckt (z. B. seitlich wegen der Haken); dafür gibt es noch keine Fase."]];
  const z=[], u=r.ungeeignet||[], n=x=>`${x} Überhang-Stelle${x>1?"n":""}`;
  if(r.stellen) z.push([true,`Fase unter ${n(r.stellen)}${r.bruecken?` (${r.bruecken} Brücke${r.bruecken>1?"n":""} ohne Fase)`:""}`]);
  else if(!u.length) z.push([true,r.bruecken?"Nur Brücken über Spalte – dort keine Fase":"Keine Überhänge, die eine Fase brauchen"]);
  if(u.length){ const hohl=u.some(x=>x.grund==="hohl"), frei=Math.round(Math.max(...u.map(x=>x.frei)));
    z.push([false,`Fase an ${n(u.length)} nicht möglich – Stützstruktur nötig`,
      (hohl?"Unter dem Überhang liegt weiteres Material, z. B. der Boden einer offenen Box. Eine Schräge würde den Hohlraum dazwischen ausfüllen."
           :`Der Überhang ragt etwa ${mmDE(frei)} mm frei hinaus. Eine Schräge darunter wäre über ${mmDE(Math.round(frei*1.3))} mm hoch und ein großer Klotz.`)
      +" Diese Stelle bleibt deshalb ohne Fase. Schalte im Slicer die Stützstruktur ein (sie wird nach dem Druck abgebrochen) oder leg das Teil anders hin. Steht die Fase nur dafür im Bauplan, kannst du sie entfernen."]); }
  return z;
}
/* ---------- Bohrung erkennen ----------
   Prompt 275: Zuerst mit Schnitten quer zur Achse. Ein Loch ist dort ein runder Innenumriss. Entlang der Achse wird gemessen, wo er
   gleich bleibt (gerades Loch) und wo er weiter wird (Senkung). Geschätzt aus den Flächen um den Klick (bohrungSchaetzen) kippte die
   Achse an einer Senkung um bis zu 45°, und der Durchmesser war viel zu groß.
   Liefert {punkt, achse, r, senk} oder {fehler}; punkt = Mitte des geraden Teils, senk = größter Radius der Senkung (0 = keine). */
// Kreis durch einen Umriss: Mitte (Schwerpunkt der Fläche) und Radius (gleiche Fläche); null, wenn er nicht rund ist
function kreisVon(l){ let F=0, sx=0, sy=0; const [ox,oy]=l[0];
  l.forEach((p,i)=>{ const q=l[(i+1)%l.length], ax=p[0]-ox, ay=p[1]-oy, bx=q[0]-ox, by=q[1]-oy, k=ax*by-bx*ay; F+=k/2; sx+=(ax+bx)*k/6; sy+=(ay+by)*k/6; });
  if(Math.abs(F)<.5) return null; const c=[ox+sx/F,oy+sy/F], r=Math.sqrt(Math.abs(F)/Math.PI); let a=0, g=0;
  l.forEach((p,i)=>{ const q=l[(i+1)%l.length], w=Math.hypot(q[0]-p[0],q[1]-p[1]); a+=w*(Math.hypot((p[0]+q[0])/2-c[0],(p[1]+q[1])/2-c[1])-r)**2; g+=w; });
  return Math.sqrt(a/g)<=Math.max(.08,.03*r)?{c,r}:null; }
/* Das Loch am Klickpunkt P, gemessen entlang der Hauptachse ax. null = hier kein rundes Loch; {nurSenkung:true} = nirgends gerade */
function lochMessen(mesh,ax,P){
  const U=[0,1,2].filter(i=>i!==ax), p=U.map(i=>P[i]), bb=netzBox(mesh); let K=null;
  for(const ab of [0,.6,-.6,1.5,-1.5]){ const z=P[ax]+ab+1.3e-4, S=innenUmrisse(mesh,ax,z);   // daneben: Klick dicht an der Kante
    // Der nächste Umriss zählt: Ist das eine Außenkante (Zapfen, Rohr von außen), ist es kein Loch
    let l=null, d=.6+Math.abs(ab); for(const q of S.alle){ const e=Math.abs(poly2(...p,q)); if(e<d){ d=e; l=q; } }
    const k=l&&S.innen.includes(l)&&kreisVon(l); if(k){ K={...k,z}; break; } }
  if(!K) return null;
  const st=.2, rund=z=>{ let b=null; for(const l of innenUmrisse(mesh,ax,z).innen){ if(!punktInUmriss(K.c,l)) continue; const k=kreisVon(l); if(k&&Math.hypot(k.c[0]-K.c[0],k.c[1]-K.c[1])<.35+.05*K.r&&(!b||k.r<b.r)) b=k; } return b&&{...b,z}; };
  // Profil in beide Richtungen: bis das Loch aufhört, höchstens 30 mm; ein langes gerades Stück muss nicht ganz abgetastet werden
  const weg=r=>{ const o=[]; let gleich=0, vor=K; for(let z=K.z+r*st;Math.abs(z-K.z)<30&&z>bb[2*ax]&&z<bb[2*ax+1];z+=r*st){ const k=rund(z); if(!k) break; o.push(k); gleich=Math.abs(k.r-vor.r)<.03?gleich+st:0; vor=k; if(gleich>8) break; } return o; };
  const Q=[...weg(-1).reverse(),K,...weg(1)], hier=Q.indexOf(K), tol=r=>Math.max(.06,.015*r);
  // Gerade Stücke: Schnitte hintereinander mit gleichem Radius, mindestens 0,4 mm
  const G=[]; for(let i=0;i<Q.length;){ let j=i, mn=Q[i].r, mx=mn; while(j+1<Q.length){ const r=Q[j+1].r, a=Math.min(mn,r), b=Math.max(mx,r); if(b-a>2*tol(a)||Math.abs(r-Q[j].r)>tol(a)) break; mn=a; mx=b; j++; }
    if((j-i)*st>=.39) G.push({i,j}); i=j+1; }
  if(!G.length) return {nurSenkung:true};
  // Auf die Wand geklickt: dieses Stück. Auf die Senkung: das nächste Stück, das enger ist als die Klickstelle; gibt es keins
  // (Klick auf den Grund eines Sacklochs), das nächste überhaupt
  const mittel=g=>{ const L=Q.slice(g.i,g.j+1).map(q=>q.r).sort((a,b)=>a-b); return L[L.length>>1]; };
  const weite=g=>Math.min(Math.abs(g.i-hier),Math.abs(g.j-hier)), naechstes=L=>L.sort((a,b)=>weite(a)-weite(b))[0];
  const g=G.find(g=>g.i<=hier&&hier<=g.j)||naechstes(G.filter(g=>mittel(g)<K.r+.02))||naechstes(G);
  const r=mittel(g), T=Q.slice(g.i,g.j+1), m=[0,1].map(i=>T.reduce((s,q)=>s+q.c[i],0)/T.length), punkt=[0,0,0], a=T[0], b=T[T.length-1], weit=Math.max(...Q.map(q=>q.r));
  punkt[U[0]]=m[0]; punkt[U[1]]=m[1]; punkt[ax]=(a.z+b.z)/2;
  return {punkt,r,senk:weit>Math.max(r+.6,1.25*r)?weit:0,neigung:[(b.c[0]-a.c[0])/(b.z-a.z),(b.c[1]-a.c[1])/(b.z-a.z)],lang:b.z-a.z}; }
/* Achse aus dem ganzen Ring um den Klick: vom angeklickten Dreieck über gemeinsame Kanten weiter, solange die Fläche höchstens 30°
   abknickt. Auf Zylinder und Kegel liegen die Normalen auf einem Kreis; die Achse steht senkrecht darauf. */
function ringAchse(mesh,P){
  const p=mesh.pos, t=mesh.idx, n=t.length/3, N=q=>{ const A=3*t[3*q],B=3*t[3*q+1],C=3*t[3*q+2], ux=p[B]-p[A],uy=p[B+1]-p[A+1],uz=p[B+2]-p[A+2],vx=p[C]-p[A],vy=p[C+1]-p[A+1],vz=p[C+2]-p[A+2], x=uy*vz-uz*vy, y=uz*vx-ux*vz, z=ux*vy-uy*vx, l=Math.hypot(x,y,z)||1e-12; return [x/l,y/l,z/l,l/2]; };
  // angeklicktes Dreieck: P liegt (fast) in seiner Fläche und innerhalb seiner drei Kanten
  let s=-1, best=1e9; for(let q=0;q<n;q++){ const V=[0,1,2].map(j=>{ const a=3*t[3*q+j]; return [p[a],p[a+1],p[a+2]]; }); if([0,1,2].some(i=>Math.min(V[0][i],V[1][i],V[2][i])>P[i]+1||Math.max(V[0][i],V[1][i],V[2][i])<P[i]-1)) continue;
    const m=N(q); let d=Math.abs(m[0]*(P[0]-V[0][0])+m[1]*(P[1]-V[0][1])+m[2]*(P[2]-V[0][2]));
    for(let j=0;j<3;j++){ const a=V[j], b=V[(j+1)%3], e=[b[0]-a[0],b[1]-a[1],b[2]-a[2]], k=[e[1]*m[2]-e[2]*m[1],e[2]*m[0]-e[0]*m[2],e[0]*m[1]-e[1]*m[0]], l=Math.hypot(...k)||1; d=Math.max(d,(k[0]*(P[0]-a[0])+k[1]*(P[1]-a[1])+k[2]*(P[2]-a[2]))/l); }
    if(d<best){ best=d; s=q; } }
  if(s<0) return null;
  const nah=q=>{ const A=3*t[3*q],B=3*t[3*q+1],C=3*t[3*q+2]; return [0,1,2].every(i=>Math.min(p[A+i],p[B+i],p[C+i])<P[i]+25&&Math.max(p[A+i],p[B+i],p[C+i])>P[i]-25); }, kante=new Map(), key=(a,b)=>a<b?a*1e7+b:b*1e7+a;
  for(let q=0;q<n;q++) if(nah(q)) for(let j=0;j<3;j++){ const k=key(t[3*q+j],t[3*q+(j+1)%3]); if(kante.has(k)) kante.get(k).push(q); else kante.set(k,[q]); }
  const da=new Map([[s,N(s)]]), L=[s]; for(let i=0;i<L.length&&L.length<20000;i++){ const q=L[i], m=da.get(q); for(let j=0;j<3;j++) for(const o of kante.get(key(t[3*q+j],t[3*q+(j+1)%3]))||[]){ if(da.has(o)) continue; const k=N(o); if(m[0]*k[0]+m[1]*k[1]+m[2]*k[2]<.866) continue; da.set(o,k); L.push(o); } }
  const c=[0,0,0]; let g=0; for(const m of da.values()){ for(let i=0;i<3;i++) c[i]+=m[3]*m[i]; g+=m[3]; }
  const M=[[0,0,0],[0,0,0],[0,0,0]]; for(const m of da.values()) for(let a=0;a<3;a++) for(let b=0;b<3;b++) M[a][b]+=m[3]*(m[a]-c[a]/g)*(m[b]-c[b]/g);
  return eigenKleinster(M); }
function bohrungFinden(mesh,P){
  const aus=(B,punkt,achse)=>({punkt:punkt.map(v=>Math.round(v*100)/100),achse:achse.map(v=>Math.round(v*1e4)/1e4),r:Math.round(B.r*100)/100,...(B.senk?{senk:Math.round(B.senk*100)/100}:{})});
  let senkung=false;
  for(const ax of [2,1,0]){ const B=lochMessen(mesh,ax,P); if(B&&B.r) return aus(B,B.punkt,[0,1,2].map(i=>i===ax?1:0)); senkung=senkung||!!B; }
  // Schräges Loch: Netz so drehen, dass die Achse z ist; aus den Mitten der Schnitte die Achse einmal nachstellen
  let a=senkung?null:ringAchse(mesh,P);
  for(let i=0;a&&i<3;i++){ const e1=Math.abs(a[0])<.9?[0,-a[2],a[1]]:[-a[2],0,a[0]], l=Math.hypot(...e1); e1.forEach((v,j)=>e1[j]=v/l); const e2=[a[1]*e1[2]-a[2]*e1[1],a[2]*e1[0]-a[0]*e1[2],a[0]*e1[1]-a[1]*e1[0]];
    const hin=(x,y,z)=>[x*e1[0]+y*e1[1]+z*e1[2],x*e2[0]+y*e2[1]+z*e2[2],x*a[0]+y*a[1]+z*a[2]], q=mesh.pos, pos=new Float32Array(q.length); for(let j=0;j<q.length;j+=3) pos.set(hin(q[j],q[j+1],q[j+2]),j);
    const B=lochMessen({pos,idx:mesh.idx},2,hin(...P)); if(!B) break; if(!B.r){ senkung=true; break; }
    const neig=Math.hypot(...B.neigung); if(i<2&&neig>.003&&neig<.3&&B.lang>1){ const n=[0,1,2].map(j=>a[j]+B.neigung[0]*e1[j]+B.neigung[1]*e2[j]), k=Math.hypot(...n); a=n.map(v=>v/k); continue; }
    return aus(B,[0,1,2].map(j=>B.punkt[0]*e1[j]+B.punkt[1]*e2[j]+B.punkt[2]*a[j]),a); }
  if(senkung) return {fehler:"Hier ist nur eine Senkung, darunter wurde kein gerades Loch gefunden. Vergrößern lassen sich nur gerade, runde Löcher."};
  return bohrungSchaetzen(mesh,P); }
/* Ersatzweg, wenn kein ringsum geschlossener, runder Umriss da ist (z. B. eine zur Seite offene Bohrung oder ein sehr rauer Scan):
   Dreiecke um den Klickpunkt sammeln; die Achse steht senkrecht auf ihren Normalen (kleinster Eigenwert der Normalen-
   Streuung); Mittelpunkt und Radius per Kreisanpassung in der Ebene quer zur Achse. Eine Bohrung ist es nur, wenn die
   Flächen zur Achse hin zeigen (hohl), nicht davon weg (Zapfen). Liefert {punkt, achse, r} oder {fehler}. */
function eigenKleinster(M){ // symmetrische 3×3-Matrix, Jacobi-Verfahren
  const A=M.map(r=>r.slice()), V=[[1,0,0],[0,1,0],[0,0,1]];
  for(let it=0;it<30;it++){ let p=0,q=1; for(const [a,b] of [[0,1],[0,2],[1,2]]) if(Math.abs(A[a][b])>Math.abs(A[p][q])){ p=a; q=b; }
    if(Math.abs(A[p][q])<1e-12) break; const th=(A[q][q]-A[p][p])/(2*A[p][q]), t=Math.sign(th||1)/(Math.abs(th)+Math.sqrt(th*th+1)), c=1/Math.sqrt(t*t+1), s=t*c;
    for(let k=0;k<3;k++){ const akp=A[k][p], akq=A[k][q]; A[k][p]=c*akp-s*akq; A[k][q]=s*akp+c*akq; }
    for(let k=0;k<3;k++){ const apk=A[p][k], aqk=A[q][k]; A[p][k]=c*apk-s*aqk; A[q][k]=s*apk+c*aqk; }
    for(let k=0;k<3;k++){ const vkp=V[k][p], vkq=V[k][q]; V[k][p]=c*vkp-s*vkq; V[k][q]=s*vkp+c*vkq; } }
  let m=0; for(let i=1;i<3;i++) if(A[i][i]<A[m][m]) m=i; return [V[0][m],V[1][m],V[2][m]]; }
function bohrungSchaetzen(mesh,P){
  const p=mesh.pos, t=mesh.idx;
  for(const R of [4,7,11]){
    const tri=[]; for(let q=0;q<t.length;q+=3){ const A=3*t[q],B=3*t[q+1],C=3*t[q+2], cx=(p[A]+p[B]+p[C])/3, cy=(p[A+1]+p[B+1]+p[C+1])/3, cz=(p[A+2]+p[B+2]+p[C+2])/3;
      if(Math.hypot(cx-P[0],cy-P[1],cz-P[2])>R) continue;
      const ux=p[B]-p[A],uy=p[B+1]-p[A+1],uz=p[B+2]-p[A+2],vx=p[C]-p[A],vy=p[C+1]-p[A+1],vz=p[C+2]-p[A+2]; let nx=uy*vz-uz*vy, ny=uz*vx-ux*vz, nz=ux*vy-uy*vx; const L=Math.hypot(nx,ny,nz); if(L<1e-9) continue;
      tri.push({c:[cx,cy,cz],n:[nx/L,ny/L,nz/L],w:L/2}); }
    if(tri.length<8) continue;
    // Achse nur aus Flächen, die ähnlich stehen wie die angeklickte Wand (sonst ziehen z. B. viele kleine Dreiecke der
    // Deckfläche nahe der Oberkante die Achse schief)
    let n0=null, dmin=1e9; for(const x of tri){ const d=Math.hypot(x.c[0]-P[0],x.c[1]-P[1],x.c[2]-P[2]); if(d<dmin){ dmin=d; n0=x.n; } }
    const M=[[0,0,0],[0,0,0],[0,0,0]]; for(const x of tri){ if(x.n[0]*n0[0]+x.n[1]*n0[1]+x.n[2]*n0[2]<0.3) continue; for(let a=0;a<3;a++) for(let b=0;b<3;b++) M[a][b]+=x.w*x.n[a]*x.n[b]; }
    let ax=eigenKleinster(M);
    // fast achsparallel (bis 16°)? Dann genau achsparallel – die Teile sind nach dem Laden ausgerichtet, und bei verrauschten
    // Scans kippt die geschätzte Achse sonst leicht (Abnahme F16: 14° bei einem Scan mit 0,1 mm Rauschen)
    const gr=ax.map(Math.abs), ia=gr.indexOf(Math.max(...gr)); if(gr[ia]>0.96) ax=[0,1,2].map(i=>i===ia?1:0);
    const seite=tri.filter(x=>Math.abs(x.n[0]*ax[0]+x.n[1]*ax[1]+x.n[2]*ax[2])<0.35);
    if(seite.length<6) continue;
    // Ebene quer zur Achse: Basis e1, e2
    const e1=Math.abs(ax[0])<0.9?[0,-ax[2],ax[1]]:[-ax[2],0,ax[0]]; const l1=Math.hypot(...e1); e1.forEach((v,i)=>e1[i]=v/l1);
    const e2=[ax[1]*e1[2]-ax[2]*e1[1],ax[2]*e1[0]-ax[0]*e1[2],ax[0]*e1[1]-ax[1]*e1[0]];
    // Kreis nach Kåsa: x² + y² + D x + E y + F = 0 (kleinste Quadrate, 3×3)
    const S=[[0,0,0],[0,0,0],[0,0,0]], r=[0,0,0];
    for(const x of seite){ const u=x.c[0]*e1[0]+x.c[1]*e1[1]+x.c[2]*e1[2], v=x.c[0]*e2[0]+x.c[1]*e2[1]+x.c[2]*e2[2], z=-(u*u+v*v), row=[u,v,1];
      for(let a=0;a<3;a++){ for(let b=0;b<3;b++) S[a][b]+=x.w*row[a]*row[b]; r[a]+=x.w*row[a]*z; } }
    const det=m=>m[0][0]*(m[1][1]*m[2][2]-m[1][2]*m[2][1])-m[0][1]*(m[1][0]*m[2][2]-m[1][2]*m[2][0])+m[0][2]*(m[1][0]*m[2][1]-m[1][1]*m[2][0]);
    const D0=det(S); if(Math.abs(D0)<1e-12) continue;
    const loes=[0,1,2].map(i=>det(S.map((row,a)=>row.map((v,b)=>b===i?r[a]:v)))/D0);
    const cu=-loes[0]/2, cv=-loes[1]/2, rr=Math.sqrt(Math.max(0,cu*cu+cv*cv-loes[2]));
    if(!(rr>0.5&&rr<R*1.2)) continue;
    // Mittelpunkt in 3D (auf Höhe des Klickpunkts entlang der Achse)
    const a0=P[0]*ax[0]+P[1]*ax[1]+P[2]*ax[2], m=[0,1,2].map(i=>cu*e1[i]+cv*e2[i]+a0*ax[i]);
    // hohl? Normalen zeigen zur Achse hin
    let innen=0; for(const x of seite){ const d=[m[0]-x.c[0],m[1]-x.c[1],m[2]-x.c[2]], dd=d[0]*x.n[0]+d[1]*x.n[1]+d[2]*x.n[2]-(d[0]*ax[0]+d[1]*ax[1]+d[2]*ax[2])*(x.n[0]*ax[0]+x.n[1]*ax[1]+x.n[2]*ax[2]); innen+=dd>0?x.w:-x.w; }
    if(innen<=0) return {fehler:"Das ist keine Bohrung, sondern ein Zapfen oder eine Außenrundung."};
    return {punkt:m.map(v=>Math.round(v*100)/100), achse:ax.map(v=>Math.round(v*1e4)/1e4), r:Math.round(rr*100)/100};
  }
  return {fehler:"Hier wurde keine Bohrung erkannt. Bitte direkt auf die Innenwand einer runden Bohrung klicken."};
}
// Abstand von der Lochwand bis zur Außenseite des Teils (kleinster Wert rundum), für den Randabstand
function randAbstand(f,punkt,achse,r){
  const ax=achse, e1=Math.abs(ax[0])<0.9?[0,-ax[2],ax[1]]:[-ax[2],0,ax[0]], l1=Math.hypot(...e1); e1.forEach((v,i)=>e1[i]=v/l1);
  const e2=[ax[1]*e1[2]-ax[2]*e1[1],ax[2]*e1[0]-ax[0]*e1[2],ax[0]*e1[1]-ax[1]*e1[0]];
  // Auf halber Tiefe der Bohrung messen: Wand (knapp außerhalb der Lochwand) entlang der Achse nach oben und unten abtasten
  const wandPunkt=t=>[0,1,2].map(i=>punkt[i]+ax[i]*t+e1[i]*(r+0.6));
  // Liegt der Startpunkt nicht im Material (z. B. Mitte einer hohlen Box, die Bohrung geht nur durch den Boden), erst entlang
  // der Achse die nächste Stelle mit Wand suchen (Prompt 36: sonst „Rand nur 0,3 mm“ für ein Loch mitten im Boden)
  let t0=0; if(!(f(...wandPunkt(0))<0)){ t0=null; for(let s=0.25;s<=120&&t0===null;s+=0.25){ if(f(...wandPunkt(-s))<0) t0=-s; else if(f(...wandPunkt(s))<0) t0=s; } if(t0===null) return Infinity; }
  let lo=t0, hi=t0; while(lo>t0-60&&f(...wandPunkt(lo-0.25))<0) lo-=0.25; while(hi<t0+60&&f(...wandPunkt(hi+0.25))<0) hi+=0.25;
  const mitte=[0,1,2].map(i=>punkt[i]+ax[i]*(lo+hi)/2);
  // Ausgang durch Deck- oder Bodenfläche (Normale fast parallel zur Achse) zählt nicht als Rand – nur seitliche Außenflächen
  const grad=q=>{ const h=0.2; return [0,1,2].map(i=>{ const a=q.slice(), b=q.slice(); a[i]+=h; b[i]-=h; return f(...a)-f(...b); }); };
  let min=Infinity;
  for(let w=0;w<360;w+=10){ const c=Math.cos(w*Math.PI/180), s=Math.sin(w*Math.PI/180), dir=[0,1,2].map(i=>c*e1[i]+s*e2[i]);
    for(let s2=r+0.3;s2<r+25;s2+=0.25){ const q=[0,1,2].map(i=>mitte[i]+dir[i]*s2); if(f(q[0],q[1],q[2])>0){
      const g=grad(q), gl=Math.hypot(...g)||1; if(Math.abs((g[0]*ax[0]+g[1]*ax[1]+g[2]*ax[2])/gl)<0.7) min=Math.min(min,s2-r); break; } } }
  return min;
}
