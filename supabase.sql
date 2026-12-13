-- ElPatronink: Datenbank (alle Tabellen mit tt_ davor, damit sie neben anderen Apps im selben Supabase-Projekt liegen können)
-- Tattoo-Termine: Datenbank für Kunden-App und Studio-App
-- Einmal komplett im Supabase SQL Editor ausführen (Run). Mehrfaches Ausführen schadet nicht.

-- ---------- Tabellen ----------
create table if not exists public.tt_settings(
  id int primary key default 1 check (id = 1),
  config jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
insert into public.tt_settings(id, config) values (1, '{}') on conflict do nothing;

create table if not exists public.tt_admins(
  user_id uuid primary key references auth.users on delete cascade
);

create table if not exists public.tt_bookings(
  id text primary key,
  type text not null,
  type_name text not null default '',
  date date not null,
  time text not null check (time ~ '^[0-2][0-9]:[0-5][0-9]$'),
  dur int not null check (dur between 15 and 720),
  name text not null check (char_length(name) between 1 and 120),
  email text not null check (char_length(email) between 3 and 200),
  phone text not null default '' check (char_length(phone) <= 60),
  idea text not null default '' check (char_length(idea) <= 3000),
  place text not null default '' check (char_length(place) <= 200),
  size text not null default '' check (char_length(size) <= 100),
  status text not null default 'neu' check (status in ('neu','ok','storno','done')),
  cancelled_by text,
  note text not null default '',
  created_at timestamptz not null default now()
);
create index if not exists tt_bookings_date on public.tt_bookings(date);

create table if not exists public.tt_messages(
  id bigint generated always as identity primary key,
  booking_id text not null references public.tt_bookings on delete cascade,
  sender text not null check (sender in ('kunde','studio')),
  text text not null default '' check (char_length(text) <= 3000),
  img text not null default '' check (char_length(img) <= 400000),
  created_at timestamptz not null default now()
);
create index if not exists tt_messages_booking on public.tt_messages(booking_id);

create table if not exists public.tt_gallery(
  id bigint generated always as identity primary key,
  path text not null,
  title text not null default '' check (char_length(title) <= 200),
  tag text not null default '' check (char_length(tag) <= 60),
  sort int not null default 0,
  created_at timestamptz not null default now()
);

-- ---------- Wer ist Studio? ----------
create or replace function public.tt_is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists(select 1 from public.tt_admins where user_id = auth.uid())
$$;

-- ---------- Zugriffsschutz ----------
alter table public.tt_settings enable row level security;
alter table public.tt_admins   enable row level security;
alter table public.tt_bookings enable row level security;
alter table public.tt_messages enable row level security;
alter table public.tt_gallery  enable row level security;

drop policy if exists "settings lesen" on public.tt_settings;
create policy "settings lesen" on public.tt_settings for select to anon, authenticated using (true);
drop policy if exists "settings studio" on public.tt_settings;
create policy "settings studio" on public.tt_settings for update to authenticated using (public.tt_is_admin()) with check (public.tt_is_admin());

drop policy if exists "admins selbst" on public.tt_admins;
create policy "admins selbst" on public.tt_admins for select to authenticated using (user_id = auth.uid());

-- Kunden haben KEINEN direkten Zugriff auf Buchungen und Nachrichten, nur über die Funktionen unten.
drop policy if exists "bookings studio" on public.tt_bookings;
create policy "bookings studio" on public.tt_bookings for all to authenticated using (public.tt_is_admin()) with check (public.tt_is_admin());
drop policy if exists "messages studio" on public.tt_messages;
create policy "messages studio" on public.tt_messages for all to authenticated using (public.tt_is_admin()) with check (public.tt_is_admin());

drop policy if exists "gallery lesen" on public.tt_gallery;
create policy "gallery lesen" on public.tt_gallery for select to anon, authenticated using (true);
drop policy if exists "gallery studio" on public.tt_gallery;
create policy "gallery studio" on public.tt_gallery for all to authenticated using (public.tt_is_admin()) with check (public.tt_is_admin());

-- ---------- Bilder-Speicher für die Galerie (öffentlich lesbar) ----------
insert into storage.buckets(id, name, public) values ('tt-galerie', 'tt-galerie', true) on conflict (id) do nothing;
drop policy if exists "tt galerie upload" on storage.objects;
create policy "tt galerie upload" on storage.objects for insert to authenticated with check (bucket_id = 'tt-galerie' and public.tt_is_admin());
drop policy if exists "tt galerie delete" on storage.objects;
create policy "tt galerie delete" on storage.objects for delete to authenticated using (bucket_id = 'tt-galerie' and public.tt_is_admin());

-- ---------- Funktionen für Kunden ----------
create or replace function public.tt_tmin(t text) returns int language sql immutable as $$
  select split_part(t, ':', 1)::int * 60 + split_part(t, ':', 2)::int
$$;

-- belegte Zeiten (ohne Namen oder Kontaktdaten)
create or replace function public.tt_get_busy() returns table("date" date, "time" text, "dur" int)
language sql stable security definer set search_path = public as $$
  select b.date, b.time, b.dur from public.tt_bookings b
  where b.status in ('neu','ok') and b.date >= current_date
$$;

-- Termin anfragen; prüft Überschneidungen und gibt den Buchungscode zurück
create or replace function public.tt_create_booking(p jsonb) returns text
language plpgsql security definer set search_path = public as $$
declare
  v_code text; v_buf int; v_s int; v_e int; v_date date; i int;
begin
  v_date := (p->>'date')::date;
  if v_date < current_date then raise exception 'past'; end if;
  perform pg_advisory_xact_lock(hashtext('booking' || v_date::text));
  v_buf := coalesce((select (config->>'buffer')::int from public.tt_settings where id = 1), 15);
  v_s := public.tt_tmin(p->>'time');
  v_e := v_s + (p->>'dur')::int;
  if exists (select 1 from public.tt_bookings b
             where b.date = v_date and b.status in ('neu','ok')
               and public.tt_tmin(b.time) < v_e + v_buf
               and v_s < public.tt_tmin(b.time) + b.dur + v_buf) then
    raise exception 'slot_taken';
  end if;
  loop
    v_code := '';
    for i in 1..6 loop
      v_code := v_code || substr('ABCDEFGHJKMNPQRSTUVWXYZ23456789', 1 + floor(random() * 31)::int, 1);
    end loop;
    exit when not exists (select 1 from public.tt_bookings where id = v_code);
  end loop;
  insert into public.tt_bookings(id, type, type_name, date, time, dur, name, email, phone, idea, place, size)
  values (v_code, p->>'type', coalesce(p->>'type_name',''), v_date, p->>'time', (p->>'dur')::int,
          trim(p->>'name'), lower(trim(p->>'email')), coalesce(p->>'phone',''), coalesce(p->>'idea',''),
          coalesce(p->>'place',''), coalesce(p->>'size',''));
  return v_code;
end $$;

create or replace function public.tt_get_my_booking(p_code text, p_email text) returns jsonb
language sql stable security definer set search_path = public as $$
  select to_jsonb(b) - 'note' from public.tt_bookings b
  where b.id = upper(trim(p_code)) and b.email = lower(trim(p_email))
$$;

create or replace function public.tt_cancel_my_booking(p_code text, p_email text) returns boolean
language sql security definer set search_path = public as $$
  update public.tt_bookings set status = 'storno', cancelled_by = 'kunde'
  where id = upper(trim(p_code)) and email = lower(trim(p_email)) and status in ('neu','ok')
  returning true
$$;

create or replace function public.tt_get_my_messages(p_code text, p_email text) returns setof public.tt_messages
language sql stable security definer set search_path = public as $$
  select m.* from public.tt_messages m join public.tt_bookings b on b.id = m.booking_id
  where b.id = upper(trim(p_code)) and b.email = lower(trim(p_email))
  order by m.created_at
$$;

create or replace function public.tt_add_my_message(p_code text, p_email text, p_text text, p_img text) returns boolean
language plpgsql security definer set search_path = public as $$
declare v_id text;
begin
  select id into v_id from public.tt_bookings where id = upper(trim(p_code)) and email = lower(trim(p_email));
  if v_id is null then return false; end if;
  if (select count(*) from public.tt_messages where booking_id = v_id) >= 200 then raise exception 'too_many'; end if;
  insert into public.tt_messages(booking_id, sender, text, img) values (v_id, 'kunde', coalesce(p_text,''), coalesce(p_img,''));
  return true;
end $$;

revoke all on function public.tt_get_busy() from public, anon, authenticated;
revoke all on function public.tt_create_booking(jsonb) from public;
revoke all on function public.tt_get_my_booking(text,text) from public;
revoke all on function public.tt_cancel_my_booking(text,text) from public;
revoke all on function public.tt_get_my_messages(text,text) from public;
revoke all on function public.tt_add_my_message(text,text,text,text) from public;
grant execute on function public.tt_get_busy() to anon, authenticated;
grant execute on function public.tt_create_booking(jsonb) to anon, authenticated;
grant execute on function public.tt_get_my_booking(text,text) to anon, authenticated;
grant execute on function public.tt_cancel_my_booking(text,text) to anon, authenticated;
grant execute on function public.tt_get_my_messages(text,text) to anon, authenticated;
grant execute on function public.tt_add_my_message(text,text,text,text) to anon, authenticated;


-- ---------- Rechte (in neueren Supabase-Projekten nötig) ----------
grant usage on schema public to anon, authenticated;
grant select on public.tt_settings to anon, authenticated;
grant update on public.tt_settings to authenticated;
grant select on public.tt_admins to authenticated;
grant select, insert, update, delete on public.tt_bookings to authenticated;
grant select, insert, update, delete on public.tt_messages to authenticated;
grant select on public.tt_gallery to anon, authenticated;
grant insert, update, delete on public.tt_gallery to authenticated;
grant execute on function public.tt_is_admin() to authenticated;
revoke execute on function public.tt_is_admin() from anon, public;

-- ---------- Studio-Zugang freischalten ----------
-- 1. In Supabase unter Authentication > Users > "Add user" den Tattoowierer mit E-Mail und Passwort anlegen.
-- 2. Danach diese Zeile mit der richtigen E-Mail ausführen:
-- insert into public.tt_admins(user_id) select id from auth.users where email = 'studio@example.com' on conflict do nothing;
