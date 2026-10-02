-- ============================================================
-- PowerFit — reset. Borra TODO el esquema de la app para volver a correr setup.sql.
-- Ejecuta esto solo si necesitas empezar de cero. NO borra los usuarios de auth.
-- ============================================================

drop view   if exists public.class_sessions_with_counts cascade;

drop function if exists public.book_class(uuid) cascade;
drop function if exists public.book_class(uuid, integer) cascade;
drop function if exists public.session_seats(uuid) cascade;
drop function if exists public.session_roster(uuid) cascade;
drop function if exists public.staff_members(text) cascade;
drop function if exists public.admin_activate_membership(uuid, text, text) cascade;
drop function if exists public.class_sessions_guard() cascade;
drop function if exists public.create_membership_checkout(text, text) cascade;
drop function if exists public.confirm_payment(uuid, text, text) cascade;
drop function if exists public.cancel_booking(uuid) cascade;
drop function if exists public.confirm_payment(uuid, text) cascade;
drop function if exists public.has_active_membership(uuid) cascade;
drop function if exists public.handle_new_user() cascade;
drop function if exists public.auth_role() cascade;
drop function if exists public.current_role() cascade;   -- por si quedó de una versión vieja
drop function if exists public.is_staff() cascade;
drop function if exists public.is_admin() cascade;
drop function if exists public.touch_updated_at() cascade;

drop table if exists public.bookings        cascade;
drop table if exists public.class_sessions  cascade;
drop table if exists public.class_types     cascade;
drop table if exists public.payments        cascade;
drop table if exists public.memberships     cascade;
drop table if exists public.plans           cascade;
drop table if exists public.profiles        cascade;

drop type if exists public.booking_status    cascade;
drop type if exists public.session_status    cascade;
drop type if exists public.payment_concept   cascade;
drop type if exists public.payment_status    cascade;
drop type if exists public.membership_status cascade;
drop type if exists public.user_role         cascade;
