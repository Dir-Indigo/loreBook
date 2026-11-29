-- Configuración por usuario: preferencias de la aplicación y guías ya vistas.
-- Ejecutar en el editor SQL de Supabase. Se puede repetir y no modifica las tablas existentes.

begin;

create table if not exists public.user_settings (
  user_id     uuid primary key references auth.users(id) on delete cascade,
  preferences jsonb not null default '{}'::jsonb, -- p. ej. {"theme": "muted_dark"}
  onboarding  jsonb not null default '{}'::jsonb, -- p. ej. {"story_selector": "2026-11-29T10:00:00Z"}
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

alter table public.user_settings enable row level security;

-- Cada usuario solo ve y modifica su propia configuración
drop policy if exists user_settings_owner on public.user_settings;
create policy user_settings_owner on public.user_settings
  for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

-- Crea la fila si no existe y combina claves sin pisar las ya guardadas (p. ej. desde otro dispositivo).
-- security invoker: se aplican las reglas de acceso del usuario que la llama.
create or replace function public.merge_user_settings(
  p_preferences jsonb default '{}'::jsonb,
  p_onboarding  jsonb default '{}'::jsonb
)
returns void
language sql
security invoker
set search_path = public
as $$
  insert into public.user_settings (user_id, preferences, onboarding)
  values (auth.uid(), p_preferences, p_onboarding)
  on conflict (user_id) do update set
    preferences = user_settings.preferences || excluded.preferences,
    onboarding  = user_settings.onboarding || excluded.onboarding,
    updated_at  = now();
$$;

revoke execute on function public.merge_user_settings(jsonb, jsonb) from public, anon;
grant execute on function public.merge_user_settings(jsonb, jsonb) to authenticated;

commit;

-- OPCIONAL: ejecutar aparte solo si las cuentas que ya existen NO deben ver la guía del selector.
-- insert into public.user_settings (user_id, onboarding)
-- select id, jsonb_build_object('story_selector', now()) from auth.users
-- on conflict (user_id) do update set onboarding = user_settings.onboarding || excluded.onboarding;
