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

assert.match(admin, /id="page-settings"/);
assert.match(admin, /id="themeCenter"/);
assert.match(admin, /id="themePreviewCanvas"/);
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
assert.doesNotMatch(admin, /theme-engine\.js/);
assert.match(engine, /select\("config"\)/);
assert.match(engine, /prefers-color-scheme: dark/);
assert.doesNotMatch(engine, /PM_THEME_PREVIEW/);
assert.match(editor, /themePreviewCanvas/);
assert.match(editor, /themeHueWheel/);
assert.match(editor, /themeSvSquare/);
assert.match(editor, /themeUndo/);
assert.match(editor, /themeRedo/);
assert.match(editor, /themeCreateBackup/);
assert.match(editor, /themeExport/);
assert.match(editor, /themeImportFile/);
assert.match(editor, /themePublish/);
assert.match(editor, /store_theme_settings/);
assert.match(css, /:active/);
assert.match(css, /aria-pressed="true"/);
assert.match(css, /prefers-reduced-motion/);
assert.match(adminCss, /theme-preview-canvas/);
assert.match(migration, /enable row level security/i);
assert.match(migration, /for select to anon, authenticated/i);
assert.match(migration, /has_admin_permission\('settings\.manage'::text\)/);
assert.match(app, /PMThemeStore\.setCustomerMode/);
assert.match(sw, /theme-engine\.js/);
assert.match(sw, /theme-customization\.css/);

assert.match(publicMigration, /store_theme_public/);
assert.match(publicMigration, /revoke select on public\.store_theme_settings from anon/i);
assert.match(publicMigration, /has_admin_permission/);

console.log("Theme settings contract checks passed.");
