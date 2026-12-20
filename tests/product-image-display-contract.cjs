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

// Task 2: slider and auto-height CSS.
const adminHtml = read("admin.html");
const styles = read("styles.css");
const customization = read("theme-customization.css");
assert.match(adminHtml, /id="themeImageMaxHeight"/, "Cards category needs the max-height slider");
assert.match(adminHtml, /id="themeImageMaxHeightValue"/, "Slider needs a visible value label");
assert.match(editor, /bindRange\("themeImageMaxHeight",v=>draft\.cards\.imageMaxHeight=v\)/, "Slider must update the draft theme");
assert.match(editor, /setVal\("themeImageMaxHeight",draft\.cards\.imageMaxHeight\?\?480\)/, "Slider must render the saved value");
assert.match(styles, /\.product-image\{height:auto!important;min-height:0!important;aspect-ratio:auto!important;max-height:var\(--pm-product-image-max-height,480px\)!important;padding:0!important\}/, "Legacy fixed heights and padding must be overridden by auto height");
assert.match(styles, /\.product-image img\{[^}]*max-height:var\(--pm-product-image-max-height,480px\)!important;object-fit:contain!important;object-position:center!important/, "Full image must scale inside the cap");
assert.match(customization, /body\[data-pm-theme="true"\] \.product-image\{[^}]*max-height:var\(--pm-product-image-max-height,480px\)[^}]*padding:0!important/, "Published theme must apply auto height without cropping padding");
assert.doesNotMatch(styles, /contain-intrinsic-size:260px 340px/, "Card intrinsic size must match taller auto-height images");

console.log("Full product image display contract checks passed.");
