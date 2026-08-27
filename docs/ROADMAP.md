# PowerFit — Roadmap

Estado: 🟢 hecho · 🟡 en progreso · ⚪ pendiente

## Fase 1 — Fundación 🟡
- 🟢 Monorepo (workspaces), Next.js 16, Tailwind v4
- 🟢 Sistema de color negro/naranja
- 🟢 Landing placeholder
- 🟢 `packages/shared` con tipos de dominio
- 🟢 Migración `0001` — perfiles y roles + RLS
- 🟢 `netlify.toml`
- ⚪ Instalar skills de diseño (`emilkowalski/skills`)
- ⚪ Crear proyecto Supabase real y conectar env
- ⚪ Primer deploy a Netlify

## Fase 2 — Auth + roles ⚪
- ⚪ Login correo/contraseña (registro, verificación, recuperación)
- ⚪ Login con Google
- ⚪ Login con Apple
- ⚪ Cliente Supabase SSR (browser + server + middleware)
- ⚪ Middleware de rutas por rol (`/admin`, `/staff`, `/app`)
- ⚪ Layouts y navegación de cada rol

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
