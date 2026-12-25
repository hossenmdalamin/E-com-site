import * as WebPush from "npm:@portable/web-push@0.1.0";

const URL_BASE = (Deno.env.get("SUPABASE_URL") || "").replace(/\/$/, "");
const ANON_KEY = Deno.env.get("SUPABASE_ANON_KEY") || "";
const SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
const VAPID_PUBLIC = Deno.env.get("VAPID_PUBLIC_KEY") || "";
const VAPID_PRIVATE = Deno.env.get("VAPID_PRIVATE_KEY") || "";
const VAPID_SUBJECT = Deno.env.get("VAPID_SUBJECT") || "";
const WEBHOOK_SECRET = Deno.env.get("PUSH_WEBHOOK_SECRET") || "";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-push-webhook-secret",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Cache-Control": "no-store",
};
const reply = (data: unknown, status = 200) => new Response(JSON.stringify(data), {
  status, headers: { ...CORS, "Content-Type": "application/json; charset=utf-8" },
});

function sameSecret(a: string, b: string) {
  if (!a || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

async function dbRequest(path: string, init: RequestInit = {}) {
  if (!URL_BASE || !SERVICE_KEY) throw new Error("Supabase server secrets are incomplete.");
  const headers = new Headers(init.headers);
  headers.set("apikey", SERVICE_KEY);
  headers.set("Authorization", "Bearer " + SERVICE_KEY);
  if (init.body && !headers.has("Content-Type")) headers.set("Content-Type", "application/json");
  const response = await fetch(URL_BASE + "/rest/v1/" + path, { ...init, headers });
  if (!response.ok) {
    const details = (await response.text()).slice(0, 250);
    throw new Error("Supabase request failed (" + response.status + "): " + details);
  }
  if (response.status === 204) return null;
  const text = await response.text();
  return text ? JSON.parse(text) : null;
}

async function currentUser(request: Request) {
  const token = (request.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "").trim();
  if (!token || !ANON_KEY) throw new Error("Admin login required.");
  const response = await fetch(URL_BASE + "/auth/v1/user", {
    headers: { apikey: ANON_KEY, Authorization: "Bearer " + token },
  });
  if (!response.ok) throw new Error("Admin session is invalid or expired.");
  return await response.json() as { id: string };
}

async function requireAdmin(request: Request) {
  const user = await currentUser(request);
  const profiles = await dbRequest(
    "profiles?select=role&id=eq." + encodeURIComponent(user.id) + "&limit=1",
  ) as Array<{ role: string }>;
  if (!profiles?.some((p) => p.role === "admin" || p.role === "main_admin")) {
    throw new Error("এই অ্যাকাউন্টটি অনুমোদিত Admin নয়।");
  }
  return user;
}

function validSubscription(input: unknown) {
  if (!input || typeof input !== "object") throw new Error("Push subscription পাওয়া যায়নি।");
  const sub = input as { endpoint?: string; keys?: { p256dh?: string; auth?: string } };
  let endpoint: URL;
  try { endpoint = new URL(String(sub.endpoint || "")); }
  catch { throw new Error("Push endpoint সঠিক নয়।"); }
  if (endpoint.protocol !== "https:" || !sub.keys?.p256dh || !sub.keys?.auth) {
    throw new Error("Push subscription-এর তথ্য অসম্পূর্ণ।");
  }
  return { endpoint: endpoint.toString(), subscription: sub };
}

async function verifyOrder(orderId: string, phone: string) {
  if (!/^\d{1,18}$/.test(orderId) || !/^01[3-9]\d{8}$/.test(phone)) {
    throw new Error("সঠিক Order ID ও ১১ সংখ্যার মোবাইল নম্বর দিন।");
  }
  const rows = await dbRequest("rpc/track_public_order", {
    method: "POST",
    body: JSON.stringify({ p_order_id: orderId, p_phone: phone }),
  }) as Array<{ order_id: string }>;
  if (!Array.isArray(rows) || !rows.some((row) => String(row.order_id) === orderId)) {
    throw new Error("Order ID ও ফোন নম্বরের তথ্য মেলেনি।");
  }
}

async function deleteEndpoint(endpoint: string, audience: string, orderId?: string) {
  let path = "push_subscriptions?endpoint=eq." + encodeURIComponent(endpoint) +
    "&audience=eq." + encodeURIComponent(audience);
  if (orderId) path += "&order_id=eq." + encodeURIComponent(orderId);
  await dbRequest(path, { method: "DELETE", headers: { Prefer: "return=minimal" } });
}

async function subscribe(request: Request, body: Record<string, unknown>) {
  const audience = String(body.audience || "");
  if (!["admin", "customer", "visitor"].includes(audience)) throw new Error("Notification audience সঠিক নয়।");
  const { endpoint, subscription } = validSubscription(body.subscription);
  let userId: string | null = null;
  let orderId: string | null = null;

  if (audience === "admin") {
    userId = (await requireAdmin(request)).id;
    await deleteEndpoint(endpoint, "admin");
  } else if (audience === "customer") {
    orderId = String(body.orderId || "");
    await verifyOrder(orderId, String(body.phone || ""));
    await deleteEndpoint(endpoint, "customer", orderId);
  } else {
    await deleteEndpoint(endpoint, "visitor");
  }

  await dbRequest("push_subscriptions", {
    method: "POST",
    headers: { Prefer: "return=minimal" },
    body: JSON.stringify({
      endpoint, subscription, audience, user_id: userId, order_id: orderId,
      updated_at: new Date().toISOString(),
    }),
  });
  return { success: true, audience };
}

async function removeSubscription(request: Request, body: Record<string, unknown>) {
  const audience = String(body.audience || "");
  const { endpoint } = validSubscription(body.subscription);
  if (audience === "admin") {
    const user = await requireAdmin(request);
    await dbRequest(
      "push_subscriptions?endpoint=eq." + encodeURIComponent(endpoint) +
        "&audience=eq.admin&user_id=eq." + encodeURIComponent(user.id),
      { method: "DELETE", headers: { Prefer: "return=minimal" } },
    );
  } else if (audience === "customer") {
    const orderId = String(body.orderId || "");
    await verifyOrder(orderId, String(body.phone || ""));
    await deleteEndpoint(endpoint, "customer", orderId);
  } else if (audience === "visitor") {
    await deleteEndpoint(endpoint, "visitor");
  } else throw new Error("Notification audience সঠিক নয়।");
  return { success: true };
}

async function renewSubscription(body: Record<string, unknown>) {
  const oldEndpoint = String(body.oldEndpoint || "");
  const parsedOld = new URL(oldEndpoint);
  if (parsedOld.protocol !== "https:") throw new Error("Old push endpoint is invalid.");
  const { endpoint, subscription } = validSubscription(body.subscription);
  const existing = await dbRequest(
    "push_subscriptions?select=id&endpoint=eq." + encodeURIComponent(oldEndpoint),
  ) as Array<{ id: string }>;
  if (!existing?.length) return { success: true, updated: 0 };
  await dbRequest(
    "push_subscriptions?endpoint=eq." + encodeURIComponent(oldEndpoint),
    {
      method: "PATCH",
      headers: { Prefer: "return=minimal" },
      body: JSON.stringify({ endpoint, subscription, updated_at: new Date().toISOString() }),
    },
  );
  return { success: true, updated: existing.length };
}

async function getAllRows(path: string, pageSize = 500) {
  const all: Array<Record<string, unknown>> = [];
  let offset = 0;
  while (true) {
    const page = await dbRequest(path + "&limit=" + pageSize + "&offset=" + offset) as Array<Record<string, unknown>>;
    if (!Array.isArray(page) || page.length === 0) break;
    all.push(...page);
    if (page.length < pageSize) break;
    offset += pageSize;
  }
  return all;
}

async function subscriptionsFor(note: Record<string, unknown>) {
  const audience = String(note.audience || "");
  if (audience === "visitor") {
    return await getAllRows("push_subscriptions?select=id,endpoint,subscription,user_id&audience=eq.visitor");
  }
  if (audience === "customer") {
    const id = String(note.orderId || "");
    if (!/^\d{1,18}$/.test(id)) return [];
    return await getAllRows("push_subscriptions?select=id,endpoint,subscription,user_id&audience=eq.customer&order_id=eq." + encodeURIComponent(id));
  }
  if (audience === "admin") {
    const rows = await getAllRows("push_subscriptions?select=id,endpoint,subscription,user_id&audience=eq.admin");
    const ids = [...new Set(rows.map((r) => String(r.user_id || "")).filter(Boolean))];
    if (!ids.length) return [];
    const profiles = await dbRequest("profiles?select=id,role&id=in.(" + ids.join(",") + ")") as Array<{id:string;role:string}>;
    const active = new Set(profiles.filter((p) => p.role === "admin" || p.role === "main_admin").map((p) => p.id));
    return rows.filter((r) => active.has(String(r.user_id || "")));
  }
  return [];
}

async function dispatch(note: Record<string, unknown>) {
  if (!VAPID_PUBLIC || !VAPID_PRIVATE || !VAPID_SUBJECT) throw new Error("VAPID secrets are not configured.");
  const vapid = { subject: VAPID_SUBJECT, publicKey: VAPID_PUBLIC, privateKey: VAPID_PRIVATE };
  const audience = String(note.audience || "");
  const rows = await subscriptionsFor(note);
  const requestedPath = String(note.url || "/");
  const safeUrl = requestedPath.startsWith("/") && !requestedPath.startsWith("//") ? requestedPath : "/";
  const payload = JSON.stringify({
    title: String(note.title || "Parts Market").slice(0, 80),
    body: String(note.message || "").slice(0, 180),
    url: safeUrl,
    tag: String(note.tag || "parts-market-" + audience).slice(0, 100),
  });
  let sent = 0, expired = 0, failed = 0;
  for (let i = 0; i < rows.length; i += 20) {
    await Promise.all(rows.slice(i, i + 20).map(async (row) => {
      try {
        const result = await WebPush.send({
          subscription: row.subscription as WebPush.Subscription,
          payload,
          vapid,
          ttl: 3600,
          urgency: "high",
        });
        if (result.kind === "gone") {
          try {
            await dbRequest("push_subscriptions?endpoint=eq." + encodeURIComponent(String(row.endpoint || "")), {
              method: "DELETE", headers: { Prefer: "return=minimal" },
            });
            expired++;
          } catch {
            failed++;
            console.error("Expired push endpoint cleanup failed.");
          }
        } else {
          sent++;
        }
      } catch (error) {
        if (error instanceof WebPush.InvalidInputError) {
          try {
            await dbRequest("push_subscriptions?endpoint=eq." + encodeURIComponent(String(row.endpoint || "")), {
              method: "DELETE", headers: { Prefer: "return=minimal" },
            });
            expired++;
          } catch {
            failed++;
            console.error("Invalid push subscription cleanup failed.");
          }
        } else {
          failed++;
          console.error("Push delivery failed:", error instanceof Error ? error.message : "unknown error");
        }
      }
    }));
  }
  return { audience, subscriptions: rows.length, sent, expired, failed };
}

Deno.serve(async (request: Request) => {
  if (request.method === "OPTIONS") return new Response("ok", { headers: CORS });
  try {
    if (request.method === "GET") {
      const url = new URL(request.url);
      if (url.searchParams.get("action") !== "public-key" || !VAPID_PUBLIC) return reply({ error: "Push public key is not configured." }, 503);
      return reply({ publicKey: VAPID_PUBLIC });
    }
    if (request.method !== "POST") return reply({ error: "Method not allowed." }, 405);
    const body = await request.json() as Record<string, unknown>;
    const action = String(body.action || "");
    if (action === "dispatch") {
      const secret = request.headers.get("x-push-webhook-secret") || "";
      if (!WEBHOOK_SECRET || !sameSecret(secret, WEBHOOK_SECRET)) return reply({ error: "Webhook authentication failed." }, 401);
      const note = body.notification as Record<string, unknown>;
      if (!note || !["admin", "customer", "visitor"].includes(String(note.audience || ""))) return reply({ error: "Invalid notification payload." }, 400);
      return reply(await dispatch(note));
    }
    if (action === "subscribe") return reply(await subscribe(request, body));
    if (action === "renew") return reply(await renewSubscription(body));
    if (action === "unsubscribe") return reply(await removeSubscription(request, body));
    return reply({ error: "Unknown action." }, 400);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Notification request failed.";
    const status = /Admin login|required|session is invalid|অনুমোদিত Admin|Order ID|মোবাইল নম্বর/.test(message) ? 403 : 400;
    return reply({ error: message }, status);
  }
});
