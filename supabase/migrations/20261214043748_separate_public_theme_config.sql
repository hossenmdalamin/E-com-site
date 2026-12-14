drop policy if exists "Public can read published store theme" on public.store_theme_settings;
grant select on public.store_theme_settings to authenticated;
create policy "Theme managers can read private theme settings" on public.store_theme_settings for select to authenticated using (has_admin_permission('settings.manage'::text));
revoke select on public.store_theme_settings from anon;
create table if not exists public.store_theme_public (
  id smallint primary key default 1 check (id = 1),
  config jsonb not null default '{}'::jsonb check (jsonb_typeof(config) = 'object'),
  updated_at timestamptz not null default now()
);
alter table public.store_theme_public enable row level security;
grant select on public.store_theme_public to anon, authenticated;
grant insert, update on public.store_theme_public to authenticated;
drop policy if exists "Public can read published theme config" on public.store_theme_public;
create policy "Public can read published theme config" on public.store_theme_public for select to anon, authenticated using (true);
drop policy if exists "Theme managers can publish theme config" on public.store_theme_public;
create policy "Theme managers can publish theme config" on public.store_theme_public for insert to authenticated with check (has_admin_permission('settings.manage'::text));
drop policy if exists "Theme managers can update published theme config" on public.store_theme_public;
create policy "Theme managers can update published theme config" on public.store_theme_public for update to authenticated using (has_admin_permission('settings.manage'::text)) with check (has_admin_permission('settings.manage'::text));