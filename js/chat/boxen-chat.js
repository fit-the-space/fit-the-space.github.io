/* ---------- Chat: mehrere Boxen in verschiedenen Größen (Prompt 271) ----------
   „4 Boxen in unterschiedlicher Größe“: Das Sprachmodell schlägt dafür mehrere Grundkörper vor oder nur eine Box. Ein Bauplan hat aber
   genau einen Grundkörper; verschiedene Größen stehen im Kasten (state.plan.box.items, je Teil eigene Werte). Die App macht daraus:
   den Bauplan einer Box und im Kasten so viele Boxen, wie verlangt – mit den genannten Maßen oder mit vorgeschlagenen, die zusammen
   eine Kiste füllen. Im Schritt Anpassen gehen „Box 2 soll 80 mm lang sein“ und „Die Kiste ist innen 30 × 20 cm groß“ ohne KI-Dienst. */
const SATZ_MAX=20, SATZ_BOX="(?:box|kiste|schale|behälter)";
// „lang“, „Breite“, „höher“ … mit der Zahl daneben → {l,b,h,d} in mm. Jede Zahl gilt nur einmal.
function worteMasse(t){ t=String(t||""); const m={}, zahl=x=>parseFloat(x.replace(",","."));
  const Z=[...t.matchAll(/(\d{1,4}(?:[.,]\d+)?)\s*(mm|cm)?(?![\d])/gi)].map(x=>({n:zahl(x[1]),u:(x[2]||"").toLowerCase(),a:x.index,e:x.index+x[0].trimEnd().length}));
  Z.forEach((z,i)=>{ const u=z.u||(Z.slice(i).find(y=>y.u)||{}).u||(/\bcm\b/i.test(t)?"cm":"mm"); z.mm=Math.round(z.n*(u==="cm"?10:1)*10)/10; });
  for(const w of t.matchAll(/(breit|schmal|dick|tief|lang|läng|kürz|hoch|hoh|höh|niedrig|flach)[a-zäöü]*/gi)){ const art={breit:"b",schmal:"b",dick:"d",tief:"d",lang:"l",läng:"l",kürz:"l",hoch:"h",hoh:"h",höh:"h",niedrig:"h",flach:"h"}[w[1].toLowerCase()], ende=w.index+w[0].length;
    const davor=()=>Z.find(z=>!z.weg&&z.e<=w.index&&/^\s*$/.test(t.slice(z.e,w.index))), danach=()=>Z.find(z=>!z.weg&&z.a>=ende&&/^\s*(?:ist|sind|beträgt|auf|von|um|etwa|ca\.?|[:=])?\s*(?:etwa|ca\.?)?\s*$/i.test(t.slice(ende,z.a)));
    const z=/^[A-ZÄÖÜ]/.test(w[0])?danach()||davor():davor()||danach(); if(z&&m[art]==null){ z.weg=true; m[art]=z.mm; if(/^(schmaler|kürzer|niedriger|flacher)/i.test(w[0])) m.minus=true; } }
  return m; }
// „eine 10 × 10 cm, zwei 5 × 10 cm“ → [{L,B,H?,n}] in mm; Fächer („3 × 2 Fächer“) sind keine Maße
function groessenAusText(t){ const z="(\\d{1,3}(?:[.,]\\d+)?)", M=[...t.matchAll(new RegExp(`(?<![\\d.,])${z}\\s*(mm|cm)?\\s*[x×]\\s*${z}\\s*(mm|cm)?(?:\\s*[x×]\\s*${z}\\s*(mm|cm)?)?(?!\\s*(?:\\S+\\s+)?(?:fäch|fach))`,"gi"))];
  const u=M.map(m=>(m[6]||m[4]||m[2]||"").toLowerCase()); if(!u.some(Boolean)) return []; let ende=0;
  return M.map((m,i)=>{ const f=(u[i]||u.slice(i).find(Boolean)||u.find(Boolean))==="cm"?10:1, w=x=>Math.round(parseFloat(x.replace(",","."))*f*10)/10, davor=t.slice(ende,m.index); ende=m.index+m[0].length;
    const zahl=[...davor.matchAll(new RegExp(`(?:^|[^a-zäöüß\\d.,])${ZAHL_RE}(?![a-zäöüß\\d.,]|\\s*(?:mm|cm))`,"gi"))].pop(); return {L:w(m[1]),B:w(m[3]),...(m[5]?{H:w(m[5])}:{}),n:zahl&&zahlVon(zahl[1])||1}; }); }
