-- Migration 005: daily picker ("What are we doing today?")
-- Adds home workouts (core, bands) and guided yoga / stretch tracking.
-- Safe for the current app: only adds columns and widens one rule.
-- Run in Supabase SQL editor BEFORE deploying the daily-picker code.

-- Allow a 'home' day type alongside 'gym' and 'yoga'
alter table public.daily_logs drop constraint if exists daily_logs_day_type_check;
alter table public.daily_logs
  add constraint daily_logs_day_type_check
  check (day_type in ('gym', 'yoga', 'home'));

-- Which home session was finished today: 'core' | 'bands' | 'bike' | 'yoga' | 'stretch'
alter table public.daily_logs add column if not exists home_session text;
alter table public.daily_logs add column if not exists home_completed boolean not null default false;

-- Housekeeping flagged by Supabase's security check: this helper should not be
-- callable from the public API.
revoke execute on function public.rls_auto_enable() from anon, authenticated;
