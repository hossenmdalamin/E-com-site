const fs=require("node:fs");
const assert=require("node:assert/strict");
const vm=require("node:vm");
const index=fs.readFileSync("index.html","utf8");
const app=fs.readFileSync("app.js","utf8");
const css=fs.readFileSync("styles.css","utf8");
const sw=fs.readFileSync("sw.js","utf8");

for(const id of ["whatsappContactLink","callContactLink","socialLinks","mobileHomeOpen","mobileCatalogueOpen","mobileSearchOpen","mobileCartOpen","mobileAccountOpen"]){
  assert.equal((index.match(new RegExp('id="'+id+'"',"g"))||[]).length,1,`Expected one #${id} in index.html.`);
}
for(const id of ["pmCategoryOpen","pmCategoryDialog"]){
  assert.equal((app.match(new RegExp('id="'+id+'"',"g"))||[]).length,1,`Expected one dynamically-rendered #${id} in app.js.`);
}
assert.match(index,/class="top-contact-strip"[\s\S]*?class="contact-action-links"/);
const headerContactCss=fs.readFileSync("header-contact-layout.css","utf8");
assert.match(index,/class="topline"[^>]*aria-label="ডেলিভারি ও অর্ডার সহায়তা"/);
assert.match(index,/class="topline-message">ঢাকাসহ সারা দেশে ডেলিভারি • অর্ডার সহায়তা:/);
assert.match(index,/class="topline-contact-actions"[\s\S]*?class="topline-icon-link topline-whatsapp"[\s\S]*?class="topline-icon-link topline-call"[\s\S]*?class="topline-phone">01954 191730/);
assert.match(headerContactCss,/\.topline\{[^}]*justify-content:center!important/,"Delivery text, WhatsApp, call and phone must be centered as one group.");
assert.match(headerContactCss,/\.topline-message\{[^}]*flex:0 1 auto!important/,"Delivery text must not stretch to the left edge independently.");
assert.match(headerContactCss,/\.topline-message\{[^}]*font-size:clamp\(10px,2\.6vw,14px\)!important/,"Delivery announcement text must use the larger responsive size.");
assert.match(headerContactCss,/\.topline-phone\{[^}]*font-size:clamp\(10px,2\.8vw,14px\)!important/,"Support phone number must use the larger responsive size.");
assert.match(headerContactCss,/@media\(max-width:650px\)[\s\S]*?\.topline-message\{font-size:clamp\(9px,2\.5vw,12px\)!important\}/,"Delivery text must remain enlarged on mobile.");

assert.match(headerContactCss,/\.topline-contact-actions\{[^}]*justify-content:center!important/,"Contact actions must be centered and evenly spaced.");
assert.match(index,/saved-products\.css\\?v=saved-products-v1/,"Storefront must load Saved Products styles.");
assert.match(index,/id="savedProductsOpen"/,"Storefront header must expose the Saved Products icon.");
assert.doesNotMatch(index,/id="wishlistToggle"|id="wishlistClear"/,"Old wishlist controls must be removed from the filter row.");

