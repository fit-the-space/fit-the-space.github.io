/* Prompt 242: simplifyMesh aus vereinfachen.js im Hintergrund (siehe vereinfachtFern in js/ui/export.js) */
importScripts("vereinfachen.js"+self.location.search);
self.onmessage=e=>{ const m=simplifyMesh(e.data.mesh,e.data.tol); self.postMessage(m,[m.pos.buffer,m.idx.buffer]); };
