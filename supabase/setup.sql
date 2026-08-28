-- ============================================================
-- PowerFit — script COMPLETO para pegar en Supabase -> SQL Editor
-- Migraciones 0001 + 0002 + 0003 + 0004.
-- Si YA corriste una version anterior, pega y ejecuta supabase/reset.sql primero.
-- ============================================================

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


-- PowerFit — 0002: planes, membresías, pagos, clases y reservas

-- ============================================================
-- PLANES DE MEMBRESÍA
-- ============================================================
create table public.plans (
  id            text primary key,          -- slug: 'basica', 'premium', 'estudiantes'
  name          text not null,
  description   text,
  price_usd     numeric(10,2) not null,
  duration_days integer not null default 30,
  benefits      text[] not null default '{}',
  is_active     boolean not null default true,
  sort_order    integer not null default 0
);

insert into public.plans (id, name, description, price_usd, duration_days, benefits, sort_order) values
  ('estudiantes', 'Estudiantes', 'Para estudiantes con carné vigente.', 18.00, 30,
    array['Acceso completo al gimnasio','Clases de ciclismo y baloterapia incluidas','Reserva en línea de clases (lun–sáb)','Requiere carné estudiantil vigente'], 1),
  ('basica', 'Básica', 'El plan mensual para entrenar sin límites.', 29.99, 30,
    array['Acceso completo al gimnasio','Clases de ciclismo y baloterapia incluidas','Reserva en línea de clases (lun–sáb)','Ticket virtual de socio'], 2),
  ('premium', 'Premium', 'Todo lo de Básica, con prioridad y extras.', 35.99, 30,
    array['Acceso completo al gimnasio','Clases de ciclismo y baloterapia incluidas','Reserva prioritaria de clases (cupos preferentes)','Ticket virtual de socio','Invitado 1 vez al mes','Evaluación física mensual'], 3);

alter table public.plans enable row level security;
create policy "plans: lectura pública" on public.plans for select using (true);
create policy "plans: admin escribe" on public.plans for all using (public.is_admin()) with check (public.is_admin());

-- ============================================================
-- MEMBRESÍAS
-- ============================================================
create type public.membership_status as enum ('pending', 'active', 'expired', 'cancelled');

create table public.memberships (
  id          uuid primary key default gen_random_uuid(),
  profile_id  uuid not null references public.profiles (id) on delete cascade,
  plan_id     text not null references public.plans (id),
  status      public.membership_status not null default 'pending',
  starts_at   timestamptz,
  ends_at     timestamptz,
  created_at  timestamptz not null default now()
);

-- Una sola membresía activa por socio
create unique index memberships_one_active
  on public.memberships (profile_id)
  where status = 'active';

create index memberships_profile_idx on public.memberships (profile_id);

alter table public.memberships enable row level security;
create policy "memberships: ver la propia o staff"
  on public.memberships for select
  using (profile_id = auth.uid() or public.is_staff());
create policy "memberships: admin gestiona"
  on public.memberships for all
  using (public.is_admin()) with check (public.is_admin());

-- ¿El usuario tiene una membresía activa y vigente?
create or replace function public.has_active_membership(uid uuid default auth.uid())
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.memberships m
    where m.profile_id = uid
      and m.status = 'active'
      and (m.ends_at is null or m.ends_at > now())
  );
$$;

-- ============================================================
-- PAGOS
-- ============================================================
create type public.payment_status   as enum ('pending', 'paid', 'failed', 'refunded');
create type public.payment_concept   as enum ('membership', 'class_pack');

create table public.payments (
  id             uuid primary key default gen_random_uuid(),
  profile_id     uuid not null references public.profiles (id) on delete cascade,
  concept        public.payment_concept not null default 'membership',
  reference_id   uuid,                         -- membership.id
  amount_usd     numeric(10,2) not null,
  method         text,                         -- 'card' | 'de_una' | 'paypal' | 'cash' | 'simulado'
  provider       text not null default 'manual', -- 'payphone' | 'paypal' | 'manual' | 'simulado'
  provider_tx_id text,
  status         public.payment_status not null default 'pending',
  created_at     timestamptz not null default now(),
  paid_at        timestamptz
);

create index payments_profile_idx on public.payments (profile_id);

alter table public.payments enable row level security;
create policy "payments: ver los propios o staff"
  on public.payments for select
  using (profile_id = auth.uid() or public.is_staff());
