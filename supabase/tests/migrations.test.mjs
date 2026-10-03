// Pruebas de las migraciones de Supabase sobre un Postgres real en memoria (PGlite).
// Simula auth.uid()/roles de Supabase y comprueba reglas de negocio y seguridad (RLS).
// Uso:  npm run db:test
import { PGlite } from "@electric-sql/pglite";
import fs from "node:fs";
const MIG = new URL("../migrations/", import.meta.url).pathname;
const db = new PGlite();
let pass = 0, fail = 0;
const ok = (name, cond, extra = "") => { (cond ? pass++ : fail++); console.log((cond ? "  ✓ " : "  ✗ ") + name + (cond ? "" : "  " + extra)); };

// --- entorno estilo Supabase ---
await db.exec(`
  create schema auth;
  create table auth.users (id uuid primary key default gen_random_uuid(), email varchar, raw_user_meta_data jsonb default '{}'::jsonb);
  create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true),'')::uuid $$;
  create function auth.role() returns text language sql stable as $$ select coalesce(nullif(current_setting('request.jwt.claim.role', true),''),'anon') $$;
  create role anon nologin; create role authenticated nologin; create role service_role nologin;
  grant usage on schema public, auth to anon, authenticated, service_role;
  alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
  alter default privileges in schema public grant all on sequences to anon, authenticated, service_role;
  alter default privileges in schema public grant execute on functions to anon, authenticated, service_role;
`);
for (const f of ["0001_profiles_and_roles", "0002_membresias_pagos_clases", "0003_checkout_rpc", "0004_checkout_cleanup", "0005_puestos_y_personal", "0006_cupo_por_tipo", "0007_whop", "0008_whop_renovaciones"]) {
  try { await db.exec(fs.readFileSync(MIG + f + ".sql", "utf8")); console.log("migración OK:", f); }
  catch (e) { console.log("MIGRACIÓN FALLÓ", f, e.message); process.exit(1); }
}

const U = {};
for (const [k, email] of Object.entries({ admin: "admin@t.io", staff: "staff@t.io", c1: "c1@t.io", c2: "c2@t.io", c3: "c3@t.io" })) {
  const r = await db.query("insert into auth.users (email, raw_user_meta_data) values ($1, $2::jsonb) returning id", [email, JSON.stringify({ full_name: "Nombre " + k })]);
  U[k] = r.rows[0].id;
}
await db.query("update public.profiles set role='admin' where id=$1", [U.admin]);
await db.query("update public.profiles set role='employee' where id=$1", [U.staff]);

async function as(who, fn) {
  const role = who === "anon" ? "anon" : who === "service" ? "service_role" : "authenticated";
  await db.exec(`reset role; select set_config('request.jwt.claim.sub','${who === "anon" || who === "service" ? "" : U[who]}',false); select set_config('request.jwt.claim.role','${role}',false); set role ${role};`);
  try { return await fn(); } finally { await db.exec("reset role"); }
}
const err = async (p) => { try { await p; return null; } catch (e) { return e.message; } };
const q = (sql, params) => db.query(sql, params).then((r) => r.rows);

const S = (await q("select id, capacity from public.class_sessions where class_type_id='ciclismo' and starts_at > now() + interval '2 days' order by starts_at limit 1"))[0];
const S2 = (await q("select id from public.class_sessions where class_type_id='baloterapia' and starts_at > now() + interval '2 days' order by starts_at limit 1"))[0];
console.log("\nSesión de prueba, capacidad", S.capacity);

console.log("\n[Reglas de membresía]");
ok("sin membresía no puede reservar", /membresía activa/.test(await as("c1", () => err(q("select * from public.book_class($1, 5)", [S.id]))) ?? ""));
for (const c of ["c1", "c2"]) {
  await as(c, async () => {
    const pid = (await q("select public.create_membership_checkout('basica','simulado') as id"))[0].id;
    await q("select public.confirm_payment($1,'tx','card')", [pid]);
  });
}
ok("con plan pagado queda activo", (await q("select public.has_active_membership($1) as a", [U.c1]))[0].a === true);

