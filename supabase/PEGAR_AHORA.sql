-- PowerFit — PEGAR ESTO en Supabase -> SQL Editor -> Run (una sola vez)
-- Contiene 0008 (renovaciones automáticas con Whop). Es seguro volver a ejecutarlo.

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
