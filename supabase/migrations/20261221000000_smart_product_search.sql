-- Server-side storefront query, pagination and category summaries.
-- SECURITY INVOKER keeps the caller's existing products/RLS visibility.
-- This migration is committed for review and is not applied to the hosted project.

CREATE COLLATION IF NOT EXISTS public.storefront_name_numeric
  (provider = icu, locale = 'en-u-kn-true-ks-level1', deterministic = false);

CREATE INDEX IF NOT EXISTS products_active_storefront_created_idx
  ON public.products (created_at DESC, id)
  WHERE active IS TRUE;

CREATE INDEX IF NOT EXISTS product_bike_compatibility_model_product_idx
  ON public.product_bike_compatibility (bike_model_id, product_id);

-- Smart search normalizer: lowercase, collapse whitespace, map common
-- Bengali/English product words and a few frequent misspellings.
CREATE OR REPLACE FUNCTION public.normalize_storefront_search(p_input text)
RETURNS text
LANGUAGE sql
IMMUTABLE
SET search_path = ''
AS $function$
  SELECT lower(btrim(regexp_replace(
    regexp_replace(
      regexp_replace(
        regexp_replace(
          regexp_replace(
            regexp_replace(coalesce(p_input, ''), '\s+', ' ', 'g'),
            'brake|braek|break', 'ব্রেক', 'gi'),
          'bike|baike', 'বাইক', 'gi'),
        'tyre|tire', 'টায়ার', 'gi'),
      'oil', 'অয়েল', 'gi'),
    'helmet', 'হেলমেট', 'gi')
  ));
$function$;

