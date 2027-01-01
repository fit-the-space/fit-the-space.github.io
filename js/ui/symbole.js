/* ---------- Symbole: kleine Strichzeichnungen 24 × 24 (Stil wie in Shape the Scan), Farbe = Schriftfarbe ---------- */
const SYMBOLE={
  masse:'<path d="M3 15l12-12 6 6-12 12z"/><path d="M7 11l2 2M10 8l2 2M13 5l2 2"/>',
  kamera:'<path d="M3 7h4l2-3h6l2 3h4v13H3z"/><circle cx="12" cy="13" r="4"/>',
  netz:'<path d="M12 3l9 16H3z"/><path d="M7.5 11h9M12 3l-4.5 8L12 19l4.5-8z"/>',
  normteil:'<path d="M5 6h14v3H5z"/><path d="M9 9v12h6V9M9 13h6M9 17h6"/>',
  querschnitt:'<circle cx="8" cy="12" r="5"/><path d="M14 7h7v10h-7z"/>',
  raumscan:'<path d="M3 20V8l9-5 9 5v12z"/><path d="M8 20v-6h8v6"/>',
  grundformen:'<circle cx="12" cy="12" r="6"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4"/>',
  strecken:'<path d="M12 4v16"/><path d="M3 12h6M6 9l-3 3 3 3M21 12h-6M18 9l3 3-3 3"/>',
  fach:'<path d="M3 7v13h18V7"/><path d="M7 16h10M7 12h10"/>',   // Prompt 144: offene Box mit liegenden Stücken
  gegenstueck:'<path d="M3 14h7v-4h4v4h7v6H3z"/><path d="M10 4h4v4h-4z"/>',
  vereinigen:'<path d="M4 4h10v10H4z"/><path d="M10 10h10v10H10z"/>',
  aussparung:'<path d="M3 4h18v16H3z"/><path d="M9 9h6v6H9z"/><path d="M9 12H6M15 12h3"/>',
  abziehen:'<path d="M4 4h16v16H4z"/><circle cx="12" cy="12" r="4"/>',
  versetzen:'<path d="M7 7h10v10H7z"/><path d="M3 3h18v18H3z" stroke-dasharray="2 2"/>',
  unterteilen:'<path d="M3 5h18v14H3zM12 5v14M3 12h18"/>',
  fase:'<path d="M4 20V10h8l8-6v16z"/><path d="M12 10l-4 4" stroke-dasharray="2 2"/>',
  uebergang:'<path d="M4 6h6v12H4zM14 8h6v8h-6zM10 6l4 2M10 18l4-2"/>',
  glaetten:'<path d="M3 15c3-4 5 2 9-2s6 2 9-2"/><path d="M3 19h18"/>',
  spiegeln:'<path d="M12 3v18" stroke-dasharray="2 2"/><path d="M9 6L4 18h5zM15 6l5 12h-5z"/>',
  box:'<path d="M3 8h18v12H3z"/><path d="M3 8l3-4h12l3 4"/>',
  schale:'<path d="M3 11h18v7H3zM9 11v7M15 11v7"/>',
  koecher:'<path d="M6 4v16h12V9"/><path d="M6 9h12"/><path d="M3 4h3"/>',
  konsole:'<path d="M4 3v18h3V10h13V7H7"/>',
  leiste:'<path d="M3 9h18v6H3z"/><circle cx="7" cy="12" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="17" cy="12" r="1.5"/>',
  wandplatte:'<path d="M2 6h20v12H2z"/><path d="M9 10h6M12 10v5"/><circle cx="5.2" cy="12" r=".9"/><circle cx="18.8" cy="12" r=".9"/>',
  formhalter:'<path d="M4 3v18h15v-9H4"/><path d="M8 12V6.5a3.5 3.5 0 0 1 7 0V12"/>',
  fuss:'<path d="M3 16h18v4H3zM7 10h10v6H7z"/>',
  deckel:'<path d="M3 8h18v3H3z"/><path d="M5 11v3M19 11v3M3 16h18v5H3z"/>',
  stapelrand:'<path d="M4 3h16v7H4zM6 10v2h12v-2M4 13h16v8H4z"/>',
  befestigung:'<path d="M3 3v18"/><path d="M3 12h12M11 9l4 3-4 3"/><path d="M17 8v8"/>',
  beschriftung:'<path d="M4 18L8 6l4 12M5.5 14h5"/><path d="M15 18v-6a3 3 0 0 1 6 0v6M15 15h6"/>',
  scharnier:'<circle cx="12" cy="12" r="3"/><path d="M3 12h6M15 12l6-5"/>',
  verbinder:'<path d="M3 8h8v8H3zM13 8h8v8h-8z"/><path d="M9 12h6"/>',
  laden:'<path d="M12 4v11M7 11l5 5 5-5M5 20h14"/>',
  // Prompt 269: Knöpfe am ausgewählten Teil im Kasten und an der Wand
  bearbeiten:'<path d="M4 20l1-4L16 5l3 3L8 19z"/>',
  duplizieren:'<path d="M9 9h11v11H9z"/><path d="M15 9V4H4v11h5"/>',
  drehen:'<path d="M20 12a8 8 0 1 1-2.5-5.8"/><path d="M20 3v5h-5"/>',
  stapeln:'<path d="M5 4h14v7H5zM5 13h14v7H5z"/>',
  entfernen:'<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5"/>',
  hinein:'<path d="M3 12v8h18v-8"/><path d="M12 3v11M8 10l4 4 4-4"/>',
  speichern:'<path d="M4 4h12l4 4v12H4z"/><path d="M8 4v5h7V4M8 20v-6h8v6"/>',
  teilen:'<path d="M5 11v9h14v-9"/><path d="M12 3v12M8 7l4-4 4 4"/>'
};
// Gefüllt gezeichnet: Als Schriftzeichen (▶) macht das iPhone daraus ein blaues Emoji (Prompt 120)
const SYMBOL_PLAY='<svg class="sym" viewBox="0 0 24 24" aria-hidden="true" fill="currentColor" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M7 4.5v15l12-7.5z"/></svg>';
const symbol=id=>SYMBOLE[id]?`<svg class="sym" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${SYMBOLE[id]}</svg>`:"";
