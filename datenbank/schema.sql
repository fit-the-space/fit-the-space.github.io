-- ---------- FIT THE SPACE: Datenbank bei Supabase (Prompt 116) ----------
-- Einmal komplett in Supabase unter „SQL Editor“ einfügen und ausführen (Anleitung: datenbank/README.md).
-- Darf wiederholt ausgeführt werden: Vorhandene Teile, Projekte und Rollen bleiben erhalten.
--
-- Wer darf was?
--   nicht angemeldet  Teile lesen (seit Prompt 238), sonst nichts
--   Nutzer            Teile lesen; nur die eigenen Projekte und Dateien lesen, speichern, löschen
--   Administratorin   zusätzlich Teile anlegen, ändern, löschen; fremde Projekte sieht auch sie in der App nicht
-- Geprüft wird das hier in der Datenbank, nicht in der App. Test: tests/datenbank-test.html

create schema if not exists intern;   -- nicht über die Schnittstelle erreichbar
revoke all on schema intern from public;

-- ---------- Tabellen ----------
create table if not exists public.profile(
  id uuid primary key references auth.users(id) on delete cascade,
  rolle text not null default 'nutzer' check(rolle in ('nutzer','admin')),
  erstellt timestamptz not null default now());

create table if not exists public.teile(
  id uuid primary key default gen_random_uuid(),
  name text not null check(char_length(name) between 1 and 80),
  beschreibung text not null default '' check(char_length(beschreibung)<=600),
  kategorie text not null default 'Sonstiges' check(char_length(kategorie) between 1 and 40),
  masse numeric[] not null default '{}',
  datei text not null unique check(datei ~ '^[a-z0-9_-]{1,80}\.stl$'),
  groesse integer not null default 0 check(groesse>=0),
  lizenz text not null default 'cc-by' check(lizenz in ('cc0','cc-by','cc-by-sa','cc-by-nc')),
  urheber text not null default '' check(char_length(urheber)<=80),
  erstellt timestamptz not null default now());

create table if not exists public.projekte(
  id uuid primary key default gen_random_uuid(),
  nutzer uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null check(char_length(name) between 1 and 80),
  inhalt jsonb not null check(jsonb_typeof(inhalt)='object' and octet_length(inhalt::text)<=500000),
  erstellt timestamptz not null default now(),
  geaendert timestamptz not null default now());
create index if not exists projekte_nutzer on public.projekte(nutzer);

-- ---------- Funktionen ----------
create or replace function intern.ist_admin() returns boolean
  language sql stable security definer set search_path='' as
$$ select exists(select 1 from public.profile p where p.id=(select auth.uid()) and p.rolle='admin') $$;

-- Jedes neue Konto wird ein einfaches Nutzerkonto. Angaben aus der Anmeldung haben darauf keinen Einfluss.
create or replace function intern.neues_konto() returns trigger
  language plpgsql security definer set search_path='' as
$$ begin insert into public.profile(id,rolle) values(new.id,'nutzer') on conflict(id) do nothing; return new; end $$;
drop trigger if exists fts_neues_konto on auth.users;
create trigger fts_neues_konto after insert on auth.users for each row execute function intern.neues_konto();
insert into public.profile(id) select id from auth.users on conflict(id) do nothing;   -- Konten von vorher

-- Höchstens 20 Projekte je Konto, damit der kostenlose Speicher für alle reicht
create or replace function intern.projekt_pruefen() returns trigger
  language plpgsql security definer set search_path='' as
$$ begin
  if tg_op='INSERT' then
    if (select count(*) from public.projekte p where p.nutzer=new.nutzer)>=20 then
      raise exception 'projekte_voll' using errcode='P0001'; end if;
    new.erstellt:=now();
  else new.erstellt:=old.erstellt; end if;
  new.geaendert:=now(); return new; end $$;
drop trigger if exists fts_projekt_pruefen on public.projekte;
create trigger fts_projekt_pruefen before insert or update on public.projekte for each row execute function intern.projekt_pruefen();

-- Höchstens 30 STL-Dateien je Konto
create or replace function intern.dateien_frei() returns boolean
  language sql stable security definer set search_path='' as
$$ select count(*)<30 from storage.objects o where o.bucket_id='eigene' and o.name like (select auth.uid())::text||'/%' $$;

-- Eigenes Konto löschen: Die App löscht zuerst die Dateien; Profil und Projekte gehen mit dem Konto.
create or replace function public.konto_loeschen() returns void
  language plpgsql security definer set search_path='' as
$$ declare ich uuid:=auth.uid(); begin
  if ich is null then raise exception 'nicht_angemeldet'; end if;
  if exists(select 1 from storage.objects o where o.bucket_id='eigene' and o.name like ich::text||'/%') then
    raise exception 'dateien_vorhanden' using errcode='P0001'; end if;
  delete from auth.users where id=ich; end $$;

