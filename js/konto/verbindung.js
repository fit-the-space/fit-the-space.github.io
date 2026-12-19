/* ---------- Verbindung zur Datenbank (Supabase, Frankfurt; Prompt 116) ----------
   Anmeldung, Tabellen und Dateien über die offene Schnittstelle von Supabase, ohne zusätzliche Bibliothek.
   Vor dem Öffnen der Datenbank oder einer Modellsuche geht keine Anfrage an Supabase. Wer was darf, entscheidet allein die
   Datenbank (datenbank/schema.sql); der Schlüssel in konfig.js ist öffentlich und erlaubt ohne Anmeldung nur, die Teile zu lesen.
   Im Browser liegt nur die Sitzung (localStorage „fit-the-space-konto“), nie das Passwort. */
const DB={sitzung:null, rolle:"nutzer", erneuert:null};
const DB_STORE="fit-the-space-konto";
const dbBereit=()=>!!(KONFIG.datenbankUrl&&KONFIG.datenbankSchluessel);
try{ const s=JSON.parse(localStorage.getItem(DB_STORE)||"null"); if(s&&s.access_token&&s.refresh_token&&s.user) DB.sitzung=s; }catch(e){}
function dbSitzung(s){
  DB.sitzung=s?{access_token:s.access_token,refresh_token:s.refresh_token,ablauf:Date.now()+(+s.expires_in||3600)*1000,user:{id:s.user.id,email:s.user.email}}:null;
  if(!s) DB.rolle="nutzer";
  try{ if(s) localStorage.setItem(DB_STORE,JSON.stringify(DB.sitzung)); else localStorage.removeItem(DB_STORE); }catch(e){}
}
// Meldungen der Schnittstelle in einfachen Worten
function dbFehlerText(status,d){
  const c=String(d&&(d.error_code||d.code||d.error)||""), m=String(d&&(d.msg||d.message||d.error_description)||"");
  if(/invalid_credentials|invalid_grant/.test(c)) return "E-Mail oder Passwort stimmt nicht.";
  if(/email_not_confirmed/.test(c)) return "Bitte zuerst den Link in der Bestätigungs-Mail anklicken.";
  if(/weak_password/.test(c)) return "Das Passwort ist zu einfach. Nimm mindestens 10 Zeichen.";
  if(/same_password/.test(c)) return "Das ist schon dein Passwort.";
  if(/signup_disabled/.test(c)) return "Neue Konten sind gerade nicht möglich.";
  if(/email_address_(invalid|not_authorized)|validation_failed/.test(c)) return "An diese E-Mail-Adresse kann keine Mail geschickt werden.";
  if(/projekte_voll/.test(m)) return "Dein Konto ist voll (20 Projekte). Lösch zuerst ein altes.";
  if(/dateien_vorhanden/.test(m)) return "Es sind noch Dateien da. Versuch es noch einmal.";
  if(status===429||/rate_limit/.test(c)) return "Zu viele Versuche. Warte kurz und versuch es noch einmal.";
  if(status===413||/too large|maximum allowed size/i.test(m)) return "Die Datei ist zu groß.";
  if(status===401||status===403||c==="42501"||/row-level security/i.test(m)) return "Das ist mit deinem Konto nicht erlaubt.";
  return "Die Datenbank ist gerade nicht erreichbar. Versuch es später noch einmal.";
}
async function dbAnfrage(weg,{methode="GET",daten,roh,kopf={},token,art="json"}={}){
  const h={apikey:KONFIG.datenbankSchluessel,...kopf}; if(token) h.Authorization="Bearer "+token;
  if(daten!==undefined) h["Content-Type"]="application/json";
  const ctl=new AbortController(), uhr=setTimeout(()=>ctl.abort(),45000); let r;
  try{ r=await fetch(KONFIG.datenbankUrl.replace(/\/$/,"")+weg,{method:methode,headers:h,body:roh||(daten!==undefined?JSON.stringify(daten):undefined),signal:ctl.signal,cache:"no-store",credentials:"omit"});
    if(!r.ok){ const d=await r.json().catch(()=>null), f=new Error(dbFehlerText(r.status,d)); f.status=r.status; throw f; }
    if(art==="blob") return await r.blob();
    const t=await r.text(); return t?JSON.parse(t):null;
  }catch(e){ if(e.status) throw e; throw new Error("Keine Verbindung zur Datenbank. Prüf die Internetverbindung."); }
  finally{ clearTimeout(uhr); }
}
// Gültiges Zugangszeichen: kurz vor Ablauf erneuern. Mehrere Anfragen warten auf dieselbe Erneuerung.
async function dbToken(){
  if(!DB.sitzung) throw new Error("Bitte zuerst anmelden.");
  if(DB.sitzung.ablauf-Date.now()>60000) return DB.sitzung.access_token;
  if(!DB.erneuert) DB.erneuert=dbAnfrage("/auth/v1/token?grant_type=refresh_token",{methode:"POST",daten:{refresh_token:DB.sitzung.refresh_token}})
    .then(s=>{ dbSitzung(s); return s.access_token; })
    .catch(e=>{ if(e.status>=400&&e.status<500&&e.status!==429){ dbSitzung(null); throw new Error("Deine Anmeldung ist abgelaufen. Bitte melde dich neu an."); } throw e; })
    .finally(()=>{ DB.erneuert=null; });
  return DB.erneuert;
}
const dbMit=async(weg,o={})=>dbAnfrage(weg,{...o,token:await dbToken()});
// Prompt 238: Teile lesen geht auch ohne Anmeldung. Ist eine alte Anmeldung abgelaufen, geht es ohne sie weiter.
const dbFrei=async(weg,o={})=>{ let token; if(DB.sitzung) try{ token=await dbToken(); }catch(e){ if(DB.sitzung) throw e; } return dbAnfrage(weg,{...o,token}); };

