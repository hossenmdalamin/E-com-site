-- Regression tests for server-side storefront pagination, filters and sorting.
create extension if not exists pgtap with schema extensions;

begin;
select plan(15);

insert into public.bike_models(name, brand)
values ('Pagination Test Bike', 'Honda')
on conflict do nothing;

insert into public.products(id, name, price, category, stock, compatibility, active, variants, created_at)
values
 ('50000000-0000-4000-8000-000000000001','Fixture Search Part 10','700','Pagination Test',5,'Pagination Test Bike',true,
  '[{"name":"Low","price":1200,"stock":2},{"name":"High","price":1500,"stock":3}]'::jsonb,'2026-12-15T00:00:00Z'),
 ('50000000-0000-4000-8000-000000000002','Fixture Search Part 2','700','Pagination Test',5,'Universal',true,
  '[]'::jsonb,'2026-12-16T00:00:00Z'),
 ('50000000-0000-4000-8000-000000000003','Fixture Search Part 3','500','Pagination Other',5,'',true,
  '[]'::jsonb,'2026-12-17T00:00:00Z');

select is(
  (public.get_storefront_products_page(p_search => 'Fixture Search')->>'total_count')::integer,
  3,
  'search count includes all matching active products'
);

select is(
  jsonb_array_length(public.get_storefront_products_page(
    p_search => 'Fixture Search', p_page => 1, p_page_size => 2
  )->'products'),
  2,
  'first page returns the requested page size'
);

select is(
  jsonb_array_length(public.get_storefront_products_page(
    p_search => 'Fixture Search', p_page => 2, p_page_size => 2
  )->'products'),
  1,
  'second page returns the remaining row'
);

select is(
  (public.get_storefront_products_page(
    p_search => 'Fixture Search', p_categories => ARRAY['Pagination Test']::text[]
  )->>'total_count')::integer,
  2,
  'category filter returns only products in the selected category'
);

select is(
  (public.get_storefront_products_page(
    p_search => 'Fixture Search', p_bike_model_id => (select id from public.bike_models where name = 'Pagination Test Bike'), p_bike_model_name => 'Pagination Test Bike'
  )->>'total_count')::integer,
  2,
  'bike-model filter also preserves Universal compatibility'
);

select is(
  (public.get_storefront_products_page(
    p_search => 'Fixture Search', p_universal_only => true
  )->>'total_count')::integer,
  1,
  'Universal-only filter returns only Universal compatible products'
);

select is(
  (public.get_storefront_products_page(
    p_search => 'Fixture Search',
    p_wishlist_only => true,
    p_wishlist_ids => ARRAY['50000000-0000-4000-8000-000000000002']::uuid[]
  )->>'total_count')::integer,
  1,
  'wishlist-only filter uses only saved product identifiers'
);

select is(
  public.get_storefront_products_page(
    p_search => 'Fixture Search', p_sort => 'price-asc'
  )->'products'->2->>'id',
  '50000000-0000-4000-8000-000000000001',
  'ascending variant price sort uses the lowest named variant price'
);

select is(
  public.get_storefront_products_page(
    p_search => 'Fixture Search', p_sort => 'price-desc'
  )->'products'->0->>'id',
  '50000000-0000-4000-8000-000000000001',
  'descending variant price sort uses the highest named variant price'
);

select is(
  public.get_storefront_products_page(
    p_search => 'Fixture Search', p_sort => 'name-asc'
  )->'products'->0->>'id',
  '50000000-0000-4000-8000-000000000002',
  'name sorting preserves natural numeric order (Part 2 before Part 10)'
);

select is(
  (
    select stats.product_count::integer
    from public.get_storefront_category_stats() AS stats
    where stats.category = 'Pagination Test'
  ),
  2,
  'category summary counts all active products, not just the current page'
);

select ok(
  has_function_privilege('anon',
    'public.get_storefront_products_page(text,text[],bigint,text,boolean,boolean,uuid[],text,integer,integer)',
    'EXECUTE'
  ),
  'anonymous storefront clients may execute the read-only page function'
);

select ok(
  has_function_privilege('authenticated',
    'public.get_storefront_products_page(text,text[],bigint,text,boolean,boolean,uuid[],text,integer,integer)',
    'EXECUTE'
  ),
  'authenticated storefront clients may execute the read-only page function'
);

select ok(
  not (select prosecdef from pg_proc
       where oid = 'public.get_storefront_products_page(text,text[],bigint,text,boolean,boolean,uuid[],text,integer,integer)'::regprocedure),
  'storefront query function runs as SECURITY INVOKER'
);

select ok(
  (select indexdef like '%(bike_model_id, product_id)%'
   from pg_indexes
   where schemaname='public'
     and indexname='product_bike_compatibility_model_product_idx'),
  'reverse bike compatibility index exists'
);

select * from finish();
rollback;
