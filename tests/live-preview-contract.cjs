const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");

const read = name => fs.readFileSync(name, "utf8");
const admin = read("admin.html");
const themeAdmin = read("theme-admin.js");
const themeEngine = read("theme-engine.js");
const app = read("app.js");
const previewHtml = read("live-preview.html");
const previewJs = read("live-preview.js");
const previewCss = read("live-preview.css");
const productHtml = read("product.html");
const productJs = read("product.js");
const trackHtml = read("track.html");
const growth = read("store-growth.js");
const serviceWorker = read("sw.js");
const headers = read("_headers");

// Theme Studio scopes and the new-tab link.
assert.ok(admin.includes('id="themeOpenLivePreview"'));
assert.ok(admin.includes('href="./live-preview" target="_blank" rel="noopener noreferrer"'));
for (const scope of ["home-page", "cart", "product-details", "category-search", "mobile-navigation", "tracking", "global"]) {
  assert.ok(admin.includes('data-theme-scope="' + scope + '"'), "Missing Theme Studio scope: " + scope);
  assert.ok(themeAdmin.includes('"' + scope + '":') || themeAdmin.includes(scope + ':'), "Missing Theme Studio scope controller: " + scope);
}
assert.ok(admin.includes('id="themeProductLayoutHost"'), "Product Details action layout must have a dedicated panel");
assert.ok(themeAdmin.includes('setThemePageScope("home-page")'), "Home Page settings must be initially selected");
assert.ok(themeAdmin.includes("function syncLivePreviewDraft()"), "Draft sync function is missing");
const updatePreviewAt = themeAdmin.indexOf("function updatePreview()");
assert.ok(updatePreviewAt >= 0);
assert.ok(themeAdmin.indexOf("syncLivePreviewDraft();", updatePreviewAt) < themeAdmin.indexOf("if(payload===lastPreview)return", updatePreviewAt),
  "Draft sync must run before preview de-duplication");

// The preview HTML is the actual storefront shell and must not run customer PWA or analytics scripts.
assert.ok(previewHtml.includes('<meta name="robots" content="noindex,nofollow">'));
assert.ok(previewHtml.includes('class="site-header"'));
assert.ok(previewHtml.includes('id="productGrid"'));
assert.ok(previewHtml.includes('id="cartDrawer"'));
assert.ok(previewHtml.includes("window.PM_LIVE_PREVIEW=true"));
assert.ok(previewHtml.includes("live-preview.js"));
assert.ok(previewHtml.includes("app.js?v=theme-live-preview-v1"));
assert.ok(!previewHtml.includes("serviceWorker.register"));
assert.ok(!previewHtml.includes("growth-storefront.js"));
assert.ok(!previewHtml.includes("store-growth.js"));

// Access gate: authenticated admin + existing MFA + private Draft Theme data.
for (const marker of [
  "auth.getUser()", 'from("profiles").select("role")', '["admin","main_admin"]',
  "pm_email_mfa", "getAuthenticatorAssuranceLevel()",
  'from("store_theme_settings").select("config,updated_at")',
  "applyPreviewTheme(activeDraftTheme,activeDefaultMode)", 'addEventListener("storage"',
  'event==="SIGNED_OUT"', 'PREVIEW_PATH="/live-preview"',
  'searchParams.set("pm_preview","1")'
]) assert.ok(previewJs.includes(marker), "Missing Live Preview access/navigation contract: " + marker);
assert.ok(previewCss.includes("pm-live-preview-pending"));
assert.ok(headers.includes("/live-preview\n  Cache-Control: no-store"));

// Theme engine must not replace the Draft with Published Theme during its async refresh.
assert.ok(themeEngine.includes("previewTheme || publishedConfig.publishedTheme"));
assert.ok(themeEngine.includes("window.PMThemeStore.ready = loadPublished()"));

