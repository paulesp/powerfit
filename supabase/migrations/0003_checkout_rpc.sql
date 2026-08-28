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