create policy "payments: admin gestiona"
  on public.payments for all
  using (public.is_admin()) with check (public.is_admin());

-- Marca un pago como pagado y ACTIVA la membresía asociada.
-- La usarán las Edge Functions (PayPhone/PayPal) o el flujo simulado.
create or replace function public.confirm_payment(
  p_payment_id   uuid,
  p_provider_tx  text default null
)
returns public.memberships
language plpgsql security definer set search_path = ''
as $$
declare
  v_payment    public.payments;
  v_plan       public.plans;
  v_membership public.memberships;
begin
  select * into v_payment from public.payments where id = p_payment_id for update;
  if not found then raise exception 'Pago no encontrado'; end if;
  if v_payment.status = 'paid' then
    select * into v_membership from public.memberships where id = v_payment.reference_id;
    return v_membership;
  end if;

  update public.payments
     set status = 'paid', paid_at = now(), provider_tx_id = coalesce(p_provider_tx, provider_tx_id)
   where id = p_payment_id;

  select * into v_membership from public.memberships where id = v_payment.reference_id for update;
  if not found then raise exception 'Membresía asociada no encontrada'; end if;
  select * into v_plan from public.plans where id = v_membership.plan_id;

  -- Cierra cualquier otra membresía activa del socio
  update public.memberships
     set status = 'expired'
   where profile_id = v_membership.profile_id
     and status = 'active'
     and id <> v_membership.id;

  update public.memberships
     set status = 'active',
         starts_at = now(),
         ends_at = now() + (v_plan.duration_days || ' days')::interval
   where id = v_membership.id
  returning * into v_membership;

  return v_membership;
end;
$$;

-- ============================================================
-- CLASES
-- ============================================================
create table public.class_types (
  id           text primary key,   -- 'ciclismo' | 'baloterapia'
  name         text not null,
  description  text,
  color        text not null default '#f2681f',
  duration_min integer not null default 45
);

insert into public.class_types (id, name, description, color, duration_min) values
  ('ciclismo', 'Ciclismo indoor', 'Sesión sobre bicicleta estática con música y ritmo guiado.', '#f2681f', 45),
  ('baloterapia', 'Baloterapia', 'Entrenamiento funcional con balón medicinal en circuito.', '#ff7a30', 45);

alter table public.class_types enable row level security;
create policy "class_types: lectura pública" on public.class_types for select using (true);
create policy "class_types: admin escribe" on public.class_types for all using (public.is_admin()) with check (public.is_admin());

create type public.session_status as enum ('scheduled', 'cancelled', 'completed');

create table public.class_sessions (
  id            uuid primary key default gen_random_uuid(),
  class_type_id text not null references public.class_types (id),
  instructor_id uuid references public.profiles (id),
  starts_at     timestamptz not null,
  capacity      integer not null default 15,
  room          text,
  status        public.session_status not null default 'scheduled',
  created_at    timestamptz not null default now()
);

create index class_sessions_starts_idx on public.class_sessions (starts_at);

alter table public.class_sessions enable row level security;
create policy "class_sessions: lectura autenticada"
  on public.class_sessions for select using (auth.uid() is not null);
create policy "class_sessions: admin/staff gestiona"
  on public.class_sessions for all using (public.is_staff()) with check (public.is_staff());

-- ============================================================
-- RESERVAS
-- ============================================================
create type public.booking_status as enum ('booked', 'attended', 'no_show', 'cancelled');

create table public.bookings (
  id          uuid primary key default gen_random_uuid(),
  session_id  uuid not null references public.class_sessions (id) on delete cascade,
  profile_id  uuid not null references public.profiles (id) on delete cascade,
  status      public.booking_status not null default 'booked',
  created_at  timestamptz not null default now(),
  unique (session_id, profile_id)
);

create index bookings_session_idx on public.bookings (session_id);
create index bookings_profile_idx on public.bookings (profile_id);

alter table public.bookings enable row level security;
create policy "bookings: ver las propias o staff"
  on public.bookings for select
  using (profile_id = auth.uid() or public.is_staff());
create policy "bookings: staff gestiona (asistencia)"
  on public.bookings for update
  using (public.is_staff()) with check (public.is_staff());
create policy "bookings: cancelar la propia"
  on public.bookings for update
  using (profile_id = auth.uid())
  with check (profile_id = auth.uid());