console.log("\n[Puestos]");
ok("reserva el puesto 5", (await as("c1", () => q("select seat_number from public.book_class($1,5)", [S.id])))[0].seat_number === 5);
ok("no duplica la misma clase", /Ya tienes/.test(await as("c1", () => err(q("select * from public.book_class($1,6)", [S.id]))) ?? ""));
ok("puesto ocupado se rechaza", /ya fue reservado/.test(await as("c2", () => err(q("select * from public.book_class($1,5)", [S.id]))) ?? ""));
ok("puesto inexistente se rechaza", /no existe/.test(await as("c2", () => err(q("select * from public.book_class($1,999)", [S.id]))) ?? ""));
ok("sin puesto asigna el primero libre (1)", (await as("c2", () => q("select seat_number from public.book_class($1)", [S.id])))[0].seat_number === 1);

console.log("\n[Mapa y contadores para un cliente cualquiera]");
const seats = await as("c3", () => q("select * from public.session_seats($1)", [S.id]));
ok("mapa trae todos los puestos", seats.length === S.capacity, seats.length);
ok("marca 2 ocupados", seats.filter((s) => s.taken).length === 2);
ok("no marca ninguno como mío para c3", seats.every((s) => !s.mine));
ok("c1 ve su puesto como suyo", (await as("c1", () => q("select * from public.session_seats($1) where mine", [S.id]))).map((s) => s.seat_number).join() === "5");
const cnt = await as("c3", () => q("select booked_count, spots_left from public.class_sessions_with_counts where id=$1", [S.id]));
ok("la vista cuenta TODAS las reservas (2) aunque c3 no tenga ninguna", cnt[0].booked_count == 2 && cnt[0].spots_left == S.capacity - 2, JSON.stringify(cnt));
ok("anon no puede pedir el mapa", /permission denied/.test(await as("anon", () => err(q("select * from public.session_seats($1)", [S.id]))) ?? ""));
ok("anon no lee la vista", /permission denied/.test(await as("anon", () => err(q("select * from public.class_sessions_with_counts"))) ?? ""));

console.log("\n[Personal]");
const roster = await as("staff", () => q("select * from public.session_roster($1)", [S.id]));
ok("el empleado ve 2 reservas con nombre", roster.length === 2 && roster[0].full_name?.startsWith("Nombre") && roster[0].email, JSON.stringify(roster));
ok("trae el plan y el estado inscrito", roster[0].plan_name === "Básica" && roster[0].membership_state === "active");
ok("un socio NO puede ver la lista", /Solo el personal/.test(await as("c1", () => err(q("select * from public.session_roster($1)", [S.id]))) ?? ""));
ok("anon NO puede ver la lista", /permission denied|Solo el personal/.test(await as("anon", () => err(q("select * from public.session_roster($1)", [S.id]))) ?? ""));
ok("empleado lista socios", (await as("staff", () => q("select * from public.staff_members(null)"))).length === 5);
ok("socio NO lista socios", /Solo el personal/.test(await as("c1", () => err(q("select * from public.staff_members(null)"))) ?? ""));
const bk = (await q("select id from public.bookings where profile_id=$1 and session_id=$2", [U.c1, S.id]))[0];
ok("empleado marca asistencia", (await as("staff", () => q("update public.bookings set status='attended' where id=$1 returning status", [bk.id])))[0]?.status === "attended");
ok("el puesto sigue ocupado tras asistir", (await as("c3", () => q("select taken from public.session_seats($1) where seat_number=5", [S.id])))[0].taken === true);
ok("socio NO puede editar su reserva directo", (await as("c2", () => q("update public.bookings set status='attended' where profile_id=$1 returning id", [U.c2]))).length === 0);

