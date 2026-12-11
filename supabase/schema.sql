-- Shop Defense: class saves, leaderboard and teacher view.
-- Run this once in the Supabase SQL editor (Database > SQL editor > New query > paste > Run).
-- Then put the project URL and the anon (public) key in js/config.js.
--
-- Students never read the tables directly. Row level security is on with no policies,
-- so the anon key can only call the sd_* functions below.
-- Students: class code + first name + 4-digit PIN. Teachers: class code + password.
-- Too many wrong PINs or passwords lock that name or class for 10 minutes.

create extension if not exists pgcrypto with schema extensions;

create table if not exists sd_classes (
  code text primary key,
  name text not null,
  teacher_hash text not null,
  settings jsonb not null default '{}'::jsonb,
  fails int not null default 0,
  locked_until timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists sd_students (
  id uuid primary key default gen_random_uuid(),
  class_code text not null references sd_classes(code) on delete cascade,
  name text not null,
  pin_hash text not null,
  token uuid not null default gen_random_uuid(),
  save jsonb,
  best int not null default 0,
  level int not null default 1,
  wave int not null default 1,
  clean int not null default 0,
  badges int not null default 0,
  stopped int not null default 0,
  quality int not null default 0,
  fails int not null default 0,
  locked_until timestamptz,
  updated_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);
create unique index if not exists sd_students_name on sd_students (class_code, lower(name));
create unique index if not exists sd_students_token on sd_students (token);

alter table sd_classes enable row level security;
alter table sd_students enable row level security;
revoke all on sd_classes, sd_students from public;
do $$ begin
  if exists (select 1 from pg_roles where rolname = 'anon') then execute 'revoke all on sd_classes, sd_students from anon'; end if;
  if exists (select 1 from pg_roles where rolname = 'authenticated') then
    execute 'revoke all on sd_classes, sd_students from authenticated';
  end if;
end $$;

-- ---------- helpers ----------
-- Wrong passwords and PINs return {"error": ...} instead of raising, so the count of tries is kept.
-- Returns the class code, or 'ERR:' and a message.
create or replace function sd_teacher_auth(p_code text, p_password text) returns text
language plpgsql security definer set search_path = public, extensions as $$
declare c sd_classes;
begin
  select * into c from sd_classes where code = upper(trim(coalesce(p_code, '')));
  if c.code is null then return 'ERR:No class with that code'; end if;
  if c.locked_until is not null and c.locked_until > now() then return 'ERR:Too many tries. Wait 10 minutes.'; end if;
  if c.teacher_hash <> crypt(coalesce(p_password, ''), c.teacher_hash) then
    update sd_classes set
      locked_until = case when fails + 1 >= 10 then now() + interval '10 minutes' else null end,
      fails = case when fails + 1 >= 10 then 0 else fails + 1 end
      where code = c.code;
    return 'ERR:Wrong password';
  end if;
  update sd_classes set fails = 0, locked_until = null where code = c.code;
  return c.code;
end $$;

-- ---------- teacher ----------
create or replace function sd_create_class(p_name text, p_password text) returns text
language plpgsql security definer set search_path = public, extensions as $$
declare v_code text; abc text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; i int;
begin
  if length(trim(coalesce(p_name, ''))) < 1 or length(p_name) > 40 then raise exception 'Class name: 1 to 40 letters'; end if;
  if length(coalesce(p_password, '')) < 6 then raise exception 'Password: at least 6 letters'; end if;
  loop
    v_code := '';
    for i in 1..6 loop v_code := v_code || substr(abc, 1 + floor(random() * length(abc))::int, 1); end loop;
    exit when not exists (select 1 from sd_classes where code = v_code);
  end loop;
  insert into sd_classes (code, name, teacher_hash) values (v_code, trim(p_name), crypt(p_password, gen_salt('bf')));
  return v_code;
end $$;

create or replace function sd_teacher_view(p_code text, p_password text) returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare c sd_classes; v text;
begin
  v := sd_teacher_auth(p_code, p_password);
  if v like 'ERR:%' then return jsonb_build_object('error', substr(v, 5)); end if;
  select * into c from sd_classes where code = v;
  return jsonb_build_object('code', c.code, 'name', c.name, 'settings', c.settings,
    'students', coalesce((select jsonb_agg(jsonb_build_object(
      'id', s.id, 'name', s.name, 'best', s.best, 'level', s.level, 'wave', s.wave, 'clean', s.clean,
      'badges', s.badges, 'stopped', s.stopped, 'quality', s.quality, 'updated', s.updated_at, 'created', s.created_at,
      'stats', s.save->'stats', 'mastery', s.save->'mastery', 'upgrades', jsonb_array_length(coalesce(s.save->'upgrades', '[]'::jsonb)),
      'days', s.save->'days', 'badgeList', s.save->'badges') order by lower(s.name))
      from sd_students s where s.class_code = c.code), '[]'::jsonb));
end $$;

create or replace function sd_teacher_settings(p_code text, p_password text, p_settings jsonb) returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare c sd_classes; v text;
begin
  v := sd_teacher_auth(p_code, p_password);
  if v like 'ERR:%' then return jsonb_build_object('error', substr(v, 5)); end if;
  select * into c from sd_classes where code = v;
  if octet_length(p_settings::text) > 2000 then raise exception 'Settings too big'; end if;
  update sd_classes set settings = p_settings where code = c.code;
  return jsonb_build_object('ok', true);
end $$;

create or replace function sd_teacher_reset_pin(p_code text, p_password text, p_student uuid, p_pin text) returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare c sd_classes; v text;
begin
  v := sd_teacher_auth(p_code, p_password);
  if v like 'ERR:%' then return jsonb_build_object('error', substr(v, 5)); end if;
  select * into c from sd_classes where code = v;
  if p_pin !~ '^[0-9]{4}$' then raise exception 'PIN: 4 numbers'; end if;
  update sd_students set pin_hash = crypt(p_pin, gen_salt('bf')), token = gen_random_uuid(), fails = 0, locked_until = null
    where id = p_student and class_code = c.code;
  return jsonb_build_object('ok', true);
end $$;

create or replace function sd_teacher_remove(p_code text, p_password text, p_student uuid) returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare c sd_classes; v text;
begin
  v := sd_teacher_auth(p_code, p_password);
  if v like 'ERR:%' then return jsonb_build_object('error', substr(v, 5)); end if;
  select * into c from sd_classes where code = v;
  delete from sd_students where id = p_student and class_code = c.code;
  return jsonb_build_object('ok', true);
end $$;

-- ---------- students ----------
-- Join a class (first time makes the student) or sign back in. Returns a token for saving.
create or replace function sd_join(p_code text, p_name text, p_pin text) returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare c sd_classes; s sd_students; v_name text := trim(coalesce(p_name, ''));
begin
  select * into c from sd_classes where code = upper(trim(p_code));
  if c.code is null then raise exception 'No class with that code'; end if;
  if length(v_name) < 1 or length(v_name) > 20 then raise exception 'Name: 1 to 20 letters'; end if;
  if p_pin !~ '^[0-9]{4}$' then raise exception 'PIN: 4 numbers'; end if;
  select * into s from sd_students where class_code = c.code and lower(name) = lower(v_name);
  if s.id is null then
    if (select count(*) from sd_students where class_code = c.code) >= 200 then raise exception 'Class is full'; end if;
    insert into sd_students (class_code, name, pin_hash) values (c.code, v_name, crypt(p_pin, gen_salt('bf'))) returning * into s;
  else
    if s.locked_until is not null and s.locked_until > now() then return jsonb_build_object('error', 'Too many tries. Wait 10 minutes.'); end if;
    if s.pin_hash <> crypt(p_pin, s.pin_hash) then
      update sd_students set
        locked_until = case when fails + 1 >= 8 then now() + interval '10 minutes' else null end,
        fails = case when fails + 1 >= 8 then 0 else fails + 1 end
        where id = s.id;
      return jsonb_build_object('error', 'Wrong PIN');
    end if;
    update sd_students set fails = 0, locked_until = null where id = s.id;
  end if;
  return jsonb_build_object('token', s.token, 'name', s.name, 'code', c.code, 'className', c.name, 'settings', c.settings, 'save', s.save);
end $$;

create or replace function sd_save(p_token uuid, p_save jsonb, p_best int, p_level int, p_wave int, p_clean int, p_badges int, p_stopped int, p_quality int) returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare s sd_students;
begin
  if octet_length(p_save::text) > 200000 then raise exception 'Save too big'; end if;
  update sd_students set save = p_save, best = greatest(0, least(p_best, 100000)), level = greatest(1, least(p_level, 1000)),
    wave = greatest(1, least(p_wave, 100000)), clean = greatest(0, p_clean), badges = greatest(0, least(p_badges, 1000)),
    stopped = greatest(0, p_stopped), quality = greatest(0, least(p_quality, 100)), updated_at = now()
    where token = p_token returning * into s;
  if s.id is null then raise exception 'Signed out. Join your class again.'; end if;
  return (select settings from sd_classes where code = s.class_code);
end $$;

-- The class leaderboard, for a student who is signed in
create or replace function sd_leaderboard(p_token uuid) returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare v_code text;
begin
  select class_code into v_code from sd_students where token = p_token;
  if v_code is null then raise exception 'Signed out. Join your class again.'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('name', name, 'best', best, 'level', level, 'wave', wave, 'clean', clean,
    'badges', badges, 'stopped', stopped, 'me', token = p_token)) from sd_students where class_code = v_code), '[]'::jsonb);
end $$;

revoke all on function sd_teacher_auth(text, text) from public;
revoke all on function sd_create_class(text, text), sd_teacher_view(text, text), sd_teacher_settings(text, text, jsonb),
  sd_teacher_reset_pin(text, text, uuid, text), sd_teacher_remove(text, text, uuid), sd_join(text, text, text),
  sd_save(uuid, jsonb, int, int, int, int, int, int, int), sd_leaderboard(uuid) from public;
do $$ begin
  if exists (select 1 from pg_roles where rolname = 'anon') then
    execute 'revoke all on function sd_teacher_auth(text, text) from anon';
    execute 'grant execute on function sd_create_class(text, text), sd_teacher_view(text, text), sd_teacher_settings(text, text, jsonb),
      sd_teacher_reset_pin(text, text, uuid, text), sd_teacher_remove(text, text, uuid), sd_join(text, text, text),
      sd_save(uuid, jsonb, int, int, int, int, int, int, int), sd_leaderboard(uuid) to anon';
  end if;
end $$;