CREATE OR REPLACE FUNCTION public.get_storefront_products_page(
  p_search text DEFAULT '',
  p_categories text[] DEFAULT NULL,
  p_bike_model_id bigint DEFAULT NULL,
  p_bike_model_name text DEFAULT NULL,
  p_universal_only boolean DEFAULT false,
  p_wishlist_only boolean DEFAULT false,
  p_wishlist_ids uuid[] DEFAULT '{}'::uuid[],
  p_sort text DEFAULT 'default',
  p_page integer DEFAULT 1,
  p_page_size integer DEFAULT 24
)
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = ''
AS $function$
  WITH args AS (
    SELECT
      greatest(coalesce(p_page, 1), 1) AS page_number,
      least(greatest(coalesce(p_page_size, 24), 1), 48) AS page_size,
      lower(coalesce(p_sort, 'default')) AS sort_mode,
      public.normalize_storefront_search(p_search) AS search_term,
      lower(btrim(coalesce(p_bike_model_name, ''))) AS bike_model_name,
      coalesce(p_wishlist_ids, '{}'::uuid[]) AS saved_ids
  ),
  filtered AS (
    SELECT
      p.id,
      p.name,
      p.price,
      p.category,
      p.stock,
      p.compatibility,
      p.description,
      p.image_url,
      p.images,
      p.variants,
      p.created_at,
      coalesce(variant_prices.distinct_price_count, 0) AS variant_price_count,
      variant_prices.min_variant_price,
      variant_prices.max_variant_price
    FROM public.products AS p
    CROSS JOIN args
    LEFT JOIN LATERAL (
      SELECT
        count(DISTINCT parsed.price)::integer AS distinct_price_count,
        min(parsed.price) AS min_variant_price,
        max(parsed.price) AS max_variant_price
      FROM (
        SELECT
          CASE
            WHEN coalesce(variant.value ->> 'price', '') ~ '^[0-9]+([.][0-9]+)?$'
              THEN (variant.value ->> 'price')::numeric
            ELSE NULL
          END AS price
        FROM jsonb_array_elements(
          CASE
            WHEN jsonb_typeof(p.variants) = 'array' THEN p.variants
            ELSE '[]'::jsonb
          END
        ) AS variant(value)
        WHERE nullif(btrim(variant.value ->> 'name'), '') IS NOT NULL
      ) AS parsed
      WHERE parsed.price IS NOT NULL
    ) AS variant_prices ON true
    WHERE p.active IS TRUE
      AND (
        args.search_term = ''
        OR strpos(
          public.normalize_storefront_search(concat_ws(' ', p.name, p.category, p.compatibility, p.description)),
          args.search_term
        ) > 0
        OR EXISTS (
          SELECT 1
          FROM regexp_split_to_table(args.search_term, '\s+') AS token
          WHERE btrim(token) <> ''
            AND strpos(
              public.normalize_storefront_search(concat_ws(' ', p.name, p.category, p.compatibility, p.description)),
              btrim(token)
            ) > 0
        )
      )
      AND (
        p_categories IS NULL
        OR p.category = ANY(p_categories)
      )
      AND (
        NOT coalesce(p_wishlist_only, false)
        OR p.id = ANY(args.saved_ids)
      )
      AND (
        NOT coalesce(p_universal_only, false)
        OR EXISTS (
          SELECT 1
          FROM unnest(regexp_split_to_array(coalesce(p.compatibility, ''), '[,/|;]+')) AS token(value)
          WHERE lower(btrim(token.value)) = 'universal'
        )
      )
      AND (
        (p_bike_model_id IS NULL AND args.bike_model_name = '')
        OR EXISTS (
          SELECT 1
          FROM public.product_bike_compatibility AS compatibility
          WHERE compatibility.product_id = p.id
            AND compatibility.bike_model_id = p_bike_model_id
        )
        OR (
          args.bike_model_name <> ''
          AND EXISTS (
            SELECT 1
            FROM unnest(regexp_split_to_array(coalesce(p.compatibility, ''), '[,/|;]+')) AS token(value)
            WHERE lower(btrim(token.value)) IN ('universal', args.bike_model_name)
          )
        )
        OR (
          args.bike_model_name = ''
          AND EXISTS (
            SELECT 1
            FROM unnest(regexp_split_to_array(coalesce(p.compatibility, ''), '[,/|;]+')) AS token(value)
            WHERE lower(btrim(token.value)) = 'universal'
          )
        )
      )
  ),
  totals AS (
    SELECT count(*)::integer AS total_count FROM filtered
  ),
  page_rows AS (
    SELECT filtered.*
    FROM filtered
    CROSS JOIN args
    ORDER BY
      CASE
        WHEN args.sort_mode = 'price-asc'
          THEN CASE WHEN filtered.variant_price_count > 1 THEN filtered.min_variant_price ELSE filtered.price END
      END ASC NULLS LAST,
      CASE
        WHEN args.sort_mode = 'price-desc'
          THEN CASE WHEN filtered.variant_price_count > 1 THEN filtered.max_variant_price ELSE filtered.price END
      END DESC NULLS LAST,
      CASE WHEN args.sort_mode = 'oldest' THEN filtered.created_at END ASC NULLS LAST,
      CASE WHEN args.sort_mode IN ('default', 'newest', 'oldest') THEN filtered.created_at END DESC NULLS LAST,
      CASE WHEN args.sort_mode = 'name-asc' THEN coalesce(filtered.name, '') COLLATE public.storefront_name_numeric END ASC NULLS LAST,
      CASE WHEN args.sort_mode = 'name-desc' THEN coalesce(filtered.name, '') COLLATE public.storefront_name_numeric END DESC NULLS LAST,
      filtered.created_at DESC NULLS LAST,
      filtered.id ASC
    LIMIT (SELECT page_size FROM args)
    OFFSET ((SELECT page_number FROM args) - 1) * (SELECT page_size FROM args)
  )
  SELECT jsonb_build_object(
    'total_count', totals.total_count,
    'page', args.page_number,
    'page_size', args.page_size,
    'products',
    coalesce(
      (
        SELECT jsonb_agg(
          jsonb_build_object(
            'id', page_rows.id,
            'name', page_rows.name,
            'price', page_rows.price,
            'category', page_rows.category,
            'stock', page_rows.stock,
            'compatibility', page_rows.compatibility,
            'description', page_rows.description,
            'image_url', page_rows.image_url,
            'images', page_rows.images,
            'variants', page_rows.variants,
            'created_at', page_rows.created_at
          )
          ORDER BY
            CASE
              WHEN args.sort_mode = 'price-asc'
                THEN CASE WHEN page_rows.variant_price_count > 1 THEN page_rows.min_variant_price ELSE page_rows.price END
            END ASC NULLS LAST,
            CASE
              WHEN args.sort_mode = 'price-desc'
                THEN CASE WHEN page_rows.variant_price_count > 1 THEN page_rows.max_variant_price ELSE page_rows.price END
            END DESC NULLS LAST,
            CASE WHEN args.sort_mode = 'oldest' THEN page_rows.created_at END ASC NULLS LAST,
            CASE WHEN args.sort_mode IN ('default', 'newest', 'oldest') THEN page_rows.created_at END DESC NULLS LAST,
            CASE WHEN args.sort_mode = 'name-asc' THEN coalesce(page_rows.name, '') COLLATE public.storefront_name_numeric END ASC NULLS LAST,
            CASE WHEN args.sort_mode = 'name-desc' THEN coalesce(page_rows.name, '') COLLATE public.storefront_name_numeric END DESC NULLS LAST,
            page_rows.created_at DESC NULLS LAST,
            page_rows.id ASC
        )
        FROM page_rows
      ),
      '[]'::jsonb
    )
  )
  FROM args
  CROSS JOIN totals;
$function$;

CREATE OR REPLACE FUNCTION public.get_storefront_category_stats()
RETURNS TABLE (
  category text,
  product_count bigint,
  image_url text
)
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = ''
AS $function$
  SELECT
    grouped.category,
    grouped.product_count,
    (
      SELECT coalesce(nullif(photo.image_url, ''), nullif(photo.images[1], ''))
      FROM public.products AS photo
      WHERE photo.active IS TRUE
        AND coalesce(photo.category, '') = grouped.category
        AND (
          nullif(photo.image_url, '') IS NOT NULL
          OR nullif(photo.images[1], '') IS NOT NULL
        )
      ORDER BY photo.created_at DESC NULLS LAST, photo.id
      LIMIT 1
    ) AS image_url
  FROM (
    SELECT
      coalesce(p.category, '') AS category,
      count(*) AS product_count
    FROM public.products AS p
    WHERE p.active IS TRUE
    GROUP BY coalesce(p.category, '')
  ) AS grouped
  ORDER BY grouped.category;
$function$;

REVOKE ALL ON FUNCTION public.get_storefront_products_page(
  text, text[], bigint, text, boolean, boolean, uuid[], text, integer, integer
) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_storefront_products_page(
  text, text[], bigint, text, boolean, boolean, uuid[], text, integer, integer
) TO anon, authenticated;

REVOKE ALL ON FUNCTION public.get_storefront_category_stats() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_storefront_category_stats() TO anon, authenticated;
