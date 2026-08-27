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
- ⚪ Habilitar proveedores Google/Apple en el panel de Supabase (usuario)
- ⚪ Menú móvil en la landing

## Fase 3 — Landing pública 🟡
- 🟢 Rediseño estilo Apple: tipografía display, materiales translúcidos
- 🟢 Objetos de gimnasio con parallax + rotación ligados al scroll (motion)
- 🟢 Secciones: hero, datos, clases, membresías (precios reales), ubicación, CTA
- 🟢 Scroll-reveal con stagger, prefers-reduced-motion respetado
- ⚪ Fotos reales desde Instagram (@powerfitstarosa)
- ⚪ Menú móvil (hamburguesa)
- ⚪ Instructores y horario semanal de clases
- ⚪ Mapa 3D del local (Mapbox GL, edificio extruido, pin naranja)

## Fase 4 — Membresías + PayPhone ⚪
- 🟢 Planes con precios reales en `packages/shared` (Estudiantes $18, Básica $29.99, Premium $35.99)
- ⚪ Migración: `plans`, `memberships`, `payments`
- ⚪ Catálogo de planes + checkout
- ⚪ Edge Functions: `payphone-create`, `payphone-confirm`
- ⚪ Activación automática de membresía al pagar
- ⚪ Redirección post-pago a `/app` con beneficios desbloqueados
- ⚪ Ticket virtual de socio (QR, nombre, plan, vigencia)
- ⚪ Historial de pagos (cliente) y panel de pagos (admin)
- ⚪ PayPal como método alternativo

## Fase 5 — Reservas de clases ⚪
- ⚪ Migración: `class_types`, `class_sessions`, `bookings` + función de cupo atómica
- ⚪ Calendario semanal de ciclismo y baloterapia con cupos en vivo (Realtime)
- ⚪ Reservar / cancelar (valida membresía activa + cupo)
- ⚪ Lista de asistentes y check-in (empleado)
- ⚪ Crear/editar horario de sesiones (admin)
- ⚪ Lista de espera (waitlist) opcional

## Fase 6 — Paneles completos ⚪
- ⚪ Admin: usuarios, roles, reportes de ingresos y asistencia
- ⚪ Empleado: agenda del día, asistencia, buscar socio
- ⚪ Cliente: perfil, mi membresía, mis reservas, mis pagos

## Fase 7 — App móvil ⚪
- ⚪ `apps/mobile` con Expo, reutilizando `packages/shared`
- ⚪ Auth (correo, Google, Apple nativo)
- ⚪ Reservas y membresía
- ⚪ Mapa 3D nativo
- ⚪ Notificaciones push (recordatorio de clase)

## Fase 8 — Publicación ⚪
- ⚪ PWA de la web
- ⚪ Build iOS (EAS) + ficha App Store
- ⚪ Build Android (EAS) + ficha Google Play
- ⚪ Políticas de privacidad y términos
