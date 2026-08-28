# PowerFit — Subir la web a Netlify

Objetivo: tener la web en una URL pública (p. ej. `https://powerfit-santarosa.netlify.app`)
para probarla desde cualquier dispositivo. El build de producción ya está verificado.

Netlify despliega desde un repositorio Git. Necesitas una cuenta de **GitHub** y una de **Netlify** (ambas gratis).

---

## Paso 1 — Subir el código a GitHub

1. Crea una cuenta en https://github.com (si no tienes).
2. Crea un repositorio **privado** llamado `powerfit` — **sin** README, .gitignore ni licencia (déjalo vacío).
3. GitHub te muestra unos comandos. Usa los de **"…or push an existing repository"**. Desde la carpeta del proyecto:

```bash
cd /Users/paulllsp/Documents/TRABAJO/POWERFIT
git remote add origin https://github.com/TU-USUARIO/powerfit.git
git push -u origin main
```

> Si te pide usuario/contraseña, la "contraseña" es un **Personal Access Token**
> (GitHub → Settings → Developer settings → Personal access tokens → Fine-grained →
> permiso "Contents: Read and write" sobre el repo). Pégalo como contraseña.

`.env.local` NO se sube (está en `.gitignore`). Correcto.

---

## Paso 2 — Conectar Netlify

1. Crea cuenta en https://netlify.com (entra con GitHub, es lo más fácil).
2. **Add new site → Import an existing project → GitHub** → elige `powerfit`.
3. Netlify lee `netlify.toml` y rellena solo:
   - Base directory: `apps/web`
   - Build command: `npm run build`
   - Publish directory: `.next`
   - Deja todo eso como está.
4. **NO hagas deploy todavía** — primero las variables de entorno (paso 3).
   Si ya se lanzó, no pasa nada, lo relanzas después.

---

## Paso 3 — Variables de entorno en Netlify

**Site configuration → Environment variables → Add a variable** (una por una):

| Key | Value |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | `https://yougebuvmxavxbrkoplb.supabase.co` |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | `sb_publishable_o-zvVOPpqrkIvUIJX5CBrw_oq9b1gfV` |
| `NEXT_PUBLIC_SITE_URL` | *(la URL que te dé Netlify, p. ej. `https://powerfit-xxxx.netlify.app`)* |

Para `NEXT_PUBLIC_SITE_URL`: primero despliega, copia la URL final del sitio,
pégala aquí y vuelve a desplegar (**Deploys → Trigger deploy → Deploy site**).

---

## Paso 4 — Autorizar la URL en Supabase

Supabase → **Authentication → URL Configuration**:

- **Site URL**: la URL de Netlify
- **Redirect URLs** → *Add URL*: `https://TU-SITIO.netlify.app/**`

---

## Paso 5 — Probar

Abre la URL de Netlify. Regístrate (correo inventado sirve, la confirmación está apagada),
activa una membresía con el pago de prueba, revisa tu ticket y reserva una clase.

La cuenta de admin `socio.demo@powerfit.app` / `PowerFit2026!` sigue funcionando en producción
(misma base de datos).

---

## Cada cambio futuro

Cada vez que hagamos cambios y yo haga `git push`, **Netlify redespliega solo**
en 1–2 minutos. No hay que hacer nada más.

## Alternativa sin GitHub (más manual)

```bash
npm i -g netlify-cli
netlify login
cd /Users/paulllsp/Documents/TRABAJO/POWERFIT
netlify deploy --build --prod
```
Pero sin GitHub no hay redespliegue automático — habría que correr ese comando cada vez.
