-- Browser/OS push notifications for admins, customers and visitors.
-- Secrets are configured separately in Supabase Edge Function secrets and Vault.

create extension if not exists pg_net with schema extensions;
create schema if not exists vault;
create extension if not exists supabase_vault with schema vault;

create table if not exists public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  endpoint text not null,
  subscription jsonb not null,
  audience text not null check (audience in ('admin', 'customer', 'visitor')),
  user_id uuid references public.profiles(id) on delete cascade,
  order_id bigint references public.orders(id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint push_subscriptions_audience_target_check check (
    (audience = 'admin' and user_id is not null and order_id is null)
    or (audience = 'customer' and user_id is null and order_id is not null)
    or (audience = 'visitor' and user_id is null and order_id is null)
  )
);

create unique index if not exists push_subscriptions_admin_endpoint_uidx
  on public.push_subscriptions(endpoint) where audience = 'admin';
create unique index if not exists push_subscriptions_visitor_endpoint_uidx
  on public.push_subscriptions(endpoint) where audience = 'visitor';
create unique index if not exists push_subscriptions_customer_endpoint_order_uidx
  on public.push_subscriptions(endpoint, order_id) where audience = 'customer';
create index if not exists push_subscriptions_audience_order_idx
  on public.push_subscriptions(audience, order_id);
create index if not exists push_subscriptions_user_id_idx
  on public.push_subscriptions(user_id);

alter table public.push_subscriptions enable row level security;
revoke all on table public.push_subscriptions from public, anon, authenticated;
grant select, insert, update, delete on table public.push_subscriptions to service_role;

create or replace function public.dispatch_browser_push(p_notification jsonb)
returns void language plpgsql security definer set search_path = ''
as $function$
declare
  v_project_url text;
  v_webhook_secret text;
begin
  select decrypted_secret into v_project_url
  from vault.decrypted_secrets where name = 'push_function_url' limit 1;
  select decrypted_secret into v_webhook_secret
  from vault.decrypted_secrets where name = 'push_webhook_secret' limit 1;

  if coalesce(v_project_url, '') = '' or coalesce(v_webhook_secret, '') = '' then
    raise warning 'Browser push is not configured: add push_function_url and push_webhook_secret to Supabase Vault.';
    return;
  end if;

  perform net.http_post(
    url := rtrim(v_project_url, '/') || '/functions/v1/push-notifications',
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-push-webhook-secret', v_webhook_secret),
    body := jsonb_build_object('action', 'dispatch', 'notification', p_notification),
    timeout_milliseconds := 5000
  );
exception when others then
  raise warning 'Browser push dispatch could not be queued: %', sqlerrm;
end;
$function$;
revoke all on function public.dispatch_browser_push(jsonb) from public, anon, authenticated;

create or replace function public.push_new_order_to_admins()
returns trigger language plpgsql security definer set search_path = ''
as $function$
begin
  perform public.dispatch_browser_push(jsonb_build_object(
    'audience', 'admin', 'title', 'নতুন অর্ডার এসেছে',
    'message', 'অর্ডার #' || new.id::text || ' · মোট ৳' || new.total::text,
    'url', '/admin.html?order=' || new.id::text, 'tag', 'new-order-' || new.id::text
  ));
  return new;
end;
$function$;
drop trigger if exists browser_push_new_order on public.orders;
create trigger browser_push_new_order after insert on public.orders
for each row execute function public.push_new_order_to_admins();

create or replace function public.push_order_status_to_customer()
returns trigger language plpgsql security definer set search_path = ''
as $function$
begin
  if new.status is distinct from old.status
     and new.status in ('confirmed', 'shipped', 'delivered', 'cancelled') then
    perform public.dispatch_browser_push(jsonb_build_object(
      'audience', 'customer', 'orderId', new.id::text,
      'title', 'অর্ডারের নতুন অবস্থা',
      'message', 'অর্ডার #' || new.id::text || ' এখন ' || new.status::text,
      'url', '/track.html?order_id=' || new.id::text,
      'tag', 'order-status-' || new.id::text
    ));
  end if;
  return new;
