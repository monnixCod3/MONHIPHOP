-- =====================================================================
--  MONSTATE · monhiphop.de5.net — Supabase schema (v2)
--  Run once in Supabase → SQL Editor. Safe to re-run (idempotent).
--  Contents: catalogue · payouts · admins · visitor log (IP) · admin RPCs · storage
-- =====================================================================

-- ---------- core tables ----------
create table if not exists artists (
  id text primary key,
  user_id uuid unique references auth.users(id) on delete cascade,
  name text not null,
  role text not null default 'Artist',
  bio text not null default '',
  avatar_url text,
  cover_url text,
  verified boolean not null default false,
  kyc text not null default 'pending' check (kyc in ('pending','approved','rejected')),
  email text,
  links jsonb not null default '{}'::jsonb,
  created_at date not null default current_date
);

create table if not exists releases (
  id text primary key,
  artist_id text not null references artists(id) on delete cascade,
  data jsonb not null,                                   -- title, tracks, splits, stores, cover…
  status text not null default 'draft' check (status in ('draft','review','rejected','live')),
  plays bigint not null default 0,
  upc text not null default '',
  reject_reason text not null default '',
  created_at timestamptz not null default now()
);
create index if not exists releases_artist_idx on releases (artist_id);
create index if not exists releases_status_idx on releases (status);

create table if not exists payouts (
  id text primary key,
  artist_id text not null references artists(id) on delete cascade,
  amount numeric not null check (amount > 0),
  status text not null default 'requested' check (status in ('requested','paid','rejected')),
  at timestamptz not null default now()
);

create table if not exists admins (
  user_id uuid primary key references auth.users(id) on delete cascade
);

-- ---------- visitor log (IP addresses) ----------
create table if not exists visits (
  id bigint generated always as identity primary key,
  ip text,
  path text not null default '/',
  referrer text not null default '',
  user_agent text not null default '',
  session_id text not null default '',
  created_at timestamptz not null default now()
);
create index if not exists visits_created_idx on visits (created_at desc);
create index if not exists visits_ip_idx on visits (ip);

-- ---------- helpers ----------
create or replace function is_admin() returns boolean
language sql stable security definer set search_path = public as
$$ select exists (select 1 from admins where user_id = auth.uid()) $$;

create or replace function owns_artist(a text) returns boolean
language sql stable security definer set search_path = public as
$$ select exists (select 1 from artists where id = a and user_id = auth.uid()) $$;

-- Real client IP as seen by Supabase's edge (Cloudflare → PostgREST).
create or replace function client_ip() returns text
language plpgsql stable as $$
declare h json;
begin
  begin h := current_setting('request.headers', true)::json;
  exception when others then return null; end;
  if h is null then return null; end if;
  return coalesce(
    nullif(h->>'cf-connecting-ip', ''),
    nullif(trim(split_part(coalesce(h->>'x-forwarded-for', ''), ',', 1)), ''),
    nullif(h->>'x-real-ip', '')
  );
end $$;

-- ---------- row-level security ----------
alter table artists  enable row level security;
alter table releases enable row level security;
alter table payouts  enable row level security;
alter table admins   enable row level security;
alter table visits   enable row level security;

drop policy if exists artists_read   on artists;
drop policy if exists artists_insert on artists;
drop policy if exists artists_update on artists;
create policy artists_read   on artists for select using (true);
create policy artists_insert on artists for insert to authenticated
  with check (user_id = auth.uid() and verified = false and kyc = 'pending');
create policy artists_update on artists for update to authenticated using (user_id = auth.uid());
revoke update on artists from authenticated;
grant  update (name, role, bio, avatar_url, cover_url, links) on artists to authenticated;

drop policy if exists rel_read   on releases;
drop policy if exists rel_insert on releases;
drop policy if exists rel_update on releases;
drop policy if exists rel_delete on releases;
drop policy if exists rel_admin_delete on releases;
-- submitted ("review") and approved ("live") releases are public; drafts / sent-back stay private
create policy rel_read on releases for select
  using (status in ('live','review') or owns_artist(artist_id) or is_admin());
create policy rel_insert on releases for insert to authenticated
  with check (owns_artist(artist_id) and status in ('draft','review'));
create policy rel_update on releases for update to authenticated
  using (owns_artist(artist_id) and status <> 'live')
  with check (owns_artist(artist_id) and status in ('draft','review'));
create policy rel_delete on releases for delete to authenticated
  using (owns_artist(artist_id) and status in ('draft','rejected'));
