# Browser/OS Push Notification Setup

এই feature Supabase Edge Function, Supabase Vault এবং Postgres pg_net ব্যবহার করে। Edge Function Deno-compatible @portable/web-push package ব্যবহার করে Web Push encryption ও VAPID signing করে। Browser-এ কোনো VAPID private key, webhook secret বা service-role key রাখা হয় না।

## Notification আচরণ

- **Admin:** নতুন order হলে order number ও total price-সহ notification; click করলে admin.html?order=<id> খুলে login শেষে সেই order-এর details দেখায়। Active product-এর base stock বা colour variant stock ৫ বা কমে নামলে stock alert যায়।
- **Customer:** Order confirmation page-এর আলাদা button দিয়ে একটি নির্দিষ্ট order-এর জন্য subscribe করে। Order-এর status Confirmed, Shipped, Delivered বা Cancelled হলে শুধু ওই order-এর subscription-এ notification যায়। Click করলে track.html?order_id=<id> খোলে; নিরাপত্তার জন্য customer-কে ফোন নম্বর দিয়ে tracking যাচাই করতে হবে।
- **Visitor:** Storefront-এর button দিয়ে login ছাড়াই subscribe করে। নতুন active product প্রকাশ/active হওয়া এবং stock ০ থেকে আবার available হলে notification যায়। সাধারণ product edit-এ notification যায় না।

## 1. Database migration

Supabase Dashboard → SQL Editor-এ নিচের migration file সম্পূর্ণ চালান:
supabase/migrations/20261225190000_browser_push_notifications.sql

Migration push subscription table, RLS, event triggers এবং Vault থেকে Edge Function-এ asynchronous dispatch তৈরি করে।

## 2. VAPID keys তৈরি

বিশ্বস্ত Node.js পরিবেশে চালান:

~~~bash
npx --yes web-push@3.6.7 generate-vapid-keys --json
~~~

ফলাফলের publicKey ও privateKey আলাদা করে রাখুন। Private key কখনো GitHub, config.js, HTML বা browser code-এ commit করবেন না।

Webhook secret তৈরি করুন:

~~~bash
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
~~~

## 3. Supabase Edge Function secrets

Supabase Dashboard → Edge Functions → Secrets-এ নিচের secret যোগ করুন:

- **VAPID_PUBLIC_KEY** = generated public key
- **VAPID_PRIVATE_KEY** = generated private key
- **VAPID_SUBJECT** = support email-সহ mailto: address
- **PUSH_WEBHOOK_SECRET** = উপরের random secret
- **SUPABASE_SERVICE_ROLE_KEY** = Supabase project-এর server-side service-role key

SUPABASE_URL ও SUPABASE_ANON_KEY Supabase Edge Runtime-এ সাধারণত predefined থাকে; deployment environment-এ না থাকলে Dashboard secrets-এ সেগুলোও যোগ করুন। Service-role key কখনো frontend-এ দেবেন না।

## 4. Supabase Vault secrets

Supabase SQL Editor-এ একবার চালান। PUSH_WEBHOOK_SECRET-এ Edge Function secret-এর সঙ্গে হুবহু একই মান দিন।

~~~sql
select vault.create_secret(
  'https://yxptguaexcanlmvomlny.supabase.co/functions/v1/push-notifications',
  'push_notification_function_url'
);

select vault.create_secret(
  'PASTE_THE_SAME_PUSH_WEBHOOK_SECRET_HERE',
  'push_notification_webhook_secret'
);
~~~

এই মানগুলো migration-এ রাখা হয়নি। যদি এই নামে Vault secret আগে থেকেই থাকে, create_secret আবার চালাবেন না—existing secret-এর value update করুন। Secret rotate করলে Vault-এর সংশ্লিষ্ট secret-ও update করতে হবে।

## 5. Edge Function deploy

Supabase CLI-তে সঠিক production project link করে চালান (project ref এই repository-র Supabase config থেকে যাচাই করা):

~~~bash
supabase link --project-ref yxptguaexcanlmvomlny
supabase functions deploy push-notifications --no-verify-jwt
~~~

supabase/config.toml-এ এই function-এর verify_jwt = false নির্ধারিত আছে, কারণ function নিজেই admin JWT যাচাই করে এবং database webhook-এর জন্য আলাদা shared secret যাচাই করে।

## 6. Browser verification

1. HTTPS-এ storefront খুলুন।
2. Product update notification চালু করুন button চাপুন এবং browser permission Allow করুন।
3. Admin panel-এ login করে Notification চালু করুন button চাপুন।
4. Test order তৈরি করুন; প্রতিটি subscribed authorized admin device-এ নতুন order notification আসার কথা।
5. Order status Confirmed/Shipped/Delivered/Cancelled করুন; কেবল ঐ order-এর customer subscription notification পাবে।
6. নতুন active product তৈরি/active করুন; visitor notification আসার কথা।
7. Active product-এর stock ০ থেকে ১ বা তার বেশি করুন; visitor restock notification আসার কথা।
8. Active product-এর নাম/দাম/বিবরণ edit করে নিশ্চিত করুন visitor notification যায় না।
9. Active product-এর base stock বা colour variant stock ৬ থেকে ৫ করুন; admin low-stock alert আসার কথা।
10. Notification click করে exact order/product/tracking destination যাচাই করুন।
11. Browser permission Deny করে button চাপুন; পরিষ্কার error এবং Settings থেকে Allow করার retry নির্দেশনা আসে কি না দেখুন।
12. Admin logout করে non-admin account দিয়ে subscription request করলে server যেন reject করে; আবার authorized admin login করে subscribe করুন।
13. Browser push endpoint expire/rotate হলে pushsubscriptionchange handler নতুন subscription server-এ update করে কি না পরীক্ষা করুন।
14. Push provider বা network failure ঘটিয়ে নিশ্চিত করুন checkout, product save এবং order status update rollback হয় না।

## Architecture note

এই implementation Supabase Edge Function + Supabase Vault ব্যবহার করে। তাই PUSH_WEBHOOK_SECRET Supabase Edge Function Secrets এবং Supabase Vault—দুই জায়গায় একই মানে রাখতে হবে। শুধু Cloudflare Pages environment variable-এ secret রাখলে Supabase Edge Function সেটি পাবে না। Cloudflare Pages এখানে storefront preview/hosting-এর জন্য; notification dispatch Supabase-এ হয়।

## Security and operational notes

- Subscription table-এ RLS enabled; anon ও authenticated-এর table access revoke করা আছে। শুধু Edge Function-এর service-role client এটি পরিচালনা করে।
- Customer subscription save করার আগে track_public_order(order_id, phone) RPC দিয়ে order ID ও phone মিলিয়ে দেখা হয়।
- Admin subscription save করার আগে Supabase Auth user ও profiles.role যাচাই করা হয়; push পাঠানোর সময়ও admin role পুনরায় যাচাই করা হয়।
- Push provider 404 বা 410 দিলে endpoint-এর subscription row মুছে ফেলা হয়। Browser endpoint rotate করলে service worker-এর pushsubscriptionchange event নতুন subscription server-এ update করার চেষ্টা করে; browser support না থাকলে notification button আবার চাপুন।
- Push dispatch asynchronous; push provider ব্যর্থ হলেও checkout, product save বা order status update rollback হবে না।
- Browser permission denied হলে ব্যবহারকারীকে browser/site settings থেকে permission Allow করতে হবে।
- Repository-তে code ও migration যোগ করলেই production push চালু হবে না। Migration, Vault values, Edge Function secrets এবং deploy—চারটি setup step সম্পন্ন করতে হবে।
