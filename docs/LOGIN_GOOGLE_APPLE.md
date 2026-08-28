# PowerFit — Login con Google y Apple

Los botones ya están en la web (`/ingresar` y `/registro`). Solo falta la
configuración externa. **Google es gratis y rápido. Apple necesita cuenta de
Apple Developer ($99/año)** — se recomienda hacer Google primero.

Datos que se repiten:
- **URL de callback de Supabase:** `https://yougebuvmxavxbrkoplb.supabase.co/auth/v1/callback`
- **Dominio del sitio:** `https://powerfit-santarosa.netlify.app`

---

## GOOGLE (≈15 min, gratis)

### 1. Crear proyecto en Google Cloud
1. Entra a https://console.cloud.google.com con tu cuenta Google
2. Arriba, en el selector de proyecto → **New Project** → nombre `PowerFit` → **Create**
3. Espera a que se cree y selecciónalo

### 2. Pantalla de consentimiento (OAuth consent / Google Auth Platform)
1. Menú ☰ → **APIs & Services** → **OAuth consent screen** (o **Google Auth Platform → Get started**)
2. **User type / Audience: External** → Create
3. Rellena:
   - App name: `PowerFit`
   - User support email: tu correo
   - Developer contact information: tu correo
4. **Save and Continue** en las siguientes pantallas (Scopes, Test users) sin cambiar nada
5. Al terminar, en **Audience / Publishing status**, pulsa **Publish app** → Confirm
   (si lo dejas en "Testing" solo entran los correos que agregues como test users)

### 3. Crear las credenciales
1. **APIs & Services → Credentials → + Create Credentials → OAuth client ID**
2. Application type: **Web application**
3. Name: `PowerFit Web`
4. **Authorized JavaScript origins → Add URI:**
   `https://powerfit-santarosa.netlify.app`
5. **Authorized redirect URIs → Add URI** (¡exacto!):
   `https://yougebuvmxavxbrkoplb.supabase.co/auth/v1/callback`
6. **Create** → se abre una ventana con **Client ID** y **Client secret** → cópialos

### 4. Conectar en Supabase
1. Supabase → **Authentication → Sign In / Providers → Google** → **Enable**
2. Pega el **Client ID** en "Client IDs"
3. Pega el **Client Secret**
4. **Save**

### 5. URLs permitidas en Supabase
**Authentication → URL Configuration:**
- **Site URL:** `https://powerfit-santarosa.netlify.app`
- **Redirect URLs → Add:**
  - `https://powerfit-santarosa.netlify.app/**`
  - `http://localhost:3000/**`  (para pruebas locales)

### 6. Probar
Abre `https://powerfit-santarosa.netlify.app/ingresar` → **Continuar con Google**.

---

## APPLE (necesita Apple Developer, $99/año)

> Esta cuenta también hace falta para publicar la app en la App Store, así que
> no es un gasto perdido. Hazlo cuando vayas a sacar la app móvil.

### 1. Apple Developer
1. https://developer.apple.com/programs/ → inscríbete ($99/año)
2. **Certificates, Identifiers & Profiles → Identifiers**
3. Crea un **App ID** (Type: App) — p. ej. `com.powerfit.app` — marca **Sign In with Apple**
4. Crea un **Services ID** (Type: Services) — p. ej. `com.powerfit.web`
   - Habilita **Sign In with Apple** → Configure:
     - Primary App ID: el App ID de arriba
     - Domains: `yougebuvmxavxbrkoplb.supabase.co`
     - Return URLs: `https://yougebuvmxavxbrkoplb.supabase.co/auth/v1/callback`
5. **Keys → +** → nombre `PowerFit SignIn`, marca **Sign In with Apple** → Configure (Primary App ID) → **Continue → Register**
   - Descarga el archivo **`.p8`** (solo se puede una vez) y anota el **Key ID**
6. Anota tu **Team ID** (arriba a la derecha en el portal, o en Membership)

### 2. Conectar en Supabase
Supabase → **Authentication → Sign In / Providers → Apple** → Enable:
- **Client IDs / Service ID:** el Services ID (`com.powerfit.web`)
- **Secret Key (for OAuth):** Supabase lo genera solo si pegas:
  - Team ID
  - Key ID
  - Contenido del archivo `.p8`
- **Save**

### 3. Probar
`/ingresar` → **Continuar con Apple**.

---

## Notas técnicas (para Claude / dev)

- Flujo: `signInWithOAuth({ provider, redirectTo: SITE/auth/callback?next=... })`
  → Google/Apple → Supabase `/auth/v1/callback` → nuestro `/auth/callback`
  hace `exchangeCodeForSession` (PKCE, verifier en cookie del browser client).
- El trigger `handle_new_user` crea el `profile` con `full_name`/`avatar_url`
  desde `raw_user_meta_data` (Google los envía; Apple solo el nombre la 1.ª vez).
- Si sale `?error=oauth` en `/ingresar`: revisar que el Redirect URI en Google
  sea EXACTAMENTE la URL de callback de Supabase, y que el dominio esté en
  "Redirect URLs" de Supabase.
