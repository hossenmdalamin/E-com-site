"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const root = path.resolve(__dirname, "..");
const read = file => fs.readFileSync(path.join(root, file), "utf8");

const engine = read("theme-engine.js");
const editor = read("theme-admin.js");

// Task 1: theme field, clamp, and published CSS variable.
assert.match(engine, /cards:\s*\{[^}]*imageMaxHeight:\s*480/, "storefront default must include imageMaxHeight 480");
assert.match(editor, /cards:\{[^}]*imageMaxHeight:480/, "editor default must include imageMaxHeight 480");
assert.match(engine, /safe\.cards\.imageMaxHeight\s*=\s*clamp\(cards\.imageMaxHeight\s*\?\?\s*safe\.cards\.imageMaxHeight,\s*240,\s*640\)/, "storefront must clamp 240–640");
assert.match(editor, /imageMaxHeight:clamp\(c\.imageMaxHeight\?\?480,240,640\)/, "editor must clamp 240–640");
assert.match(engine, /"--pm-product-image-max-height":\s*\(theme\.cards\.imageMaxHeight\s*\?\?\s*480\)\s*\+\s*"px"/, "published theme must expose the max-height variable");

console.log("Full product image display contract checks passed.");
