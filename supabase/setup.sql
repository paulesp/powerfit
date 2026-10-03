-- ============================================================
-- PowerFit — script COMPLETO para pegar en Supabase -> SQL Editor
-- Migraciones 0001 a 0008.
-- Si YA corriste una version anterior, pega y ejecuta supabase/reset.sql primero.
-- (Si ya tienes 0001-0007 aplicadas, basta con pegar 0008)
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


-- PowerFit — 0005: puestos numerados (estilo cine), panel de personal y gestión de clases
--
--  * Cada reserva ocupa un puesto (seat_number) único por clase.
--  * session_seats(): mapa de puestos libres/ocupados visible para todo usuario con sesión.
--  * session_roster(): quién reservó cada puesto (solo personal).
--  * staff_members(): socios con su plan y estado (solo personal).
--  * admin_activate_membership(): activar un plan en recepción (efectivo/transferencia).
--  * Corrige el contador de cupos (antes cada socio solo veía sus propias reservas).
--  * Solo el admin crea/edita/cancela sesiones; el personal marca asistencia.

-- ============================================================
-- PUESTOS
-- ============================================================
alter table public.bookings add column if not exists seat_number integer;

-- Reservas que ya existían: se les asigna puesto por orden de llegada.
with ranked as (
  select id, row_number() over (partition by session_id order by created_at, id) as rn
  from public.bookings
  where status = 'booked' and seat_number is null
)
update public.bookings b set seat_number = r.rn from ranked r where b.id = r.id;

-- Un puesto solo puede estar ocupado una vez por clase (las canceladas liberan el puesto).
drop index if exists public.bookings_session_seat_unique;
create unique index bookings_session_seat_unique
  on public.bookings (session_id, seat_number)
  where status <> 'cancelled' and seat_number is not null;

alter table public.class_sessions
  drop constraint if exists class_sessions_capacity_range;
alter table public.class_sessions
  add constraint class_sessions_capacity_range check (capacity between 1 and 500);

-- ============================================================
-- RESERVAR (con puesto) — reemplaza a book_class(uuid)
-- ============================================================
drop function if exists public.book_class(uuid);

create or replace function public.book_class(p_session_id uuid, p_seat integer default null)
returns public.bookings
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid     uuid := auth.uid();
  v_session public.class_sessions;
  v_ends    timestamptz;
  v_count   integer;
  v_seat    integer;
  v_booking public.bookings;
begin
  if v_uid is null then raise exception 'Debes iniciar sesión'; end if;

  -- Membresía activa y vigente (se toma la que vence más tarde).
  select m.ends_at into v_ends
    from public.memberships m
   where m.profile_id = v_uid
     and m.status = 'active'
     and (m.ends_at is null or m.ends_at > now())
   order by m.ends_at desc nulls first
   limit 1;
  if not found then
    raise exception 'Necesitas una membresía activa para reservar clases';
  end if;

  select * into v_session from public.class_sessions where id = p_session_id for update;
  if not found then raise exception 'La sesión no existe'; end if;
  if v_session.status <> 'scheduled' then raise exception 'La sesión no está disponible'; end if;
  if v_session.starts_at <= now() then raise exception 'Esa clase ya empezó'; end if;
  if v_ends is not null and v_session.starts_at > v_ends then
    raise exception 'Tu membresía vence antes de esa clase. Renuévala para reservar';
  end if;

  if exists (
    select 1 from public.bookings
     where session_id = p_session_id and profile_id = v_uid and status <> 'cancelled'
  ) then
    raise exception 'Ya tienes esta clase reservada';
  end if;

  select count(*) into v_count from public.bookings
   where session_id = p_session_id and status <> 'cancelled';
  if v_count >= v_session.capacity then
    raise exception 'No quedan puestos para esa clase';
  end if;

  if p_seat is null then
    select s.n into v_seat
      from generate_series(1, v_session.capacity) as s(n)
     where not exists (
       select 1 from public.bookings b
        where b.session_id = p_session_id and b.status <> 'cancelled' and b.seat_number = s.n
     )
     order by s.n limit 1;
    if v_seat is null then raise exception 'No quedan puestos para esa clase'; end if;
  else
    if p_seat < 1 or p_seat > v_session.capacity then
      raise exception 'Ese puesto no existe';
    end if;
    if exists (
      select 1 from public.bookings b
       where b.session_id = p_session_id and b.status <> 'cancelled' and b.seat_number = p_seat
    ) then
      raise exception 'Ese puesto ya fue reservado, elige otro';
    end if;
    v_seat := p_seat;
  end if;

  insert into public.bookings (session_id, profile_id, status, seat_number)
  values (p_session_id, v_uid, 'booked', v_seat)
  on conflict (session_id, profile_id)
  do update set status = 'booked', seat_number = excluded.seat_number, created_at = now()
  returning * into v_booking;

  return v_booking;