end;
$function$;
drop trigger if exists browser_push_order_status on public.orders;
create trigger browser_push_order_status after update of status on public.orders
for each row execute function public.push_order_status_to_customer();

create or replace function public.push_product_publication_restock_and_low_stock()
returns trigger language plpgsql security definer set search_path = ''
as $function$
declare
  v_new_publication boolean := false;
  v_restock boolean := false;
  v_low_stock boolean := false;
  v_variant_restock boolean := false;
  v_variant_low_stock boolean := false;
  v_low_stock_message text;
begin
  if tg_op = 'INSERT' then
    v_new_publication := new.active;
    v_low_stock := new.active and new.stock <= 5;
    if jsonb_typeof(new.variants) = 'array' then
      select exists (
        select 1
        from jsonb_array_elements(new.variants) as variant(value)
        where case
          when jsonb_typeof(variant.value->'stock') = 'number'
            then (variant.value->>'stock')::integer <= 5
          else true
        end
      ) into v_variant_low_stock;
    end if;
  else
    v_new_publication := new.active and not old.active;
    v_restock := new.active and old.active and old.stock = 0 and new.stock > 0;
    v_low_stock := new.active and new.stock <= 5 and (not old.active or old.stock > 5 or (old.stock = 0 and new.stock > 0));

    if jsonb_typeof(new.variants) = 'array' and jsonb_typeof(old.variants) = 'array' then
      select
        coalesce(bool_or(
          case
            when jsonb_typeof(new_variant.value->'stock') = 'number'
             and jsonb_typeof(old_variant.value->'stock') = 'number'
              then (old_variant.value->>'stock')::integer = 0
               and (new_variant.value->>'stock')::integer > 0
            else false
          end
        ), false),
        coalesce(bool_or(
          case
            when jsonb_typeof(new_variant.value->'stock') = 'number'
              then (new_variant.value->>'stock')::integer <= 5
               and (
                 not old.active
                 or old_variant.value is null
                 or case
                   when jsonb_typeof(old_variant.value->'stock') = 'number'
                     then (old_variant.value->>'stock')::integer > 5
                          or ((old_variant.value->>'stock')::integer = 0 and (new_variant.value->>'stock')::integer > 0)
                   else true
                 end
               )
            else false
          end
        ), false)
      into v_variant_restock, v_variant_low_stock
      from jsonb_array_elements(new.variants) as new_variant(value)
      left join jsonb_array_elements(old.variants) as old_variant(value)
        on lower(coalesce(old_variant.value->>'name', '')) =
           lower(coalesce(new_variant.value->>'name', ''));
    elsif jsonb_typeof(new.variants) = 'array' then
      select exists (
        select 1 from jsonb_array_elements(new.variants) as variant(value)
        where case
          when jsonb_typeof(variant.value->'stock') = 'number'
            then (variant.value->>'stock')::integer <= 5
          else true
        end
      ) into v_variant_low_stock;
    end if;

    v_restock := v_restock or (new.active and old.active and v_variant_restock);
  end if;

  v_low_stock := v_low_stock or (new.active and v_variant_low_stock);
  if v_low_stock then
    if new.stock <= 5 then
      v_low_stock_message := new.name || ' — স্টক ' || new.stock::text;
    elsif jsonb_typeof(new.variants) = 'array' then
      select string_agg(
        coalesce(variant.value->>'name', 'Variant') || ' · স্টক ' || coalesce(variant.value->>'stock', '০'),
        ', '
      ) into v_low_stock_message
      from jsonb_array_elements(new.variants) as variant(value)
      where case
        when jsonb_typeof(variant.value->'stock') = 'number'
          then (variant.value->>'stock')::integer <= 5
        else true
      end;
    end if;
    v_low_stock_message := coalesce(v_low_stock_message, new.name || ' — স্টক ৫ বা কম');
  end if;

  if v_new_publication then
    perform public.dispatch_browser_push(jsonb_build_object(
      'audience', 'visitor', 'title', 'নতুন পণ্য এসেছে', 'message', new.name,
      'url', '/product.html?id=' || new.id::text, 'tag', 'product-' || new.id::text
    ));
  elsif v_restock then
    perform public.dispatch_browser_push(jsonb_build_object(
      'audience', 'visitor', 'title', 'পণ্য আবার স্টকে এসেছে', 'message', new.name,
      'url', '/product.html?id=' || new.id::text, 'tag', 'restock-' || new.id::text
    ));
  end if;

  if v_low_stock then
    perform public.dispatch_browser_push(jsonb_build_object(
      'audience', 'admin', 'title', 'পণ্যের স্টক কম',
      'message', v_low_stock_message,
      'url', '/admin.html?edit=' || new.id::text, 'tag', 'low-stock-' || new.id::text
    ));
  end if;
  return new;
