"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const root = path.resolve(__dirname, "..");
const read = file => fs.readFileSync(path.join(root, file), "utf8");

const admin = read("admin.html");
const engine = read("theme-engine.js");
const editor = read("theme-admin.js");
const css = read("theme-customization.css");
const adminCss = read("theme-admin.css");
const app = read("app.js");
const product = read("product.js");
const track = read("track.js");
const migration = read("supabase/migrations/20261214043342_store_theme_settings.sql");
const publicMigration = read("supabase/migrations/20261214043748_separate_public_theme_config.sql");
const sw = read("sw.js");
const ticker = read("ticker.js");
const storefrontCss = read("styles.css");
const previewCss = read("live-preview.css");
const storefrontHtml = read("index.html");

assert.match(admin, /id="page-settings"/);
assert.match(admin, /id="themeCenter"/);
assert.doesNotMatch(admin, /id="themePreviewCanvas"/);
assert.match(admin, /id="themeRgbR"/);
assert.match(admin, /id="themeRgbG"/);
assert.match(admin, /id="themeRgbB"/);
assert.match(admin, /id="themeSaveDraft"/);
assert.match(admin, /id="themeSettingsNav"/);
for (const category of ["overview", "colors", "buttons", "typography", "cards", "motion", "history"]) {
  assert.match(admin, new RegExp('data-theme-category="' + category + '"'));
}
assert.match(admin, /id="themeColorAdvanced"/);
assert.doesNotMatch(admin, /data-theme-scope=/);
assert.doesNotMatch(admin, /data-theme-mode=/);
assert.doesNotMatch(admin, /id="themeFloatingPreviewToggle"/);
assert.doesNotMatch(admin, /id="themeFloatingPreviewWindow"/);
assert.doesNotMatch(admin, /id="themeFloatingPreviewClose"/);
assert.doesNotMatch(admin, /id="themePreviewDevice"/);
assert.doesNotMatch(admin, /id="themePreviewMode"/);
assert.doesNotMatch(editor, /themePreviewMode/);
assert.doesNotMatch(admin, /পাশের <b>Preview<\/b>/);
assert.doesNotMatch(admin, /Home Page Settings/);
assert.doesNotMatch(editor, /function setThemePageScope/);
assert.match(admin, /id="themeColorSimple"/);
assert.ok(admin.indexOf('id="themeColorSimple"') < admin.indexOf('id="themeColorAdvanced"'), "a simple color control must precede Advanced");
assert.match(editor, /themeColorSimple/);
assert.match(admin, /id="themeOpenLivePreview"[^>]*href="\.\/live-preview"[^>]*target="_blank"/);
assert.match(admin, /theme-admin\.css/);
assert.match(admin, /theme-admin\.js/);
for (const page of ["index.html", "product.html", "track.html"]) {
  const html = read(page);
  assert.match(html, /theme-customization\.css/);
  assert.match(html, /theme-engine\.js/);
}
assert.match(engine, /store_theme_public/);
assert.doesNotMatch(engine, /from\("store_theme_settings"\)/);
assert.match(engine, /window\.PMThemeDB/);
assert.match(app, /window\.PMThemeDB/);
assert.match(product, /window\.PMThemeDB/);
assert.match(track, /window\.PMThemeDB/);
assert.match(read("track.html"), /<button type="submit" class="btn btn-red full">ট্র্যাক করুন<\/button>/);
assert.doesNotMatch(admin, /theme-engine\.js/);
assert.match(engine, /select\("config"\)/);
assert.match(engine, /prefers-color-scheme: dark/);
assert.match(engine, /pm_store_theme_override/);
assert.match(app, /pm_store_theme_override/);
assert.doesNotMatch(engine, /PM_THEME_PREVIEW/);
assert.match(editor, /themePreviewCanvas/);
assert.match(admin, /id="themeColorEditingLabel"/);
assert.match(admin, /id="themeColorEditingSwatch"/);
assert.match(editor, /function renderColorSelection/);
assert.match(editor, /function selectColorTarget/);
assert.match(adminCss, /theme-color-field/);
assert.match(adminCss, /is-active/);
assert.match(editor, /pointerdown/);
assert.match(editor, /focusin/);
assert.match(editor, /is-active/);
assert.match(editor, /themeHueWheel/);
assert.match(editor, /themeSvSquare/);
assert.match(editor, /themeUndo/);
assert.match(editor, /themeRedo/);
assert.match(editor, /themeCreateBackup/);
assert.match(editor, /themeExport/);
assert.match(editor, /themeImportFile/);
assert.match(editor, /themePublish/);
assert.match(editor, /draftTheme/);
assert.match(editor, /syncColorFields/);
assert.match(editor, /applyRgbInputs/);
assert.doesNotMatch(editor, /preview-motion-speed[^\n]*\+"s"\+"s"/);
assert.match(editor, /store_theme_settings/);
assert.match(css, /:active/);
assert.match(css, /aria-pressed="true"/);
assert.match(css, /prefers-reduced-motion/);
assert.match(adminCss, /theme-preview-canvas/);
assert.match(adminCss, /theme-color-field/);
assert.match(adminCss, /theme-color-selection/);
assert.match(migration, /enable row level security/i);
assert.match(migration, /for select to anon, authenticated/i);
assert.match(migration, /has_admin_permission\('settings\.manage'::text\)/);
assert.match(app, /PMThemeStore\.setCustomerMode/);
assert.match(sw, /theme-engine\.js/);
assert.match(sw, /theme-customization\.css\?v=topline-background-fix-v1/);

