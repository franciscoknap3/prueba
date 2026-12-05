# Kupear

**Turnos online con seña automática.** — *No pidas turno, kupealo.*

Tus clientes eligen un horario y el turno queda **bloqueado 15 minutos** mientras pagan la seña con Mercado Pago. Si pagan, el turno se confirma solo. Si no pagan, el horario se libera en el acto.

Stack: Next.js 15 (App Router) · TypeScript · Tailwind CSS · Supabase (Postgres, Auth, Realtime) · Mercado Pago Checkout Pro.

---

## 1. Base de datos (Supabase)

1. Creá un proyecto en [supabase.com](https://supabase.com).
2. **Database → Extensions**: habilitá `pg_cron` (recomendado; limpia reservas vencidas cada minuto).
3. **SQL Editor → New query**: pegá todo [`supabase/schema.sql`](supabase/schema.sql) y ejecutalo. Se puede volver a ejecutar sin problemas.
4. **Authentication → URL Configuration**:
   - *Site URL*: tu `NEXT_PUBLIC_APP_URL`
   - *Redirect URLs*: `http://localhost:3000/auth/callback` y `https://TU-DOMINIO/auth/callback`

Qué crea el script:

| Objeto | Para qué |
|---|---|
| `businesses`, `services`, `schedules`, `bookings`, `business_secrets` | Tablas con RLS: el público lee negocio, servicios activos y horarios; **las reservas nunca son públicas**; el dueño tiene CRUD completo sobre lo suyo. |
| `create_atomic_booking()` | RPC con `pg_advisory_xact_lock` por negocio: valida franja/descanso, verifica solapamiento y crea la reserva `pending` con `expires_at = now() + 15 min`. |
| `get_busy_ranges()` | Devuelve solo rangos ocupados (sin datos personales). Ocupado = `confirmed` **o** (`pending` **y** `expires_at > now()`). |
| `get_booking_public()` | Estado de una reserva por su UUID (pantalla de pago del cliente). |
| `confirm_booking_payment()` | Solo `service_role` (webhook). Confirma; si el horario ya se ocupó, marca `payment_conflict` para devolver la seña. |
| `expire_stale_bookings()` + job `pg_cron` | Pasa `pending` vencidas a `expired` cada minuto. |
| Restricción `EXCLUDE` | Dos reservas confirmadas nunca pueden solaparse. |

> La disponibilidad **no depende del cron**: un `pending` vencido cuenta como libre al instante por la condición `expires_at > now()`.

## 2. Variables de entorno

Copiá `.env.example` a `.env.local` y completá:

| Variable | Dónde se obtiene |
|---|---|
| `NEXT_PUBLIC_APP_URL` | URL pública, sin barra final. En local `http://localhost:3000`. Todos los links, `back_urls`, `notification_url` y etiquetas SEO/OG salen de acá. |
| `NEXT_PUBLIC_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase → Project Settings → API |
| `SUPABASE_SERVICE_ROLE_KEY` | Igual que arriba (**solo servidor**) |
| `MP_ACCESS_TOKEN` | Mercado Pago → Tus integraciones → Credenciales. Token por defecto: cada negocio puede cargar el suyo en *Ajustes*. |
| `MP_WEBHOOK_SECRET` | Mercado Pago → Webhooks → Clave secreta (valida `x-signature`). |
| `CRON_SECRET` | Cualquier string largo; protege `/api/cron/expire`. |

## 3. Correr en local

```bash
npm install
npm run dev        # http://localhost:3000
npm run build      # verificación de producción
```

En `localhost` Mercado Pago no puede llamar al webhook. Para probar pagos de punta a punta, exponé el puerto con un túnel (por ejemplo `ngrok http 3000`) y poné esa URL en `NEXT_PUBLIC_APP_URL`. Usá [cuentas de prueba](https://www.mercadopago.com.ar/developers/es/docs/your-integrations/test/accounts).

## 4. Deploy en Vercel

1. Importá el repo en Vercel.
2. **Settings → Environment Variables**: cargá todas las variables de arriba. `NEXT_PUBLIC_APP_URL` = `https://tu-proyecto.vercel.app` (o tu dominio cuando lo compres; no hay nada hardcodeado).
3. Deploy. En Mercado Pago → Webhooks podés registrar `https://TU-DOMINIO/api/webhooks/mercadopago` (evento *Pagos*), aunque cada preferencia ya envía su propia `notification_url`.
4. `vercel.json` agenda `/api/cron/expire` como respaldo diario de `pg_cron`; Vercel manda el `Authorization: Bearer $CRON_SECRET` automáticamente.

## Flujo de reserva

1. `GET /api/availability?business=&service=&date=YYYY-MM-DD` → slots libres, calculados en `America/Argentina/Buenos_Aires` (UTC-3) cruzando horarios, descansos y reservas activas.
2. `POST /api/bookings` → `create_atomic_booking` (bloqueo de 15 min) y preferencia de Checkout Pro con `expires: true` y `date_of_expiration` igual a `expires_at`.
3. El cliente ve el reloj regresivo (en ámbar en los últimos 3 min) en `/[slug]/reserva/[id]` y paga.
4. `POST /api/webhooks/mercadopago` → consulta el pago en la API de MP → `confirm_booking_payment`.
5. El panel del dueño se actualiza por Realtime. Los recordatorios de WhatsApp salen prearmados con la firma *"Reservado vía Kupear"*.

## Estructura

```
supabase/schema.sql          Esquema, RLS, RPCs, cron
src/lib/                     Zona horaria, disponibilidad, Mercado Pago, WhatsApp, clientes Supabase
src/app/page.tsx             Landing (JSON-LD SoftwareApplication)
src/app/[slug]/              Página pública de reservas (JSON-LD LocalBusiness/Service)
src/app/[slug]/reserva/[id]  Estado de la reserva + temporizador
src/app/dashboard/           Agenda diaria/semanal y ajustes (servicios, horarios, negocio)
src/app/api/                 availability, bookings, webhooks/mercadopago, cron/expire
```
