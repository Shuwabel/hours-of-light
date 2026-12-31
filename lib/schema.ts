export const schema = `
create table if not exists readings (
  device text not null,
  minute timestamptz not null,
  volts real not null,
  volts_min real not null,
  volts_max real not null,
  amps real not null,
  watts_max real not null,
  energy_wh real not null,
  primary key (device, minute)
);

-- One row per meter: what it last said, and how far its minute records reach.
create table if not exists meters (
  device text primary key,
  seen_at timestamptz not null,
  booted_at timestamptz not null,
  covered_to timestamptz not null,
  volts real not null,
  amps real not null,
  watts real not null,
  volts_alert text
);

-- ended_at null: still out. confirmed false: the meter is silent and has not explained itself yet.
create table if not exists outages (
  device text not null,
  started_at timestamptz not null,
  ended_at timestamptz,
  confirmed boolean not null default false,
  primary key (device, started_at)
);
create unique index if not exists one_open_outage on outages (device) where ended_at is null;

-- When the check for silent meters last ran, and since when it has run without a pause.
create table if not exists watch (
  id int primary key check (id = 1),
  ticked_at timestamptz not null,
  resumed_at timestamptz not null
);

create table if not exists alerts (
  id bigint generated always as identity primary key,
  device text not null,
  kind text not null,
  at timestamptz not null,
  title text not null,
  body text not null
);
create index if not exists alerts_recent on alerts (device, at desc);

create table if not exists settings (
  id int primary key default 1 check (id = 1),
  tariff numeric(10,2),
  volts_low int not null default 200,
  volts_high int not null default 250,
  alert_out boolean not null default true,
  alert_back boolean not null default true,
  alert_volts boolean not null default true
);
insert into settings (id) values (1) on conflict do nothing;

create table if not exists push_subscriptions (
  endpoint text primary key,
  p256dh text not null,
  auth text not null,
  created_at timestamptz not null default now()
);

create table if not exists login_attempts (
  source text not null,
  at timestamptz not null default now()
);
create index if not exists login_attempts_recent on login_attempts (source, at);

-- Supabase offers every table in "public" on the web. With row level security on and no policy, that door gives nothing.
-- The app is the owner of the tables, whom this does not touch.
alter table readings enable row level security;
alter table meters enable row level security;
alter table outages enable row level security;
alter table watch enable row level security;
alter table alerts enable row level security;
alter table settings enable row level security;
alter table push_subscriptions enable row level security;
alter table login_attempts enable row level security;
`