assert.match(publicMigration, /store_theme_public/);
assert.match(publicMigration, /revoke select on public\.store_theme_settings from anon/i);
assert.match(publicMigration, /has_admin_permission/);

// Individual Button Designer: backwards-compatible per-target styles and states.
assert.match(admin, /data-theme-category-panel="buttons"/);
assert.match(editor, /function setThemeCategory/);
assert.match(admin, /data-theme-panel="individual-buttons"/);
for (const id of [
  "themeButtonCategory", "themeButtonSearch", "themeButtonTargetList",
  "themeButtonOverride", "themeButtonMode", "themeButtonState",
  "themeButtonAppearance", "themeButtonStyleFields", "themeButtonReset",
  "themeButtonPreviewButton",
  "themeButtonIndividualBorderWidth", "themeButtonIndividualShadow"
]) assert.match(admin, new RegExp('id="' + id + '"'));

const readButtonTargets = source => {
  const start = source.indexOf("const BUTTON_TARGETS = [");
  assert.notEqual(start, -1, "button target registry must exist");
  const end = source.indexOf("const BUTTON_STYLE_STATES", start);
  assert.notEqual(end, -1, "button target registry must close before its state definitions");
  const block = source.slice(start, end);
  return [...block.matchAll(/id:"([^"]+)"[\s\S]*?selector:"([^"]+)"[\s\S]*?colorRole:"([^"]+)"/g)]
    .map(match => ({ id: match[1], selector: match[2], colorRole: match[3] }));
};
const engineTargets = readButtonTargets(engine);
const editorTargets = readButtonTargets(editor);
assert.equal(engineTargets.length, 27, "expected 27 explicit storefront button targets including the new header quick actions");
assert.deepEqual(editorTargets, engineTargets, "admin registry and storefront engine selectors must stay aligned");
assert.match(engine, /buttonStyles:\s*\{\}/, "legacy theme defaults must remain valid without individual styles");
assert.match(engine, /normalizeIndividualButtonStyle/);
assert.match(engine, /applyIndividualButtonStyles/);
for (const [id, selector] of [
  ["header-notifications", "#productPushBell"],
  ["header-saved-products", "#savedProductsOpen"],
  ["header-language", "#pmLanguageSwitcher button"],
  ["header-theme", "#storeThemeToggle"]
]) {
  const target = engineTargets.find(item => item.id === id);
  assert.ok(target, "Missing new header Theme Settings target: " + id);
  assert.equal(target.selector, selector, "Header target must match the live storefront control: " + id);
  assert.ok(editorTargets.some(item => item.id === id && item.selector === selector), "Theme Studio must expose the same header target: " + id);
}
assert.match(css, /header-quick-actions[^\\n]*push-bell-button/);
assert.match(css, /header-quick-actions[^\\n]*saved-products-open/);
assert.match(css, /header-quick-actions[^\\n]*store-theme-toggle/);
assert.match(css, /header-quick-actions #pmLanguageSwitcher button/);
for (const id of ["contact-whatsapp", "contact-messenger", "contact-call"]) {
  assert.ok(engineTargets.some(target => target.id === id), "Missing storefront contact target: " + id);
  assert.ok(editorTargets.some(target => target.id === id), "Missing Theme Studio contact target: " + id);
}
assert.match(engine, /data-pm-button-theme/);
assert.ok(ticker.includes('news-ticker-label">UPDATES</span>'), "ticker label must be UPDATES");
assert.ok(!ticker.includes('news-ticker-label">NEWS</span>'), "ticker must not retain NEWS label");
assert.ok(storefrontCss.includes(".topline{background:transparent"), "delivery strip must retain text without red background");
const themedToplineRule = css.match(/body\[data-pm-theme="true"\]\s+\.topline\s*\{([^}]*)\}/);
assert.ok(themedToplineRule, "published theme must define a dedicated Top Bar rule");
assert.match(themedToplineRule[1], /background:\s*transparent\s*!important/, "published theme must not repaint the Top Bar");
assert.match(themedToplineRule[1], /background-image:\s*none\s*!important/, "published theme must not add a Top Bar background image");
assert.match(themedToplineRule[1], /border:\s*0\s*!important/, "published theme must remove the colored Top Bar border");
assert.doesNotMatch(themedToplineRule[1], /var\(--pm-primary\)/, "published theme primary color must not be applied to the Top Bar");
assert.ok(previewCss.includes("background:rgba(16,23,34,.5)"), "live editor popup must be 50% transparent");
assert.ok(previewCss.includes("width:min(310px"), "live editor popup must be compact");
assert.ok(storefrontHtml.includes('id="bikeSelectorBrandSelect"'));
assert.ok(storefrontHtml.includes('id="bikeSelectorModelSelect"'));
for (const selector of [".contact-whatsapp", ".contact-messenger", ".contact-call"]) assert.ok(engine.includes(selector), "missing independently themed contact action " + selector);
assert.match(editor, /function renderButtonDesigner/);
assert.match(editor, /function updateIndividualButtonPreview/);
assert.match(admin, /data-theme-button-preview-state="loading"/);
assert.match(editor, /themeButtonOverride/);
for (const state of ["normal", "hover", "active", "loading", "disabled"]) {
  assert.ok(engine.includes('"' + state + '"'), "engine must normalize the " + state + " state");
  assert.ok(editor.includes('"' + state + '"'), "designer must expose the " + state + " state");
}
assert.match(engine, /focus:\s*\{\s*ring:/, "engine must preserve a separate keyboard focus color");
assert.ok(editor.includes('buttonEditorState==="focus"'), "designer must expose a dedicated keyboard focus editor");
for (const selector of [":hover", ":active", ":focus-visible", ":disabled", "[aria-busy=\"true\"]"]) {
  assert.ok(css.includes(selector), "individual buttons must style " + selector);
}
assert.match(css, /--pm-i-loading-bg/);
assert.match(css, /--pm-i-shadow/);
for (const page of ["index.html", "product.html", "track.html"]) {
  const html = read(page);
  assert.match(html, /theme-engine\.js\?v=individual-button-studio-v1/);
  assert.match(html, /theme-customization\.css\?v=topline-background-fix-v1/);
}

console.log("Theme settings and individual button designer contract checks passed.");
