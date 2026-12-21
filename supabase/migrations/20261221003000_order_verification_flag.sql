-- Optional verification flag for suspicious orders. This never blocks a customer.

alter table public.orders
  add column if not exists needs_verification boolean not null default false;

drop policy if exists "admins flag order verification" on public.orders;
create policy "admins flag order verification" on public.orders
  for update to authenticated
  using (
    public.is_main_admin()
    or public.has_admin_permission('orders.manage'::text)
  )
  with check (
    public.is_main_admin()
    or public.has_admin_permission('orders.manage'::text)
  );
