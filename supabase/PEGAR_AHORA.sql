-- PowerFit — PEGAR ESTO en Supabase -> SQL Editor -> Run (una sola vez)
-- Contiene 0007 (Whop como proveedor de pago). Es seguro volver a ejecutarlo.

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
