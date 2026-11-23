/* ---------- Drucker-Vorlagen: Bauraum Länge × Breite × Höhe in mm ----------
   Häufig verwendete FDM-Drucker nach Herstellerangaben (Stand 11/2026, aus dem Gedächtnis zusammengestellt –
   vor einer Veröffentlichung noch einmal mit den Datenblättern abgleichen). */
const DRUCKER_VORLAGEN=[
  {id:"bambu-a1-mini", name:"Bambu Lab A1 mini", x:180, y:180, z:180},
  {id:"bambu-a1",      name:"Bambu Lab A1",      x:256, y:256, z:256},
  {id:"bambu-p1s",     name:"Bambu Lab P1S / P1P", x:256, y:256, z:256},
  {id:"bambu-x1c",     name:"Bambu Lab X1 Carbon", x:256, y:256, z:256},
  {id:"prusa-mini",    name:"Prusa MINI+",       x:180, y:180, z:180},
  {id:"prusa-mk4s",    name:"Prusa MK4S",        x:250, y:210, z:220},
  {id:"prusa-core-one",name:"Prusa CORE One",    x:250, y:220, z:270},
  {id:"ender-3-v3-se", name:"Creality Ender-3 V3 SE", x:220, y:220, z:250},
  {id:"creality-k1",   name:"Creality K1",       x:220, y:220, z:250},
  {id:"kobra-3",       name:"Anycubic Kobra 3",  x:250, y:250, z:260},
  {id:"neptune-4",     name:"Elegoo Neptune 4",  x:225, y:225, z:265}
];
