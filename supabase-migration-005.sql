-- Migration 005: daily picker ("What are we doing today?")
-- Adds home workouts (core, bands) and guided yoga / stretch tracking.
-- Safe for the current app: only adds columns and widens one rule.

-- Allow a 'home' day type alongside 'gym' and 'yoga'
alter table public.daily_logs drop constraint if exists daily_logs_day_type_check;
alter table public.daily_logs
  add constraint daily_logs_day_type_check
  check (day_type in ('gym', 'yoga', 'home'));

-- Which home session was finished today: 'core' | 'bands' | 'bike' | 'yoga' | 'stretch'
alter table public.daily_logs add column if not exists home_session text;
alter table public.daily_logs add column if not exists home_completed boolean not null default false;

-- Applied to the live database on 2026-12-23.
