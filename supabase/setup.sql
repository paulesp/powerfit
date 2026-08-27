-- ============================================================
-- PowerFit — script único para pegar en Supabase → SQL Editor
-- Ejecuta esto UNA vez en el proyecto para crear perfiles y roles.
-- (Es el mismo contenido que supabase/migrations/0001_profiles_and_roles.sql)
-- ============================================================

create type public.user_role as enum ('admin', 'employee', 'client');

create table public.profiles (
  id           uuid primary key references auth.users (id) on delete cascade,
  role         public.user_role not null default 'client',
  full_name    text,
  phone        text,
  avatar_url   text,
  national_id  text,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

comment on table public.profiles is 'Perfil y rol de cada usuario. 1:1 con auth.users.';

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name, avatar_url)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name'),
    new.raw_user_meta_data ->> 'avatar_url'
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

create or replace function public.current_role()
returns public.user_role
language sql stable security definer
set search_path = ''
as $$ select role from public.profiles where id = auth.uid(); $$;

create or replace function public.is_staff()
returns boolean language sql stable
as $$ select public.current_role() in ('admin', 'employee'); $$;

create or replace function public.is_admin()
returns boolean language sql stable
as $$ select public.current_role() = 'admin'; $$;

create or replace function public.touch_updated_at()
returns trigger language plpgsql
as $$ begin new.updated_at = now(); return new; end; $$;

create trigger profiles_touch_updated_at
  before update on public.profiles
  for each row execute function public.touch_updated_at();

alter table public.profiles enable row level security;

create policy "profiles: ver el propio o si es staff"
  on public.profiles for select
  using (id = auth.uid() or public.is_staff());

create policy "profiles: actualizar el propio"
  on public.profiles for update
  using (id = auth.uid())
  with check (id = auth.uid() and role = (select role from public.profiles where id = auth.uid()));

create policy "profiles: admin actualiza cualquiera"
  on public.profiles for update
  using (public.is_admin());

-- Crea el profile para los usuarios que ya existían antes de este script.
insert into public.profiles (id, full_name)
select u.id, coalesce(u.raw_user_meta_data ->> 'full_name', u.raw_user_meta_data ->> 'name')
from auth.users u
left join public.profiles p on p.id = u.id
where p.id is null;

-- ============================================================
-- Para convertir tu propia cuenta en administrador, ejecuta luego
-- (cambia el correo por el tuyo):
--
--   update public.profiles set role = 'admin'
--   where id = (select id from auth.users where email = 'tu-correo@ejemplo.com');
-- ============================================================
