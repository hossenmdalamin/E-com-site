"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const root = path.resolve(__dirname, "..");
const read = file => fs.readFileSync(path.join(root, file), "utf8");

const storefront = read("styles.css");
const admin = read("admin.css");

// Task 1: shared readability and focus language.
for (const [name, css] of [["styles.css", storefront], ["admin.css", admin]]) {
  assert.match(css, /:focus-visible/, name + " must define a keyboard focus ring");
  assert.match(css, /--pm-accent|--red/, name + " focus ring must use a theme token");
  assert.match(css, /line-height:\s*1\.[1-9]/, name + " must set a heading/body line-height");
  assert.match(css, /::selection/, name + " must theme text selection");
}

// Task 2: finger-friendly key controls.
const themeAdmin = read("theme-admin.css");
const preview = read("live-preview.css");
assert.match(themeAdmin, /\.theme-top-actions button[^{]*\{[^}]*min-height:\s*4[4-9]px/, "Theme Studio header actions need a 44px target");
assert.match(themeAdmin, /\.theme-full-preview-link[^{]*\{[^}]*min-height:\s*4[4-9]px/, "Full preview link needs a 44px target");
assert.match(preview, /\.pm-editor-toolbar button[^{]*\{[^}]*min-height:\s*4[4-9]px/, "Preview editor mode buttons need a 44px target");
assert.match(storefront, /\.wishlist-heart[^{]*\{[^}]*(width:\s*44px|min-width:\s*44px)/, "Wishlist heart needs a 44px target");
assert.match(storefront, /\.product-action-row\s+\.wishlist-heart[^{]*\{[^}]*width:\s*44px/, "Product-row wishlist heart must not shrink on mobile");
assert.match(storefront, /\.compare-toggle[^{]*\{[^}]*min-height:\s*4[4-9]px/, "Compare toggle needs a 44px target");
assert.match(admin, /body\s+\.admin-language-host\s+#pmLanguageSwitcher\s+button[^{]*\{[^}]*min-height:\s*3[2-9]px[^}]*!important/, "Language switcher needs a higher-specificity mobile override");

console.log("Site design cleanup contract checks passed.");
