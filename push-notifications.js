(function () {
  "use strict";
  const config = window.PM_CONFIG || {};
  const apiUrl = String(config.SUPABASE_URL || "").replace(/\/$/, "") + "/functions/v1/push-notifications";
  const anonKey = config.SUPABASE_ANON_KEY || "";
  let registrationPromise = null;

  function registerWorker() {
    if (!("serviceWorker" in navigator)) {
      registrationPromise = Promise.reject(new Error("এই browser-এ Service Worker সমর্থিত নয়।"));
      return registrationPromise;
    }
    registrationPromise = navigator.serviceWorker.register("./sw.js?v=browser-push-v1").then(async (registration) => {
      const ready = await navigator.serviceWorker.ready;
      const worker = ready.active || registration.active || registration.waiting;
      if (worker) worker.postMessage({ type: "pm:push-config", apiUrl: apiUrl, anonKey: anonKey });
      return registration;
    }).catch((error) => {
      console.error("Push service worker registration failed:", error);
      registrationPromise = null;
      throw new Error("Service Worker চালু করা যায়নি। পেজটি HTTPS সংযোগে খুলে আবার চেষ্টা করুন।");
    });
    return registrationPromise;
  }

  function decodePublicKey(value) {
    const normalized = String(value || "").replace(/-/g, "+").replace(/_/g, "/");
    const padded = normalized + "=".repeat((4 - normalized.length % 4) % 4);
    return Uint8Array.from(atob(padded), (character) => character.charCodeAt(0));
  }

  async function requestJson(url, options) {
    const response = await fetch(url, options);
    const result = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(result.error || "Notification request ব্যর্থ হয়েছে (" + response.status + ")।");
    return result;
  }

  async function enable(audience, options) {
    options = options || {};
    if (!window.isSecureContext) throw new Error("Push notification চালু করতে HTTPS ওয়েবসাইট প্রয়োজন।");
    if (!("Notification" in window) || !("PushManager" in window) || !("serviceWorker" in navigator)) {
      throw new Error("এই browser/device-এ Browser Push Notification সমর্থিত নয়।");
    }
    if (!config.SUPABASE_URL || !anonKey) throw new Error("Supabase config পাওয়া যায়নি।");

    let permission = Notification.permission;
    if (permission === "default") permission = await Notification.requestPermission();
    if (permission !== "granted") {
      throw new Error(permission === "denied"
        ? "Notification permission বন্ধ করা আছে। Browser Settings থেকে Parts Market-এর Notifications Allow করে আবার চেষ্টা করুন।"
        : "Notification permission পাওয়া যায়নি। আবার চেষ্টা করুন।");
    }

    const registration = await (registrationPromise || registerWorker());
    const activeRegistration = await navigator.serviceWorker.ready || registration;
    const keyResponse = await requestJson(apiUrl + "?action=public-key", {
      headers: { apikey: anonKey }, cache: "no-store",
    });
    if (!keyResponse.publicKey) throw new Error("Push public key পাওয়া যায়নি।");

    let subscription = await activeRegistration.pushManager.getSubscription();
    if (!subscription) {
      subscription = await activeRegistration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: decodePublicKey(keyResponse.publicKey),
      });
    }

    const payload = { action: "subscribe", audience: audience, subscription: subscription.toJSON() };
    const headers = { "Content-Type": "application/json", apikey: anonKey };
    if (audience === "admin") {
      const db = window.PMAdminDB;
      if (!db) throw new Error("Admin session পাওয়া যায়নি। আবার লগইন করুন।");
      const sessionResult = await db.auth.getSession();
      const session = sessionResult.data && sessionResult.data.session;
      if (!session || !session.access_token) throw new Error("Admin session শেষ হয়েছে। আবার লগইন করুন।");
      headers.Authorization = "Bearer " + session.access_token;
    }
    if (audience === "customer") {
      payload.orderId = String(options.orderId || "");
      payload.phone = String(options.phone || "");
      if (!payload.orderId || !payload.phone) throw new Error("Order ID ও ফোন নম্বর পাওয়া যায়নি।");
    }
    await requestJson(apiUrl, { method: "POST", headers: headers, body: JSON.stringify(payload) });
    return subscription;
  }

  function statusFor(button, message) {
    if (!button) return;
    let status = button.nextElementSibling;
    if (!status || !status.matches("[data-push-status]")) {
      status = document.createElement("small");
      status.dataset.pushStatus = "1";
      status.setAttribute("aria-live", "polite");
      status.style.cssText = "display:block;margin-top:7px;line-height:1.6;color:inherit;";
      button.after(status);
    }
    status.textContent = message;
  }

  function bindButton(id, audience) {
    const button = document.getElementById(id);
    if (!button || button.dataset.pushBound === "1") return;
    button.dataset.pushBound = "1";
    const label = button.querySelector("[data-push-label]") || button;
    const updateLabel = function () {
      if (button.dataset.pushEnabled !== "1") return;
      const language = document.documentElement.dataset.language === "en" ? "en" : "bn";
      label.textContent = language === "en" ? "Notifications are enabled" : "নোটিফিকেশন চালু আছে";
    };
    button.addEventListener("click", async function () {
      button.disabled = true;
      try {
        await enable(audience);
        button.dataset.pushEnabled = "1";
        button.disabled = false;
        updateLabel();
        statusFor(button, window.PartsMarketI18n?.t("এই browser/device-এ notification চালু হয়েছে।") || "এই browser/device-এ notification চালু হয়েছে।");
      } catch (error) {
        button.disabled = false;
        statusFor(button, error && error.message ? error.message : "Notification চালু করা যায়নি। আবার চেষ্টা করুন।");
      }
    });
    window.addEventListener("pm:languagechange", updateLabel);
  }

  bindButton("enableProductPush", "visitor");
  bindButton("enableAdminPush", "admin");

  const pushBell = document.getElementById("productPushBell");
  const pushModal = document.getElementById("productPushModal");
  if (pushBell && pushModal) {
    pushBell.addEventListener("click", function () {
      pushModal.classList.add("show");
      document.getElementById("overlay")?.classList.add("show");
    });
    pushModal.querySelectorAll('[data-close="productPushModal"]').forEach(function (button) {
      button.addEventListener("click", function () {
        pushModal.classList.remove("show");
        if (!document.querySelector(".modal.show") && !document.getElementById("cartDrawer")?.classList.contains("open")) {
          document.getElementById("overlay")?.classList.remove("show");
        }
      });
    });
  }

  window.addEventListener("pm:order-created", function (event) {
    const detail = event.detail || {};
    const orderId = String(detail.orderId || "");
    const phone = String(detail.phone || "");
    const host = document.getElementById("checkoutMessage");
    if (!orderId || !phone || !host) return;
    document.getElementById("orderPushButton")?.remove();

    const button = document.createElement("button");
    button.id = "orderPushButton";
    button.type = "button";
    button.textContent = "🔔 Order update notification চালু করুন";
    button.style.cssText = "width:100%;padding:12px;margin-top:10px;background:#fff;color:#176b35;border:1px solid #168a5a;border-radius:10px;font-size:15px;font-weight:bold;cursor:pointer;";
    button.addEventListener("click", async function () {
      button.disabled = true;
      try {
        await enable("customer", { orderId: orderId, phone: phone });
        button.disabled = false;
        button.textContent = "✓ Order update notification চালু হয়েছে · আবার চালু করুন";
        statusFor(button, "এই Order-এর Confirmed, Shipped, Delivered ও Cancelled update জানানো হবে।");
      } catch (error) {
        button.disabled = false;
        button.textContent = "🔔 আবার চালু করার চেষ্টা করুন";
        statusFor(button, error && error.message ? error.message : "Notification চালু করা যায়নি।");
      }
    });
    host.appendChild(button);
  });

  window.PMPushNotifications = { enable: enable };
  registerWorker().catch(() => {});
})();