-- ---------- Rechte ----------
revoke all on public.profile, public.teile, public.projekte from public, anon, authenticated;
grant select on public.teile to anon;                                             -- Teile ansehen geht ohne Anmeldung, nur lesen
grant select on public.profile to authenticated;                                  -- die Rolle kann niemand über die App ändern
grant select, insert, update, delete on public.teile to authenticated;            -- eingeschränkt durch die Regeln unten
grant select, insert, delete on public.projekte to authenticated;
grant update(name, inhalt) on public.projekte to authenticated;
revoke all on all functions in schema intern from public;
grant usage on schema intern to authenticated;
grant execute on function intern.ist_admin(), intern.dateien_frei() to authenticated;
revoke all on function public.konto_loeschen() from public, anon;
grant execute on function public.konto_loeschen() to authenticated;

-- ---------- Zugriffsregeln (Row Level Security) ----------
alter table public.profile enable row level security;
alter table public.teile enable row level security;
alter table public.projekte enable row level security;

drop policy if exists "eigenes Profil lesen" on public.profile;
create policy "eigenes Profil lesen" on public.profile for select to authenticated using(id=(select auth.uid()));

drop policy if exists "Teile lesen" on public.teile;
create policy "Teile lesen" on public.teile for select to anon, authenticated using(true);
drop policy if exists "Teile anlegen" on public.teile;
create policy "Teile anlegen" on public.teile for insert to authenticated with check((select intern.ist_admin()));
drop policy if exists "Teile aendern" on public.teile;
create policy "Teile aendern" on public.teile for update to authenticated using((select intern.ist_admin())) with check((select intern.ist_admin()));
drop policy if exists "Teile loeschen" on public.teile;
create policy "Teile loeschen" on public.teile for delete to authenticated using((select intern.ist_admin()));

drop policy if exists "eigene Projekte" on public.projekte;
create policy "eigene Projekte" on public.projekte for all to authenticated
  using(nutzer=(select auth.uid())) with check(nutzer=(select auth.uid()));

-- ---------- Dateien (Storage) ----------
-- Beide Ablagen sind privat, was jemand lesen darf, steht in den Regeln: „teile“ alle, „eigene“ nur das jeweilige Konto. Eigene Dateien liegen unter <Konto-ID>/<Projekt-ID>_<Netz>.stl
insert into storage.buckets(id,name,public,file_size_limit) values('teile','teile',false,10485760),('eigene','eigene',false,6291456)
  on conflict(id) do update set public=false, file_size_limit=excluded.file_size_limit;

drop policy if exists "fts Teile lesen" on storage.objects;
create policy "fts Teile lesen" on storage.objects for select to anon, authenticated using(bucket_id='teile');
drop policy if exists "fts Teile anlegen" on storage.objects;
create policy "fts Teile anlegen" on storage.objects for insert to authenticated with check(bucket_id='teile' and (select intern.ist_admin()));
drop policy if exists "fts Teile aendern" on storage.objects;
create policy "fts Teile aendern" on storage.objects for update to authenticated
  using(bucket_id='teile' and (select intern.ist_admin())) with check(bucket_id='teile' and (select intern.ist_admin()));
drop policy if exists "fts Teile loeschen" on storage.objects;
create policy "fts Teile loeschen" on storage.objects for delete to authenticated using(bucket_id='teile' and (select intern.ist_admin()));

drop policy if exists "fts eigene lesen" on storage.objects;
create policy "fts eigene lesen" on storage.objects for select to authenticated
  using(bucket_id='eigene' and split_part(name,'/',1)=(select auth.uid())::text);
drop policy if exists "fts eigene anlegen" on storage.objects;
create policy "fts eigene anlegen" on storage.objects for insert to authenticated
  with check(bucket_id='eigene' and split_part(name,'/',1)=(select auth.uid())::text and name ~ '^[0-9a-f-]{36}/[A-Za-z0-9_-]{1,120}\.stl$' and intern.dateien_frei());
drop policy if exists "fts eigene aendern" on storage.objects;
create policy "fts eigene aendern" on storage.objects for update to authenticated
  using(bucket_id='eigene' and split_part(name,'/',1)=(select auth.uid())::text)
  with check(bucket_id='eigene' and split_part(name,'/',1)=(select auth.uid())::text);
drop policy if exists "fts eigene loeschen" on storage.objects;
create policy "fts eigene loeschen" on storage.objects for delete to authenticated
  using(bucket_id='eigene' and split_part(name,'/',1)=(select auth.uid())::text);
