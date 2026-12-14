-- Einmal im Supabase "SQL Editor" ausführen.

-- 1. Eine Tabelle für alles: coll = Bereich (eier, huehner, ...), id = Eintrag, data = Inhalt
create table if not exists public.docs (
  coll text not null,
  id text not null,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  primary key (coll, id)
);

-- 2. Zugriff nur für angemeldete Nutzer (euer gemeinsames Hof-Login)
alter table public.docs enable row level security;
create policy "Nur angemeldet" on public.docs
  for all to authenticated
  using (true) with check (true);

-- 3. Tabelle für die App freigeben (nötig, wenn beim Projekt-Anlegen
--    "Grant API access to new tables automatically" aus war).
--    Nur für angemeldete Nutzer und den Server (Kalender), nicht für anonyme Besucher.
grant select, insert, update, delete on table public.docs to authenticated, service_role;

-- 4. Live-Updates: Änderungen sofort an alle offenen Handys schicken
alter publication supabase_realtime add table public.docs;
