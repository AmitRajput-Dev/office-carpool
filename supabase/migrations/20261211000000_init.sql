-- Office Carpool — Supabase / Postgres schema
-- Run once in the Supabase SQL editor.
-- Time zone for all "today" logic: Asia/Kolkata (stored in settings.timezone).

create extension if not exists pg_cron with schema pg_catalog;

-- ─────────────────────────── Types ───────────────────────────
create type public.trip_slot   as enum ('to', 'back');          -- to = to office (morning), back = back home (evening)
create type public.plan_choice as enum ('off', 'to', 'back', 'both');

-- ─────────────────────────── Tables ──────────────────────────
create table public.profiles (
  id          uuid primary key references auth.users on delete cascade,
  full_name   text not null default '',
  phone       text,
  is_driver   boolean not null default false,
  created_at  timestamptz not null default now()
);

create table public.riders (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid unique references auth.users on delete set null,   -- null = offline rider managed by the driver
  name        text not null check (length(name) between 1 and 60),
  phone       text,
  approved    boolean not null default false,
  active      boolean not null default true,
  created_at  timestamptz not null default now()
);

create table public.settings (
  id          int primary key default 1 check (id = 1),
  fare        int  not null default 50 check (fare >= 0),
  seats       int  not null default 4  check (seats between 1 and 7),
  depart_to   time not null default '10:00',
  depart_back time not null default '19:40',
  workdays    int[] not null default '{1,2,3,4,5}',                   -- ISO weekdays, 1 = Monday … 7 = Sunday
  pickup      text not null default 'ASR Building, Rd No. 14, opp. Yamuna Residency, Ayyappa Society, Madhapur',
  office      text not null default 'T-Hub Phase 2, Hyderabad',
  upi_id      text,
  upi_name    text,
  timezone    text not null default 'Asia/Kolkata'
);
insert into public.settings default values;

create table public.plans (
  rider_id    uuid primary key references public.riders on delete cascade,
  mon public.plan_choice not null default 'off',
  tue public.plan_choice not null default 'off',
  wed public.plan_choice not null default 'off',
  thu public.plan_choice not null default 'off',
  fri public.plan_choice not null default 'off',
  updated_at  timestamptz not null default now()
);

create table public.bookings (
  id          uuid primary key default gen_random_uuid(),
  ride_date   date not null,
  slot        public.trip_slot not null,
  rider_id    uuid not null references public.riders on delete cascade,
  fare        int  not null default 0,
  status      text not null default 'on' check (status in ('on', 'off', 'noshow')),
  source      text not null default 'manual' check (source in ('manual', 'plan', 'driver')),
  created_by  uuid references auth.users on delete set null,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  unique (ride_date, slot, rider_id)
);
create index bookings_trip_idx on public.bookings (ride_date, slot) where status = 'on';

create table public.payments (
  id          uuid primary key default gen_random_uuid(),
  rider_id    uuid not null references public.riders on delete cascade,
  amount      int  not null check (amount > 0),
  method      text not null default 'upi' check (method in ('cash', 'upi', 'other')),
  note        text,
  paid_on     date not null default current_date,
  recorded_by uuid references auth.users on delete set null,
  created_at  timestamptz not null default now()
);
create index payments_rider_idx on public.payments (rider_id);

-- ─────────────────────────── Helpers ─────────────────────────
create or replace function public.is_driver() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select is_driver from profiles where id = auth.uid()), false)
$$;

create or replace function public.my_rider_id() returns uuid
language sql stable security definer set search_path = public as $$
  select id from riders where user_id = auth.uid()
$$;

create or replace function public.local_today() returns date
language sql stable as $$
  select (now() at time zone (select timezone from public.settings where id = 1))::date
$$;

-- New sign-up → profile + (unapproved) rider row
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare nm text := coalesce(nullif(new.raw_user_meta_data->>'full_name', ''),
                            nullif(new.raw_user_meta_data->>'name', ''),
                            split_part(coalesce(new.email, 'Rider'), '@', 1));
begin
  insert into profiles (id, full_name, phone) values (new.id, nm, new.phone);
  insert into riders (user_id, name, phone) values (new.id, left(nm, 60), new.phone);
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- ───────────── Booking rules: seat limit, departure lock, fare, approval ─────────────
create or replace function public.check_booking() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  s   settings;
  n   int;
  dep timestamptz;
  drv boolean := is_driver() or auth.uid() is null;   -- SQL editor, service role and cron act as admin
  ok  boolean;