assert.match(index,/class="pm-mobile-bottom-nav"/);
assert.match(app,/class="pm-category-quick-nav"/);
assert.match(app,/data-quick-category/);
assert.match(app,/data-open-categories/);
assert.match(app,/const quickNav=\$\("pmCategoryQuickNav"\)/);
assert.match(app,/getCategoryDescendants\(activeCategory\)/);
assert.match(app,/pm-category-dialog/);
assert.match(css,/\.hero\.hero-premium/);
assert.match(css,/\.pm-category-quick-nav/);
assert.match(css,/\.top-contact-strip\{[\s\S]*?position:static/);
assert.doesNotMatch(css,/\.top-contact-strip\{[^}]*position:fixed/);
assert.match(css,/grid-template-columns:repeat\(3,minmax\(0,1fr\)\)/);
assert.match(css,/\.contact-action-links\{[^}]*width:100%/);
assert.match(index,/class="top-links-theme-strip"[\s\S]*?class="top-social-strip"[\s\S]*?Social media links:[\s\S]*?class="pm-theme-switcher"/);
assert.match(index,/class="theme-switcher-label">theme :<\/span>[\s\S]*?data-store-theme="light"[\s\S]*?aria-label="Light theme"/);
assert.match(index,/data-store-theme="dark"[\s\S]*?aria-label="Dark theme"/);
assert.doesNotMatch(index,/data-store-theme="cyber"|Cyber Racing|>THEME</);
assert.match(css,/\.top-links-theme-strip\{[\s\S]*?grid-template-columns:repeat\(2,minmax\(0,1fr\)\)/);
assert.match(css,/\.top-links-theme-strip>\.top-social-strip\{[\s\S]*?border-right:1px solid var\(--line\)/);
assert.match(css,/\.top-links-theme-strip>\.pm-theme-switcher\{[\s\S]*?width:100%/);
assert.match(css,/gap:clamp\(8px,2vw,14px\)/);
assert.match(css,/gap:16px !important/);
assert.match(css,/column-gap:16px !important/);
assert.match(css,/#socialLinks \.social-icon-link\.youtube\{[\s\S]*?background:#FF0033/);
assert.match(css,/#socialLinks \.social-icon-link\.facebook\{[\s\S]*?background:#0866FF/);
assert.match(css,/#socialLinks \.social-icon-link\.tiktok\{[\s\S]*?background:#000/);
assert.match(css,/Rectangular social brand tiles and theme icon controls/);
assert.match(css,/\.top-links-theme-strip #socialLinks \.social-icon-link\{[\s\S]*?height:28px;[\s\S]*?border-radius:6px !important/);
assert.match(css,/\.top-links-theme-strip \.pm-theme-switcher button\{[\s\S]*?height:28px;[\s\S]*?border-radius:6px !important/);
assert.match(css,/@media\(max-width:760px\)[\s\S]*?height:27px/);
assert.match(css,/@media\(max-width:380px\)[\s\S]*?height:25px/);
assert.match(app,/#25F4EE/);
assert.match(app,/#FE2C55/);
assert.match(app,/const selected=\["light","dark","system"\]\.includes\(theme\)\?theme:"system"/);
assert.match(app,/pm_store_theme_override/);
assert.doesNotMatch(app,/allowed=\["cyber","light","dark"\]/);
assert.doesNotMatch(index,/50%/);
assert.match(app,/const items=\[\["youtube_url","YouTube","youtube"\],\["facebook_url","Facebook","facebook"\],\["tiktok_url","TikTok","tiktok"\]\]/);
assert.match(css,/env\(safe-area-inset-bottom/);
assert.match(css,/\.pm-mobile-bottom-nav/);
assert.match(css,/\.product-image\{height:clamp\(132px,40vw,156px\)/);
assert.match(css,/Mobile search and bike-filter overflow fix/);
assert.match(css,/flex:\s*0 0 58px/);
assert.match(css,/grid-template-columns: minmax\(0, 1fr\) max-content/);
assert.match(css,/overflow: visible/);
assert.match(index,/placeholder="পার্টস বা বাইক মডেল খুঁজুন\.\.\."/);
assert.ok(index.includes('<label for="productSort">সাজান:</label>'));
assert.ok(index.includes('id="productSort" aria-label="পণ্য সাজান" data-translate-options'));
assert.ok(css.includes(".product-sort-toolbar"));
assert.ok(css.includes("@media(max-width:760px)"));
assert.ok(css.includes("@media(max-width:380px)"));
for(const value of ["default","price-asc","price-desc","newest","oldest","name-asc","name-desc"]){
  assert.ok(index.includes('<option value="'+value+'">'),"Missing product sort option: "+value);
}
assert.ok(app.includes("const filteredProducts=products.filter(p=>{"));
assert.ok(app.includes('const STOREFRONT_PRODUCT_PAGE_SIZE = 24;'),"Storefront must request a bounded 24-product page.");
const deleteProductStart=app.indexOf("async function deleteProduct(id){");
const deleteProductEnd=app.indexOf("async function optimizeProductImage",deleteProductStart);
assert.ok(deleteProductStart>=0&&deleteProductEnd>deleteProductStart,"Embedded Admin product deletion function must exist.");
assert.match(app.slice(deleteProductStart,deleteProductEnd),/db\.from\("products"\)\.select\("\*"\)\.eq\("id",id\)\.maybeSingle\(\)/,"Admin deletion must fetch the product directly by ID instead of assuming it is on the current storefront page.");
assert.doesNotMatch(app.slice(deleteProductStart,deleteProductEnd),/products\.find\(/,"Admin deletion must not depend on the paginated storefront product array.");
assert.ok(app.includes('db.rpc("get_storefront_products_page"'),"Storefront filters and pagination must be applied by the database RPC.");
assert.ok(app.includes('db.rpc("get_storefront_category_stats"'),"Category counts must not be inferred from the current product page.");
assert.ok(index.includes('id="productPagination"')&&fs.readFileSync("live-preview.html","utf8").includes('id="productPagination"'),"Storefront and Live Preview must both expose pagination controls.");
assert.ok(app.includes('select(STOREFRONT_PRODUCT_COLUMNS)')&&app.includes('const missingIds=savedIds.filter(id=>'),"Saved cart, wishlist, compare and recently viewed product references must be looked up independently of the current page.");
assert.ok(app.includes('if(requestId!==productRequestSequence)return;'),"Out-of-order product responses must be ignored.");
assert.doesNotMatch(app.slice(app.indexOf("async function loadProducts"),app.indexOf("function renderCompatibilityOptions")),/\.from\("products"\)\.select\("\*"\)/,"Storefront page loading must not SELECT all product columns or rows.");
assert.ok(app.includes("sortProductsForStore(filteredProducts,productSort)"));
assert.ok(app.includes('$("productSort")?.addEventListener("change"'));
const helperStart=app.indexOf("function getProductPriceRangeForSort(");
const helperEnd=app.indexOf("function renderProducts(",helperStart);
assert.ok(helperStart>=0&&helperEnd>helperStart,"Product sorting helpers must be defined before renderProducts.");
const sortContext={};
vm.runInNewContext(app.slice(helperStart,helperEnd)+"\nthis.sortProductsForStore=sortProductsForStore; this.groupVariantPricesByPrice=groupVariantPricesByPrice;",sortContext);
const sortFixtures=[
  {id:"older",name:"Part 10",price:1200,created_at:"2025-01-01T00:00:00.000Z"},
  {id:"no-date",name:"Part 2",price:1500},
  {id:"range",name:"Part 1",price:2500,variants:[{name:"Small",price:1000},{name:"Large",price:3000}]},
  {id:"newer",name:"Part 3",price:4000,created_at:"2026-01-01T00:00:00.000Z"}
];
const sortedIds=mode=>Array.from(sortContext.sortProductsForStore(sortFixtures,mode),product=>product.id);
assert.deepEqual(sortedIds("default"),["older","no-date","range","newer"]);
assert.deepEqual(sortedIds("price-asc"),["range","older","no-date","newer"]);
assert.deepEqual(sortedIds("price-desc"),["newer","range","no-date","older"]);
assert.deepEqual(sortedIds("newest"),["newer","older","no-date","range"]);
assert.deepEqual(sortedIds("oldest"),["older","newer","no-date","range"]);
assert.deepEqual(sortedIds("name-asc"),["range","no-date","newer","older"]);
assert.deepEqual(sortedIds("name-desc"),["older","newer","no-date","range"]);
assert.deepEqual(sortFixtures.map(product=>product.id),["older","no-date","range","newer"],"Sorting must not mutate the source catalogue.");
const variantPriceGroups=Array.from(sortContext.groupVariantPricesByPrice([
  {name:"লাল",price:200},
  {name:"ব্লু",price:"200.00"},
  {name:"নীল",price:200},
  {name:"মাল্টি কালার",price:250},
  {name:"  ",price:250},
  {name:"অজানা দাম",price:"not-a-number"}
]),group=>({price:group.price,names:Array.from(group.names)}));
assert.deepEqual(variantPriceGroups,[
  {price:200,names:["লাল","ব্লু","নীল"]},
  {price:250,names:["মাল্টি কালার"]}
],"Colors with equal numeric prices must share one group, preserving their original order.");
assert.equal(sortContext.groupVariantPricesByPrice([{name:"Red",price:200},{name:"Blue",price:200}]).length,1,"Equal-priced colors must remain one group.");
assert.match(app,/variantPriceGroups\.map\(group=>`<span class="variant-price-group">/,"Each distinct price group must render as its own display line.");
assert.match(sw,/parts-market-pwa-theme-center-v23/);
assert.match(index,/styles\.css\?v=impeccable-polish-v1/);
assert.ok(index.includes("app.js?v=browser-push-v1"));
assert.ok(index.includes("sw.js?v=browser-push-v1"));
assert.ok(sw.includes("app.js?v=browser-push-v1"));
console.log("PASS: compact mobile header, mini hero, horizontal category quick-nav, preserved category drawer, full-width top contact row, single-line social/theme controls, bottom navigation, safe-area spacing and versioned PWA assets.");