console.log("\n[Administración]");
ok("empleado NO crea/edita sesiones", (await as("staff", () => q("update public.class_sessions set capacity=70 where id=$1 returning id", [S.id]))).length === 0);
ok("admin sube el cupo a 70", (await as("admin", () => q("update public.class_sessions set capacity=70 where id=$1 returning capacity", [S.id])))[0]?.capacity === 70);
ok("el mapa pasa a 70 puestos", (await as("c3", () => q("select count(*)::int n from public.session_seats($1)", [S.id])))[0].n === 70);
ok("no se puede bajar bajo un puesto reservado", /No puedes bajar el cupo/.test(await as("admin", () => err(q("update public.class_sessions set capacity=3 where id=$1", [S.id]))) ?? ""));
ok("admin activa plan en recepción", (await as("admin", () => q("select status from public.admin_activate_membership($1,'premium','cash')", [U.c3])))[0].status === "active");
ok("empleado NO activa planes", /Solo el administrador/.test(await as("staff", () => err(q("select * from public.admin_activate_membership($1,'premium','cash')", [U.c3]))) ?? ""));
ok("anon NO activa planes", /permission denied|Solo el administrador/.test(await as("anon", () => err(q("select * from public.admin_activate_membership($1,'premium','cash')", [U.c3]))) ?? ""));
ok("pago en efectivo quedó registrado", (await q("select count(*)::int n from public.payments where profile_id=$1 and method='cash' and status='paid'", [U.c3]))[0].n === 1);

console.log("\n[Seguridad de pagos]");
const pend = await as("c2", () => q("select public.create_membership_checkout('premium','simulado') as id"));
ok("anon NO confirma pagos", /permission denied|No puedes confirmar/.test(await as("anon", () => err(q("select * from public.confirm_payment($1,'x','card')", [pend[0].id]))) ?? ""));
ok("otro socio NO confirma mi pago", /No puedes confirmar/.test(await as("c3", () => err(q("select * from public.confirm_payment($1,'x','card')", [pend[0].id]))) ?? ""));
ok("service_role sí puede (webhooks)", (await as("service", () => q("select status from public.confirm_payment($1,'x','card')", [pend[0].id])))[0].status === "active");

console.log("\n[Cancelaciones y vencimiento]");
const c2b = (await q("select id from public.bookings where profile_id=$1 and session_id=$2", [U.c2, S.id]))[0].id;
await as("c2", () => q("select public.cancel_booking($1)", [c2b]));
ok("cancelar libera el puesto 1", (await as("c3", () => q("select taken from public.session_seats($1) where seat_number=1", [S.id])))[0].taken === false);
ok("puede volver a reservar ese puesto", (await as("c2", () => q("select seat_number from public.book_class($1,1)", [S.id])))[0].seat_number === 1);
await db.query("update public.memberships set ends_at = now() + interval '1 day' where profile_id=$1 and status='active'", [U.c1]);
ok("no reserva una clase posterior al vencimiento", /vence antes de esa clase/.test(await as("c1", () => err(q("select * from public.book_class($1,9)", [S2.id]))) ?? ""));
await as("admin", () => q("update public.class_sessions set status='cancelled' where id=$1", [S.id]));
ok("cancelar la sesión cancela sus reservas", (await q("select count(*)::int n from public.bookings where session_id=$1 and status='booked'", [S.id]))[0].n === 0);

console.log("\n[Cupo por tipo de clase]");
ok("hay un cupo predeterminado por tipo", (await q("select id, default_capacity from public.class_types order by id")).map((r) => r.id + "=" + r.default_capacity).join() === "baloterapia=12,ciclismo=16");
ok("admin cambia el cupo de ciclismo a 70", (await as("admin", () => q("update public.class_types set default_capacity=70 where id='ciclismo' returning default_capacity")))[0]?.default_capacity === 70);
ok("socio NO puede cambiarlo", (await as("c1", () => q("update public.class_types set default_capacity=5 where id='ciclismo' returning id"))).length === 0);
ok("empleado NO puede cambiarlo", (await as("staff", () => q("update public.class_types set default_capacity=5 where id='ciclismo' returning id"))).length === 0);
ok("no admite 0 ni más de 500", /check/.test(await as("admin", () => err(q("update public.class_types set default_capacity=0 where id='ciclismo'"))) ?? "") && /check/.test(await as("admin", () => err(q("update public.class_types set default_capacity=501 where id='ciclismo'"))) ?? ""));

