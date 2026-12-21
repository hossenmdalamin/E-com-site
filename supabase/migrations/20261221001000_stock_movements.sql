-- Atomic, auditable stock adjustments for the admin console.
-- The owner must apply this migration in Supabase before the new admin code works.

create table if not exists public.stock_movements (
  id bigint generated always as identity primary key,
  product_id uuid references public.products(id) on delete set null,
  product_name text,
  delta integer not null,
  reason text not null default 'admin',
  reference text,
  actor_id uuid references auth.users(id) on delete set null,
  actor_email text,
  created_at timestamptz not null default now()
);

create index if not exists stock_movements_product_created_idx
  on public.stock_movements (product_id, created_at desc);

alter table public.stock_movements enable row level security;

drop policy if exists "admins read stock movements" on public.stock_movements;
create policy "admins read stock movements" on public.stock_movements
  for select to authenticated
  using (
    public.is_main_admin()
    or public.has_admin_permission('stock.manage'::text)
  );

revoke all on table public.stock_movements from anon, authenticated;
grant select on table public.stock_movements to authenticated;

create or replace function public.adjust_product_stock(
  p_product_id uuid,
  p_delta integer,
  p_reason text default 'admin',
  p_reference text default null
)
returns integer
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_stock integer;
  v_name text;
  v_next integer;
  v_email text;
begin
  if coalesce(p_delta, 0) = 0 then
    raise exception 'stock delta cannot be zero';
  end if;

  if not public.is_main_admin()
     and not public.has_admin_permission('stock.manage'::text) then
    raise exception 'admin permission required';
  end if;

  select stock, name into v_stock, v_name
  from public.products
  where id = p_product_id
  for update;

  if not found then
    raise exception 'product not found';
  end if;

  v_next := coalesce(v_stock, 0) + p_delta;
  if v_next < 0 then
    raise exception 'stock cannot go negative';
  end if;

  update public.products
  set stock = v_next
  where id = p_product_id;

  select email into v_email from auth.users where id = auth.uid();

  insert into public.stock_movements
    (product_id, product_name, delta, reason, reference, actor_id, actor_email)
  values
    (p_product_id, v_name, p_delta, coalesce(p_reason, 'admin'), p_reference, auth.uid(), v_email);

  return v_next;
end;
$function$;

revoke all on function public.adjust_product_stock(uuid, integer, text, text) from public, anon, authenticated;
grant execute on function public.adjust_product_stock(uuid, integer, text, text) to authenticated;
