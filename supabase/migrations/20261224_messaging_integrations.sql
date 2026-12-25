-- Multi-provider messaging integration (Telegram now, WhatsApp ready)
-- Follows Supabase Postgres best practices: RLS enabled, TO authenticated, (select auth.uid()),
-- USING + WITH CHECK on UPDATE, and indexed foreign keys.

create table if not exists public.messaging_connections (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  provider text not null check (provider in ('telegram', 'whatsapp')),
  external_chat_id text not null,
  external_username text,
  active_category_id uuid references public.categories(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (provider, external_chat_id),
  unique (user_id, provider)
);

create index if not exists idx_messaging_connections_user_id
  on public.messaging_connections (user_id);

create index if not exists idx_messaging_connections_active_category_id
  on public.messaging_connections (active_category_id);

alter table public.messaging_connections enable row level security;

create policy "Users can view own messaging connections"
  on public.messaging_connections
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "Users can update own messaging connections"
  on public.messaging_connections
  for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "Users can delete own messaging connections"
  on public.messaging_connections
  for delete
  to authenticated
  using ((select auth.uid()) = user_id);

-- Temporary one-time linking codes (8 cryptographic chars, 10 min TTL)
create table if not exists public.messaging_link_codes (
  code text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  provider text not null check (provider in ('telegram', 'whatsapp')),
  expires_at timestamptz not null,
  used_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists idx_messaging_link_codes_user_provider
  on public.messaging_link_codes (user_id, provider);

create index if not exists idx_messaging_link_codes_expires_at
  on public.messaging_link_codes (expires_at);

alter table public.messaging_link_codes enable row level security;

create policy "Users can view own link codes"
  on public.messaging_link_codes
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "Users can create own link codes"
  on public.messaging_link_codes
  for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create policy "Users can delete own link codes"
  on public.messaging_link_codes
  for delete
  to authenticated
  using ((select auth.uid()) = user_id);

-- Temporary captures awaiting inline category selection (accessed via service_role in Edge Function)
create table if not exists public.bot_pending_captures (
  id uuid primary key default gen_random_uuid(),
  connection_id uuid not null references public.messaging_connections(id) on delete cascade,
  content text not null default '',
  image_path text,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_bot_pending_captures_connection_id
  on public.bot_pending_captures (connection_id);

create index if not exists idx_bot_pending_captures_expires_at
  on public.bot_pending_captures (expires_at);

alter table public.bot_pending_captures enable row level security;