begin
  select * into s from settings where id = 1;

  if not drv then
    -- riders: only approved, active riders; fare always comes from settings; no changes after departure
    select approved and active into ok from riders where id = new.rider_id;
    if not coalesce(ok, false) then raise exception 'NOT_APPROVED'; end if;
    if tg_op = 'INSERT' then new.fare := s.fare; else new.fare := old.fare; end if;
    dep := (new.ride_date + case when new.slot = 'to' then s.depart_to else s.depart_back end)
           at time zone s.timezone;
    if now() >= dep then raise exception 'DEPARTED'; end if;
    if new.status = 'noshow' then raise exception 'DRIVER_ONLY'; end if;
  elsif tg_op = 'INSERT' and new.fare = 0 then
    new.fare := s.fare;
  end if;

  -- an off → on change on a cancelled row gets today's fare
  if tg_op = 'UPDATE' and old.status = 'off' and new.status = 'on' and not drv then
    new.fare := s.fare;
  end if;

  -- seat limit, serialized per trip so two people can't take the last seat
  if new.status = 'on' and (tg_op = 'INSERT' or old.status <> 'on') then
    perform pg_advisory_xact_lock(hashtext(new.ride_date::text || ':' || new.slot::text));
    select count(*) into n from bookings
      where ride_date = new.ride_date and slot = new.slot and status = 'on' and id <> new.id;
    if n >= s.seats then raise exception 'CAR_FULL'; end if;
  end if;

  new.updated_at := now();
  if tg_op = 'INSERT' then new.created_by := coalesce(new.created_by, auth.uid()); end if;
  return new;
end $$;
create trigger bookings_check before insert or update on public.bookings
  for each row execute function public.check_booking();

-- ─────────────────────────── Plans → bookings ───────────────────────────
create or replace function public.plan_for(p public.plans, d date) returns public.plan_choice
language sql immutable as $$
  select case extract(isodow from d)::int
    when 1 then p.mon when 2 then p.tue when 3 then p.wed when 4 then p.thu when 5 then p.fri
    else 'off'::public.plan_choice end
$$;

-- Daily cron job: book planned seats for the next 7 days. Never overrides an existing row (e.g. a cancellation).
create or replace function public.fill_week(start_date date default null) returns int
language plpgsql security definer set search_path = public as $$
declare
  s settings; d date; p plans; c plan_choice; sl trip_slot; made int := 0; k int;
begin
  select * into s from settings where id = 1;
  for d in select g::date from generate_series(coalesce(start_date, local_today()), coalesce(start_date, local_today()) + 6, interval '1 day') g loop
    continue when not (extract(isodow from d)::int = any (s.workdays));
    for p in select pl.* from plans pl join riders r on r.id = pl.rider_id where r.active and r.approved loop
      c := plan_for(p, d);
      foreach sl in array array['to', 'back']::trip_slot[] loop
        if c = 'both' or c::text = sl::text then
          begin
            insert into bookings (ride_date, slot, rider_id, fare, source)
              values (d, sl, p.rider_id, s.fare, 'plan')
              on conflict (ride_date, slot, rider_id) do nothing;
            get diagnostics k = row_count; made := made + k;
          exception when others then null;   -- CAR_FULL / DEPARTED: skip this seat
          end;
        end if;
      end loop;
    end loop;
  end loop;
  return made;
end $$;

-- Called by the app when a plan is saved: sync the next 7 days for one rider.
-- Books newly planned slots (even if previously cancelled) and cancels plan-made bookings no longer planned.
create or replace function public.apply_plan(p_rider uuid) returns int
language plpgsql security invoker set search_path = public as $$
declare
  s settings; d date; p plans; c plan_choice; sl trip_slot; b bookings; made int := 0;
begin
  if not (is_driver() or p_rider = my_rider_id()) then raise exception 'FORBIDDEN'; end if;
  select * into s from settings where id = 1;
  select * into p from plans where rider_id = p_rider;
  if not found then return 0; end if;
  for d in select g::date from generate_series(local_today(), local_today() + 6, interval '1 day') g loop
    continue when not (extract(isodow from d)::int = any (s.workdays));
    c := plan_for(p, d);
    foreach sl in array array['to', 'back']::trip_slot[] loop
      -- skip trips that already left
      continue when now() >= ((d + case when sl = 'to' then s.depart_to else s.depart_back end) at time zone s.timezone);
      select * into b from bookings where ride_date = d and slot = sl and rider_id = p_rider;
      begin
        if c = 'both' or c::text = sl::text then
          if b.id is null then
            insert into bookings (ride_date, slot, rider_id, fare, source) values (d, sl, p_rider, s.fare, 'plan');
            made := made + 1;
          elsif b.status = 'off' then
            update bookings set status = 'on', source = 'plan' where id = b.id;
            made := made + 1;
          end if;
        elsif b.id is not null and b.status = 'on' and b.source = 'plan' then
          update bookings set status = 'off' where id = b.id;
        end if;
      exception when others then null;   -- CAR_FULL etc.
      end;
    end loop;
  end loop;
  return made;
