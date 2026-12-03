-- Notas sueltas del lienzo de Estructura Narrativa, por tablero.
-- Ejecutar completo en el editor SQL de Supabase. Se puede repetir; solo añade cosas y no borra datos.
-- Borrar un tablero o una historia borra sus notas.

begin;

create table if not exists public.canvas_notes (
  id uuid primary key default gen_random_uuid(),
  story_id uuid not null references public.stories(id) on delete cascade,
  board_id uuid not null references public.narrative_boards(id) on delete cascade,
  content text not null default '',
  color text default '#fff9c4',
  pos_x double precision not null default 0,
  pos_y double precision not null default 0,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create index if not exists canvas_notes_board_idx
  on public.canvas_notes (board_id, created_at);
create index if not exists canvas_notes_story_idx
  on public.canvas_notes (story_id);

alter table public.canvas_notes enable row level security;

-- La historia debe ser propia, y el tablero debe pertenecer a esa historia
drop policy if exists canvas_notes_story_owner_policy on public.canvas_notes;
create policy canvas_notes_story_owner_policy on public.canvas_notes
  for all using (
    exists (select 1 from public.stories s where s.id = canvas_notes.story_id and s.user_id = auth.uid())
  ) with check (
    exists (select 1 from public.stories s where s.id = canvas_notes.story_id and s.user_id = auth.uid())
    and exists (select 1 from public.narrative_boards b where b.id = canvas_notes.board_id and b.story_id = canvas_notes.story_id)
  );

-- Misma regla que las demás tablas para las cuentas suspendidas (admin-tools.sql), si está instalada
do $$
begin
  if to_regprocedure('public.is_suspended()') is not null then
    drop policy if exists block_suspended on public.canvas_notes;
    create policy block_suspended on public.canvas_notes as restrictive for all to authenticated
      using (not (select public.is_suspended())) with check (not (select public.is_suspended()));
  end if;
end $$;

commit;