// Innenmaß der Kiste, Schachtel oder Schublade: dieselbe Erkennung wie bei „Schublade“ (Prompt 217)
const kisteAusText=t=>schubladeAusText(String(t||"").replace(/(^|[^a-zäöüß])(?:kiste|schachtel|kasten|karton)(?![a-zäöüß])/gi,"$1Schublade"));
const VERSCHIEDEN_RE=/unterschiedlich|verschieden/i, GROESSE_RE=/groß|größe|maß|läng|lang|breit|höh|hoch|unterschiedliche[nr]?\s+(?:box|kist)|verschiedene[nr]?\s+(?:box|kist)/i;
/* Eine Kiste L × B auf n Boxen verschiedener Größe aufteilen: immer die längere Seite teilen, der erste Teil ist etwas größer.
   schritt: auf ganze 5 mm runden (Vorschlag) oder auf 1 mm (Kiste mit festem Maß). Liefert [{x,y,l,b}], größte zuerst. */
function kisteTeilen(L,B,n,schritt){ const out=[], teil=(x,y,l,b,n)=>{ if(n<2){ out.push({x,y,l,b}); return; }
    const a=Math.ceil(n/2), f=n%2?a/n:0.6, r=z=>Math.round(z*f/schritt)*schritt;
    if(l>=b){ const q=r(l); teil(x,y,q,b,a); teil(x+q,y,l-q,b,n-a); } else { const q=r(b); teil(x,y,l,q,a); teil(x,y+q,l,b-q,n-a); } };
  teil(0,0,L,B,n); return out.sort((p,q)=>q.l*q.b-p.l*p.b); }

/* ---------- Neuer Satz Boxen ---------- */
/* Vor dem Übernehmen: Sind mehrere Boxen verschiedener Größe gemeint? Dann bleibt im Vorschlag eine Box (mit allen Zusätzen), die Größen
   kommen getrennt zurück: {liste:[{L,B,H}]} oder {n} (Größen schlägt die App vor), dazu kiste und hoch. Sonst null. */
function satzVorbereiten(d,ort,text){ const kv=d.kette; if(!kv||!(kv.glieder||[]).length) return null;
  const istBox=g=>BOX_GRUND.includes(g.id), B=kv.glieder.filter(istBox), alle=kv.glieder.filter(g=>KAT_B[g.id]&&KAT_B[g.id].art==="grundkoerper");
  if(alle.length!==B.length||(ort==="anpassen"&&boxenGlied(state.kette))) return null;
  const zusammen=()=>{ const da=new Set(), eins={...B[0],werte:(B[0]||{}).werte||[]}; kv.glieder=kv.glieder.filter(g=>istBox(g)?g===B[0]:!da.has(g.id)&&da.add(g.id)).map(g=>g===B[0]?eins:g); return eins; };
  // Gegenstände, jeder in einer eigenen Box: eine Schachtel mit mehreren Boxen (Prompt 262)
  if(kv.lage==="gegenstand"){ for(const g of kv.glieder) if(g.id==="unterteilen") for(const w of g.werte||[]) if((w.name==="nx"||w.name==="ny")&&!(w.zahl>0)) w.zahl=1;   // „0 × 3“ vom Sprachmodell heißt 1 × 3
    const jede=/(?:^|[^a-zäöüß])(?:jede[nmrs]?|je|pro)(?![a-zäöüß]).{0,40}(?:eigene[nmrs]?|eine[nr]?|separate[nr]?)\s+(?:[a-zäöüß]+\s+)?box/i.test(text)&&B.length, zahl=jede&&new RegExp(`(?:^|[^a-zäöüß\\d.,])${ZAHL_RE}\\s+(?!mm|cm|[x×])(?:[a-zäöüß]+\\s+){0,3}?[a-zäöüß]+[,.:;]?\\s+(?:und\\s+|die\\s+)?(?:jede|je|pro)`,"i").exec(text);
    const anz=Math.max(B.length,zahl?zahlVon(zahl[1]):0); if(anz>1){ const n=Math.min(SATZ_MAX,anz); zusammen().werte=[]; let b=1; for(let i=1;i*i<=n;i++) if(n%i===0) b=i; const a=Math.min(BOXEN_MAX,n/b);
      kv.glieder=[...kv.glieder.filter(g=>g.id!=="unterteilen"),{id:"unterteilen",werte:[{name:"nx",zahl:a,text:""},{name:"ny",zahl:b,text:""}]}]; } return null; }
  if(kv.lage==="modell") return null;
  const kiste=kisteAusText(text), rest=kiste?kiste.rest:text, hoch=worteMasse(rest).h, zahlen=zahlenAus(rest), box=/box|kiste|schale|behälter/i.test(text);
  const ausText=box?groessenAusText(rest):[], verschieden=VERSCHIEDEN_RE.test(text)&&GROESSE_RE.test(text)&&box&&!/fäch|fach(?!boden)/i.test(text);
  const werteVon=g=>{ const o={}; for(const w of g.werte||[]) if(["L","B","H"].includes(w.name)&&w.zahl>0) o[w.name]=w.zahl; return o; };
  let liste=null;
  if(ausText.length>1||(ausText.length===1&&B.length>1&&ausText[0].n>1)) liste=ausText.flatMap(({n,...g})=>Array(n).fill(g));
  else if(B.length>1){ const L=B.map(werteVon), genannt=L.some(g=>[g.L,g.B,g.H].some(z=>zahlen.has(z))); if(genannt||!verschieden) liste=L; }
  const n=liste?0:verschieden?stueckzahlAusText(rest)||stueckzahlAusText(text)||(B.length>1?B.length:/boxen|kisten|schalen/i.test(text)?4:0):0;
  if(!liste&&n<2) return null;
  const basis=zusammen(); basis.werte=basis.werte.filter(w=>!["L","B","H"].includes(w.name)&&!(["fx","fy"].includes(w.name)&&!/fäch|fach/i.test(text)));
  kv.glieder=kv.glieder.filter(g=>g.id!=="unterteilen");
  const P=state.plan.box; return {liste:liste?liste.slice(0,SATZ_MAX):null,n:Math.min(SATZ_MAX,n),kiste,hoch,ersetzen:ort==="anpassen"&&P.items.length>0&&gleicheTeile().length===P.items.length}; }