create policy rel_admin_delete on releases for delete to authenticated using (is_admin());
revoke insert, update on releases from authenticated;
grant  insert (id, artist_id, data, status) on releases to authenticated;
grant  update (data, status) on releases to authenticated;

drop policy if exists po_read   on payouts;
drop policy if exists po_insert on payouts;
create policy po_read   on payouts for select using (owns_artist(artist_id) or is_admin());
create policy po_insert on payouts for insert to authenticated
  with check (owns_artist(artist_id) and status = 'requested');

drop policy if exists adm_read on admins;
create policy adm_read on admins for select to authenticated using (user_id = auth.uid());

-- visits: nobody writes directly (only log_visit()); only admins read / purge
drop policy if exists visits_admin_read   on visits;
drop policy if exists visits_admin_delete on visits;
create policy visits_admin_read   on visits for select to authenticated using (is_admin());
create policy visits_admin_delete on visits for delete to authenticated using (is_admin());
revoke all on visits from anon, authenticated;
grant select, delete on visits to authenticated;

-- ---------- public RPCs ----------
create or replace function count_play(rid text) returns void
language sql security definer set search_path = public as
$$ update releases set plays = plays + 1 where id = rid and status in ('live','review') $$;

-- Called by the site on every page view. Stores the visitor IP seen by the server.
create or replace function log_visit(p_path text, p_ref text default '', p_sid text default '')
returns void language plpgsql security definer set search_path = public as $$
declare v_ip text := client_ip();
        v_ua text;
begin
  begin v_ua := (current_setting('request.headers', true)::json)->>'user-agent';
  exception when others then v_ua := ''; end;
  -- ignore double-fires (same session + page within 20 s)
  if exists (select 1 from visits where session_id = left(coalesce(p_sid,''),64) and path = left(coalesce(p_path,'/'),300)
             and created_at > now() - interval '20 seconds') then
    return;
  end if;
  insert into visits (ip, path, referrer, user_agent, session_id)
  values (v_ip, left(coalesce(p_path,'/'),300), left(coalesce(p_ref,''),300), left(coalesce(v_ua,''),300), left(coalesce(p_sid,''),64));
end $$;
grant execute on function log_visit(text, text, text) to anon, authenticated;
grant execute on function count_play(text) to anon, authenticated;

-- ---------- admin RPCs (every one checks is_admin()) ----------
create or replace function admin_set_status(rid text, st text, reason text default '')
returns void language plpgsql security definer set search_path = public as $$
begin
  if not is_admin() then raise exception 'not admin'; end if;
  if st not in ('live','rejected','review','draft') then raise exception 'bad status'; end if;
  update releases set status = st, reject_reason = coalesce(reason,''),
    upc = case when st = 'live' and coalesce(upc,'') = '' then '8' || lpad(floor(random()*1e11)::bigint::text, 11, '0') else upc end
  where id = rid;
end $$;

