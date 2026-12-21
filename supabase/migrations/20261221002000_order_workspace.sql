-- Private internal notes for the admin order workspace.
-- The owner must apply this migration in Supabase before the new UI works.

create table if not exists public.order_internal_notes (
  id bigint generated always as identity primary key,
  order_id bigint not null references public.orders(id) on delete cascade,
  note text not null check (char_length(btrim(note)) between 1 and 2000),
  author_id uuid references auth.users(id) on delete set null,
  author_email text,
  created_at timestamptz not null default now()
);

create index if not exists order_internal_notes_order_created_idx
  on public.order_internal_notes (order_id, created_at desc);

alter table public.order_internal_notes enable row level security;

drop policy if exists "admins read order internal notes" on public.order_internal_notes;
create policy "admins read order internal notes" on public.order_internal_notes
  for select to authenticated
  using (
    public.is_main_admin()
    or public.has_admin_permission('orders.update'::text)
  );

drop policy if exists "admins write order internal notes" on public.order_internal_notes;
create policy "admins write order internal notes" on public.order_internal_notes
  for insert to authenticated
  with check (
    auth.uid() is not null
    and (
      public.is_main_admin()
      or public.has_admin_permission('orders.update'::text)
    )
  );

revoke all on table public.order_internal_notes from anon, authenticated;
grant select, insert on table public.order_internal_notes to authenticated;

-- Order item quantity corrections require an explicit admin UPDATE policy.
drop policy if exists "admins update order items" on public.order_items;
create policy "admins update order items" on public.order_items
  for update to authenticated
  using (
    public.is_main_admin()
    or public.has_admin_permission('orders.update'::text)
  )
  with check (
    public.is_main_admin()
    or public.has_admin_permission('orders.update'::text)
  );

grant update on table public.order_items to authenticated;
