/* Nur Entwicklung (Prompt 116): täuscht Supabase im Browser vor, damit sich das Konto-Fenster ohne echtes Konto testen lässt.
   In der geöffneten App (localhost) laden: document.head.append(Object.assign(document.createElement("script"),{src:"tests/konto-mock.js"}))
   Die echten Zugriffsregeln prüft tests/datenbank-test.html. Testkonten: a@example.test / passwort-aaa, admin@example.test / passwort-ccc */
(()=>{
  const echt=window.fetch.bind(window), basis="https://mock.supabase.test";
  const M=window.MOCK={nutzer:{"a@example.test":{id:"aaaaaaaa-0000-4000-8000-000000000001",pw:"passwort-aaa",rolle:"nutzer",ok:true},"admin@example.test":{id:"cccccccc-0000-4000-8000-000000000003",pw:"passwort-ccc",rolle:"admin",ok:true}},teile:[],projekte:[],dateien:new Map(),log:[],kaputt:""};
  const J=(d,s=200)=>new Response(d===null?"":JSON.stringify(d),{status:s});
  const sitz=m=>({access_token:"tok:"+M.nutzer[m].id,refresh_token:"r:"+m,expires_in:3600,user:{id:M.nutzer[m].id,email:m}});
  KONFIG.datenbankUrl=basis; KONFIG.datenbankSchluessel="sb_publishable_test";
  window.fetch=async(u,o={})=>{
    u=String(u&&u.url||u); if(!u.startsWith(basis)) return echt(u,o);
    const url=new URL(u), p=url.pathname, me=o.method||"GET", q=url.searchParams, id=((o.headers||{}).Authorization||"").replace("Bearer tok:",""), b=typeof o.body==="string"?JSON.parse(o.body):null;
    M.log.push(me+" "+p); if(M.kaputt&&(me+" "+p).includes(M.kaputt)) return J({message:"kaputt"},500);
    if(p==="/auth/v1/settings") return J({disable_signup:!!M.zu});
    if(p==="/auth/v1/token"){ if(q.get("grant_type")==="refresh_token") return M.nutzer[b.refresh_token.slice(2)]?J(sitz(b.refresh_token.slice(2))):J({error_code:"refresh_token_not_found"},400);
      const n=M.nutzer[b.email]; if(!n||n.pw!==b.password) return J({error_code:"invalid_credentials"},400); return n.ok?J(sitz(b.email)):J({error_code:"email_not_confirmed"},400); }
    if(p==="/auth/v1/signup"){ M.nutzer[b.email]=M.nutzer[b.email]||{id:crypto.randomUUID(),pw:b.password,rolle:"nutzer",ok:false}; return J({id:"x"}); }
    if(p==="/auth/v1/recover") return J({});
    const ich=Object.entries(M.nutzer).find(([,n])=>n.id===id); if(p==="/auth/v1/logout") return J(null); if(!ich){   // Prompt 238: ohne Anmeldung nur Teile lesen (M.geschlossen=true: wie vor der Freigabe)
      if(!M.geschlossen&&me==="GET"&&p==="/rest/v1/teile") return J(M.teile);
      const f=p.match(/^\/storage\/v1\/object\/authenticated\/(teile\/.+)$/); if(!M.geschlossen&&me==="GET"&&f) return M.dateien.has(f[1])?new Response(M.dateien.get(f[1])):J({error:"not_found"},400);
      return J({code:"42501"},401); }
    if(p==="/auth/v1/user"){ ich[1].pw=b.password; return J({}); }
    const admin=ich[1].rolle==="admin", zid=(q.get("id")||"").replace("eq.","");
    if(p==="/rest/v1/profile") return J([{id,rolle:ich[1].rolle}]);
    if(p==="/rest/v1/teile"){ if(me==="GET") return J(M.teile); if(!admin) return J({code:"42501"},403);
      if(me==="POST"){ const z={id:crypto.randomUUID(),...b}; M.teile.push(z); return J([z],201); } M.teile=M.teile.filter(t=>t.id!==zid); return J(null); }
    if(p==="/rest/v1/projekte"){ const meine=M.projekte.filter(x=>x.nutzer===id&&(!zid||x.id===zid)); if(me==="GET") return J(meine);
      if(me==="POST"){ const z={id:crypto.randomUUID(),nutzer:id,geaendert:new Date().toISOString(),...b}; M.projekte.push(z); return J([z],201); }
      if(me==="PATCH"){ meine.forEach(x=>Object.assign(x,b)); return J(meine); } M.projekte=M.projekte.filter(x=>!meine.includes(x)); return J(null); }
    if(p==="/rest/v1/rpc/konto_loeschen"){ if([...M.dateien.keys()].some(k=>k.startsWith("eigene/"+id))) return J({message:"dateien_vorhanden"},400); M.projekte=M.projekte.filter(x=>x.nutzer!==id); delete M.nutzer[ich[0]]; return J(null); }
    let l; if(l=p.match(/^\/storage\/v1\/object\/list\/(.+)$/)) return J([...M.dateien.keys()].filter(k=>k.startsWith(l[1]+"/"+b.prefix+"/")).map(k=>({id:k,name:k.split("/").pop()})));
    let m; if(m=p.match(/^\/storage\/v1\/object\/authenticated\/(.+)$/)) return M.dateien.has(m[1])?new Response(M.dateien.get(m[1])):J({error:"not_found"},400);
    if(m=p.match(/^\/storage\/v1\/object\/(.+)$/)){ if(me==="DELETE"){ b.prefixes.forEach(x=>M.dateien.delete(m[1]+"/"+x)); return J([]); } M.dateien.set(m[1],o.body); return J({Key:m[1]}); }
    return J({message:"unbekannt "+p},404); };
  kontoStartKnopf();
})();
