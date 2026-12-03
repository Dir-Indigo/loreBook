-- Galería de personajes (hasta 3 imágenes además de la foto) y Progreso.
-- Ejecutar completo en el editor SQL de Supabase. Se puede repetir; solo añade cosas y no borra datos.

begin;

-- ── Galería de personajes ────────────────────────────────────────────────────
create table if not exists public.character_images (
  id uuid primary key default gen_random_uuid(),
  character_id uuid not null references public.characters(id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  url text not null,
  storage_path text,
  caption text not null default '' check (char_length(caption) <= 120),
  created_at timestamptz default now()
);

create index if not exists character_images_character_idx
  on public.character_images (character_id, created_at);

alter table public.character_images enable row level security;

drop policy if exists character_images_owner_policy on public.character_images;
create policy character_images_owner_policy on public.character_images
  for all using (user_id = auth.uid())
  with check (
    user_id = auth.uid()
    and exists (
      select 1 from public.characters c
      where c.id = character_images.character_id
        and (c.story_id is null or exists (select 1 from public.stories s where s.id = c.story_id and s.user_id = auth.uid()))
    )
  );

-- Cuántas imágenes admite cada personaje. Para planes de pago a futuro se cambia aquí
create or replace function public.character_image_limit()
returns integer
language sql
stable
as $$ select 3 $$;

-- El límite se comprueba en la base de datos: la aplicación sola no puede garantizarlo
create or replace function public.enforce_character_image_limit()
returns trigger
language plpgsql
as $$
begin
  -- Dos subidas a la vez al mismo personaje se atienden una detrás de otra
  perform pg_advisory_xact_lock(hashtextextended(new.character_id::text, 0));
  if (select count(*) from public.character_images where character_id = new.character_id) >= public.character_image_limit() then
    raise exception 'character_image_limit' using errcode = 'check_violation';
  end if;
  return new;
end $$;

drop trigger if exists character_images_limit on public.character_images;
create trigger character_images_limit
  before insert or update of character_id on public.character_images
  for each row execute function public.enforce_character_image_limit();

-- ── Progreso: metas que cada cuenta define, con el avance de cada día ───────
create table if not exists public.progress_goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 120),
  kind text not null default '' check (char_length(kind) <= 40), -- el tipo lo escribe cada persona
  total integer not null default 10 check (total between 1 and 99999),
  done integer not null default 0,
  created_at timestamptz default now(),
  updated_at timestamptz default now(),
  check (done between 0 and total)
);

create index if not exists progress_goals_user_idx
  on public.progress_goals (user_id, created_at);

-- Avances de cada día (la fecha es la del equipo de quien avanza): meta diaria y racha
create table if not exists public.progress_days (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  day date not null,
  advances integer not null default 0 check (advances >= 0),
  primary key (user_id, day)
);

alter table public.progress_goals enable row level security;
alter table public.progress_days enable row level security;

drop policy if exists progress_goals_owner_policy on public.progress_goals;
create policy progress_goals_owner_policy on public.progress_goals
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists progress_days_owner_policy on public.progress_days;
create policy progress_days_owner_policy on public.progress_days
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Suma o quita un avance y lo anota en el día, todo a la vez
create or replace function public.progress_advance(p_goal uuid, p_delta integer, p_day date)
returns void
language plpgsql
security invoker
set search_path = public
as $$
declare
  current_done integer;
  goal_total integer;
  moved integer;
begin
  if p_delta not in (-1, 1) then
    raise exception 'progress_delta';
  end if;

  select done, total into current_done, goal_total
  from public.progress_goals
  where id = p_goal and user_id = auth.uid()
  for update;
  if not found then
    raise exception 'progress_goal_not_found';
  end if;

  moved := least(goal_total, greatest(0, current_done + p_delta)) - current_done;
  if moved = 0 then
    return;
  end if;

  update public.progress_goals set done = done + moved, updated_at = now() where id = p_goal;

  insert into public.progress_days (user_id, day, advances)
  values (auth.uid(), p_day, greatest(moved, 0))
  on conflict (user_id, day) do update
    set advances = greatest(0, public.progress_days.advances + moved);
end $$;

revoke execute on function public.progress_advance(uuid, integer, date) from public, anon;
grant execute on function public.progress_advance(uuid, integer, date) to authenticated;

-- Misma regla que las demás tablas para las cuentas suspendidas (admin-tools.sql), si está instalada
do $$
declare
  target text;
begin
  if to_regprocedure('public.is_suspended()') is not null then
    foreach target in array array['character_images', 'progress_goals', 'progress_days'] loop
      execute format('drop policy if exists block_suspended on public.%I', target);
      execute format(
        'create policy block_suspended on public.%I as restrictive for all to authenticated using (not (select public.is_suspended())) with check (not (select public.is_suspended()))',
        target
      );
    end loop;
  end if;
end $$;

commit;