create or replace function admin_set_artist(aid text, is_verified boolean, kyc_status text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not is_admin() then raise exception 'not admin'; end if;
  if kyc_status not in ('pending','approved','rejected') then raise exception 'bad kyc'; end if;
  update artists set verified = is_verified, kyc = kyc_status where id = aid;
end $$;

create or replace function admin_set_payout(pid text, st text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not is_admin() then raise exception 'not admin'; end if;
  if st not in ('requested','paid','rejected') then raise exception 'bad status'; end if;
  update payouts set status = st where id = pid;
end $$;

create or replace function admin_visit_stats(p_days int default 14)
returns json language plpgsql stable security definer set search_path = public as $$
declare r json;
begin
  if not is_admin() then raise exception 'not admin'; end if;
  select json_build_object(
    'total',        (select count(*) from visits),
    'unique_ips',   (select count(distinct ip) from visits),
    'today',        (select count(*) from visits where created_at >= date_trunc('day', now())),
    'today_unique', (select count(distinct ip) from visits where created_at >= date_trunc('day', now())),
    'online_now',   (select count(distinct coalesce(ip, session_id)) from visits where created_at > now() - interval '5 minutes'),
    'daily', (select coalesce(json_agg(d order by d.day), '[]'::json) from (
        select g.day::date as day,
               count(v.id) as views,
               count(distinct v.ip) as ips
        from generate_series((current_date - (greatest(p_days,1) - 1))::timestamp, current_date::timestamp, interval '1 day') as g(day)
        left join visits v on v.created_at >= g.day and v.created_at < g.day + interval '1 day'
        group by g.day) d),
    'top_paths', (select coalesce(json_agg(t), '[]'::json) from (
        select path, count(*) as views from visits group by path order by views desc limit 8) t),
    'top_ips', (select coalesce(json_agg(t), '[]'::json) from (
        select ip, count(*) as views from visits where ip is not null group by ip order by views desc limit 8) t)
  ) into r;
  return r;
end $$;

-- one row per IP address
create or replace function admin_ip_summary(p_limit int default 200, p_q text default '')
returns table (ip text, hits bigint, pages bigint, sessions bigint, first_seen timestamptz, last_seen timestamptz, last_path text, last_agent text)
language plpgsql stable security definer set search_path = public as $$
begin
  if not is_admin() then raise exception 'not admin'; end if;
  return query
  select v.ip, count(*), count(distinct v.path), count(distinct v.session_id),
         min(v.created_at), max(v.created_at),
         (array_agg(v.path order by v.created_at desc))[1],
         (array_agg(v.user_agent order by v.created_at desc))[1]
  from visits v
  where coalesce(p_q,'') = '' or v.ip ilike '%' || p_q || '%'
  group by v.ip
  order by max(v.created_at) desc
  limit least(greatest(p_limit,1), 1000);
end $$;

-- raw log, newest first, paged
create or replace function admin_visits(p_limit int default 50, p_offset int default 0, p_q text default '')
returns table (id bigint, ip text, path text, referrer text, user_agent text, session_id text, created_at timestamptz, total bigint)
language plpgsql stable security definer set search_path = public as $$
begin
  if not is_admin() then raise exception 'not admin'; end if;
  return query
  select v.id, v.ip, v.path, v.referrer, v.user_agent, v.session_id, v.created_at, count(*) over ()
  from visits v
  where coalesce(p_q,'') = '' or v.ip ilike '%' || p_q || '%' or v.path ilike '%' || p_q || '%'
  order by v.created_at desc
  limit least(greatest(p_limit,1), 500) offset greatest(p_offset,0);
end $$;

create or replace function admin_purge_visits(older_than_days int default 90)
returns bigint language plpgsql security definer set search_path = public as $$
declare n bigint;
begin
  if not is_admin() then raise exception 'not admin'; end if;
  delete from visits where created_at < now() - make_interval(days => greatest(older_than_days, 0));
  get diagnostics n = row_count;
  return n;
end $$;

revoke execute on function admin_set_status(text, text, text), admin_set_artist(text, boolean, text),
  admin_set_payout(text, text), admin_visit_stats(int), admin_ip_summary(int, text),
  admin_visits(int, int, text), admin_purge_visits(int) from public, anon;
grant execute on function admin_set_status(text, text, text), admin_set_artist(text, boolean, text),
  admin_set_payout(text, text), admin_visit_stats(int), admin_ip_summary(int, text),
  admin_visits(int, int, text), admin_purge_visits(int) to authenticated;

-- ---------- storage ----------
--  covers, audio : public media uploaded by artists into their own folder  <user-id>/…
--  files         : admin-managed site assets (File manager in the admin panel)
insert into storage.buckets (id, name, public) values
  ('covers', 'covers', true),
  ('audio',  'audio',  true),
  ('files',  'files',  true)
on conflict (id) do nothing;

drop policy if exists "read media"         on storage.objects;
drop policy if exists "upload own media"   on storage.objects;
drop policy if exists "delete own media"   on storage.objects;
drop policy if exists "admin manage files" on storage.objects;

create policy "read media" on storage.objects for select
  using (bucket_id in ('covers','audio'));
create policy "upload own media" on storage.objects for insert to authenticated
  with check (bucket_id in ('covers','audio') and (storage.foldername(name))[1] = auth.uid()::text);
create policy "delete own media" on storage.objects for delete to authenticated
  using (bucket_id in ('covers','audio') and (storage.foldername(name))[1] = auth.uid()::text);
-- admins: list / upload / rename / move / delete everything in the three buckets
create policy "admin manage files" on storage.objects for all to authenticated
  using (bucket_id in ('covers','audio','files') and is_admin())
  with check (bucket_id in ('covers','audio','files') and is_admin());

-- ---------------------------------------------------------------------
--  FINAL STEP — become admin:
--  1) Sign up once on the site (Distribution → Sign in) and confirm the email.
--  2) Run this statement again (or on its own):
-- ---------------------------------------------------------------------
insert into admins (user_id)
select id from auth.users where email = 'monnixcode@gmail.com'
on conflict do nothing;