const masseText=v=>[v.L,v.B].map(x=>mmDE(x)).join(" × ");   // geschütztes Leerzeichen: kein Umbruch im Maß
// Größen aufzählen; gleiche zusammen („2 × 50 × 50“). Bei vielen nur kleinste und größte.
function groessenText(V){ const gl=V.every(v=>v.H===V[0].H), t=v=>masseText(v)+(gl?"":" × "+mmDE(v.H)), Z=new Map(); for(const v of V) Z.set(t(v),(Z.get(t(v))||0)+1);
  const A=[...Z].map(([m,n])=>n>1?`${n}-mal ${m}`:m), s=[...V].sort((a,b)=>a.L*a.B-b.L*b.B);
  return (A.length>6?`von ${t(s[0])} bis ${t(s[s.length-1])}`:A.join(", ").replace(/, ([^,]*)$/," und $1"))+" mm"+(gl?`, ${mmDE(V[0].H)} mm hoch`:""); }
// Nach dem Übernehmen: die Boxen in den Kasten stellen
function satzBauen(S,d,erg,ort){ const k=state.kette, g=grundVon(k); if(erg.abgelehnt||!g||!BOX_GRUND.includes(g.b)) return;
  const P=state.plan.box, grenze=[]; if(S.ersetzen){ P.items=[]; P.sel=P.edit=null; } const waren=P.items.length, kiste=S.kiste;
  k.anzahl=1; erg.anzahlNeu=false; erg.unveraendert=false; erg.uebernommen=true; erg.abweichungen=erg.abweichungen.filter(a=>!/^Stückzahl /.test(a));
  let soll=S.liste, platz=null, H=S.hoch||(kiste&&kiste.H?kiste.H-1:0), vorschlag=null;
  if(!soll){ // Größen vorschlagen: in die genannte Kiste – oder in eine gedachte, die zu kleinen Boxen passt
    if(kiste){ const KL=Math.round(kiste.L), KB=Math.round(kiste.B); platz=kisteTeilen(KL,KB,S.n,1); soll=platz.map(q=>({L:q.l-1,B:q.b-1})); }
    else { const a=Math.max(100,Math.round(Math.sqrt(S.n*6400*4/3)/20)*20), b=Math.max(80,Math.round(a*0.75/20)*20); platz=kisteTeilen(a,b,S.n,5); soll=platz.map(q=>({L:q.l,B:q.b})); vorschlag=[a,b]; }
    if(!H) H=40; }
  const typ=state.type, grundwerte=clone(state.v[typ]);
  if(!waren){ if(kiste){ P.L=Math.min(5000,Math.round(kiste.L)); P.B=Math.min(5000,Math.round(kiste.B)); if(kiste.H) P.H=Math.max(10,Math.round(kiste.H)); } else if(vorschlag){ P.L=vorschlag[0]+2; P.B=vorschlag[1]+2; P.H=Math.max(50,H+2); } shownArt=null; }
  P.edit=null; P.on=true; const fertig=[], ids=[];
  for(const [i,s] of soll.entries()){ state.type=typ; state.v[typ]=clone(grundwerte); const e={abweichungen:grenze}, w={...s}; if(H&&(w.H==null||S.liste&&S.hoch)) w.H=H;
    werteSetzen({id:g.b,werte:Object.entries(w).map(([name,zahl])=>({name,zahl,text:""}))},e); const v=clone(state.v[typ]); if(v.r!=null) state.v[typ].r=v.r=Math.min(v.r,Math.floor(Math.min(v.L,v.B)/4));
    addItem({type:typ,v,rot:0}); const it=P.items[P.items.length-1]; if(!it||ids.includes(it.id)) break; ids.push(it.id); fertig.push(it.v);
    if(platz&&!waren){ it.a=platz[i].x; it.b=platz[i].y; } }
  // Sind Boxen wegen der kleinsten möglichen Maße größer als ihr Platz, rücken sie auseinander
  const R=P.items.map(planRect); if(platz&&!waren&&R.some((r,i)=>R.some((o,j)=>j>i&&hit(r,o)))) boxenAuseinander();
  P.gleich=boxenAlleSame()&&P.items.length>1?undefined:false; if(P.gleich===undefined) delete P.gleich;
  planMsg=""; const groesste=ids[fertig.reduce((m,v,i)=>v.L*v.B>fertig[m].L*fertig[m].B?i:m,0)]; selectItem(groesste); planCamera();
  if(matchMedia("(max-width: 820px)").matches){ P.edit=groesste; P.on=false; planCamera(); erg.imKasten=true; }   // am Handy verdeckt der Kasten die Antwort
  for(const a of new Set(grenze)) if(!erg.abweichungen.includes(a)) erg.abweichungen.push(a);
  const n=fertig.length, gleichG=fertig.every(v=>v.L===fertig[0].L&&v.B===fertig[0].B&&v.H===fertig[0].H);
  d.antwort=`Hier ${n>1?"sind":"ist"} ${n} Boxen${gleichG?"":" in verschiedenen Größen"}: ${groessenText(fertig)}.`
    +(vorschlag?` Das ist ein Vorschlag für eine Kiste mit ${mmDE(vorschlag[0]+2)} × ${mmDE(vorschlag[1]+2)} mm innen. Ist deine anders, schreib mir ihr Maß.`
      :platz?` Sie füllen zusammen deine ${mmDE(kiste.L)} × ${mmDE(kiste.B)} mm.${kiste.H||S.hoch?"":" Die Höhe ist angenommen, trag sie bei „Maße“ ein."}`:"")
    +` Im Kasten tippst du eine Box an, um nur sie zu ändern.`
    +(waren?` ${waren>1?`Die ${waren} Boxen von vorher liegen`:"Die Box von vorher liegt"} noch im Kasten.`:""); }

