-- Parts Market published storefront theme configuration.
-- This migration is already present in the connected Supabase project; this file
-- keeps the production migration history represented in the repository.
create table if not exists public.store_theme_settings (
  id smallint primary key default 1 check (id = 1),
  config jsonb not null default '{}'::jsonb check (jsonb_typeof(config) = 'object'),
  updated_by uuid references auth.users(id) on delete set null,
  updated_at timestamptz not null default now()
);
alter table public.store_theme_settings enable row level security;
grant select on public.store_theme_settings to anon, authenticated;
grant insert, update, delete on public.store_theme_settings to authenticated;
drop policy if exists "Public can read published store theme" on public.store_theme_settings;
create policy "Public can read published store theme" on public.store_theme_settings for select to anon, authenticated using (true);
drop policy if exists "Theme managers can insert store theme" on public.store_theme_settings;
create policy "Theme managers can insert store theme" on public.store_theme_settings for insert to authenticated with check (public.has_admin_permission('settings.manage'::text));
drop policy if exists "Theme managers can update store theme" on public.store_theme_settings;
create policy "Theme managers can update store theme" on public.store_theme_settings for update to authenticated using (public.has_admin_permission('settings.manage'::text)) with check (public.has_admin_permission('settings.manage'::text));
drop policy if exists "Theme managers can delete store theme" on public.store_theme_settings;
create policy "Theme managers can delete store theme" on public.store_theme_settings for delete to authenticated using (public.has_admin_permission('settings.manage'::text));