/* ---------- Konto ---------- */
const dbRuecksprung=()=>"?redirect_to="+encodeURIComponent(location.origin+location.pathname);
async function dbAnmelden(email,password){ const s=await dbAnfrage("/auth/v1/token?grant_type=password",{methode:"POST",daten:{email,password}}); dbSitzung(s); await dbRolle(); }
// Ist die Registrierung in Supabase gerade offen? („Allow new users to sign up“)
const dbRegistrierungOffen=async()=>{ const s=await dbAnfrage("/auth/v1/settings"); return !!s&&s.disable_signup===false; };
const dbRegistrieren=(email,password)=>dbAnfrage("/auth/v1/signup"+dbRuecksprung(),{methode:"POST",daten:{email,password}});
const dbPasswortMail=email=>dbAnfrage("/auth/v1/recover"+dbRuecksprung(),{methode:"POST",daten:{email}});
const dbPasswortSetzen=(password,token)=>dbAnfrage("/auth/v1/user",{methode:"PUT",daten:{password},token});
async function dbRolle(){ const r=await dbMit("/rest/v1/profile?select=rolle&id=eq."+DB.sitzung.user.id); DB.rolle=r&&r[0]&&r[0].rolle==="admin"?"admin":"nutzer"; }
async function dbAbmelden(){ const s=DB.sitzung; dbSitzung(null); if(s) try{ await dbAnfrage("/auth/v1/logout?scope=local",{methode:"POST",token:s.access_token}); }catch(e){} }

/* ---------- Tabellen und Dateien ---------- */
const dbLesen=(tabelle,frage)=>(tabelle==="teile"?dbFrei:dbMit)(`/rest/v1/${tabelle}?${frage}`);
const dbAnlegen=async(tabelle,zeile)=>(await dbMit("/rest/v1/"+tabelle,{methode:"POST",daten:zeile,kopf:{Prefer:"return=representation"}}))[0];
const dbAendern=async(tabelle,id,werte)=>(await dbMit(`/rest/v1/${tabelle}?id=eq.${id}`,{methode:"PATCH",daten:werte,kopf:{Prefer:"return=representation"}}))[0]||null;
const dbLoeschen=(tabelle,id)=>dbMit(`/rest/v1/${tabelle}?id=eq.${id}`,{methode:"DELETE"});
const dbDateiLaden=(ablage,pfad)=>(ablage==="teile"?dbFrei:dbMit)(`/storage/v1/object/authenticated/${ablage}/${pfad}`,{art:"blob"});
const dbDateiSpeichern=(ablage,pfad,inhalt,typ="model/stl")=>dbMit(`/storage/v1/object/${ablage}/${pfad}`,{methode:"POST",roh:new Blob([inhalt],{type:typ}),kopf:{"Content-Type":typ,"x-upsert":"true"}});
// Dateinamen in einem Ordner der Ablage (Prompt 128: vorhandene Vorschaubilder)
const dbDateiListe=async(ablage,ordner)=>(await dbMit(`/storage/v1/object/list/${ablage}`,{methode:"POST",daten:{prefix:ordner,limit:1000,offset:0}})).filter(d=>d.id).map(d=>d.name);
const dbDateienLoeschen=(ablage,pfade)=>pfade.length?dbMit(`/storage/v1/object/${ablage}`,{methode:"DELETE",daten:{prefixes:pfade}}):null;
async function dbEigeneDateien(){ const ich=DB.sitzung.user.id; return (await dbMit("/storage/v1/object/list/eigene",{methode:"POST",daten:{prefix:ich,limit:100,offset:0}})).filter(d=>d.id).map(d=>ich+"/"+d.name); }
async function dbKontoLoeschen(){ await dbDateienLoeschen("eigene",await dbEigeneDateien()); await dbMit("/rest/v1/rpc/konto_loeschen",{methode:"POST",daten:{}}); dbSitzung(null); }
