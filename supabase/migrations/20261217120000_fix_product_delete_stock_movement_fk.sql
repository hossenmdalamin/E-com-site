-- Preserve stock movement history when a product is deleted.
-- product_id is nullable and references products(id) ON DELETE SET NULL.
-- The DELETE trigger must not insert the deleted product id into the history row.
create or replace function public.log_product_stock_movement()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
begin
  if tg_op = 'UPDATE' and new.stock is distinct from old.stock then
    insert into public.product_stock_movements(
      product_id, product_name, old_stock, new_stock, delta, changed_by, source
    )
    values (
      new.id, new.name, old.stock, new.stock, new.stock - old.stock, auth.uid(),
      case
        when auth.uid() is not null and public.is_admin() then 'admin'
        else 'order_or_system'
      end
    );
  elsif tg_op = 'DELETE' then
    insert into public.product_stock_movements(
      product_id, product_name, old_stock, new_stock, delta, changed_by, source
    )
    values (
      null, old.name, old.stock, 0, -old.stock, auth.uid(), 'product_deleted'
    );
  end if;

  return coalesce(new, old);
end;
$function$;