// Exercise the exact safe-storage helper region used by the existing regression suite.
const helpersStart = app.indexOf("function readStoredArray");
const helpersEnd = app.indexOf("\nlet appliedCoupon", helpersStart);
assert.notEqual(helpersStart, -1);
assert.notEqual(helpersEnd, -1);
const storage = {
  values: new Map([
    ["pm_live_preview_cart", JSON.stringify([{ id: "preview-item", qty: 1 }])],
    ["pm_cart", JSON.stringify([{ id: "real-item", qty: 2 }])]
  ]),
  getItem(key) { return this.values.has(key) ? this.values.get(key) : null; },
  setItem(key, value) { this.values.set(key, String(value)); },
  removeItem(key) { this.values.delete(key); }
};
const previewContext = {
  window: { PM_LIVE_PREVIEW: true },
  localStorage: storage,
  sessionStorage: storage,
  console: { warn() {} },
  JSON
};
vm.runInNewContext(app.slice(helpersStart, helpersEnd), previewContext);
assert.equal(JSON.stringify(vm.runInNewContext('readStoredArray("pm_cart")', previewContext)), '[{"id":"preview-item","qty":1}]');
vm.runInNewContext('writeStoredValue("pm_cart", [{id:"new-preview-item",qty:1}])', previewContext);
assert.equal(JSON.parse(storage.getItem("pm_live_preview_cart"))[0].id, "new-preview-item");
assert.equal(JSON.parse(storage.getItem("pm_cart"))[0].id, "real-item", "Preview must not modify a real customer cart");

assert.ok(app.includes("if (IS_LIVE_PREVIEW)"));
assert.ok(app.includes('if(IS_LIVE_PREVIEW){toast("Live Preview-তে Admin Portal খোলা যাবে না।");return}'), "Preview must not open the real Admin Portal");
assert.ok(app.includes("if(IS_LIVE_PREVIEW){bikeSelectorAdmin=false;button.hidden=true;return}"), "Preview must not expose the real bike/model admin tools");
assert.ok(app.includes("বাস্তব অর্ডার বা পেমেন্ট করা যাবে না"));
assert.ok(productJs.includes("pm_live_preview_cart"));
assert.ok(productJs.includes("বাস্তব অর্ডার বন্ধ আছে"));
assert.ok(productJs.includes("pm_live_preview_selected_bike"));
assert.ok(productJs.includes('searchParams.delete("pm_preview")'));
assert.ok(productHtml.includes('get("pm_preview")==="1"'));
assert.ok(productHtml.includes("live-preview.js"));
assert.ok(trackHtml.includes('get("pm_preview")==="1"'));
assert.ok(trackHtml.includes("live-preview.js"));
assert.ok(growth.includes("if(window.PM_LIVE_PREVIEW)return"));
assert.ok(serviceWorker.includes('url.searchParams.get("pm_preview") === "1"'));

// Visual editing and Settings Editing share a validated, persisted Draft Theme model.
for (const marker of [
  "const VISUAL_TARGETS =",
  "Visual Editing",
  "Settings Editing",
  "function mountVisualEditor()",
  "function persistLivePreviewDraft()",
  "pm_embed=1",
  "Reset All Visual Styles",
  'from("store_theme_settings").upsert',
  '["admin","main_admin"]'
]) assert.ok(previewJs.includes(marker), "Missing Live Preview editor capability: " + marker);
for (const marker of [
  "const VISUAL_STYLE_TARGETS = [",
  "function normalizeVisualStyles(candidate)",
  "function applyVisualStyles(theme)",
  "safe.visualStyles = normalizeVisualStyles(candidate.visualStyles)",
  "applyVisualStyles(theme)"
]) assert.ok(themeEngine.includes(marker), "Missing safe visual style engine contract: " + marker);
for (const marker of [
  "function normalizeVisualStyles(candidate)",
  "theme.visualStyles=normalizeVisualStyles(candidate.visualStyles)",
  'window.addEventListener("storage"',
  "updatePreview(true)",
  "Live Preview Editor থেকে Draft পরিবর্তন Sync হয়েছে"
]) assert.ok(themeAdmin.includes(marker), "Missing Theme Studio Draft sync contract: " + marker);
assert.ok(previewCss.includes("#pmLiveEditorPanel"), "Visual editor controls are missing styles");
assert.ok(previewCss.includes("#pmLiveMobilePreview iframe"), "Isolated mobile viewport is missing");
assert.ok(previewJs.includes("activeDraftTheme.visualStyles[target.id]"), "Visual property changes must be stored in the Draft Theme");
assert.ok(themeEngine.includes('styleId = "pm-visual-theme-overrides"'), "Published themes must apply the saved visual overrides");

console.log("Theme Studio scopes, private Live Preview, Visual + Settings Editing, Draft sync, MFA and preview-side-effect contract checks passed.");