/* ---------- Schritt Anpassen: eine bestimmte Box ändern, Kiste neu aufteilen ---------- */
const ORDNUNG={erste:1,zweite:2,dritte:3,vierte:4,"fünfte":5,sechste:6,siebte:7,achte:8,neunte:9,zehnte:10};
// Welche Boxen sind gemeint? [{nr:[2,3], art:"box"|"gruppe", a, e}]
function boxNennungen(t){ const out=[];
  for(const m of t.matchAll(/(^|[^a-zäöüß])(box|boxen|gruppe|gruppen|teil|teile)\s*(?:nr\.?|nummer)?\s*(\d{1,2}(?:\s*(?:,|und|&)\s*\d{1,2})*)(?![\d.,]*\d|\s*(?:mm|cm|x|×|%|fäch|stück))/gi)) out.push({nr:m[3].match(/\d+/g).map(Number),art:/^[gt]/i.test(m[2])?"gruppe":"box",a:m.index+m[1].length,e:m.index+m[0].length});
  for(const m of t.matchAll(new RegExp(`(${Object.keys(ORDNUNG).join("|")})[nrs]?\\s+(box|gruppe)(?![a-zäöüß])`,"gi"))) out.push({nr:[ORDNUNG[m[1].toLowerCase()]],art:/^g/i.test(m[2])?"gruppe":"box",a:m.index,e:m.index+m[0].length});
  return out.sort((p,q)=>p.a-q.a); }
