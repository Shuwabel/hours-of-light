export const schema = `
create table if not exists users (
  id uuid primary key default gen_random_uuid(),
  email text not null unique check (email = lower(email)),
  password text not null,
  recovery text not null,
  created_at timestamptz not null default now()
);

-- What somebody agreed to or took back, when, and which wording they saw. The newest row of a kind holds.
create table if not exists consents (
  id bigint generated always as identity primary key,
  user_id uuid not null references users on delete cascade,
  kind text not null check (kind in ('adult', 'area', 'abroad')),
  given boolean not null,
  wording text not null,
  at timestamptz not null default now()
);
create index if not exists consents_of on consents (user_id, kind, id desc);

-- Only a fingerprint of the token is kept, so a copy of this table signs nobody in.
create table if not exists sessions (
  token text primary key,
  user_id uuid not null references users on delete cascade,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null
);

-- One home per account: its meter, its place, what the meter last said, and the owner's settings.
create table if not exists meters (
  device text primary key,
  user_id uuid not null unique references users on delete cascade,
  key text not null unique,
  place text not null,
  band text check (band in ('A', 'B', 'C', 'D', 'E')),
  -- Since when the meter is at this place. Older days do not count for it.
  placed_at timestamptz not null default now(),
  -- The last day whose hours are in meter_days.
  closed_to date,
  seen_at timestamptz,
  booted_at timestamptz,
  covered_to timestamptz,
  volts real,
  amps real,
  watts real,
  volts_alert text,
  tariff numeric(10,2),
  volts_low int not null default 200,
  volts_high int not null default 250,
  alert_out boolean not null default true,
  alert_back boolean not null default true,
  alert_volts boolean not null default true
);
create index if not exists meters_silent on meters (seen_at);

create table if not exists readings (
  device text not null references meters on delete cascade,
  minute timestamptz not null,
  volts real not null,
  volts_min real not null,
  volts_max real not null,
  amps real not null,
  watts_max real not null,
  energy_wh real not null,
  primary key (device, minute)
);

-- ended_at null: still out. confirmed false: the meter is silent and has not explained itself yet.
create table if not exists outages (
  device text not null references meters on delete cascade,
  started_at timestamptz not null,
  ended_at timestamptz,
  confirmed boolean not null default false,
  primary key (device, started_at)
);
create unique index if not exists one_open_outage on outages (device) where ended_at is null;

-- A finished day of one meter: for each hour the minutes with light and the minutes known about. No watts.
create table if not exists meter_days (
  device text not null references meters on delete cascade,
  day date not null,
  lit smallint[] not null,
  known smallint[] not null,
  cuts smallint not null,
  longest smallint not null,
  low smallint not null,
  primary key (device, day)
);

-- What the public sees. A row exists only where enough meters stand behind it.
create table if not exists figures (
  id text primary key,
  figure jsonb not null,
  made_at timestamptz not null
);

-- When the check for silent meters last ran, and since when it has run without a pause.
create table if not exists watch (
  id int primary key check (id = 1),
  ticked_at timestamptz not null,
  resumed_at timestamptz not null
);
create table if not exists jobs (
  name text primary key,
  ran_at timestamptz not null
);

create table if not exists alerts (
  id bigint generated always as identity primary key,
  device text not null references meters on delete cascade,
  kind text not null,
  at timestamptz not null,
  title text not null,
  body text not null
);
create index if not exists alerts_recent on alerts (device, at desc);

create table if not exists push_subscriptions (
  endpoint text primary key,
  user_id uuid not null references users on delete cascade,
  p256dh text not null,
  auth text not null,
  created_at timestamptz not null default now()
);

-- Tries at the door, by what was tried and by whom. Cleared after a day.
create table if not exists attempts (
  kind text not null,
  who text not null,
  at timestamptz not null default now()
);
create index if not exists attempts_recent on attempts (kind, who, at);

-- Supabase offers every table in "public" on the web. With row level security on and no policy, that door gives nothing.
-- The app is the owner of the tables, whom this does not touch.
-- "Light is on here", tapped by anybody. "who" is a random number in the visitor's browser. Cleared after a day.
create table if not exists reports (
  place text not null,
  who text not null,
  kind text not null check (kind in ('on', 'out', 'low')),
  at timestamptz not null,
  primary key (place, who)
);
create index if not exists reports_recent on reports (at);

alter table users enable row level security;
alter table consents enable row level security;
alter table sessions enable row level security;
alter table meters enable row level security;
alter table readings enable row level security;
alter table outages enable row level security;
alter table meter_days enable row level security;
alter table figures enable row level security;
alter table watch enable row level security;
alter table jobs enable row level security;
alter table alerts enable row level security;
alter table push_subscriptions enable row level security;
alter table attempts enable row level security;
alter table reports enable row level security;
`