end;
$function$;
drop trigger if exists browser_push_product_events on public.products;
create trigger browser_push_product_events after insert or update of active, stock, variants on public.products
for each row execute function public.push_product_publication_restock_and_low_stock();

revoke all on function public.push_new_order_to_admins() from public, anon, authenticated;
revoke all on function public.push_order_status_to_customer() from public, anon, authenticated;
revoke all on function public.push_product_publication_restock_and_low_stock() from public, anon, authenticated;

notify pgrst, 'reload schema';

                     then (old_variant.value->>'stock')::integer > 5 else true end
                 )
            else false end
        ), false)
      into v_variant_restock, v_variant_low_stock
      from jsonb_array_elements(new.variants) as new_variant(value)
      left join jsonb_array_elements(old.variants) as old_variant(value)
        on lower(coalesce(old_variant.value->>'name', '')) =
           lower(coalesce(new_variant.value->>'name', ''));
    elsif jsonb_typeof(new.variants) = 'array' then
      select exists (
        select 1 from jsonb_array_elements(new.variants) as variant(value)
        where case when coalesce(variant.value->>'stock', '') ~ '^[0-9]+$'
          then (variant.value->>'stock')::integer <= 5 else true end
      ) into v_variant_low_stock;
    end if;

    v_restock := v_restock or (
      new.active and old.active and v_variant_restock
    );
    v_low_stock := v_low_stock or (
      new.active and (not old.active or v_variant_low_stock)
    );
  end if;

  if v_new_publication then
    perform public.dispatch_browser_push(jsonb_build_object(
      'audience', 'visitor', 'title', 'নতুন পণ্য এসেছে', 'message', new.name,
      'url', '/product.html?id=' || new.id::text, 'tag', 'product-' || new.id::text
    ));
  elsif v_restock then
    perform public.dispatch_browser_push(jsonb_build_object(
      'audience', 'visitor', 'title', 'পণ্য আবার স্টকে এসেছে', 'message', new.name,
      'url', '/product.html?id=' || new.id::text, 'tag', 'restock-' || new.id::text
    ));
  end if;

  if v_low_stock then
    perform public.dispatch_browser_push(jsonb_build_object(
      'audience', 'admin', 'title', 'পণ্যের স্টক কম',
      'message', new.name || ' — স্টক ' || new.stock::text,
      'url', '/admin.html?edit=' || new.id::text, 'tag', 'low-stock-' || new.id::text
    ));
  end if;
  return new;
end;
$function$;
drop trigger if exists browser_push_product_events on public.products;
create trigger browser_push_product_events after insert or update of active, stock, variants on public.products
for each row execute function public.push_product_publication_restock_and_low_stock();

revoke all on function public.push_new_order_to_admins() from public, anon, authenticated;
revoke all on function public.push_order_status_to_customer() from public, anon, authenticated;
revoke all on function public.push_product_publication_restock_and_low_stock() from public, anon, authenticated;

