# PowerFit — Arquitectura

> Elite Performance Club — Santa Rosa, El Oro, Ecuador
> Dirección: Cristóbal Colón y 15 de Octubre

## Objetivo

Plataforma con web funcional primero y app móvil (iOS + Android) después,
compartiendo el mismo backend. Colores de marca: **negro (#0A0A0A) y naranja (#F2681F)**.

## Stack

| Capa | Tecnología | Por qué |
|---|---|---|
| Web | Next.js 15 (App Router) + TypeScript + Tailwind CSS | SEO, rutas protegidas, se despliega en Netlify |
| Hosting web | Netlify (`@netlify/plugin-nextjs`) | Lo pediste; CI desde Git |
| Backend | Supabase (Postgres + Auth + Storage + Edge Functions + Realtime) | Auth con Google/Apple, roles con RLS, tiempo real para cupos |
| Auth | Supabase Auth: correo/contraseña, Google OAuth, Apple OAuth | Un solo sistema para web y móvil |
| Pagos | PayPhone (tarjetas crédito/débito + De Una) | Stripe no opera en Ecuador; PayPhone sí y trae De Una |
| Mapa 3D | Mapbox GL JS (web) / Mapbox nativo (móvil) con edificio 3D del local | Render tipo maqueta, funciona en web y RN |
| Móvil (fase 2) | Expo / React Native | Un código para iOS + Android, comparte `packages/shared` |

## Estructura del repositorio (monorepo con workspaces npm)

```
POWERFIT/
├── apps/
│   ├── web/            Next.js (fase 1)
│   └── mobile/         Expo / React Native (fase 2)
├── packages/
│   └── shared/         Tipos, cliente Supabase, reglas de negocio compartidas
├── supabase/
│   ├── migrations/     Esquema SQL versionado
│   ├── functions/      Edge Functions (pagos PayPhone, webhooks)
│   └── seed.sql        Datos de ejemplo (planes, clases)
└── docs/               Este directorio
```

## Roles y accesos

Tabla `profiles` (1:1 con `auth.users`) con columna `role`:

- **admin** — dueños/gerencia. Todo: usuarios, pagos, reportes, crear clases y planes.
- **employee** — instructores/recepción. Clases del día, pasar lista / check-in, ver miembros.
- **client** — socios. Su membresía, sus reservas, su historial de pagos, reservar clases.

Se aplica con **Row Level Security (RLS)** en Postgres + middleware de Next.js que
redirige según rol (`/admin`, `/staff`, `/app`).

## Modelo de datos (resumen)

- `profiles` — id, role, nombre, teléfono, foto, cédula (opcional)
- `plans` — planes de membresía (nombre, precio, duración en días, beneficios)
- `memberships` — socio ↔ plan, fecha inicio/fin, estado (activa/vencida/pausada)
- `payments` — monto, método, estado, referencia PayPhone, concepto (membresía o clase)
- `class_types` — ciclismo, baloterapia (nombre, descripción, color, duración)
- `class_sessions` — tipo, instructor, fecha/hora, cupo máximo, sala
- `bookings` — socio ↔ sesión, estado (reservada/asistió/no_asistió/cancelada)
- Validación de cupo: función Postgres con bloqueo de fila para evitar sobreventa.

## Flujo de pago (PayPhone)

1. Cliente elige plan o clase → web crea un `payment` en estado `pending`.
2. Edge Function `payphone-create` genera el link/cajita de pago de PayPhone.
3. Cliente paga (tarjeta o De Una).
4. PayPhone redirige de vuelta + Edge Function `payphone-confirm` valida la
   transacción contra la API de PayPhone y marca `payment.status = paid`.
5. Trigger activa la membresía o confirma la reserva.

## Flujo de reserva de clases

1. Cliente ve el calendario de sesiones de ciclismo / baloterapia con cupos en vivo.
2. Reserva → se valida membresía activa + cupo disponible (función Postgres atómica).
3. Confirmación inmediata en la app (reemplaza el WhatsApp actual).
4. Empleado ve la lista de la sesión y marca asistencia (check-in).
5. Admin crea/edita el horario semanal de sesiones.

## Fases

1. **Fundación** — monorepo, Next.js, tema negro/naranja, deploy Netlify, proyecto Supabase.
2. **Auth + roles** — correo/contraseña, Google, Apple, `profiles`, RLS, dashboards por rol.
3. **Landing pública** — info del gym (Instagram), servicios, horarios, mapa 3D.
4. **Membresías + PayPhone** — planes, checkout, confirmación, historial, panel admin.
5. **Reservas** — catálogo, calendario, cupos, validación, check-in de empleados.
6. **Paneles completos** — admin (reportes), empleado (asistencia), cliente (perfil).
7. **App móvil** — Expo reutilizando `packages/shared`, mapa 3D nativo.
8. **Publicación** — PWA, builds iOS/Android, cuentas developer, fichas de tienda.
