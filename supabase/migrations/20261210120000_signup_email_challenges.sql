create table public.signup_email_challenges (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  code_hash text not null check (code_hash ~ '^[0-9a-f]{64}$'),
  expires_at timestamptz not null,
  last_sent_at timestamptz not null default now(),
  attempts smallint not null default 0 check (attempts between 0 and 5),
  created_at timestamptz not null default now()
);

alter table public.signup_email_challenges enable row level security;
revoke all on public.signup_email_challenges from public, anon, authenticated;
grant all on public.signup_email_challenges to service_role;
