# PowerFit — Roadmap

Estado: 🟢 hecho · 🟡 en progreso · ⚪ pendiente

## Fase 1 — Fundación 🟡
- 🟢 Monorepo (workspaces), Next.js 16, Tailwind v4
- 🟢 Sistema de color negro/naranja
- 🟢 Landing placeholder
- 🟢 `packages/shared` con tipos de dominio
- 🟢 Migración `0001` — perfiles y roles + RLS
- 🟢 `netlify.toml`
- 🟢 Instalar skills de diseño (`emilkowalski/skills`)
- 🟢 Crear proyecto Supabase real y conectar env (`.env.local`)
- ⚪ Primer deploy a Netlify

## Fase 2 — Auth + roles 🟡
- 🟢 Cliente Supabase SSR (browser + server + proxy) con llaves nuevas (sb_publishable)
- 🟢 Login correo/contraseña (Server Actions, validación, mensajes)
- 🟢 Botones Google y Apple (`signInWithOAuth` + `/auth/callback`)
- 🟢 `proxy.ts` (Next 16): refresca sesión + guard optimista de rutas privadas
- 🟢 `profiles` + RLS + trigger (script `supabase/setup.sql`)
- 🟢 Dashboards por rol: `/app` (socio), `/staff` (empleado), `/admin` (admin)
- ⚪ Recuperación de contraseña ("olvidé mi contraseña")
- 🟡 Google/Apple: código listo; guía en docs/LOGIN_GOOGLE_APPLE.md; falta config externa
- ⚪ Menú móvil en la landing

## Fase 3 — Landing pública 🟡
- 🟢 Rediseño estilo Apple: tipografía display, materiales translúcidos
- 🟢 Rediseño "glass + luz" (ref. getlayers Relay) en naranja/negro: estela WebGL, ventana de cristal inclinada, intro con anillo, cursor, cuadrado-logo que se expande, medidor de planes arrastrable
- 🟢 Objetos de gimnasio con parallax + rotación ligados al scroll (motion)
- 🟢 Secciones: hero, datos, clases, membresías (precios reales), ubicación, CTA
- 🟢 Scroll-reveal con stagger, prefers-reduced-motion respetado
- ⚪ Fotos reales desde Instagram (@powerfitstarosa)
- ⚪ Menú móvil (hamburguesa)
- ⚪ Instructores y horario semanal de clases
- ⚪ Mapa 3D del local (Mapbox GL, edificio extruido, pin naranja)

## Fase 4 — Membresías + PayPhone 🟡 (flujo simulado probado ✅)
- 🟢 Migración 0002: `plans`, `memberships`, `payments` + `confirm_payment()`
- 🟢 Catálogo de planes (`/app/membresia`) + checkout (`/app/membresia/pago/[id]`)
- 🟢 Pago simulado (modo dev) que activa la membresía al instante
- 🟢 Activación automática: `confirm_payment` cierra planes viejos y fija vigencia
- 🟢 Redirección post-pago a `/app?bienvenido=1` con beneficios desbloqueados
- 🟢 Ticket virtual de socio con QR (`/app/ticket`)
- 🟢 Historial de pagos del socio (`/app/pagos`)
- ⚪ Edge Functions PayPhone: `payphone-create`, `payphone-confirm` (falta token/RUC)
- ⚪ PayPal real como método alternativo
- ⚪ Panel de pagos para admin

## Fase 5 — Reservas de clases 🟡 (reservar/cancelar probado ✅)
- 🟢 Migración 0002: `class_types`, `class_sessions`, `bookings` + `book_class()` atómica
- 🟢 Seed del horario lun–sáb (ciclismo 6/18/19h, baloterapia 7/17h) 5 semanas
- 🟢 `/app/clases`: calendario por día con cupos, reservar/cancelar, valida membresía
- 🟢 Vista `class_sessions_with_counts` para cupos en vivo
- ⚪ Actualización de cupos en tiempo real (Supabase Realtime)
- ⚪ Lista de asistentes y check-in (empleado) — `/staff`
- ⚪ Crear/editar horario de sesiones (admin) — `/admin/clases`
- ⚪ Página `/staff/verificar` para escanear el QR del ticket
- ⚪ Lista de espera (waitlist) opcional

## Fase 6 — Paneles completos 🟡
- 🟢 Migración 0005: puestos numerados, `session_seats`, `session_roster`, `staff_members`, `admin_activate_membership`, contador de cupos corregido
- 🟢 Cliente: semana de clases + mapa de puestos estilo cine (`/app/clases`), obligatorio tener membresía para reservar
- 🟢 Personal: agenda del día, clase con mapa y nombres, asistencia, socios, verificar ticket (QR)
- 🟢 Admin: resumen, clases y cupos (p. ej. 70), generar horario, socios y roles, activar plan en recepción, pagos
- 🟢 Pruebas de base de datos (`npm run db:test`, PGlite)
- ⚪ Probado de punta a punta contra Supabase (pendiente de aplicar 0005)

## Fase 7 — App móvil ⚪
- ⚪ `apps/mobile` con Expo, reutilizando `packages/shared`
- ⚪ Auth (correo, Google, Apple nativo)
- ⚪ Reservas y membresía
- ⚪ Mapa 3D nativo
- ⚪ Notificaciones push (recordatorio de clase)

## Fase 8 — Publicación ⚪
- ⚪ SMTP propio (Resend) + reactivar "Confirm email" en Supabase
- ⚪ PWA de la web
- ⚪ Build iOS (EAS) + ficha App Store
- ⚪ Build Android (EAS) + ficha Google Play
- ⚪ Políticas de privacidad y términos
