/* ---------- Netz einordnen: Was ist das für ein Teil? ----------
   Gleich nach dem Laden schaut die App, was zum Netz passt, damit sie nur sinnvolle Ergänzungen anbietet:
   - Behälter: oben offen (im Schnitt knapp unter der Oberkante gibt es eine Öffnung, mindestens 25 % der Grundfläche)
     und innen hohl (auch auf halber Höhe noch eine Öffnung) → Deckel möglich.
   - Stapelbar: Behälter mit ebenem Boden, dessen Öffnung (minus Spiel) über dem Boden liegt – dann passt ein Fuß, der aus
     der Öffnung abgeleitet ist, in das gleiche Teil darunter. Schalen, die nach oben weiter werden, gehen so nicht.
   - Streckbar: es gibt in einer Richtung einen Bereich mit gleichbleibendem Querschnitt.
   Liefert {behaelter, oeffnung:[b,t], deckel:{ok,grund}, stapelrand:{ok,grund}, strecken:{ok,grund,achse}, text} */
function netzEinordnen(m){
  const b=netzBox(m), d=[b[1]-b[0],b[3]-b[2],b[5]-b[4]], r=randOben(m), out={behaelter:false};
  let innenMitte=false;
  // Hohl? In mindestens einer Höhe (35, 55, 75 %) gibt es innen eine Öffnung. Mehrere Höhen, weil Fenster oder Dome
  // in der Wand den Umriss in einer einzelnen Höhe aufbrechen können.
  if(r&&r.innen) for(const anteilH of [0.35,0.55,0.75]){ const halb=umrisse(schnittStrecken(m,2,b[4]+d[2]*anteilH),0.02).filter(l=>Math.abs(flaeche2(l))>1).sort((x,y)=>Math.abs(flaeche2(y))-Math.abs(flaeche2(x)));
    if(halb.length>1&&halb.slice(1).some(l=>punktInUmriss(l[0],halb[0])&&Math.abs(flaeche2(l))>0.15*Math.abs(flaeche2(halb[0])))){ innenMitte=true; break; } }
  const anteil=r&&r.innen?Math.abs(flaeche2(r.innen))/Math.abs(flaeche2(r.aussen)):0;
  out.behaelter=!!(r&&r.innen&&anteil>=0.25&&innenMitte);
  if(out.behaelter) out.oeffnung=polyMasse(r.innen);
  // Boden: Umriss knapp über z = 0; die Öffnung (0,3 mm Spiel nach innen) muss darin liegen
  let bodenOk=false;
  if(out.behaelter){ const boden=umrisse(schnittStrecken(m,2,b[4]+Math.min(0.6,d[2]*0.05)),0.02).filter(l=>Math.abs(flaeche2(l))>1).sort((x,y)=>Math.abs(flaeche2(y))-Math.abs(flaeche2(x)))[0];
    const fuss=versetzePolygon(r.innen,-0.3);
    bodenOk=!!boden&&fuss.every((pt,i)=>i%4||punktInUmriss(pt,boden)); }
  out.deckel=out.behaelter?{ok:true}:{ok:false,grund:r&&r.innen?"Die Öffnung oben ist zu klein oder das Teil ist innen nicht hohl – ein Deckel ergibt hier keinen Sinn.":"Das Teil ist oben nicht offen – ein Deckel ergibt hier keinen Sinn."};
  out.stapelrand=!out.behaelter?{ok:false,grund:"Gestapelt werden Kästen und Schalen, die oben offen sind. Dieses Teil ist kein Behälter."}
    :bodenOk?{ok:true}:{ok:false,grund:"Die Öffnung oben ist größer als der Boden (das Teil wird nach oben weiter). Ein Fuß aus der Öffnung würde unter dem Boden überstehen – so lässt es sich nicht sicher stapeln."};
  // Strecken: in der längsten Richtung zuerst, sonst in den anderen
  const reihen=[0,1,2].sort((x,y)=>d[y]-d[x]); let st=null;
  for(const ax of reihen){ const k=konstanterBereich(m,ax); if(k&&k.laenge>=Math.max(3,d[ax]*0.08)){ st={ax,k}; break; } }
  out.strecken=st?{ok:true,achse:st.ax}:{ok:false,grund:"Es gibt keinen Bereich, in dem der Querschnitt gleich bleibt. Strecken würde das Teil verzerren (z. B. Bohrungen oder Rundungen)."};
  out.text=out.behaelter?`Erkannt: oben offener Behälter, Öffnung ${out.oeffnung.map(x=>mmDE(Math.round(x))).join(" × ")} mm${out.stapelrand.ok?", stapelbar":""}`
    :"Erkannt: kein Behälter (oben nicht offen)";
  return out;
}