end;
$$;

-- Los usuarios ya no pueden editar sus reservas directo (solo vía cancel_booking).
drop policy if exists "bookings: cancelar la propia" on public.bookings;

-- ============================================================
-- MAPA DE PUESTOS (libres / ocupados) — sin revelar nombres
-- ============================================================
create or replace function public.session_seats(p_session_id uuid)
returns table (seat_number integer, taken boolean, mine boolean)
language sql stable security definer set search_path = ''
as $$
  select s.n,
         (b.id is not null),
         coalesce(b.profile_id = auth.uid(), false)
    from public.class_sessions cs
    cross join lateral generate_series(1, cs.capacity) as s(n)
    left join public.bookings b
           on b.session_id = cs.id
          and b.seat_number = s.n
          and b.status <> 'cancelled'
   where cs.id = p_session_id
     and auth.uid() is not null
   order by s.n;
$$;

-- ============================================================
-- CONTADOR DE CUPOS (corregido: cuenta TODAS las reservas)
-- ============================================================
drop view if exists public.class_sessions_with_counts;
create view public.class_sessions_with_counts
with (security_invoker = false) as
  select s.*,
         t.name  as class_name,
         t.color as class_color,
         coalesce(b.booked, 0) as booked_count,
         greatest(s.capacity - coalesce(b.booked, 0), 0) as spots_left
    from public.class_sessions s
    join public.class_types t on t.id = s.class_type_id
    left join (
      select session_id, count(*) as booked
        from public.bookings
       where status <> 'cancelled'
       group by session_id
    ) b on b.session_id = s.id;

-- La vista salta RLS a propósito (cuenta todo); solo usuarios con sesión.
revoke all on public.class_sessions_with_counts from anon, public;
grant select on public.class_sessions_with_counts to authenticated, service_role;

-- ============================================================
-- PERSONAL: lista de reservas por clase
-- ============================================================
create or replace function public.session_roster(p_session_id uuid)
returns table (
  booking_id uuid,
  seat_number integer,
  status public.booking_status,
  profile_id uuid,
  full_name text,
  email text,
  phone text,
  plan_name text,
  membership_state text,        -- 'active' | 'expired' | 'none'
  membership_ends_at timestamptz,
  booked_at timestamptz
)
language plpgsql stable security definer set search_path = ''
as $$
begin
  if not coalesce(public.is_staff(), false) then
    raise exception 'Solo el personal puede ver las reservas';
  end if;

  return query
  select b.id, b.seat_number, b.status, p.id, p.full_name, u.email::text, p.phone,
         pl.name,
         case when m.id is null then 'none'
              when m.status = 'active' and (m.ends_at is null or m.ends_at > now()) then 'active'
              else 'expired' end,
         m.ends_at,
         b.created_at
    from public.bookings b
    join public.profiles p on p.id = b.profile_id
    left join auth.users u on u.id = b.profile_id
    left join lateral (
      select mm.* from public.memberships mm
       where mm.profile_id = b.profile_id and mm.status in ('active', 'expired')
       order by (mm.status = 'active') desc, mm.ends_at desc nulls last
       limit 1
    ) m on true
    left join public.plans pl on pl.id = m.plan_id
   where b.session_id = p_session_id and b.status <> 'cancelled'
   order by b.seat_number nulls last, p.full_name;
end;
$$;

-- ============================================================
-- PERSONAL: socios con su plan
-- ============================================================
create or replace function public.staff_members(p_search text default null)
returns table (
  id uuid,
  full_name text,
  email text,
  phone text,
  role public.user_role,
  created_at timestamptz,
  plan_id text,
  plan_name text,
  membership_state text,        -- 'active' | 'expired' | 'none'
  membership_ends_at timestamptz
)
language plpgsql stable security definer set search_path = ''
as $$
begin
  if not coalesce(public.is_staff(), false) then
    raise exception 'Solo el personal puede ver los socios';
  end if;

  return query
  select p.id, p.full_name, u.email::text, p.phone, p.role, p.created_at,
         pl.id, pl.name,
         case when m.id is null then 'none'
              when m.status = 'active' and (m.ends_at is null or m.ends_at > now()) then 'active'
              else 'expired' end,
         m.ends_at
    from public.profiles p
    left join auth.users u on u.id = p.id
    left join lateral (
      select mm.* from public.memberships mm
       where mm.profile_id = p.id and mm.status in ('active', 'expired')
       order by (mm.status = 'active') desc, mm.ends_at desc nulls last
       limit 1
    ) m on true
    left join public.plans pl on pl.id = m.plan_id
   where p_search is null
      or p_search = ''
      or p.full_name ilike '%' || p_search || '%'
      or u.email ilike '%' || p_search || '%'
   order by p.created_at desc
   limit 300;
