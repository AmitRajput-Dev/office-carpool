-- Data-rule checks against the live schema. Everything runs in one transaction and is rolled back.
-- Run: psql "$SUPABASE_DB_URL" -v ON_ERROR_STOP=1 -f supabase/tests/rules.sql
begin;

create function pg_temp.expect_error(stmt text, pattern text) returns void language plpgsql as $$
begin
  execute stmt;
  raise exception 'expected error matching "%" from: %', pattern, stmt;
exception when others then
  if sqlerrm like 'expected error%' or sqlerrm not like pattern then raise; end if;
end $$;

create function pg_temp.act_as(uid uuid) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
end $$;

-- Four signed-up riders: a, b and d approved, c still waiting.
insert into auth.users (id, email, aud, role, raw_user_meta_data) values
  ('00000000-0000-4000-8000-00000000000a', 'a@example.test', 'authenticated', 'authenticated', '{"full_name":"Rider A"}'),
  ('00000000-0000-4000-8000-00000000000b', 'b@example.test', 'authenticated', 'authenticated', '{"full_name":"Rider B"}'),
  ('00000000-0000-4000-8000-00000000000c', 'c@example.test', 'authenticated', 'authenticated', '{"full_name":"Rider C"}'),
  ('00000000-0000-4000-8000-00000000000d', 'd@example.test', 'authenticated', 'authenticated', '{"full_name":"Rider D"}');
update riders set approved = true where user_id in ('00000000-0000-4000-8000-00000000000a', '00000000-0000-4000-8000-00000000000b', '00000000-0000-4000-8000-00000000000d');
update settings set seats = 2, fare = 50;
insert into payments (rider_id, amount) select id, 300 from riders where user_id = '00000000-0000-4000-8000-00000000000b';

create temp table t as
select (select id from riders where user_id = '00000000-0000-4000-8000-00000000000a') as a,
       (select id from riders where user_id = '00000000-0000-4000-8000-00000000000b') as b,
       (select id from riders where user_id = '00000000-0000-4000-8000-00000000000c') as c,
       (select id from riders where user_id = '00000000-0000-4000-8000-00000000000d') as d,
       local_today() + 7 as day;
grant select on t to authenticated;

-- Rider A
select pg_temp.act_as('00000000-0000-4000-8000-00000000000a');
insert into bookings (ride_date, slot, rider_id, fare) select day, 'to', a, 1 from t;
do $$ begin
  if (select fare from bookings b join t on b.rider_id = t.a) <> 50 then raise exception 'rider set their own fare'; end if;
  if (select count(*) from payments) <> 0 then raise exception 'rider can see another rider''s payments'; end if;
end $$;
select pg_temp.expect_error(format('insert into bookings (ride_date, slot, rider_id) values (%L, ''back'', %L)', day, b), '%row-level security%') from t;
select pg_temp.expect_error(format('insert into bookings (ride_date, slot, rider_id) values (%L, ''to'', %L)', local_today() - 1, a), '%DEPARTED%') from t;
select pg_temp.expect_error('update profiles set is_driver = true where id = auth.uid()', '%permission denied%');
select pg_temp.expect_error(format('insert into payments (rider_id, amount) values (%L, 1)', a), '%row-level security%') from t;
select pg_temp.expect_error(format('select apply_plan(%L)', b), '%FORBIDDEN%') from t;
select pg_temp.expect_error('select fill_week()', '%permission denied%');
reset role;

-- Rider C is not approved yet: can't book, can't approve themself.
select pg_temp.act_as('00000000-0000-4000-8000-00000000000c');
select pg_temp.expect_error(format('insert into bookings (ride_date, slot, rider_id) values (%L, ''to'', %L)', day, c), '%NOT_APPROVED%') from t;
select pg_temp.expect_error('update riders set approved = true where user_id = auth.uid()', '%DRIVER_ONLY%');
reset role;

-- Seat limit (2): B takes the last seat, D gets CAR_FULL, then gets in once A cancels.
select pg_temp.act_as('00000000-0000-4000-8000-00000000000b');
insert into bookings (ride_date, slot, rider_id) select day, 'to', b from t;
reset role;
select pg_temp.act_as('00000000-0000-4000-8000-00000000000d');
select pg_temp.expect_error(format('insert into bookings (ride_date, slot, rider_id) values (%L, ''to'', %L)', day, d), '%CAR_FULL%') from t;
reset role;
select pg_temp.act_as('00000000-0000-4000-8000-00000000000a');
update bookings set status = 'off' where rider_id = (select a from t);
reset role;
select pg_temp.act_as('00000000-0000-4000-8000-00000000000d');
insert into bookings (ride_date, slot, rider_id) select day, 'to', d from t;
reset role;

-- Ledger: B sees their own payment; a future ride isn't charged yet.
select pg_temp.act_as('00000000-0000-4000-8000-00000000000b');
do $$ begin
  if (select row(paid_total, rides_taken, upcoming)::text from ledger where rider_id = (select b from t)) <> '(300,0,1)' then
    raise exception 'unexpected ledger row for B: %', (select row(paid_total, rides_taken, upcoming)::text from ledger where rider_id = (select b from t));
  end if;
end $$;
reset role;

\echo 'rules checks passed'
rollback;
