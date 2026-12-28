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
  assert.match(css, /outline:2px solid var\(--pm-accent,var\(--red,#e63946\)\)!important/, name + " focus ring must win the cascade");
  assert.match(css, /h1,h2,h3,h4\{line-height:1\.15;text-wrap:balance\}/, name + " must set the shared heading rhythm");
  assert.match(css, /::selection\{background:var\(--pm-accent,var\(--red,#e63946\)\);color:#fff\}/, name + " must theme text selection");
}

// Task 2: finger-friendly key controls.
const themeAdmin = read("theme-admin.css");
const preview = read("live-preview.css");
const savedProducts = read("saved-products.css");
assert.match(themeAdmin, /\.theme-top-actions button[^{]*\{[^}]*min-height:\s*4[4-9]px/, "Theme Studio header actions need a 44px target");
assert.match(themeAdmin, /\.theme-center \.theme-full-preview-link\{min-height:48px\}/, "Full preview link needs the new 48px target");
assert.match(themeAdmin, /\.theme-center \.theme-open-live-preview\{min-height:44px\}/, "Header preview shortcut needs a 44px target");
assert.match(preview, /\.pm-editor-toolbar button[^{]*\{[^}]*min-height:\s*4[4-9]px/, "Preview editor mode buttons need a 44px target");
assert.match(storefront, /\.wishlist-heart[^{]*\{[^}]*(width:\s*44px|min-width:\s*44px)/, "Wishlist heart needs a 44px target");
assert.match(savedProducts, /\.product-save-row \.wishlist-heart\{[^}]*width:44px!important/, "Product bookmark must keep a 44px touch target below the image");
assert.match(storefront, /\.compare-toggle[^{]*\{[^}]*min-height:\s*4[4-9]px/, "Compare toggle needs a 44px target");
assert.match(storefront, /\.product-action-row \.compare-toggle\{display:inline-flex;align-items:center\}/, "Compact action-row compare toggle needs vertical centering");
assert.match(admin, /body\s+\.admin-language-host\s+#pmLanguageSwitcher\s+button[^{]*\{[^}]*min-height:\s*3[2-9]px[^}]*!important/, "Language switcher needs a higher-specificity mobile override");

console.log("Site design cleanup contract checks passed.");
