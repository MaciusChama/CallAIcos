-- =====================================================================
--  CallAIcos — Esquema de captación de leads (Supabase)
--  ---------------------------------------------------------------------
--  Cómo usarlo:
--    1. Crea un proyecto en https://supabase.com
--    2. Abre "SQL Editor" → "New query" → pega este archivo → Run
--    3. Copia la "URL del proyecto" y la "anon key" en js/config.js
--       (Project Settings → API)
--
--  Seguridad:
--    Con RLS activado, la clave "anon" (pública) SOLO puede insertar
--    filas y forzamos que el estado inicial sea siempre "nuevo".
--    No se puede leer, borrar ni modificar un lead desde el navegador.
-- =====================================================================

create extension if not exists "pgcrypto";

-- Forzamos fechas en UTC para todos los roles de la API
alter role authenticated set timezone = 'UTC';
alter role anon set timezone = 'UTC';
alter role service_role set timezone = 'UTC';

-- ------------------------------------------------------------------
-- Tabla de leads
-- ------------------------------------------------------------------
create table if not exists public.leads (
  id uuid primary key default gen_random_uuid(),
  nombre text not null check (char_length(nombre) between 1 and 160),
  empresa text check (empresa is null or char_length(empresa) <= 200),
  email text not null check (email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  telefono text check (telefono is null or char_length(telefono) <= 40),
  servicio_interesado text check (servicio_interesado is null or char_length(servicio_interesado) <= 120),
  presupuesto text check (presupuesto is null or char_length(presupuesto) <= 60),
  mensaje text check (mensaje is null or char_length(mensaje) <= 5000),
  fecha_creacion timestamptz not null default now(),
  -- Estado del proceso comercial. Siempre empieza en 'nuevo'.
  estado text not null default 'nuevo'
    check (
      estado in ('nuevo', 'en_proceso', 'propuesta', 'ganado', 'perdido', 'no_interesado')
    )
);

-- Índices para consultas frecuentes en Dashboards / Make / n8n / Zapier
create index if not exists leads_estado_idx         on public.leads (estado);
create index if not exists leads_fecha_creacion_idx on public.leads (fecha_creacion desc);
create index if not exists leads_email_idx          on public.leads (email);

-- ------------------------------------------------------------------
-- Row Level Security (RLS)
-- ------------------------------------------------------------------
alter table public.leads enable row level security;

-- El formulario público (clave anon) solo puede INSERTAR nuevos leads.
-- Con el CHECK (estado = 'nuevo') es imposible que un visitante
-- manipule el estado inicial. El resto de accesos queda denegado por RLS.
create policy "leads_insert_public"
  on public.leads
  for insert
  to anon
  with check (estado = 'nuevo');

-- ------------------------------------------------------------------
-- NOTA para automatizaciones (Make / n8n / Zapier):
-- ------------------------------------------------------------------
-- Cuando quieras que un flujo externo gestione o consulte los leads,
-- conecta con la "service_role key" (SECRETA, jamás en el frontend).
-- Con RLS activo, el rol service_role puede leer/actualizar la tabla
-- y cambiar `estado` (marcar como ganado/perdido, enviar notificaciones…).
-- Configura esa key en la conexión de Make/n8n/Zapier, nunca en el navegador.