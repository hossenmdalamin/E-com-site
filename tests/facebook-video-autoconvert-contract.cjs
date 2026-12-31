const assert = require("node:assert/strict");
const fs = require("node:fs");

const adminHtml = fs.readFileSync("admin.html", "utf8");
const adminJs = fs.readFileSync("admin.js", "utf8");
const productJs = fs.readFileSync("product.js", "utf8");
const resolver = fs.readFileSync("functions/api/resolve-facebook.js", "utf8");
const productHtml = fs.readFileSync("product.html", "utf8");

assert.match(adminHtml, /name="facebook_video_url"[^>]*placeholder="https:\/\/www\.facebook\.com\/share\/v/);
assert.match(adminHtml, /id="facebookVideoStatus"/);
assert.match(adminJs, /async function resolveFacebookVideoInput\(raw\)/);
assert.match(adminJs, /fetch\('\/api\/resolve-facebook\?url='/);
assert.match(adminJs, /facebook_video_url:facebookVideoEmbedUrl\|\|null/);
assert.match(adminJs, /facebookVideoInputValue\(p\.facebook_video_url\)/);
assert.match(adminJs, /\/plugins\/video\.php/);
assert.match(resolver, /oembed_video/);
assert.match(resolver, /ALLOWED_HOSTS/);
assert.match(productJs, /async function resolveFacebookEmbeds\(\)/);
assert.match(productJs, /\/api\/resolve-facebook\?url=/);
assert.match(productJs, /iframe\.src=embed\.href/);
assert.match(productJs, /Facebook ভিডিওটি এখানে Embed করা যায়নি/);
assert.match(productJs, /resolveFacebookEmbeds\(\);resolveTikTokEmbeds\(\)/);
assert.match(productHtml, /product\.js\?v=facebook-video-autoconvert-v1/);

console.log("Facebook video share-link auto embed contract checks passed.");
