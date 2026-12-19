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

// Simplified Theme Studio navigation and the new-tab link.
assert.ok(admin.includes('id="themeSettingsNav"'), "Task-based Theme Studio navigation is missing");
for (const category of ["overview", "colors", "buttons", "typography", "cards", "motion", "history"]) {
  assert.ok(admin.includes('data-theme-category="' + category + '"'), "Missing Theme Studio category: " + category);
}
assert.ok(admin.includes('id="themeColorAdvanced"'), "Advanced color disclosure is missing");
assert.ok(!admin.includes('data-theme-scope='), "Legacy page-scope navigation must be removed");
assert.ok(!admin.includes('data-theme-mode='), "Legacy Easy/Advanced navigation must be removed");
assert.ok(admin.includes('id="themeOpenLivePreview"'));
assert.ok(admin.includes('href="./live-preview" target="_blank" rel="noopener noreferrer"'));
assert.ok(admin.includes('id="themeProductLayoutHost"'), "Product Details action layout must have a dedicated panel");
assert.ok(themeAdmin.includes("setThemeCategory(\"overview\")"), "Overview category must be initially selected");
assert.ok(themeAdmin.includes("function setThemeCategory"), "Category panel controller is missing");
assert.ok(!admin.includes('id="themePreviewCanvas"'), "Miniature in-admin preview must be removed");
assert.ok(themeAdmin.includes("function updateButtonStyle"), "Individual button style updater is missing");
const updateButtonStyleBody = themeAdmin.slice(themeAdmin.indexOf("function updateButtonStyle"), themeAdmin.indexOf("function renderButtonTargetList"));
assert.ok(updateButtonStyleBody.includes("updatePreview()"), "Individual button edits must sync draft to the full preview");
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
assert.ok(previewHtml.includes("live-preview-editor.js"));
assert.ok(previewHtml.includes("app.js?v=theme-live-preview-pagination-v1"));
assert.ok(!previewHtml.includes("serviceWorker.register"));
assert.ok(!previewHtml.includes("growth-storefront.js"));
assert.ok(!previewHtml.includes("store-growth.js"));

// Access gate: authenticated admin + existing MFA + private Draft Theme data.
for (const marker of [
  "auth.getUser()", 'from("profiles").select("role")', '["admin","main_admin"]',
  "pm_email_mfa", "getAuthenticatorAssuranceLevel()",
  'from("store_theme_settings").select("config,updated_at")',
  "applyPreviewTheme(theme,defaultMode)", 'addEventListener("storage"',
  'event==="SIGNED_OUT"', 'PREVIEW_PATH="/live-preview"',
  'searchParams.set("pm_preview","1")'
]) assert.ok(previewJs.includes(marker), "Missing Live Preview access/navigation contract: " + marker);
assert.ok(previewCss.includes("pm-live-preview-pending"));
assert.ok(previewJs.includes("window.PMLivePreview="), "Live Preview editing API must be exposed only after admin authorization");
assert.ok(previewJs.includes("saveDraft:async"), "Live Preview Editor must save into private Draft Theme only");
assert.ok(previewJs.includes("applyPreviewTheme(theme,defaultMode)"));
const previewEditor = read("live-preview-editor.js");
for (const marker of ["Visual Editing","Settings Editing","pmEditorUndo","pmEditorRedo","pmEditorSave","data-pm-device","buttonStyles","pm:live-preview-ready"]) {
  assert.ok(previewEditor.includes(marker), "Missing Visual/Settings Editor feature: " + marker);
}
assert.ok(previewEditor.includes("api.saveDraft()"), "Editor Save Draft action must persist to private Theme Settings");
assert.ok(previewEditor.includes("event.preventDefault()"), "Visual selection must not trigger storefront actions");

for (const marker of [
  'id:"buttons-global"', "settingsOnly:true", "button-global",
  "pmEditorGlobalRadius", "pmEditorGlobalHeight", "pmEditorGlobalPaddingX",
  "pmEditorGlobalPaddingY", "pmEditorGlobalBorderWidth", "pmEditorGlobalTextScale",
  "pmEditorGlobalShadow", "pmEditorGlobalGradient", "pmEditorAppearance",
  "pmEditorHeight", "pmEditorPaddingX", "pmEditorPaddingY", "pmEditorFontSize",
  "pmEditorFontWeight", "pmEditorBorderWidth", "pmEditorShadow",
  "function updateButtonProperty", "function bindButtonRange"
]) assert.ok(previewEditor.includes(marker), "Missing Live Preview button shape/size control: " + marker);
assert.ok(previewCss.includes(".pm-editor-control"), "Live Preview range controls need dedicated styling");
assert.ok(previewCss.includes("#pmEditorButtonControls[hidden]"), "Hidden button controls must remain hidden");
assert.ok(previewEditor.includes('descriptor.id==="buttons-global"?[]:'), "Global button settings must not query an empty CSS selector");
assert.ok(previewHtml.includes("theme-live-preview-v2"), "Live Preview assets must use a new cache version");
assert.ok(previewCss.includes("pm-editor-selected"));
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

console.log("Theme Studio page scopes, private Draft Live Preview, MFA and preview-side-effect contract checks passed.");
