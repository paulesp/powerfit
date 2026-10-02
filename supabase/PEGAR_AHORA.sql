-- PowerFit — PEGAR ESTO en Supabase -> SQL Editor -> Run (una sola vez)
-- Contiene 0005 (puestos y panel de personal) + 0006 (puestos por tipo de clase).
-- Es seguro volver a ejecutarlo.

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
