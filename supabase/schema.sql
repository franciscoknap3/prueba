-- =====================================================================
-- Kupear · Esquema de base de datos (Supabase / PostgreSQL 15+)
-- Ejecutar completo en: Supabase → SQL Editor → New query → Run.
-- Es idempotente en lo posible (se puede re-ejecutar).
-- Zona horaria de negocio: America/Argentina/Buenos_Aires (UTC-3).
-- =====================================================================

create extension if not exists pgcrypto;
create extension if not exists btree_gist;

-- ---------------------------------------------------------------------
-- Tipos
-- ---------------------------------------------------------------------
do $$ begin
  create type booking_status as enum ('pending', 'confirmed', 'expired', 'cancelled');
exception when duplicate_object then null; end $$;

-- ---------------------------------------------------------------------
-- Tablas
-- ---------------------------------------------------------------------
create table if not exists public.businesses (
  id           uuid primary key default gen_random_uuid(),
  owner_id     uuid not null references auth.users(id) on delete cascade,
  slug         text not null unique check (slug ~ '^[a-z0-9](?:[a-z0-9-]{1,46}[a-z0-9])$'),
  name         text not null check (char_length(name) between 2 and 80),
  description  text check (char_length(description) <= 500),
  address      text,
  city         text,
  phone        text,
  whatsapp     text,
  slot_step_min integer not null default 30 check (slot_step_min between 5 and 240),
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);
create unique index if not exists businesses_owner_unique on public.businesses(owner_id);

-- Credenciales privadas del negocio (nunca legibles por el público).
create table if not exists public.business_secrets (
  business_id     uuid primary key references public.businesses(id) on delete cascade,
  mp_access_token text,
  updated_at      timestamptz not null default now()
);

create table if not exists public.services (
  id             uuid primary key default gen_random_uuid(),
  business_id    uuid not null references public.businesses(id) on delete cascade,
  name           text not null check (char_length(name) between 2 and 80),
  description    text check (char_length(description) <= 300),
  duration_min   integer not null check (duration_min between 5 and 480),
  price          numeric(12,2) not null check (price >= 0),
  deposit_amount numeric(12,2) not null check (deposit_amount > 0),
  active         boolean not null default true,
  created_at     timestamptz not null default now(),
  constraint deposit_lte_price check (deposit_amount <= price or price = 0)
);
create index if not exists services_business_idx on public.services(business_id) where active;

-- Horario semanal. weekday: 0=domingo … 6=sábado (igual que extract(dow)).
-- Horas locales de Buenos Aires. break_* es un descanso opcional dentro de la franja.
create table if not exists public.schedules (
  id          uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  weekday     smallint not null check (weekday between 0 and 6),
  start_time  time not null,
  end_time    time not null,
  break_start time,
  break_end   time,
  created_at  timestamptz not null default now(),
  check (end_time > start_time),
  check ((break_start is null) = (break_end is null)),
  check (break_start is null or (break_start >= start_time and break_end <= end_time and break_end > break_start))
);
create index if not exists schedules_business_weekday_idx on public.schedules(business_id, weekday);

