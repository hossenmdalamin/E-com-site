const fs = require("node:fs");
const assert = require("node:assert/strict");

const product = fs.readFileSync("product.js", "utf8");
const productHtml = fs.readFileSync("product.html", "utf8");
const styles = fs.readFileSync("styles.css", "utf8");
const themeStyles = fs.readFileSync("theme-customization.css", "utf8");

assert.match(product, /role="radiogroup"/, "Colour choices must be grouped as one radio selection.");
assert.match(product, /role="radio"[^>]*aria-checked="false"/, "Each colour must expose radio state.");
assert.match(product, /if\(!normalized\|\|normalized===selectedColor\)return;/, "Clicking the active colour again must not clear the selection.");
assert.match(product, /b\.setAttribute\('aria-checked',String\(active\)\)/, "The selected colour must expose its checked state.");
assert.match(product, /b\.tabIndex=active\?0:-1/, "Keyboard focus must follow the selected colour.");
assert.match(product, /detailColorSelectionStatus/, "The chosen colour must be shown in a visible status message.");
assert.match(product, /baseImageButton\.onclick=\(\)=>renderGallery\(baseImages\)/, "Viewing the main image must not clear the chosen colour.");
assert.doesNotMatch(product, /mainImageButton\.onclick=\(\)=>updateSelectedVariant\(''\)/, "The main image action must not reset the selected variant.");
assert.match(product, /color:selectedColor/, "The selected colour must remain attached to cart and direct-order items.");
assert.match(styles, /\.detail-color-option\[aria-checked="true"\]::after[\s\S]*?content:"✓"/, "A checkmark must make the selected colour obvious.");
assert.match(themeStyles, /\.detail-color-option\[aria-checked="true"\]/, "Custom themes must style the selected radio state.");
assert.match(productHtml, /product\\.js\\?v=facebook-video-autoconvert-v1/, "The updated product selection script must bypass stale browser cache.");
assert.match(productHtml, /color-selection=v2/, "Updated product colour styles must bypass stale browser cache.");

console.log("Product colour single-selection contract checks passed.");
