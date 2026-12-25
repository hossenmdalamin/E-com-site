import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (path) => readFileSync(new URL("../" + path, import.meta.url), "utf8");

test("service worker handles push display and click routing", () => {
  const source = read("sw.js");
  assert.match(source, /addEventListener\(["']push["']/);
  assert.match(source, /addEventListener\(["']notificationclick["']/);
  assert.match(source, /openWindow|\.navigate\(/);
  assert.match(source, /addEventListener\([\"']pushsubscriptionchange[\"']/);
});

test("storefront exposes visitor subscription and customer order event", () => {
  const html = read("index.html");
  const app = read("app.js");
  const push = read("push-notifications.js");
  assert.match(html, /id="productPushBell"/);
  assert.match(html, /id="productPushModal"/);
  assert.match(html, /id="enableProductPush"/);
  assert.match(push, /productPushBell/);
  assert.match(push, /pm:languagechange/);
  assert.match(app, /pm:order-created/);
  assert.match(push, /enable\("customer"/);
  assert.match(push, /Order update notification চালু করুন/);
});

test("admin subscription is authenticated and order deep link is supported", () => {
  const html = read("admin.html");
  const admin = read("admin.js");
  const edge = read("supabase/functions/push-notifications/index.ts");
  const track = read("track.js");
  assert.match(html, /id="enableAdminPush"/);
  assert.match(html, /id="page-settings"[\\s\\S]*id="enableAdminPush"/);
  const topbarStart = html.indexOf('<header class="topbar"');
  const topbarEnd = html.indexOf('</header>', topbarStart) + '</header>'.length;
  assert.doesNotMatch(html.slice(topbarStart, topbarEnd), /enableAdminPush/);
  assert.match(admin, /get\('order'\)/);
  assert.match(edge, /requireAdmin/);
  assert.match(edge, /profiles\?select=role/);
  assert.match(edge, /renewSubscription/);
  assert.match(edge, /@portable\/web-push/);
  assert.match(track, /orderFromNotification/);
});

test("database routes only the intended event audiences", () => {
  const sql = read("supabase/migrations/20261225190000_browser_push_notifications.sql");
  assert.match(sql, /after insert on public\.orders/i);
  assert.match(sql, /after update of status on public\.orders/i);
  assert.match(sql, /old\.stock = 0 and new\.stock > 0/i);
  assert.match(sql, /new\.stock <= 5/i);
  assert.match(sql, /update of active, stock, variants/i);
  assert.match(sql, /push_notification_function_url/);
  assert.match(sql, /push_notification_webhook_secret/);
  assert.match(sql, /references auth\.users\(id\)/i);
  assert.match(sql, /drop constraint if exists push_subscriptions_endpoint_key/i);
  assert.match(sql, /drop function if exists public\.push_product_publication_and_restock/i);
  assert.match(sql, /revoke all on table public\.push_subscriptions from public, anon, authenticated/i);
});