-- Reserva atómica: valida membresía, cupo y duplicados con bloqueo de fila.
create or replace function public.book_class(p_session_id uuid)
returns public.bookings
language plpgsql security definer set search_path = ''
as $$
declare
  v_session public.class_sessions;
  v_count   integer;
  v_booking public.bookings;
  v_uid     uuid := auth.uid();
begin
  if v_uid is null then raise exception 'Debes iniciar sesión'; end if;

  if not public.has_active_membership(v_uid) then
    raise exception 'Necesitas una membresía activa para reservar clases';
  end if;

  select * into v_session from public.class_sessions where id = p_session_id for update;
  if not found then raise exception 'La sesión no existe'; end if;
  if v_session.status <> 'scheduled' then raise exception 'La sesión no está disponible'; end if;
  if v_session.starts_at <= now() then raise exception 'Esa clase ya empezó'; end if;

  -- ¿Ya tiene una reserva activa?
  if exists (
    select 1 from public.bookings
    where session_id = p_session_id and profile_id = v_uid and status = 'booked'
  ) then
    raise exception 'Ya tienes esta clase reservada';
  end if;

  select count(*) into v_count from public.bookings
   where session_id = p_session_id and status = 'booked';
  if v_count >= v_session.capacity then
    raise exception 'No quedan cupos para esa clase';
  end if;

  insert into public.bookings (session_id, profile_id, status)
  values (p_session_id, v_uid, 'booked')
  on conflict (session_id, profile_id)
  do update set status = 'booked'
  returning * into v_booking;

  return v_booking;
end;
$$;

create or replace function public.cancel_booking(p_booking_id uuid)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_booking public.bookings;
  v_session public.class_sessions;
begin
  select * into v_booking from public.bookings where id = p_booking_id for update;
  if not found then raise exception 'Reserva no encontrada'; end if;
  if v_booking.profile_id <> auth.uid() and not public.is_staff() then
    raise exception 'No puedes cancelar esta reserva';
  end if;
  select * into v_session from public.class_sessions where id = v_booking.session_id;
  if v_session.starts_at <= now() then raise exception 'Ya no se puede cancelar'; end if;

  update public.bookings set status = 'cancelled' where id = p_booking_id;
end;
$$;

-- Vista con el conteo de reservas por sesión (para mostrar cupos en vivo)
create or replace view public.class_sessions_with_counts
with (security_invoker = true) as
  select s.*,
         t.name  as class_name,
         t.color as class_color,
         coalesce(b.booked, 0) as booked_count,
         greatest(s.capacity - coalesce(b.booked, 0), 0) as spots_left
  from public.class_sessions s
  join public.class_types t on t.id = s.class_type_id
  left join (
    select session_id, count(*) as booked
    from public.bookings where status = 'booked'
    group by session_id
  ) b on b.session_id = s.id;

-- ============================================================
-- HORARIO SEMANAL DE CLASES (siguientes 5 semanas, lun–sáb)
-- Zona horaria de Ecuador (America/Guayaquil, UTC-5 sin horario de verano).
-- Patrón: ciclismo 06:00, 18:00, 19:00 | baloterapia 07:00, 17:00
-- ============================================================
insert into public.class_sessions (class_type_id, starts_at, capacity, room)
select
  slot.class_type_id,
  ((d::date + slot.hora) at time zone 'America/Guayaquil'),
  slot.capacity,
  slot.room
from generate_series(current_date::timestamp, (current_date + 35)::timestamp, interval '1 day') as d
cross join (values
  ('ciclismo',    time '06:00', 16, 'Sala de spinning'),
  ('ciclismo',    time '18:00', 16, 'Sala de spinning'),
  ('ciclismo',    time '19:00', 16, 'Sala de spinning'),
  ('baloterapia', time '07:00', 12, 'Sala funcional'),
  ('baloterapia', time '17:00', 12, 'Sala funcional')
) as slot(class_type_id, hora, capacity, room)
where extract(isodow from d) between 1 and 6   -- lunes(1) a sábado(6)
  and (d::date + slot.hora) > now();


-- PowerFit — 0003: función de checkout de membresía
-- El socio no puede insertar directo en memberships/payments (RLS).
-- Esta función valida el plan y crea ambos registros como 'pending'.

create or replace function public.create_membership_checkout(
  p_plan_id  text,
  p_provider text default 'simulado'
)
returns uuid                       -- devuelve payments.id
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid        uuid := auth.uid();
  v_plan       public.plans;
  v_membership uuid;
  v_payment    uuid;
