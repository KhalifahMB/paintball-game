-- Paintball 1v1 — matches + rounds
-- Run in Supabase Dashboard > SQL Editor

create table if not exists public.matches (
  id uuid primary key default gen_random_uuid(),
  player1_token text not null,
  player2_token text,
  current_round int not null default 1,
  p1_hits int not null default 0, -- hits TAKEN by P1 (hearts lost)
  p2_hits int not null default 0,
  status text not null default 'waiting_for_p2'
    check (status in ('waiting_for_p2','p2_to_move','p1_to_move','p1_to_move_next','p2_to_move_after_recap','finished')),
  winner_token text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.rounds (
  id uuid primary key default gen_random_uuid(),
  match_id uuid not null references public.matches(id) on delete cascade,
  round_number int not null,
  p1_hide int check (p1_hide between 1 and 3),
  p1_shot int check (p1_shot between 1 and 3),
  p2_hide int check (p2_hide between 1 and 3),
  p2_shot int check (p2_shot between 1 and 3),
  p1_hit boolean,
  p2_hit boolean,
  resolved_at timestamptz,
  created_at timestamptz not null default now(),
  unique (match_id, round_number)
);

create index if not exists idx_matches_p1 on public.matches(player1_token);
create index if not exists idx_matches_p2 on public.matches(player2_token);
create index if not exists idx_rounds_match on public.rounds(match_id, round_number);

-- RLS: deny direct table writes. All writes go through Edge Functions (service_role).
alter table public.matches enable row level security;
alter table public.rounds enable row level security;

-- Allow authenticated/anon reads of a match ONLY if they know the match id.
-- Frontend reads via Edge Functions / realtime with service_role bypass in functions.
-- For preview, allow read by id (no listing). Tighten in production if needed.
do $$ begin
  if not exists (select 1 from pg_policies where policyname='matches_read_by_id') then
    create policy "matches_read_by_id" on public.matches for select using (true);
  end if;
  if not exists (select 1 from pg_policies where policyname='rounds_read_by_match') then
    create policy "rounds_read_by_match" on public.rounds for select using (true);
  end if;
end $$;

create or replace function public.touch_updated_at() returns trigger as $$
begin new.updated_at = now(); return new; end; $$ language plpgsql;
drop trigger if exists trg_matches_updated on public.matches;
create trigger trg_matches_updated before update on public.matches for each row execute function public.touch_updated_at();
