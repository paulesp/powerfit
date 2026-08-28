# PowerFit — Cuentas, llaves y datos que necesito de ti

Yo construyo todo el código con variables de entorno y valores de ejemplo.
Tú vas creando estas cuentas y me pasas las llaves cuando las tengas.
Nada bloquea el desarrollo: puedo avanzar con placeholders.

## 1. Datos del negocio (los antes posible, no requieren cuenta)

- [ ] **@ de Instagram** de PowerFit (para sacar fotos, textos, branding)
- [ ] Horario de atención del gimnasio
- [ ] Planes de membresía y precios (ej. mensual $30, trimestral $80…)
- [ ] Precio de las clases de ciclismo y baloterapia (por clase / paquete)
- [ ] Nombres de los instructores
- [ ] Horario semanal de clases de ciclismo y baloterapia
- [ ] Teléfono/WhatsApp oficial y correo de contacto
- [ ] Logo en alta resolución (PNG con fondo transparente)

## 2. Supabase (backend) — gratis para empezar

1. Crear cuenta en https://supabase.com
2. Crear proyecto "powerfit" (región: East US o South America si está disponible)
3. En **Project Settings → API** copiar:
   - [ ] Project URL
   - [ ] `anon` public key
   - [ ] `service_role` key (secreta, solo para el servidor)
4. En **Project Settings → Database** copiar la connection string (para migraciones)

## 3. Google OAuth (login con Google) — gratis

1. https://console.cloud.google.com → crear proyecto
2. **APIs & Services → OAuth consent screen** (tipo Externo)
3. **Credentials → Create OAuth client ID → Web application**
4. Authorized redirect URI: `https://<tu-proyecto>.supabase.co/auth/v1/callback`
5. Copiar:
   - [ ] Client ID
   - [ ] Client Secret

## 4. Apple Sign In — requiere Apple Developer ($99/año)

Necesario para el botón "Continuar con Apple" y obligatorio para publicar en la App Store.

1. https://developer.apple.com → inscribirse en el Apple Developer Program
2. Crear un **App ID** y un **Services ID** con "Sign In with Apple" habilitado
3. Crear una **Key** para Sign In with Apple y descargar el `.p8`
4. Copiar:
   - [ ] Services ID (client_id)
   - [ ] Team ID
   - [ ] Key ID
   - [ ] Archivo `.p8`

> Se puede dejar para más adelante y lanzar la web solo con Google + correo.

## 5. PayPhone (pagos) — requiere RUC del gimnasio

1. https://payphone.app → "Soy comercio" / cajita de pagos
2. Completar el registro con datos del gimnasio (RUC, cuenta bancaria)
3. En el panel de desarrollador copiar:
   - [ ] Token de la API (Bearer)
   - [ ] Store ID
4. Configurar la URL de respuesta: `https://<dominio>/pago/confirmar`

## 6. Mapbox (mapa 3D) — gratis hasta 50k cargas/mes

1. https://account.mapbox.com → crear cuenta
2. Copiar:
   - [ ] Default public token (`pk...`)

## 6b. SMTP propio para correos (OBLIGATORIO antes de producción)

El servicio de correo integrado de Supabase es solo para desarrollo y bloquea
el envío si hay muchos rebotes. Para producción hay que conectar un SMTP propio:

1. Crear cuenta en https://resend.com (plan gratis: 3.000 correos/mes)
2. Verificar el dominio del gimnasio (registros DNS)
3. Supabase → **Authentication → Emails → SMTP Settings** → activar y pegar
   host/usuario/clave de Resend
4. Volver a activar **"Confirm email"** en Authentication → Providers → Email

Mientras tanto (desarrollo): **"Confirm email" apagado** para no enviar correos.

## 7. Netlify (hosting web) — gratis

1. https://netlify.com → crear cuenta (conéctala a GitHub)
2. Yo configuro el `netlify.toml`; tú solo autorizas el repo

## 8. Dominio (opcional pero recomendado)

- [ ] Comprar un dominio, ej. `powerfitsantarosa.com` (Namecheap, Cloudflare)

---

## Dónde van las llaves

Todas las llaves privadas van en:
- `apps/web/.env.local` (desarrollo, NO se sube a Git)
- Variables de entorno de Netlify (producción)
- Secrets de Supabase Edge Functions (para PayPhone/Apple)

Nunca me pases llaves `service_role` ni secrets de PayPhone/Apple en un chat público.
Cuando toque, te digo exactamente dónde pegarlas tú mismo.
