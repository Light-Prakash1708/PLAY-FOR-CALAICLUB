-- Sky Strike 2.0 backend schema. Apply with: supabase db push
-- Players never write money tables directly: RLS lets them READ their own rows only;
-- Edge Functions (service role) do every sensitive write.

create table if not exists profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  call_sign text check (char_length(call_sign) <= 12),
  created_at timestamptz not null default now()
);
create table if not exists player_saves (
  user_id uuid primary key references auth.users(id) on delete cascade,
  data jsonb not null,
  updated_at timestamptz not null default now()
);
create table if not exists product_catalog (
  sku text primary key,
  name text not null,
  price_paise integer not null check (price_paise > 0),
  currency text not null default 'INR',
  platforms text[] not null default '{web}',
  active boolean not null default true
);
create table if not exists orders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id),
  sku text not null references product_catalog(sku),
  platform text not null check (platform in ('web','android','steam')),
  provider_order_id text unique not null,
  amount_paise integer not null,
  status text not null default 'created' check (status in ('created','paid','failed','refunded')),
  created_at timestamptz not null default now()
);
create table if not exists transactions (
  id uuid primary key default gen_random_uuid(),
  order_id uuid references orders(id),
  provider text not null,
  provider_event_id text unique not null,          -- idempotency: each webhook/payment processed once
  type text not null,
  payload jsonb not null,
  created_at timestamptz not null default now()
);
create table if not exists entitlements (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id),
  sku text not null references product_catalog(sku),
  platform text not null,
  order_id uuid references orders(id),
  revoked_at timestamptz,
  created_at timestamptz not null default now(),
  unique (user_id, sku, platform)
);
create table if not exists inventory (
  user_id uuid not null references auth.users(id),
  item_id text not null,
  source text not null,
  created_at timestamptz not null default now(),
  primary key (user_id, item_id)
);
create table if not exists wallet_ledger (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id),
  currency text not null check (currency in ('credits','medals')),
  delta integer not null,
  reason text not null,
  created_at timestamptz not null default now()
);
create table if not exists sponsor_campaigns (
  id text primary key,
  name text not null,
  sponsor text,
  config jsonb not null,
  starts_at timestamptz, ends_at timestamptz,
  active boolean not null default true
);
create table if not exists tournament_entries (
  id uuid primary key default gen_random_uuid(),
  event_id text not null references sponsor_campaigns(id),
  user_id uuid not null references auth.users(id),
  call_sign text,
  mode text not null,
  kills integer not null, seconds integer not null, won boolean not null,
  flagged boolean not null default false,
  created_at timestamptz not null default now()
);
create table if not exists leaderboard_scores (
  event_id text not null references sponsor_campaigns(id),
  user_id uuid not null references auth.users(id),
  call_sign text,
  best_kills integer not null default 0,
  best_seconds integer not null default 0,
  updated_at timestamptz not null default now(),
  primary key (event_id, user_id)
);
create table if not exists analytics_events (
  id bigint generated always as identity primary key,
  anon_id text not null, event text not null, props jsonb, created_at timestamptz not null default now()
);

alter table profiles enable row level security;
alter table player_saves enable row level security;
alter table product_catalog enable row level security;
alter table orders enable row level security;
alter table transactions enable row level security;
alter table entitlements enable row level security;
alter table inventory enable row level security;
alter table wallet_ledger enable row level security;
alter table sponsor_campaigns enable row level security;
alter table tournament_entries enable row level security;
alter table leaderboard_scores enable row level security;
alter table analytics_events enable row level security;

create policy "own profile" on profiles for all using (auth.uid() = id) with check (auth.uid() = id);
create policy "own save" on player_saves for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "catalog readable" on product_catalog for select using (active);
create policy "own orders" on orders for select using (auth.uid() = user_id);
create policy "own entitlements" on entitlements for select using (auth.uid() = user_id);
create policy "own inventory" on inventory for select using (auth.uid() = user_id);
create policy "own ledger" on wallet_ledger for select using (auth.uid() = user_id);
create policy "campaigns readable" on sponsor_campaigns for select using (active);
create policy "leaderboard readable" on leaderboard_scores for select using (true);
-- transactions, tournament_entries, analytics_events: no client policies (service role only)

insert into product_catalog (sku, name, price_paise, platforms) values
  ('phoenix_elite_skin', 'Phoenix Elite Skin', 9900, '{web}'),
  ('afterburner_collection', 'Afterburner Collection', 4900, '{web}'),
  ('ace_supporter_pack', 'Ace Supporter Pack', 19900, '{web}')
on conflict (sku) do nothing;