// Maße aus einem Satzteil: {L,B,H} und ob sie dazukommen („10 mm länger“)
function teilMasseLesen(t){ const x=masseAusText(t)||(()=>{ const g=groessenAusText(t)[0]; return g?[g.L,g.B]:null; })(); if(x) return {m:{L:x[0],B:x[1],...(x[2]?{H:x[2]}:{})},dazu:0};
  const w=worteMasse(t), m={}; if(w.l!=null) m.L=w.l; if(w.b!=null) m.B=w.b; else if(w.d!=null) m.B=w.d; if(w.h!=null) m.H=w.h; if(!Object.keys(m).length) return null;
  const mehr=/\d\s*(?:mm|cm)?\s*(?:länger|breiter|höher|tiefer|kürzer|schmaler|niedriger|flacher)|(?:länger|breiter|höher|tiefer|kürzer|schmaler|niedriger|flacher)\s+um\s/i.test(t)&&!/auf\s+\d/i.test(t); return {m,dazu:mehr?(w.minus?-1:1):0}; }
/* Liefert {nachricht} (erledigt, keine Anfrage nötig), {text} (Box ausgewählt, der Rest geht an das Sprachmodell) oder null (nichts davon). */
function boxBefehl(text){ if(state.page!=="box"||!grundVon(state.kette)) return null; const P=state.plan.box, x=boxenGlied(state.kette), N=boxNennungen(text);
  const fertig=(t,ab)=>({nachricht:{von:"app",ort:"anpassen",text:t,uebernommen:!!ab,abweichungen:ab?[...new Set(ab)]:[]}});
  if(!N.length){ // „Die Kiste ist innen 30 × 20 × 6 cm groß“: verschieden große Boxen neu verteilen
    const K=P.items.length>1&&!boxenAlleSame()&&!P.items.some(i=>i.stack||!BOX_GRUND.includes((i.v||{})._grund||"box"))&&!/boxen|deckel|fäch|stapel/i.test(text)?kisteAusText(text):null; if(!K) return null;
    verlaufMerken(true); const ab=[], platz=kisteTeilen(Math.round(K.L),Math.round(K.B),P.items.length,1), I=P.items.map(i=>[i,i.v.L*i.v.B]).sort((a,b)=>b[1]-a[1]).map(q=>q[0]), vorher=P.on?P.sel:P.edit;
    P.L=Math.min(5000,Math.round(K.L)); P.B=Math.min(5000,Math.round(K.B)); if(K.H) P.H=Math.max(10,Math.round(K.H)); P.gleich=false; shownArt=null;
    I.forEach((it,i)=>{ itemSetzen(it,{L:platz[i].l-1,B:platz[i].b-1,...(K.H?{H:K.H-1}:{})},ab); it.rot=0; it.a=platz[i].x; it.b=platz[i].y; });
    const R=P.items.map(planRect); if(R.some((r,i)=>R.some((o,j)=>j>i&&hit(r,o)))) boxenAuseinander();
    const wer=P.items.find(i=>i.id===vorher)||I[0]; if(P.on) P.sel=wer.id; else P.edit=wer.id; selectItem(wer.id); planCamera();
    return fertig(`Der Kasten ist jetzt ${[K.L,K.B,...(K.H?[K.H]:[])].map(z=>mmDE(z)).join(" × ")} mm groß, die ${P.items.length} Boxen füllen ihn: ${groessenText(I.map(i=>i.v))}.`,ab); }
  const imPlan=x&&N.every(q=>q.art==="box"), zahl=imPlan?boxenZahl(x):P.items.length; if(!imPlan&&zahl<2) return null;
  const falsch=N.flatMap(q=>q.nr).find(n=>n<1||n>zahl); if(falsch!==undefined) return fertig(`Eine Box ${falsch} gibt es nicht. Es sind ${zahl}, die Nummern stehen ${imPlan?"im Plan":"im Kasten"}.`);
  // Jeder Satzteil gehört zur Box davor; steht das Maß vor der ersten Box, gehört es zu ihr
  const teile=N.map((q,i)=>({nr:q.nr,lesen:teilMasseLesen((i?"":text.slice(0,q.a)+" ")+text.slice(q.e,i+1<N.length?N[i+1].a:undefined))})), alleNr=[...new Set(teile.flatMap(q=>q.nr))];
  const anderes=/deckel|stapel|fäch|fach|schrift|text|loch|löcher|griff|wand|rund|boden|lösch|entfern|weg\b/i.test(text);
  for(let i=teile.length-2;i>=0;i--) if(!teile[i].lesen) teile[i].lesen=teile[i+1].lesen;   // „Box 1 und Box 2 sollen 60 mm hoch sein“
  if(anderes||teile.some(q=>!q.lesen)){ if(alleNr.length!==1) return fertig("Das mache ich für eine Box nach der anderen. Schreib mir zuerst, was sich an der ersten ändern soll.");
    if(imPlan){ boxWahl=alleNr[0]-1; return null; }
    const it=P.items[alleNr[0]-1]; verlaufMerken(true); P.gleich=false; if(!P.on) P.edit=it.id; selectItem(it.id); const q=N[0]; return {text:text.slice(0,q.a)+"die Box"+text.slice(q.e)}; }
  verlaufMerken(true); const ab=[];
  if(imPlan){ const v=state.v[state.type], g=grundVon(state.kette), hinweis=[];
    for(const q of teile) for(const n of q.nr) for(const [s,z] of Object.entries(q.lesen.m)){ const M=boxenMasse(x,v), i=n-1, feld={L:"l",B:"b"}[s], neu=a=>q.lesen.dazu?a+q.lesen.dazu*z:z;
      if(s==="H"){ werteSetzen({id:g.b,werte:[{name:"H",zahl:neu(v.H),text:""}]},{abweichungen:ab}); hinweis.push("Die Höhe gilt für alle Boxen."); }
      else if((s==="L"?M.nx:M.ny)<2) hinweis.push(`Die ${s==="L"?"Länge":"Breite"} ist hier die der ganzen Schachtel, du stellst sie bei „Maße“ ein.`);
      else { const w=Math.max(M.min,neu(M.box[i][feld])); boxMassSetzen(x,i,feld,w); const jetzt=boxenMasse(x,v).box[i][feld]; if(Math.abs(jetzt-neu(M.box[i][feld]))>0.06) ab.push(`${s==="L"?"Länge":"Breite"} von Box ${n}: ${mmDE(neu(M.box[i][feld]))} → ${mmDE(Math.round(jetzt*10)/10)} mm, mehr geht in der Schachtel nicht`); } }
    boxWahl=alleNr[0]-1; boxMeldung=""; renderAll(); const M=boxenMasse(x,v);
    return fertig(alleNr.map(n=>`Box ${n} ist jetzt ${[M.box[n-1].l,M.box[n-1].b,v.H].map(z=>mmDE(Math.round(z*10)/10)).join(" × ")} mm groß.`).join(" ")+` Die Schachtel bleibt ${masseText(v)} mm groß${teile.some(q=>q.lesen.m.L||q.lesen.m.B)?", die anderen Boxen gleichen das aus":""}.`+(hinweis.length?" "+[...new Set(hinweis)].join(" "):""),ab); }
  P.gleich=false; for(const q of teile) for(const n of q.nr){ const it=P.items[n-1], m={}; for(const [s,z] of Object.entries(q.lesen.m)) m[s]=q.lesen.dazu?it.v[s]+q.lesen.dazu*z:z; itemSetzen(it,m,ab); }
  boxenAuseinander(); const it=P.items[alleNr[0]-1]; if(!P.on) P.edit=it.id; selectItem(it.id);
  const eng=P.items.map(planRect), auf=eng.some((r,i)=>!r.it.stack&&(r.a+r.w>P.L+0.01||r.b+r.h>P.B+0.01||eng.some((o,j)=>j!==i&&!o.it.stack&&hit(r,o))));
  return fertig(alleNr.map(n=>`Box ${n} ist jetzt ${masseText(P.items[n-1].v)} × ${mmDE(P.items[n-1].v.H)} mm groß.`).join(" ")+" Die anderen bleiben, wie sie sind."+(auf?" Im Kasten ist dafür nicht genug Platz: Mach ihn größer oder eine andere Box kleiner.":""),ab); }
// Maße eines Teils im Kasten setzen, mit den Grenzen der Regler
function itemSetzen(it,m,ab){ const P=state.plan.box; if(P.on) P.sel=it.id; else P.edit=it.id; state.type=it.type; state.v[it.type]=clone(it.v); bauHolen(it);
  werteSetzen({id:grundVon(state.kette).b,werte:Object.entries(m).map(([name,zahl])=>({name,zahl,text:""}))},{abweichungen:ab}); it.v=clone(state.v[state.type]); }