begin
  if v_uid is null then raise exception 'Debes iniciar sesión'; end if;

  select * into v_plan from public.plans where id = p_plan_id and is_active;
  if not found then raise exception 'Plan no válido'; end if;

  if p_provider not in ('simulado', 'payphone', 'paypal') then
    raise exception 'Proveedor no válido';
  end if;

  insert into public.memberships (profile_id, plan_id, status)
  values (v_uid, v_plan.id, 'pending')
  returning id into v_membership;

  insert into public.payments (profile_id, concept, reference_id, amount_usd, provider, status)
  values (v_uid, 'membership', v_membership, v_plan.price_usd, p_provider, 'pending')
  returning id into v_payment;

  return v_payment;
end;
$$;

-- Refuerza confirm_payment: un socio solo puede confirmar su propio pago,
-- y permite registrar el método de pago elegido.
-- (Las Edge Functions de PayPhone corren con service_role → auth.uid() es null → pasan.)
drop function if exists public.confirm_payment(uuid, text);
create or replace function public.confirm_payment(
  p_payment_id   uuid,
  p_provider_tx  text default null,
  p_method       text default null
)
returns public.memberships
language plpgsql security definer set search_path = ''
as $$
declare
  v_payment    public.payments;
  v_plan       public.plans;
  v_membership public.memberships;
begin
  select * into v_payment from public.payments where id = p_payment_id for update;
  if not found then raise exception 'Pago no encontrado'; end if;

  if auth.uid() is not null
     and v_payment.profile_id <> auth.uid()
     and not public.is_staff() then
    raise exception 'No puedes confirmar este pago';
  end if;

  if v_payment.status = 'paid' then
    select * into v_membership from public.memberships where id = v_payment.reference_id;
    return v_membership;
  end if;

  update public.payments
     set status = 'paid', paid_at = now(),
         method = coalesce(p_method, method),
         provider_tx_id = coalesce(p_provider_tx, provider_tx_id)
   where id = p_payment_id;

  select * into v_membership from public.memberships where id = v_payment.reference_id for update;
  if not found then raise exception 'Membresía asociada no encontrada'; end if;
  select * into v_plan from public.plans where id = v_membership.plan_id;

  update public.memberships
     set status = 'expired'
   where profile_id = v_membership.profile_id
     and status = 'active'
     and id <> v_membership.id;

  update public.memberships
     set status = 'active',
         starts_at = now(),
         ends_at = now() + (v_plan.duration_days || ' days')::interval
   where id = v_membership.id
  returning * into v_membership;

  return v_membership;
end;
$$;


-- PowerFit — 0004: el checkout limpia intentos previos sin terminar
-- Evita que se acumulen membresías/pagos 'pending' al hacer varios "Elegir plan".

create or replace function public.create_membership_checkout(
  p_plan_id  text,
  p_provider text default 'simulado'
)
returns uuid                       -- devuelve payments.id
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid        uuid := auth.uid();
  v_plan       public.plans;
  v_membership uuid;
  v_payment    uuid;
begin
  if v_uid is null then raise exception 'Debes iniciar sesión'; end if;

  select * into v_plan from public.plans where id = p_plan_id and is_active;
  if not found then raise exception 'Plan no válido'; end if;

  if p_provider not in ('simulado', 'payphone', 'paypal') then
    raise exception 'Proveedor no válido';
  end if;

  -- Cancela intentos anteriores sin pagar del mismo socio.
  update public.payments
     set status = 'failed'
   where profile_id = v_uid and concept = 'membership' and status = 'pending';

  update public.memberships
     set status = 'cancelled'
   where profile_id = v_uid and status = 'pending';

  insert into public.memberships (profile_id, plan_id, status)
  values (v_uid, v_plan.id, 'pending')
  returning id into v_membership;

  insert into public.payments (profile_id, concept, reference_id, amount_usd, provider, status)
  values (v_uid, 'membership', v_membership, v_plan.price_usd, p_provider, 'pending')
  returning id into v_payment;

  return v_payment;
end;
$$;


-- Perfiles para usuarios previos
insert into public.profiles (id, full_name)
select u.id, coalesce(u.raw_user_meta_data ->> 'full_name', u.raw_user_meta_data ->> 'name')
from auth.users u left join public.profiles p on p.id = u.id
where p.id is null;

-- Hacerte admin: update public.profiles set role = 'admin' where id = (select id from auth.users where email = 'espinozapaul410@gmail.com');
