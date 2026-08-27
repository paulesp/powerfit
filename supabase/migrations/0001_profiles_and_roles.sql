-- PowerFit — 0001: perfiles y roles
-- Base de identidad: cada usuario de auth.users tiene un profile con su rol.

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

-- Al crear un usuario en auth, crear su profile automáticamente.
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

-- Helper: rol del usuario actual (evita recursión en las políticas RLS).
-- No se llama "current_role" porque ese es un nombre reservado en Postgres.
create or replace function public.auth_role()
returns public.user_role
language sql
stable
security definer
set search_path = ''
as $$
  select role from public.profiles where id = auth.uid();
$$;

create or replace function public.is_staff()
returns boolean
language sql
stable
as $$
  select public.auth_role() in ('admin', 'employee');
$$;

create or replace function public.is_admin()
returns boolean
language sql
stable
as $$
  select public.auth_role() = 'admin';
$$;

-- updated_at automático
create or replace function public.touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger profiles_touch_updated_at
  before update on public.profiles
  for each row execute function public.touch_updated_at();

-- RLS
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
