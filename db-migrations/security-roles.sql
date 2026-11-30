-- Roles y perfiles: cierra la auto-promoción a SuperAdmin y la lectura pública de perfiles.
-- Ejecutar completo en el editor SQL de Supabase. Se puede repetir y no modifica ni borra datos.
--
-- Después de esto, no volver a ejecutar workspace-foundation.sql: recrea una de las reglas abiertas.

begin;

-- Comprueba el rol en la tabla de perfiles. security definer: puede usarse en las reglas de profiles.
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'superadmin')
$$;

revoke execute on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated;

-- El registro siempre crea escritores, envíe lo que envíe el navegador
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name, role)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1)),
    'writer'
  )
  on conflict (id) do update set
    email = excluded.email,
    full_name = excluded.full_name;
  return new;
end;
$$;

alter table public.profiles enable row level security;

-- Las reglas permisivas se suman entre sí: hay que quitar todas las abiertas
drop policy if exists "Public profiles are viewable by everyone" on public.profiles;
drop policy if exists "Users can update own profile" on public.profiles;
drop policy if exists "Superadmin full access to profiles" on public.profiles;
drop policy if exists profiles_owner_policy on public.profiles;
drop policy if exists profiles_select_own on public.profiles;
drop policy if exists profiles_admin_all on public.profiles;

-- Cada persona lee su perfil; solo un SuperAdmin lee todos y los modifica
create policy profiles_select_own on public.profiles
  for select to authenticated
  using (id = auth.uid());

create policy profiles_admin_all on public.profiles
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

commit;

-- COMPROBACIONES: ejecutar una por una después.
--
-- 1) Deben salir solo profiles_admin_all y profiles_select_own:
--    select policyname, cmd from pg_policies where schemaname = 'public' and tablename = 'profiles';
--
-- 2) Revisar que todas las cuentas de la lista sean reconocidas:
--    select email, created_at from public.profiles where role = 'superadmin' order by created_at;
--
-- 3) La función que usan las reglas de las demás tablas debe consultar public.profiles
--    y no los datos que envía el navegador (user_metadata):
--    select pg_get_functiondef(oid) from pg_proc where proname = 'is_superadmin';
