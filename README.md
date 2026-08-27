# PowerFit

Plataforma del gimnasio **PowerFit — Elite Performance Club** (Santa Rosa, El Oro, Ecuador).

- **Fase 1:** web funcional (Next.js + Supabase, hosting en Netlify).
- **Fase 2:** app móvil iOS + Android (Expo / React Native) sobre el mismo backend.

Colores de marca: negro `#0A0A0A` + naranja `#F2681F`.

## Estructura

```
apps/web         Next.js 16 (App Router, TypeScript, Tailwind v4)
packages/shared  Tipos y lógica compartida web/móvil
supabase         Migraciones SQL y Edge Functions
docs             Arquitectura, configuración de cuentas, roadmap
```

## Requisitos

- Node.js >= 20
- npm >= 10

## Puesta en marcha (desarrollo)

```bash
npm install
cp apps/web/.env.example apps/web/.env.local   # y rellenar valores
npm run dev
```

Abre http://localhost:3000

## Base de datos local (opcional, requiere Docker)

```bash
npx supabase init      # solo la primera vez
npx supabase start
npx supabase db reset  # aplica migraciones + seed
```

## Documentación

- [`docs/ARQUITECTURA.md`](docs/ARQUITECTURA.md) — stack, modelo de datos, flujos.
- [`docs/CONFIGURACION.md`](docs/CONFIGURACION.md) — cuentas y llaves a conseguir.
- [`docs/ROADMAP.md`](docs/ROADMAP.md) — fases y estado.
