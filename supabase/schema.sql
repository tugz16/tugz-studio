-- Run once in the Supabase SQL editor when CONTENT_STORE=supabase.
create table if not exists public.site_content (
  id text primary key,
  data jsonb not null,
  updated_at timestamptz not null default now()
);

-- No policies are created on purpose: only the server's service-role key can read or write this table.
alter table public.site_content enable row level security;

insert into storage.buckets (id, name, public)
values ('site-media', 'site-media', true)
on conflict (id) do nothing;
