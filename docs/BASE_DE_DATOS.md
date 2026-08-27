# PowerFit — Poner en marcha la base de datos y el login

## 1. Crear la tabla de perfiles y roles (1 minuto)

1. Entra a tu proyecto en https://supabase.com
2. Menú lateral → **SQL Editor** → **New query**
3. Abre el archivo [`supabase/setup.sql`](../supabase/setup.sql), copia **todo** su
   contenido y pégalo en el editor
4. Pulsa **Run** (abajo a la derecha)

Debe decir "Success. No rows returned". Con esto:
- se crea la tabla `profiles` con la columna `role` (admin / employee / client)
- cada usuario nuevo obtiene su perfil automáticamente
- quedan activadas las reglas de seguridad (RLS)

## 2. Hacerte administrador

En el mismo SQL Editor, corre esto (cambia el correo por el tuyo):

```sql
update public.profiles set role = 'admin'
where id = (select id from auth.users where email = 'espinozapaul410@gmail.com');
```

Para un empleado usa `'employee'` en lugar de `'admin'`.

## 3. (Opcional para desarrollo) Desactivar confirmación por correo

Mientras probamos, es más cómodo entrar sin confirmar el correo:

- **Authentication → Sign In / Providers → Email** → desactiva
  **"Confirm email"** → Save

En producción lo volvemos a activar.

## 4. Login con Google

1. **Authentication → Sign In / Providers → Google** → Enable
2. Necesitas un OAuth client de Google Cloud (ver
   [`CONFIGURACION.md`](CONFIGURACION.md) sección 3). Pega ahí el **Client ID** y
   **Client Secret**.
3. En Google Cloud, la "Authorized redirect URI" debe ser exactamente la que
   Supabase muestra en esa pantalla
   (`https://yougebuvmxavxbrkoplb.supabase.co/auth/v1/callback`).

## 5. Login con Apple

1. **Authentication → Sign In / Providers → Apple** → Enable
2. Requiere cuenta de Apple Developer ($99/año) — ver
   [`CONFIGURACION.md`](CONFIGURACION.md) sección 4. Se puede dejar para después;
   el botón ya está en la web y funcionará en cuanto lo habilites.

## 6. URLs de redirección permitidas

**Authentication → URL Configuration**:

- **Site URL**: `http://localhost:3000` (en producción, tu dominio)
- **Redirect URLs**: añade
  - `http://localhost:3000/auth/callback`
  - `https://TU-DOMINIO/auth/callback` (cuando exista)

## Probar

```bash
npm run dev
```

- `/registro` — crea una cuenta con correo, o con Google/Apple
- `/ingresar` — inicia sesión
- `/app` — área de socio (redirige a /ingresar si no hay sesión)
- `/admin` — solo si tu perfil tiene `role = 'admin'`
- `/staff` — solo `employee` o `admin`
