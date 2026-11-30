-- Herramientas de administración: actividad y suspensión de cuentas, buzón de sugerencias y quejas,
-- registro de uso y métricas. Ejecutar completo en el editor SQL de Supabase, después de
-- security-roles.sql. Se puede repetir; solo añade cosas y no borra datos.

begin;

do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'profiles' and policyname = 'profiles_admin_all'
  ) then
    raise exception 'Ejecuta primero db-migrations/security-roles.sql';
  end if;
end $$;

-- ───────────────────────────── 1. Suspensión de cuentas ─────────────────────────────

alter table public.profiles add column if not exists suspended_at timestamptz;

create or replace function public.is_suspended()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.profiles where id = auth.uid() and suspended_at is not null)
$$;

revoke execute on function public.is_suspended() from public, anon;
grant execute on function public.is_suspended() to authenticated;

-- Reglas restrictivas: se suman con «y» a las que ya existen, que no se modifican
do $$
declare
  target text;
begin
  foreach target in array array[
    'stories', 'characters', 'character_relationships', 'character_folders', 'character_tags',
    'character_archetypes', 'timeline_events', 'event_characters', 'event_versions',
    'event_connections', 'narrative_boards', 'quick_notes', 'chapters', 'chapter_versions'
  ] loop
    if to_regclass('public.' || target) is not null then
      execute format('drop policy if exists block_suspended on public.%I', target);
      execute format(
        'create policy block_suspended on public.%I as restrictive for all to authenticated '
        'using (not (select public.is_suspended())) with check (not (select public.is_suspended()))',
        target
      );
    end if;
  end loop;
end $$;

-- Solo un SuperAdmin suspende o reactiva, y solo cuentas de escritor
create or replace function public.admin_set_suspended(p_user uuid, p_suspended boolean)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then
    raise exception 'Sin permiso' using errcode = '42501';
  end if;

  update public.profiles
     set suspended_at = case when p_suspended then coalesce(suspended_at, now()) end,
         updated_at = now()
   where id = p_user and (not p_suspended or role = 'writer');

  if not found then
    raise exception 'La cuenta no existe o no se puede suspender';
  end if;
end;
$$;

revoke execute on function public.admin_set_suspended(uuid, boolean) from public, anon;
grant execute on function public.admin_set_suspended(uuid, boolean) to authenticated;

-- Cantidades y fechas por cuenta; nunca el contenido
create or replace function public.admin_user_activity()
returns table (
  account_id uuid,
  last_sign_in_at timestamptz,
  story_count bigint,
  character_count bigint,
  event_count bigint,
  chapter_count bigint,
  word_count bigint,
  note_count bigint,
  last_content_at timestamptz
)
language sql
stable
security definer
set search_path = public
as $$
  with story_totals as (
    select s.user_id as uid, count(*) as total, max(s.updated_at) as last_at
    from public.stories s group by s.user_id
  ),
  character_totals as (
    select s.user_id as uid, count(*) as total, max(c.updated_at) as last_at
    from public.characters c join public.stories s on s.id = c.story_id group by s.user_id
  ),
  event_totals as (
    select s.user_id as uid, count(*) as total, max(e.updated_at) as last_at
    from public.timeline_events e join public.stories s on s.id = e.story_id group by s.user_id
  ),
  chapter_totals as (
    select s.user_id as uid, count(*) as total, sum(h.word_count) as words, max(h.updated_at) as last_at
    from public.chapters h join public.stories s on s.id = h.story_id group by s.user_id
  ),
  note_totals as (
    select n.user_id as uid, count(*) as total, max(n.updated_at) as last_at
    from public.quick_notes n group by n.user_id
  )
  select
    p.id,
    u.last_sign_in_at,
    coalesce(st.total, 0),
    coalesce(ct.total, 0),
    coalesce(et.total, 0),
    coalesce(ht.total, 0),
    coalesce(ht.words, 0)::bigint,
    coalesce(nt.total, 0),
    greatest(st.last_at, ct.last_at, et.last_at, ht.last_at, nt.last_at)
  from public.profiles p
  left join auth.users u on u.id = p.id
  left join story_totals st on st.uid = p.id
  left join character_totals ct on ct.uid = p.id
  left join event_totals et on et.uid = p.id
  left join chapter_totals ht on ht.uid = p.id
  left join note_totals nt on nt.uid = p.id
  where public.is_admin()
