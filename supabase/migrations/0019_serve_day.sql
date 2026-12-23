-- =====================================================================
-- 0019: Serve Day planning app (/serve-day)
--
-- People, teams, properties, tools, photos and leader sign-in for a
-- Church in the City serve day.
--
-- Who can read this: admins only, through is_admin(). These tables hold
-- volunteers' phones and neighbors' home addresses, so the public (anon)
-- role gets no access at all. Team leaders have no database login: the
-- serve-day-leader edge function checks their name and code and hands
-- back only their own team (service role).
--
-- Additive and idempotent: safe to run more than once. Touches no
-- existing table.
-- =====================================================================
begin;

-- ---- The day itself --------------------------------------------------
create table if not exists public.sd_events (
  id             uuid primary key default gen_random_uuid(),
  name           text not null default 'Serve Day',
  event_date     date not null unique,
  meet_place     text not null default 'Trinity',
  meet_time      text not null default '8 AM',
  lunch_time     text not null default 'noon',
  stop1_time     text not null default '8:30 to 10:00',
  stop2_time     text not null default '10:15 to 11:45',
  spots          int  not null default 50 check (spots between 0 and 5000),
  pco_signup_id  text,                 -- Planning Center sign-up number
  last_pulled_at timestamptz,          -- names last pulled from Planning Center
  last_file_at   timestamptz,          -- answers file last loaded
  erased_at      timestamptz,          -- neighbors' details erased
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);