create table if not exists public.bookings (
  id               uuid primary key default gen_random_uuid(),
  business_id      uuid not null references public.businesses(id) on delete cascade,
  service_id       uuid not null references public.services(id) on delete restrict,
  starts_at        timestamptz not null,
  ends_at          timestamptz not null,
  customer_name    text not null check (char_length(customer_name) between 2 and 80),
  customer_phone   text not null check (char_length(customer_phone) between 6 and 30),
  customer_email   text check (customer_email is null or customer_email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  status           booking_status not null default 'pending',
  expires_at       timestamptz,
  deposit_amount   numeric(12,2) not null,
  mp_preference_id text,
  mp_init_point    text,
  mp_payment_id    text,
  payment_conflict boolean not null default false,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  check (ends_at > starts_at),
  check (status <> 'pending' or expires_at is not null)
);
create index if not exists bookings_business_time_idx on public.bookings(business_id, starts_at);
create index if not exists bookings_active_idx on public.bookings(business_id, starts_at, ends_at)
  where status in ('pending', 'confirmed');
create index if not exists bookings_pending_expiry_idx on public.bookings(expires_at) where status = 'pending';

-- Defensa extra: dos reservas CONFIRMADAS nunca pueden solaparse.
do $$ begin
  alter table public.bookings add constraint bookings_no_overlap_confirmed
    exclude using gist (business_id with =, tstzrange(starts_at, ends_at, '[)') with &&)
    where (status = 'confirmed');
exception when duplicate_object then null; end $$;

-- updated_at automático
create or replace function public.touch_updated_at() returns trigger language plpgsql as $$
begin new.updated_at := now(); return new; end $$;

drop trigger if exists businesses_touch on public.businesses;
create trigger businesses_touch before update on public.businesses for each row execute function public.touch_updated_at();
drop trigger if exists bookings_touch on public.bookings;
create trigger bookings_touch before update on public.bookings for each row execute function public.touch_updated_at();

-- ---------------------------------------------------------------------
-- Row-Level Security
-- ---------------------------------------------------------------------
alter table public.businesses       enable row level security;
alter table public.business_secrets enable row level security;
alter table public.services         enable row level security;
alter table public.schedules        enable row level security;
alter table public.bookings         enable row level security;

create or replace function public.is_business_owner(p_business_id uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.businesses b where b.id = p_business_id and b.owner_id = auth.uid());
$$;

-- businesses: lectura pública del perfil; CRUD solo dueño.
drop policy if exists businesses_public_read on public.businesses;
create policy businesses_public_read on public.businesses for select using (true);
drop policy if exists businesses_owner_insert on public.businesses;
create policy businesses_owner_insert on public.businesses for insert to authenticated with check (owner_id = auth.uid());
drop policy if exists businesses_owner_update on public.businesses;
create policy businesses_owner_update on public.businesses for update to authenticated using (owner_id = auth.uid()) with check (owner_id = auth.uid());
drop policy if exists businesses_owner_delete on public.businesses;
create policy businesses_owner_delete on public.businesses for delete to authenticated using (owner_id = auth.uid());

-- business_secrets: solo dueño.
drop policy if exists secrets_owner_all on public.business_secrets;
create policy secrets_owner_all on public.business_secrets for all to authenticated
  using (public.is_business_owner(business_id)) with check (public.is_business_owner(business_id));

-- services: público ve activos; dueño CRUD completo.
drop policy if exists services_public_read on public.services;
create policy services_public_read on public.services for select using (active or public.is_business_owner(business_id));
drop policy if exists services_owner_write on public.services;
create policy services_owner_write on public.services for all to authenticated
  using (public.is_business_owner(business_id)) with check (public.is_business_owner(business_id));

-- schedules: lectura pública (horarios de atención); dueño CRUD.
drop policy if exists schedules_public_read on public.schedules;
create policy schedules_public_read on public.schedules for select using (true);
drop policy if exists schedules_owner_write on public.schedules;
create policy schedules_owner_write on public.schedules for all to authenticated
  using (public.is_business_owner(business_id)) with check (public.is_business_owner(business_id));

-- bookings: SIN lectura pública (datos personales). El público solo accede vía RPC acotadas.
drop policy if exists bookings_owner_all on public.bookings;
create policy bookings_owner_all on public.bookings for all to authenticated
  using (public.is_business_owner(business_id)) with check (public.is_business_owner(business_id));

-- ---------------------------------------------------------------------
-- RPC públicas (security definer, exponen solo lo mínimo)
-- ---------------------------------------------------------------------

-- Rangos ocupados (sin datos de clientes). Ocupado = confirmed OR (pending AND expires_at > now()).
create or replace function public.get_busy_ranges(p_business_id uuid, p_from timestamptz, p_to timestamptz)
returns table (starts_at timestamptz, ends_at timestamptz)
language sql stable security definer set search_path = public as $$
  select b.starts_at, b.ends_at
  from public.bookings b
  where b.business_id = p_business_id
    and b.starts_at < p_to and b.ends_at > p_from
    and (b.status = 'confirmed' or (b.status = 'pending' and b.expires_at > now()));
$$;

-- Creación atómica con bloqueo transaccional por negocio.
create or replace function public.create_atomic_booking(
  p_business_id uuid,
  p_service_id uuid,
  p_starts_at timestamptz,
  p_customer_name text,
  p_customer_phone text,
  p_customer_email text default null
) returns public.bookings
language plpgsql security definer set search_path = public as $$
declare
  v_service public.services;
  v_ends_at timestamptz;
  v_local timestamp;
  v_ok boolean;
  v_row public.bookings;
begin
  -- Serializa todas las reservas del mismo negocio dentro de esta transacción.
  perform pg_advisory_xact_lock(hashtextextended(p_business_id::text, 0));

  select * into v_service from public.services
   where id = p_service_id and business_id = p_business_id and active;
  if not found then
    raise exception 'SERVICE_NOT_FOUND' using errcode = 'P0002';
  end if;

  if p_starts_at < now() + interval '5 minutes' then
    raise exception 'SLOT_IN_PAST' using errcode = 'P0001';
  end if;

  v_ends_at := p_starts_at + make_interval(mins => v_service.duration_min);
  v_local := p_starts_at at time zone 'America/Argentina/Buenos_Aires';

  -- El turno debe caer completo dentro de una franja y fuera del descanso.
  select exists (
    select 1 from public.schedules s
     where s.business_id = p_business_id
       and s.weekday = extract(dow from v_local)::int
       and v_local::time >= s.start_time
       and (v_ends_at at time zone 'America/Argentina/Buenos_Aires')::time <= s.end_time
       and (v_ends_at at time zone 'America/Argentina/Buenos_Aires')::date = v_local::date
       and (s.break_start is null
            or (v_ends_at at time zone 'America/Argentina/Buenos_Aires')::time <= s.break_start
            or v_local::time >= s.break_end)
  ) into v_ok;
  if not v_ok then
    raise exception 'OUTSIDE_SCHEDULE' using errcode = 'P0001';
  end if;

  if exists (
    select 1 from public.bookings b
     where b.business_id = p_business_id
       and b.starts_at < v_ends_at and b.ends_at > p_starts_at
       and (b.status = 'confirmed' or (b.status = 'pending' and b.expires_at > now()))
  ) then
    raise exception 'SLOT_TAKEN' using errcode = 'P0001';
  end if;

  insert into public.bookings (business_id, service_id, starts_at, ends_at, customer_name,
                               customer_phone, customer_email, status, expires_at, deposit_amount)
  values (p_business_id, p_service_id, p_starts_at, v_ends_at, trim(p_customer_name),
          trim(p_customer_phone), nullif(trim(coalesce(p_customer_email, '')), ''),
          'pending', now() + interval '15 minutes', v_service.deposit_amount)
  returning * into v_row;

  return v_row;
end $$;

-- Estado público de una reserva (el UUID actúa como token no adivinable).
create or replace function public.get_booking_public(p_booking_id uuid)
returns table (
  id uuid, business_id uuid, service_name text, starts_at timestamptz, ends_at timestamptz,
  status booking_status, expires_at timestamptz, deposit_amount numeric, mp_init_point text,
  customer_name text, server_now timestamptz
)
language sql stable security definer set search_path = public as $$
  select b.id, b.business_id, s.name, b.starts_at, b.ends_at,
         case when b.status = 'pending' and b.expires_at <= now() then 'expired'::booking_status else b.status end,
         b.expires_at, b.deposit_amount, b.mp_init_point, split_part(b.customer_name, ' ', 1), now()
  from public.bookings b join public.services s on s.id = b.service_id
  where b.id = p_booking_id;
$$;

-- Confirmación tras pago aprobado (solo service_role, desde el webhook).
create or replace function public.confirm_booking_payment(p_booking_id uuid, p_payment_id text)
returns text
language plpgsql security definer set search_path = public as $$
declare v_b public.bookings;
begin
  select * into v_b from public.bookings where id = p_booking_id for update;
  if not found then return 'not_found'; end if;
  perform pg_advisory_xact_lock(hashtextextended(v_b.business_id::text, 0));

  if v_b.status = 'confirmed' then return 'already_confirmed'; end if;
  if v_b.status = 'cancelled' then
    update public.bookings set mp_payment_id = p_payment_id, payment_conflict = true where id = p_booking_id;
    return 'conflict';
  end if;

  -- Si venció pero el horario sigue libre, se confirma igual (el cliente pagó).
  if exists (
    select 1 from public.bookings b
     where b.business_id = v_b.business_id and b.id <> v_b.id
       and b.starts_at < v_b.ends_at and b.ends_at > v_b.starts_at
       and (b.status = 'confirmed' or (b.status = 'pending' and b.expires_at > now()))
  ) then
    update public.bookings set status = 'expired', mp_payment_id = p_payment_id, payment_conflict = true
     where id = p_booking_id;
    return 'conflict';
  end if;

  update public.bookings set status = 'confirmed', mp_payment_id = p_payment_id, expires_at = null
   where id = p_booking_id;
  return 'confirmed';
end $$;

-- Limpieza: pending vencidas → expired.
create or replace function public.expire_stale_bookings() returns integer
language plpgsql security definer set search_path = public as $$
declare n integer;
begin
  update public.bookings set status = 'expired'
   where status = 'pending' and expires_at <= now();
  get diagnostics n = row_count;
  return n;
end $$;

-- Permisos de ejecución
revoke all on function public.get_busy_ranges(uuid, timestamptz, timestamptz) from public;
revoke all on function public.create_atomic_booking(uuid, uuid, timestamptz, text, text, text) from public;
revoke all on function public.get_booking_public(uuid) from public;
revoke all on function public.confirm_booking_payment(uuid, text) from public;
revoke all on function public.expire_stale_bookings() from public;

grant execute on function public.get_busy_ranges(uuid, timestamptz, timestamptz) to anon, authenticated;
grant execute on function public.create_atomic_booking(uuid, uuid, timestamptz, text, text, text) to anon, authenticated;
grant execute on function public.get_booking_public(uuid) to anon, authenticated;
grant execute on function public.confirm_booking_payment(uuid, text) to service_role;
grant execute on function public.expire_stale_bookings() to service_role;

-- ---------------------------------------------------------------------
-- Realtime (panel del dueño; RLS filtra por dueño)
-- ---------------------------------------------------------------------
do $$ begin
  alter publication supabase_realtime add table public.bookings;
exception when duplicate_object then null; when undefined_object then null; end $$;

-- ---------------------------------------------------------------------
-- Cron: limpia pendientes vencidas cada minuto (requiere extensión pg_cron,
-- habilitala en Database → Extensions). La disponibilidad NO depende de esto:
-- un pending vencido ya cuenta como libre por expires_at > now().
-- ---------------------------------------------------------------------
do $$ begin
  create extension if not exists pg_cron;
  perform cron.unschedule('kupear-expire-bookings')
    where exists (select 1 from cron.job where jobname = 'kupear-expire-bookings');
  perform cron.schedule('kupear-expire-bookings', '* * * * *', 'select public.expire_stale_bookings();');
exception when others then
  raise notice 'pg_cron no disponible: usá /api/cron/expire como respaldo (%).', sqlerrm;
end $$;