$$;

revoke execute on function public.admin_user_activity() from public, anon;
grant execute on function public.admin_user_activity() to authenticated;

-- ───────────────────────────── 2. Buzón de sugerencias y quejas ─────────────────────────────

create table if not exists public.feedback (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null references auth.users(id) on delete cascade,
  kind            text not null default 'suggestion' check (kind in ('suggestion', 'complaint')),
  message         text not null check (char_length(btrim(message)) between 3 and 2000),
  status          text not null default 'new' check (status in ('new', 'reviewing', 'resolved')),
  reply           text check (reply is null or char_length(reply) <= 2000),
  replied_at      timestamptz,
  seen_by_user_at timestamptz,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

create index if not exists feedback_user_idx on public.feedback (user_id, created_at desc);

alter table public.feedback enable row level security;

-- Freno contra envíos masivos. security definer: evita que la regla se consulte a sí misma
create or replace function public.my_feedback_today()
returns bigint
language sql
stable
security definer
set search_path = public
as $$
  select count(*) from public.feedback where user_id = auth.uid() and created_at > now() - interval '1 day'
$$;

revoke execute on function public.my_feedback_today() from public, anon;
grant execute on function public.my_feedback_today() to authenticated;

drop policy if exists feedback_select_own on public.feedback;
create policy feedback_select_own on public.feedback
  for select to authenticated
  using (user_id = auth.uid());

-- Las cuentas suspendidas también pueden escribir, por ejemplo para pedir una revisión
drop policy if exists feedback_insert_own on public.feedback;
create policy feedback_insert_own on public.feedback
  for insert to authenticated
  with check (
    user_id = auth.uid()
    and status = 'new'
    and reply is null
    and replied_at is null
    and public.my_feedback_today() < 20
  );

drop policy if exists feedback_admin_all on public.feedback;
create policy feedback_admin_all on public.feedback
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- Las fechas las pone la base de datos, no el reloj de cada equipo
create or replace function public.stamp_feedback()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at := now();
  if new.reply is distinct from old.reply then
    new.replied_at := case when new.reply is null then null else now() end;
  end if;
  return new;
end;
$$;

drop trigger if exists stamp_feedback on public.feedback;
create trigger stamp_feedback
  before update on public.feedback
  for each row execute function public.stamp_feedback();

-- Marca como vistas las respuestas propias
create or replace function public.mark_feedback_seen()
returns void
language sql
security definer
set search_path = public
as $$
  update public.feedback set seen_by_user_at = now()
  where user_id = auth.uid() and replied_at is not null
$$;

revoke execute on function public.mark_feedback_seen() from public, anon;
grant execute on function public.mark_feedback_seen() to authenticated;

-- ───────────────────────────── 3. Registro de uso ─────────────────────────────

create table if not exists public.usage_daily (
  user_id uuid not null references auth.users(id) on delete cascade,
  day     date not null default current_date,
  section text not null check (section in ('ideas', 'characters', 'plots', 'chapters', 'dynamics', 'help')),
  visits  integer not null default 1,
  primary key (user_id, day, section)
);

create index if not exists usage_daily_day_idx on public.usage_daily (day);

alter table public.usage_daily enable row level security;

-- Nadie escribe directamente: solo a través de track_usage
drop policy if exists usage_daily_admin_select on public.usage_daily;
create policy usage_daily_admin_select on public.usage_daily
  for select to authenticated
  using (public.is_admin());

create or replace function public.track_usage(p_section text)
returns void
language sql
security definer
set search_path = public
as $$
  insert into public.usage_daily (user_id, section)
  select auth.uid(), p_section
  where auth.uid() is not null
    and p_section in ('ideas', 'characters', 'plots', 'chapters', 'dynamics', 'help')
    and not public.is_suspended()
  on conflict (user_id, day, section) do update set visits = usage_daily.visits + 1
$$;

revoke execute on function public.track_usage(text) from public, anon;
grant execute on function public.track_usage(text) to authenticated;

-- ───────────────────────────── 4. Métricas (solo cuentas de escritor) ─────────────────────────────

create or replace function public.admin_metrics()
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  tracking_start date;
  result jsonb;
begin
  if not public.is_admin() then
    raise exception 'Sin permiso' using errcode = '42501';
  end if;

  select min(u.day) into tracking_start from public.usage_daily u;

  with writers as (
    select p.id, p.created_at from public.profiles p where p.role = 'writer'
  ),
  progress as (
    select
      exists (select 1 from public.stories s where s.user_id = w.id) as has_story,
      exists (select 1 from public.characters c join public.stories s on s.id = c.story_id
              where s.user_id = w.id) as has_character,
      exists (select 1 from public.timeline_events e join public.stories s on s.id = e.story_id
              where s.user_id = w.id) as has_event,
      exists (select 1 from public.chapters h join public.stories s on s.id = h.story_id
              where s.user_id = w.id and h.word_count > 0) as has_writing,
      -- Activación: una historia y un personaje o evento durante el primer día
      exists (select 1 from public.stories s
              where s.user_id = w.id and s.created_at < w.created_at + interval '1 day')
      and (
        exists (select 1 from public.characters c join public.stories s on s.id = c.story_id
                where s.user_id = w.id and c.created_at < w.created_at + interval '1 day')
        or exists (select 1 from public.timeline_events e join public.stories s on s.id = e.story_id
                   where s.user_id = w.id and e.created_at < w.created_at + interval '1 day')
      ) as activated
    from writers w
  ),
  -- Retorno: cuentas creadas desde que se registra el uso y con al menos una semana
  cohort as (
    select exists (
      select 1 from public.usage_daily u where u.user_id = w.id and u.day >= w.created_at::date + 7
    ) as returned
    from writers w
    where tracking_start is not null
      and w.created_at::date >= tracking_start
      and w.created_at::date <= current_date - 7
  )
  select jsonb_build_object(
    'writers', (select count(*) from writers),
    'new_7d', (select count(*) from writers w where w.created_at > now() - interval '7 days'),
    'active_7d', (select count(distinct u.user_id) from public.usage_daily u
                  join writers w on w.id = u.user_id where u.day > current_date - 7),
    'active_30d', (select count(distinct u.user_id) from public.usage_daily u
                   join writers w on w.id = u.user_id where u.day > current_date - 30),
    'activated', (select count(*) from progress g where g.activated),
    'funnel', (select jsonb_build_object(
                 'story', count(*) filter (where g.has_story),
                 'character', count(*) filter (where g.has_character),
                 'event', count(*) filter (where g.has_event),
                 'writing', count(*) filter (where g.has_writing)
               ) from progress g),
    'retention', (select jsonb_build_object(
                    'cohort', count(*),
                    'returned', count(*) filter (where k.returned)
                  ) from cohort k),
    'tracking_since', tracking_start,
    'signups', (select jsonb_agg(
                  jsonb_build_object(
                    'week', weeks.start_at::date,
                    'total', (select count(*) from writers w
                              where w.created_at >= weeks.start_at
                                and w.created_at < weeks.start_at + interval '7 days')
                  ) order by weeks.start_at)
                from (
                  select date_trunc('week', now()) - make_interval(weeks => n) as start_at
                  from generate_series(0, 7) as n
                ) weeks),
    'sections', (select coalesce(jsonb_agg(
                   jsonb_build_object('section', x.section, 'users', x.users, 'visits', x.visits)
                   order by x.users desc, x.visits desc), '[]'::jsonb)
                 from (
                   select u.section, count(distinct u.user_id) as users, sum(u.visits) as visits
                   from public.usage_daily u join writers w on w.id = u.user_id
                   where u.day > current_date - 30
                   group by u.section
                 ) x),
    'feedback_new', (select count(*) from public.feedback f where f.status = 'new')
  ) into result;

  return result;
end;
$$;

revoke execute on function public.admin_metrics() from public, anon;
grant execute on function public.admin_metrics() to authenticated;

commit;