notify pgrst, 'reload schema';

        then (variant.value->>'stock')::integer <= 5 else true end;
    end if;
    v_low_stock_message := coalesce(v_low_stock_message, new.name || ' — স্টক ৫ বা কম');
  end if;

  if v_new_publication then
    perform public.dispatch_browser_push(jsonb_build_object(
      'audience', 'visitor', 'title', 'নতুন পণ্য এসেছে', 'message', new.name,
      'url', '/product.html?id=' || new.id::text, 'tag', 'product-' || new.id::text
    ));
  elsif v_restock then
    perform public.dispatch_browser_push(jsonb_build_object(
      'audience', 'visitor', 'title', 'পণ্য আবার স্টকে এসেছে', 'message', new.name,
      'url', '/product.html?id=' || new.id::text, 'tag', 'restock-' || new.id::text
    ));
  end if;

  if v_low_stock then
    perform public.dispatch_browser_push(jsonb_build_object(
      'audience', 'admin', 'title', 'পণ্যের স্টক কম',
      'message', new.name || ' — স্টক ' || new.stock::text,
      'url', '/admin.html?edit=' || new.id::text, 'tag', 'low-stock-' || new.id::text
    ));
  end if;
  return new;
end;
$function$;
drop trigger if exists browser_push_product_events on public.products;
create trigger browser_push_product_events after insert or update of active, stock, variants on public.products
for each row execute function public.push_product_publication_restock_and_low_stock();

revoke all on function public.push_new_order_to_admins() from public, anon, authenticated;
revoke all on function public.push_order_status_to_customer() from public, anon, authenticated;
revoke all on function public.push_product_publication_restock_and_low_stock() from public, anon, authenticated;

notify pgrst, 'reload schema';

                     then (old_variant.value->>'stock')::integer > 5 else true end
                 )
            else false end
        ), false)
      into v_variant_restock, v_variant_low_stock
      from jsonb_array_elements(new.variants) as new_variant(value)
      left join jsonb_array_elements(old.variants) as old_variant(value)
        on lower(coalesce(old_variant.value->>'name', '')) =
           lower(coalesce(new_variant.value->>'name', ''));
    elsif jsonb_typeof(new.variants) = 'array' then
      select exists (
        select 1 from jsonb_array_elements(new.variants) as variant(value)
        where case when coalesce(variant.value->>'stock', '') ~ '^[0-9]+$'
          then (variant.value->>'stock')::integer <= 5 else true end
      ) into v_variant_low_stock;
    end if;

    v_restock := v_restock or (
      new.active and old.active and v_variant_restock
    );
    v_low_stock := v_low_stock or (
      new.active and (not old.active or v_variant_low_stock)
    );
  end if;

  if v_new_publication then
    perform public.dispatch_browser_push(jsonb_build_object(
      'audience', 'visitor', 'title', 'নতুন পণ্য এসেছে', 'message', new.name,
      'url', '/product.html?id=' || new.id::text, 'tag', 'product-' || new.id::text
    ));
  elsif v_restock then
    perform public.dispatch_browser_push(jsonb_build_object(
      'audience', 'visitor', 'title', 'পণ্য আবার স্টকে এসেছে', 'message', new.name,
      'url', '/product.html?id=' || new.id::text, 'tag', 'restock-' || new.id::text
    ));
  end if;

  if v_low_stock then
    perform public.dispatch_browser_push(jsonb_build_object(
      'audience', 'admin', 'title', 'পণ্যের স্টক কম',
      'message', new.name || ' — স্টক ' || new.stock::text,
      'url', '/admin.html?edit=' || new.id::text, 'tag', 'low-stock-' || new.id::text
    ));
  end if;
  return new;
end;
$function$;
drop trigger if exists browser_push_product_events on public.products;
create trigger browser_push_product_events after insert or update of active, stock, variants on public.products
for each row execute function public.push_product_publication_restock_and_low_stock();

revoke all on function public.push_new_order_to_admins() from public, anon, authenticated;
revoke all on function public.push_order_status_to_customer() from public, anon, authenticated;
revoke all on function public.push_product_publication_restock_and_low_stock() from public, anon, authenticated;

notify pgrst, 'reload schema';