end;
$$;

-- ============================================================
-- ADMIN: activar un plan en recepción (efectivo / transferencia)
-- ============================================================
create or replace function public.admin_activate_membership(
  p_profile uuid,
  p_plan    text,
  p_method  text default 'cash'
)
returns public.memberships
language plpgsql security definer set search_path = ''
as $$
declare
  v_plan       public.plans;
  v_membership public.memberships;
  v_payment    uuid;
begin
  if not coalesce(public.is_admin(), false) then
    raise exception 'Solo el administrador puede activar planes';
  end if;
  if p_method not in ('cash', 'transfer') then
    raise exception 'Método no válido';
  end if;

  select * into v_plan from public.plans where id = p_plan and is_active;
  if not found then raise exception 'Plan no válido'; end if;
  if not exists (select 1 from public.profiles where id = p_profile) then
    raise exception 'Socio no encontrado';
  end if;

  update public.payments set status = 'failed'
   where profile_id = p_profile and concept = 'membership' and status = 'pending';
  update public.memberships set status = 'cancelled'
   where profile_id = p_profile and status = 'pending';

  insert into public.memberships (profile_id, plan_id, status)
  values (p_profile, v_plan.id, 'pending')
  returning * into v_membership;

  insert into public.payments (profile_id, concept, reference_id, amount_usd, provider, status)
  values (p_profile, 'membership', v_membership.id, v_plan.price_usd, 'manual', 'pending')
  returning id into v_payment;

  return public.confirm_payment(v_payment, 'RECEPCION-' || to_char(now(), 'YYYYMMDDHH24MISS'), p_method);
end;
$$;

-- ============================================================
-- SESIONES: validaciones al editar (solo el admin las edita por RLS)
-- ============================================================
drop policy if exists "class_sessions: admin/staff gestiona" on public.class_sessions;
drop policy if exists "class_sessions: admin gestiona" on public.class_sessions;
create policy "class_sessions: admin gestiona"
  on public.class_sessions for all
  using (public.is_admin()) with check (public.is_admin());

create or replace function public.class_sessions_guard()
returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  v_max integer;
  v_cnt integer;
begin
  if new.capacity is distinct from old.capacity then
    select coalesce(max(seat_number), 0), count(*)
      into v_max, v_cnt
      from public.bookings
     where session_id = new.id and status <> 'cancelled';
    if new.capacity < v_max or new.capacity < v_cnt then
      raise exception 'No puedes bajar el cupo a %: ya hay reservas hasta el puesto % (% en total)',
        new.capacity, v_max, v_cnt;
    end if;
  end if;

  -- Al cancelar la sesión se cancelan sus reservas.
  if new.status = 'cancelled' and old.status is distinct from 'cancelled' then
    update public.bookings set status = 'cancelled'
     where session_id = new.id and status = 'booked';
  end if;

  return new;
end;
$$;

drop trigger if exists class_sessions_guard on public.class_sessions;
create trigger class_sessions_guard
  before update on public.class_sessions
  for each row execute function public.class_sessions_guard();


-- ============================================================
-- SEGURIDAD: confirm_payment solo para el dueño, el personal o service_role
-- (antes, una llamada sin sesión se saltaba la comprobación)
-- ============================================================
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

  if coalesce(auth.role(), '') <> 'service_role' then
    if auth.uid() is null
       or (v_payment.profile_id <> auth.uid() and not coalesce(public.is_staff(), false)) then
      raise exception 'No puedes confirmar este pago';
    end if;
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

-- Las funciones solo se pueden llamar con sesión (o con service_role).
revoke execute on function public.book_class(uuid, integer) from public, anon;
revoke execute on function public.cancel_booking(uuid) from public, anon;
revoke execute on function public.confirm_payment(uuid, text, text) from public, anon;
revoke execute on function public.create_membership_checkout(text, text) from public, anon;
revoke execute on function public.session_seats(uuid) from public, anon;
revoke execute on function public.session_roster(uuid) from public, anon;
revoke execute on function public.staff_members(text) from public, anon;
revoke execute on function public.admin_activate_membership(uuid, text, text) from public, anon;
grant execute on function public.book_class(uuid, integer) to authenticated, service_role;
grant execute on function public.cancel_booking(uuid) to authenticated, service_role;
grant execute on function public.confirm_payment(uuid, text, text) to authenticated, service_role;
grant execute on function public.create_membership_checkout(text, text) to authenticated, service_role;
grant execute on function public.session_seats(uuid) to authenticated, service_role;
grant execute on function public.session_roster(uuid) to authenticated, service_role;
grant execute on function public.staff_members(text) to authenticated, service_role;
grant execute on function public.admin_activate_membership(uuid, text, text) to authenticated, service_role;


