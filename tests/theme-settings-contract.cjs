const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const coreSource = fs.readFileSync("theme-core.js", "utf8");
const context = { window: {} };
vm.runInNewContext(coreSource, context);
const core = context.window.PMThemeCore;
assert.ok(core, "Theme core must expose its public API.");
assert.deepEqual(Object.keys(core.DEFAULT_THEME.colors).sort(), ["dark", "light"]);
for (const mode of ["light", "dark"]) {
  for (const [key, value] of Object.entries(core.DEFAULT_THEME.colors[mode])) {
    assert.match(value, /^#[0-9a-f]{6}$/i, mode + "." + key + " must be a six-digit RGB color.");
  }
}
assert.equal(core.normalizeTheme({}).buttons.radius, 8, "Partial themes must inherit the default button radius.");
const normalized = core.normalizeTheme({
  mode: "system",
  colors: { dark: { primary: "#abcdef", background: "invalid" } },
  buttons: { radius: 90, size: "giant", borderWidth: -5 },
  motion: { speed: 9 },
  cards: { radius: -4 },
  typography: { fontFamily: "Comic Sans", baseSize: 99, headingWeight: 300 }
});
assert.equal(normalized.colors.dark.primary, "#abcdef");
assert.equal(normalized.colors.dark.background, core.DEFAULT_THEME.colors.dark.background);
assert.equal(normalized.buttons.radius, 24);
assert.equal(normalized.buttons.size, "medium");
assert.equal(normalized.buttons.borderWidth, 0);
assert.equal(normalized.motion.speed, 1.5);
assert.equal(normalized.cards.radius, 0);
assert.equal(normalized.typography.fontFamily, "Hind Siliguri");
assert.equal(normalized.typography.baseSize, 20);
assert.equal(normalized.typography.headingWeight, 700);
assert.equal(core.rgbToHex(255, 0, 128), "#ff0080");
const hsv = core.rgbToHsv(255, 0, 0);
assert.equal(Math.round(hsv.h), 0);
assert.equal(Math.round(hsv.s * 100), 100);
assert.equal(Math.round(hsv.v * 100), 100);
const rgb = core.hsvToRgb(210, 1, 1);
assert.equal(rgb.r, 0);
assert.equal(rgb.g, 128);
assert.equal(rgb.b, 255);
const adminHtml = fs.readFileSync("admin.html", "utf8");
for (const id of ["pmThemeEditor", "pmThemeWheel", "pmThemeSquare", "pmThemePreviewFrame", "pmThemePublish", "pmThemeImport"]) {
  assert.ok(adminHtml.includes('id="' + id + '"'), "Admin Theme Center must include " + id);
}
const adminJs = fs.readFileSync("admin.js", "utf8");
assert.match(adminJs, /PMThemeAdmin/);
assert.match(adminJs, /settings.manage/);
const themeAdmin = fs.readFileSync("theme-admin.js", "utf8");
assert.match(themeAdmin, /data-pm-theme-duplicate/);
assert.match(themeAdmin, /data-pm-theme-rename/);
const runtime = fs.readFileSync("theme-runtime.js", "utf8");
assert.match(runtime, /store_theme_settings/);
assert.match(runtime, /PM_THEME_PREVIEW/);
assert.match(runtime, /pm_store_theme_override/);
const css = fs.readFileSync("styles.css", "utf8");
assert.match(css, /--pm-primary-pressed/);
assert.match(css, /detail-color-option\.selected/);
console.log("PASS: theme configuration normalization, RGB/HSL conversion, admin controls, storefront runtime, and selected/pressed color contracts.");
