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

console.log("Site design cleanup contract checks passed.");