-- PowerFit — 0006: cupo predeterminado por tipo de clase
-- El administrador define cuántos puestos tiene cada disciplina (p. ej. ciclismo = 70)
-- desde la app; las clases nuevas usan ese valor y puede aplicarse a las futuras.

alter table public.class_types
  add column if not exists default_capacity integer not null default 16;

alter table public.class_types drop constraint if exists class_types_default_capacity_range;
alter table public.class_types
  add constraint class_types_default_capacity_range check (default_capacity between 1 and 500);

-- Valores iniciales = los que ya usaba el horario base (se pueden cambiar en la app).
update public.class_types set default_capacity = 16 where id = 'ciclismo';
update public.class_types set default_capacity = 12 where id = 'baloterapia';


-- PowerFit — 0007: Whop como proveedor de pago
-- create_membership_checkout acepta 'whop'. El pago lo confirma el webhook de Whop
-- (confirm_payment con service_role), nunca el navegador.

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

  if p_provider not in ('simulado', 'payphone', 'paypal', 'whop') then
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


-- PowerFit — 0008: renovaciones automáticas con Whop
-- Whop cobra cada mes; cada cobro llega por webhook y extiende la membresía.
-- whop_activate() es idempotente (mismo id de pago de Whop = una sola vez) y solo
-- puede llamarla el servidor (service_role).

alter table public.memberships add column if not exists whop_membership_id text;
create index if not exists memberships_whop_idx
  on public.memberships (whop_membership_id) where whop_membership_id is not null;

create or replace function public.whop_activate(
  p_profile         uuid default null,
  p_email           text default null,
  p_whop_membership text default null,
  p_plan            text default null,
  p_tx              text default null,
  p_method          text default 'card'
)
returns public.memberships
language plpgsql security definer set search_path = ''
as $$
declare
  v_profile uuid := p_profile;
  v_planid  text := p_plan;
  v_plan    public.plans;
  v_pay     public.payments;
  v_m       public.memberships;
begin
  if coalesce(auth.role(), '') <> 'service_role' then
    raise exception 'Solo el servidor puede registrar cobros de Whop';
  end if;
  if p_tx is null then raise exception 'Falta el id del pago'; end if;

  -- Idempotente: el mismo cobro de Whop nunca se aplica dos veces.
  select * into v_pay from public.payments where provider = 'whop' and provider_tx_id = p_tx limit 1;
  if found then
    select * into v_m from public.memberships where id = v_pay.reference_id;
    return v_m;
  end if;

  -- ¿De quién es? 1) la suscripción de Whop ya conocida, 2) el perfil, 3) el correo.
  if p_whop_membership is not null then
    select * into v_m from public.memberships
     where whop_membership_id = p_whop_membership
     order by created_at desc limit 1;
    if found then
      v_profile := v_m.profile_id;
      v_planid := coalesce(v_planid, v_m.plan_id);
    end if;
  end if;
  if v_profile is null and p_email is not null then
    select id into v_profile from auth.users where lower(email) = lower(p_email) limit 1;
  end if;
  if v_profile is null then raise exception 'No se encontró al socio de este cobro'; end if;

  select * into v_plan from public.plans where id = v_planid;
  if not found then raise exception 'Plan no válido'; end if;

  -- Misma suscripción activa: se extiende desde su vencimiento (o desde hoy si ya venció).
  select * into v_m from public.memberships
   where profile_id = v_profile and status = 'active' and plan_id = v_plan.id
   for update;
  if found then
    update public.memberships
       set ends_at = greatest(coalesce(ends_at, now()), now()) + (v_plan.duration_days || ' days')::interval,
           whop_membership_id = coalesce(p_whop_membership, whop_membership_id)
     where id = v_m.id
    returning * into v_m;
  else
    update public.memberships set status = 'expired'
     where profile_id = v_profile and status = 'active';
    insert into public.memberships (profile_id, plan_id, status, starts_at, ends_at, whop_membership_id)
    values (v_profile, v_plan.id, 'active', now(), now() + (v_plan.duration_days || ' days')::interval, p_whop_membership)
    returning * into v_m;
  end if;

  insert into public.payments (profile_id, concept, reference_id, amount_usd, method, provider, provider_tx_id, status, paid_at)
  values (v_profile, 'membership', v_m.id, v_plan.price_usd, p_method, 'whop', p_tx, 'paid', now());

  return v_m;
end;
$$;

revoke execute on function public.whop_activate(uuid, text, text, text, text, text) from public, anon, authenticated;
grant execute on function public.whop_activate(uuid, text, text, text, text, text) to service_role;