console.log("\n[Whop]");
const wp = await as("c3", () => q("select public.create_membership_checkout('basica','whop') as id"));
ok("checkout acepta el proveedor whop", (await q("select provider, status from public.payments where id=$1", [wp[0].id]))[0].provider === "whop");
ok("proveedor desconocido sigue rechazado", /Proveedor no válido/.test(await as("c3", () => err(q("select public.create_membership_checkout('basica','cripto')"))) ?? ""));
ok("webhook (service_role) activa y es idempotente", (await as("service", () => q("select status from public.confirm_payment($1,'pay_x','card')", [wp[0].id])))[0].status === "active"
  && (await as("service", () => q("select status from public.confirm_payment($1,'pay_x','card')", [wp[0].id])))[0].status === "active");
ok("el pago quedó con el id de Whop", (await q("select provider_tx_id from public.payments where id=$1", [wp[0].id]))[0].provider_tx_id === "pay_x");

console.log("\n[Whop: renovaciones]");
const rp = U.c1;
await db.query("update public.memberships set status='expired' where profile_id=$1", [rp]);
const r1 = await as("service", () => q("select * from public.whop_activate(null,'c1@t.io','mem_1','basica','pay_a')"));
ok("primer cobro por correo activa 30 días", r1[0].status === "active" && r1[0].whop_membership_id === "mem_1");
const e1 = new Date(r1[0].ends_at).getTime();
const r2 = await as("service", () => q("select * from public.whop_activate(null,null,'mem_1','basica','pay_b')"));
ok("renovación (por id de Whop) extiende desde el vencimiento", Math.abs(new Date(r2[0].ends_at).getTime() - (e1 + 30 * 864e5)) < 5000 && r2[0].id === r1[0].id);
const r3 = await as("service", () => q("select * from public.whop_activate(null,null,'mem_1','basica','pay_b')"));
ok("el mismo cobro llegando dos veces no extiende de más", new Date(r3[0].ends_at).getTime() === new Date(r2[0].ends_at).getTime());
ok("quedaron 2 pagos de Whop, sin duplicados", (await q("select count(*)::int n from public.payments where profile_id=$1 and provider='whop' and provider_tx_id in ('pay_a','pay_b')", [rp]))[0].n === 2);
await db.query("update public.memberships set ends_at = now() - interval '5 days' where id=$1", [r1[0].id]);
const r4 = await as("service", () => q("select * from public.whop_activate(null,null,'mem_1','basica','pay_c')"));
ok("si ya había vencido, cuenta desde hoy", Math.abs(new Date(r4[0].ends_at).getTime() - (Date.now() + 30 * 864e5)) < 60000);
ok("un socio NO puede llamarla", /permission denied|Solo el servidor/.test(await as("c2", () => err(q("select * from public.whop_activate(null,'c2@t.io',null,'premium','pay_z')"))) ?? ""));
ok("anon NO puede llamarla", /permission denied|Solo el servidor/.test(await as("anon", () => err(q("select * from public.whop_activate(null,'c2@t.io',null,'premium','pay_z')"))) ?? ""));
ok("sin socio identificable falla", /No se encontró al socio/.test(await as("service", () => err(q("select * from public.whop_activate(null,'nadie@x.io',null,'basica','pay_q')"))) ?? ""));

console.log(`\n${pass} pasaron, ${fail} fallaron`);
process.exit(fail ? 1 : 0);
