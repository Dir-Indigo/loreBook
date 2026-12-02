-- Carpetas de capítulos y de ideas, por historia, con subcarpetas y sin carpeta principal.
-- Ejecutar completo en el editor SQL de Supabase. Se puede repetir; solo añade cosas y no borra datos.
-- Borrar una carpeta borra sus subcarpetas; los capítulos y las ideas que tenían quedan sin carpeta.

begin;

create table if not exists public.content_folders (
  id uuid primary key default gen_random_uuid(),
  story_id uuid not null references public.stories(id) on delete cascade,
  kind text not null check (kind in ('chapter', 'idea')),
  parent_folder_id uuid references public.content_folders(id) on delete cascade,
  name text not null,
  color text default '#8c6d53',
  position integer default 0,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

alter table public.chapters
  add column if not exists folder_id uuid references public.content_folders(id) on delete set null;

alter table public.quick_notes
  add column if not exists folder_id uuid references public.content_folders(id) on delete set null;

create index if not exists content_folders_story_idx
  on public.content_folders (story_id, kind, position, created_at);
create index if not exists chapters_folder_idx on public.chapters (folder_id);
create index if not exists quick_notes_folder_idx on public.quick_notes (folder_id);

alter table public.content_folders enable row level security;

drop policy if exists content_folders_story_owner_policy on public.content_folders;
create policy content_folders_story_owner_policy on public.content_folders
  for all using (
    exists (select 1 from public.stories s where s.id = content_folders.story_id and s.user_id = auth.uid())
  ) with check (
    exists (select 1 from public.stories s where s.id = content_folders.story_id and s.user_id = auth.uid())
  );

-- Misma regla que las demás tablas para las cuentas suspendidas (admin-tools.sql), si está instalada
do $$
begin
  if to_regprocedure('public.is_suspended()') is not null then
    drop policy if exists block_suspended on public.content_folders;
    create policy block_suspended on public.content_folders as restrictive for all to authenticated
      using (not (select public.is_suspended())) with check (not (select public.is_suspended()));
  end if;
end $$;

commit;