-- ---- Teams -----------------------------------------------------------
create table if not exists public.sd_teams (
  id         uuid primary key default gen_random_uuid(),
  event_id   uuid not null references public.sd_events (id) on delete cascade,
  name       text not null check (char_length(name) between 1 and 80),
  kind       text not null default 'house' check (kind in ('house', 'float', 'lunch')),
  leader_id  uuid,                     -- foreign key added below
  sort       double precision not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---- Families (one Planning Center registration each) ----------------
create table if not exists public.sd_households (
  id          uuid primary key default gen_random_uuid(),
  event_id    uuid not null references public.sd_events (id) on delete cascade,
  name        text not null default '',
  church      text not null default '',
  phone       text not null default '',
  email       text not null default '',
  tools       jsonb not null default '{}'::jsonb,   -- {"mower": 1, "rake": 2}
  other_tools text not null default '',             -- what they typed themselves
  confirmed   boolean not null default false,       -- told us the tools are coming
  answers     boolean not null default false,       -- tools and sizes loaded
  answers_raw text not null default '',             -- last answers file, to spot changes
  pco_id      text,                                 -- Planning Center registration id
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create unique index if not exists sd_households_pco_idx
  on public.sd_households (event_id, pco_id) where pco_id is not null;

create table if not exists public.sd_people (
  id           uuid primary key default gen_random_uuid(),
  event_id     uuid not null references public.sd_events (id) on delete cascade,
  household_id uuid not null references public.sd_households (id) on delete cascade,
  first_name   text not null default '',
  last_name    text not null default '',
  size         text not null default 'Not given',
  size_raw     text not null default '',
  team_id      uuid references public.sd_teams (id) on delete set null,
  here         boolean not null default false,      -- checked in that morning
  away         boolean not null default false,      -- cancelled or not coming
  pco_id       text,                                -- Planning Center attendee id
  sort         double precision not null default 0,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);
create index if not exists sd_people_household_idx on public.sd_people (household_id);
create index if not exists sd_people_team_idx on public.sd_people (team_id);

alter table public.sd_teams drop constraint if exists sd_teams_leader_fk;
alter table public.sd_teams add constraint sd_teams_leader_fk
  foreign key (leader_id) references public.sd_people (id) on delete set null;

-- ---- Properties ------------------------------------------------------
create table if not exists public.sd_homes (
  id              uuid primary key default gen_random_uuid(),
  event_id        uuid not null references public.sd_events (id) on delete cascade,
  name            text not null default '',
  phone           text not null default '',
  address         text not null default '',
  said_yes        boolean not null default false,
  lunch           boolean not null default false,
  team_id         uuid references public.sd_teams (id) on delete set null,
  float_id        uuid references public.sd_teams (id) on delete set null,
  stop            int not null default 1 check (stop in (1, 2)),
  jobs            text[] not null default '{}',
  tool_changes    jsonb not null default '{}'::jsonb, -- {"rake": -1} on top of the jobs
  want            text not null default '',
  note            text not null default '',
  saw_id          uuid references public.sd_people (id) on delete set null,
  done            boolean not null default false,     -- leader marked it finished
  help_request_id uuid references public.help_requests (id) on delete set null,
  sort            double precision not null default 0,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

create table if not exists public.sd_photos (
  id         uuid primary key default gen_random_uuid(),
  event_id   uuid not null references public.sd_events (id) on delete cascade,
  home_id    uuid not null references public.sd_homes (id) on delete cascade,
  path       text not null,            -- object in the private serve-day bucket
  sort       double precision not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists sd_photos_home_idx on public.sd_photos (home_id);

-- ---- Tool hand-offs between teams, and the ask list ------------------
create table if not exists public.sd_loans (
  id         uuid primary key default gen_random_uuid(),
  event_id   uuid not null references public.sd_events (id) on delete cascade,
  tool       text not null,
  from_team  uuid not null references public.sd_teams (id) on delete cascade,
  home_id    uuid not null references public.sd_homes (id) on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists public.sd_asks (
  id         uuid primary key default gen_random_uuid(),
  event_id   uuid not null references public.sd_events (id) on delete cascade,
  tool       text not null,
  home_id    uuid not null references public.sd_homes (id) on delete cascade,
  created_at timestamptz not null default now()
);

-- ---- Leader sign-in --------------------------------------------------
-- A code belongs to one team and one leader. Changing the leader or
-- making a new code signs the old phone out (sessions hang off the code).
create table if not exists public.sd_leader_codes (
  id           uuid primary key default gen_random_uuid(),
  event_id     uuid not null references public.sd_events (id) on delete cascade,
  team_id      uuid not null references public.sd_teams (id) on delete cascade,
  leader_id    uuid not null references public.sd_people (id) on delete cascade,
  code         text not null check (code ~ '^[0-9]{6}$'),
  fails        int not null default 0,
  locked_until timestamptz,
  created_at   timestamptz not null default now()
);

create table if not exists public.sd_leader_sessions (
  token_hash text primary key,         -- sha-256 of the token on the phone
  code_id    uuid not null references public.sd_leader_codes (id) on delete cascade,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);

-- ---- updated_at, row level security, grants --------------------------
do $$
declare t text;
begin
  foreach t in array array['sd_events','sd_teams','sd_households','sd_people','sd_homes'] loop
    execute format('drop trigger if exists %I_touch on public.%I', t, t);
    execute format('create trigger %I_touch before update on public.%I
                    for each row execute function public.touch_updated_at()', t, t);
  end loop;

  foreach t in array array['sd_events','sd_teams','sd_households','sd_people','sd_homes',
                           'sd_photos','sd_loans','sd_asks','sd_leader_codes'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format('grant all on public.%I to service_role', t);
    execute format('drop policy if exists %I on public.%I', t || '_admin_all', t);
    execute format('create policy %I on public.%I for all to authenticated
                    using (public.is_admin()) with check (public.is_admin())', t || '_admin_all', t);
  end loop;
end $$;

-- Nobody but the edge function (service role) touches leader sessions.
alter table public.sd_leader_sessions enable row level security;
revoke all on public.sd_leader_sessions from anon, authenticated;
grant all on public.sd_leader_sessions to service_role;

-- ---- Leader sign-in check (called only by the edge function) ---------
-- Five wrong codes lock that leader's code for 15 minutes. The row lock
-- keeps many guesses sent at once from slipping past the count.
-- Answers: ok, no (wrong name or code), locked, closed (day is over).
create or replace function public.sd_leader_login(p_name text, p_code text, p_token_hash text)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  c record;
  v_name text := lower(regexp_replace(trim(coalesce(p_name, '')), '\s+', ' ', 'g'));
  v_code text := regexp_replace(coalesce(p_code, ''), '[^0-9]', '', 'g');
  v_ends timestamptz;
  v_locked boolean := false;
  v_closed boolean := false;
begin
  if v_name = '' or char_length(v_code) <> 6 or coalesce(char_length(p_token_hash), 0) <> 64 then
    return 'no';
  end if;

  for c in
    select k.id, k.code, k.locked_until, e.event_date
      from sd_leader_codes k
      join sd_teams t  on t.id = k.team_id and t.leader_id = k.leader_id
      join sd_people p on p.id = k.leader_id and not p.away
      join sd_events e on e.id = k.event_id
     where lower(regexp_replace(trim(p.first_name || ' ' || p.last_name), '\s+', ' ', 'g')) = v_name
     order by e.event_date desc, k.id
       for update of k
  loop
    -- Codes stop working at the end of Serve Day, Florida time.
    v_ends := (c.event_date + 1)::timestamp at time zone 'America/New_York';
    if v_ends <= now() then v_closed := true; continue; end if;
    if c.locked_until is not null and c.locked_until > now() then v_locked := true; continue; end if;

    if c.code = v_code then
      update sd_leader_codes set fails = 0, locked_until = null where id = c.id;
      insert into sd_leader_sessions (token_hash, code_id, expires_at) values (p_token_hash, c.id, v_ends);
      return 'ok';
    end if;

    update sd_leader_codes
       set fails = case when fails >= 4 then 0 else fails + 1 end,
           locked_until = case when fails >= 4 then now() + interval '15 minutes' else null end
     where id = c.id;
  end loop;

  if v_locked then return 'locked'; end if;
  if v_closed then return 'closed'; end if;
  return 'no';
end $$;

revoke all on function public.sd_leader_login(text, text, text) from public, anon, authenticated;
grant execute on function public.sd_leader_login(text, text, text) to service_role;

-- ---- Photos: a private bucket, admins only ---------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('serve-day', 'serve-day', false, 10485760, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
  set public = false,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists serve_day_admin_all on storage.objects;
create policy serve_day_admin_all on storage.objects
  for all to authenticated
  using (bucket_id = 'serve-day' and public.is_admin())
  with check (bucket_id = 'serve-day' and public.is_admin());

-- ---- January 23, 2027 ------------------------------------------------
insert into public.sd_events (name, event_date, pco_signup_id)
values ('Serve Day', '2027-01-23', '4104959')
on conflict (event_date) do nothing;

comment on table public.sd_homes is
  'Serve Day properties: neighbors'' names, phones and addresses. Admin-only. Erase from the app 30 days after the day.';
comment on table public.sd_leader_codes is
  'Six digit codes admins hand to team leaders. Admin-only reads; checked by sd_leader_login.';

commit;
