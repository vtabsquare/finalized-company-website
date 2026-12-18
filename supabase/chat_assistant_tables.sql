-- Tables for the website assistant's learning loop.
-- Run once in the Supabase SQL editor. Only the server (service role key) reads or
-- writes them: row-level security is on and there are no policies for anon users.

create table if not exists public.chat_messages (
  id uuid primary key,
  created_at timestamptz not null default now(),
  session_id text not null,
  question text not null,          -- emails and phone numbers removed before storing
  answer text not null,
  confidence text not null check (confidence in ('high', 'medium', 'low')),
  topic text,
  sources text[] default '{}',
  needs_human boolean default false,
  mode text not null check (mode in ('ai', 'fallback')),
  page text,
  latency_ms integer
);
create index if not exists chat_messages_created_idx on public.chat_messages (created_at desc);
create index if not exists chat_messages_confidence_idx on public.chat_messages (confidence, created_at desc);

create table if not exists public.chat_feedback (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  message_id uuid not null references public.chat_messages (id) on delete cascade,
  rating text not null check (rating in ('up', 'down')),
  comment text
);
create index if not exists chat_feedback_message_idx on public.chat_feedback (message_id);

-- Answers the assistant may use. The weekly job adds drafts as 'pending';
-- set status to 'approved' (after checking the answer) and the assistant uses it within 5 minutes.
create table if not exists public.chat_learned_answers (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  question text not null,
  answer text not null,
  url text,                         -- optional site path to link, e.g. /architecture/faceauth
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  times_asked integer default 1,
  source text default 'weekly-job', -- 'weekly-job' or 'team'
  reviewed_by text
);
create index if not exists chat_learned_status_idx on public.chat_learned_answers (status);

alter table public.chat_messages enable row level security;
alter table public.chat_feedback enable row level security;
alter table public.chat_learned_answers enable row level security;
-- No policies: anon and authenticated website users cannot read or write these tables.