end $$;

-- ─────────────────────────── Ledger view ───────────────────────────
create or replace view public.ledger with (security_invoker = true) as
with t as (select public.local_today() as today)
select r.id as rider_id, r.name, r.active,
  coalesce(bk.rides_taken, 0) as rides_taken,
  coalesce(bk.fare_total, 0)  as fare_total,
  coalesce(pm.paid_total, 0)  as paid_total,
  coalesce(bk.fare_total, 0) - coalesce(pm.paid_total, 0) as balance,
  coalesce(bk.upcoming, 0)    as upcoming
from public.riders r
cross join t
left join lateral (
  select count(*) filter (where b.ride_date <= t.today and b.status in ('on', 'noshow')) as rides_taken,
         sum(b.fare) filter (where b.ride_date <= t.today and b.status in ('on', 'noshow')) as fare_total,
         count(*) filter (where b.ride_date >  t.today and b.status = 'on') as upcoming
  from public.bookings b where b.rider_id = r.id
) bk on true
left join lateral (
  select sum(p.amount) as paid_total from public.payments p where p.rider_id = r.id
) pm on true;

-- ─────────────────────────── Row Level Security ───────────────────────────
alter table public.profiles enable row level security;
alter table public.riders   enable row level security;
alter table public.settings enable row level security;
alter table public.plans    enable row level security;
alter table public.bookings enable row level security;
alter table public.payments enable row level security;

-- profiles: everyone signed in can read names; you can edit your own name/phone; is_driver is set only via SQL
create policy profiles_read   on public.profiles for select to authenticated using (true);
create policy profiles_update on public.profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());
-- Supabase grants table-level UPDATE by default, which overrides column revokes: drop it, grant back only the editable columns.
revoke update on public.profiles from authenticated, anon;
grant update (full_name, phone) on public.profiles to authenticated;

-- riders: everyone signed in reads; the driver manages; a rider can rename themself
create policy riders_read         on public.riders for select to authenticated using (true);
create policy riders_driver_write on public.riders for all    to authenticated using (is_driver()) with check (is_driver());
create policy riders_self_update  on public.riders for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
-- Column grants can't depend on who the user is, so this trigger stops riders approving or reactivating themselves.
create or replace function public.guard_rider() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  -- auth.uid() is null for the SQL editor, service role and cron: treated as admin
  if auth.uid() is not null and not is_driver() and (new.approved is distinct from old.approved or new.active is distinct from old.active
                          or new.user_id is distinct from old.user_id) then
    raise exception 'DRIVER_ONLY';
  end if;
  return new;
end $$;
create trigger riders_guard before update on public.riders for each row execute function public.guard_rider();

-- settings: everyone signed in reads; only the driver updates
create policy settings_read   on public.settings for select to authenticated using (true);
create policy settings_update on public.settings for update to authenticated using (is_driver()) with check (is_driver());

-- plans: everyone reads (shared car); a rider writes their own; the driver writes any
create policy plans_read  on public.plans for select to authenticated using (true);
create policy plans_write on public.plans for all to authenticated
  using (is_driver() or rider_id = my_rider_id()) with check (is_driver() or rider_id = my_rider_id());

-- bookings: everyone reads who is on each trip; riders insert/update their own; only the driver deletes
create policy bookings_read   on public.bookings for select to authenticated using (true);
create policy bookings_insert on public.bookings for insert to authenticated with check (is_driver() or rider_id = my_rider_id());
create policy bookings_update on public.bookings for update to authenticated
  using (is_driver() or rider_id = my_rider_id()) with check (is_driver() or rider_id = my_rider_id());
create policy bookings_delete on public.bookings for delete to authenticated using (is_driver());

-- payments: a rider sees their own; the driver sees and manages all
create policy payments_read  on public.payments for select to authenticated using (is_driver() or rider_id = my_rider_id());
create policy payments_write on public.payments for all    to authenticated using (is_driver()) with check (is_driver());

grant execute on function public.apply_plan(uuid) to authenticated;
revoke execute on function public.fill_week(date) from public, anon, authenticated;

-- ─────────────────────────── Realtime ───────────────────────────
alter publication supabase_realtime add table public.bookings;

-- ─────────────────────────── Cron ───────────────────────────
-- Daily at 05:00 IST (23:30 UTC the previous day): book planned seats for the next 7 days.
select cron.schedule('carpool-fill-week', '30 23 * * *', $$select public.fill_week()$$);
