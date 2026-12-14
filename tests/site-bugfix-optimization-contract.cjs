"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");

// 1. CSS syntax & version consistency checks
for (const file of ["styles.css", "admin.css"]) {
  const css = fs.readFileSync(file, "utf8");
  assert.equal(css.includes("\\n"), false, file + " must not contain literal \\n escape sequences");
  assert.equal((css.match(/\{/g) || []).length, (css.match(/\}/g) || []).length, file + " braces must be balanced");
}

const styles = fs.readFileSync("styles.css", "utf8");
assert.doesNotMatch(styles, /^@import\s+url\(/m, "styles.css must not block rendering with @import");
assert.match(styles, /\.product-card\{[^}]*content-visibility:auto/, "product cards should use content-visibility:auto");

for (const page of ["index.html", "product.html", "track.html"]) {
  const html = fs.readFileSync(page, "utf8");
  assert.match(html, /styles\.css\?v=compact-mobile-demo2-v8/, page + " must share the current styles.css version");
  assert.match(html, /fonts\.googleapis\.com\/css2/, page + " must load Google Fonts via <link>");
}

const productHtml = fs.readFileSync("product.html", "utf8");
assert.doesNotMatch(productHtml, /connect\.facebook\.net\/en_US\/sdk\.js/, "product.html should lazy-load Facebook SDK via product.js only when needed");

// 2. i18n mutation queue & comment-node safety checks
const i18nSource = fs.readFileSync("i18n.js", "utf8");
let observerCallback = null;
const translatedTargets = [];
const mockBody = {
  nodeType: 1,
  closest() { return null; },
  querySelectorAll() { return []; }
};
const mockDoc = {
  readyState: "complete",
  body: mockBody,
  documentElement: { lang: "bn-BD", dataset: {} },
  addEventListener() {},
  getElementById() { return null; },
  querySelector() { return null; },
  createElement(tag) {
    return {
      tagName: tag.toUpperCase(),
      setAttribute() {},
      querySelector(sel) {
        return { addEventListener() {} };
      },
      classList: { add() {} },
      innerHTML: ""
    };
  },
  createTreeWalker() {
    return { currentNode: null, nextNode() { return false; } };
  }
};
mockBody.appendChild = () => {};
const microtasks = [];
const i18nContext = {
  window: { dispatchEvent() {} },
  document: mockDoc,
  localStorage: { getItem() { return "en"; }, setItem() {} },
  NodeFilter: { SHOW_TEXT: 4, FILTER_REJECT: 2, FILTER_ACCEPT: 1 },
  CustomEvent: function (t, o) { this.type = t; this.detail = o.detail; },
  MutationObserver: class {
    constructor(cb) { observerCallback = cb; }
    observe() {}
    disconnect() {}
  },
  queueMicrotask(fn) { microtasks.push(fn); },
  console: { warn() {} }
};
vm.runInNewContext(i18nSource, i18nContext, { filename: "i18n.js" });
assert.equal(typeof observerCallback, "function", "i18n MutationObserver must be registered");

const commentNode = { nodeType: 8, nodeValue: "comment" };
const queuedText1 = {
  nodeType: 3,
  nodeValue: "হোম",
  parentElement: { nodeType: 1, closest() { return null; } }
};
const queuedText2 = {
  nodeType: 3,
  nodeValue: "লগইন",
  parentElement: { nodeType: 1, closest() { return null; } }
};
observerCallback([{ type: "childList", addedNodes: [commentNode, queuedText1] }]);
observerCallback([{ type: "childList", addedNodes: [queuedText2] }]);
assert.equal(microtasks.length, 1, "Multiple observer batches before flush should share one microtask");
microtasks.shift()();
assert.equal(queuedText1.nodeValue, "Home", "First batch text node must be translated");
assert.equal(queuedText2.nodeValue, "Login", "Second batch text node must not be dropped");

// 3. Storefront, worker, and service worker contracts
const appJs = fs.readFileSync("app.js", "utf8");
assert.match(appJs, /history\.replaceState\(\{\},\s*"",\s*location\.pathname\);\s*\n?.*openCart\(\)/, "URL cleanup must happen before openCart pushes drawer history state");
assert.match(appJs, /Promise\.all\(\[loadCategories\(\),loadProducts\(\)\]\)/, "Categories and products should load in parallel");
assert.match(appJs, /window\.open\(whatsappURL,\s*"_blank",\s*"noopener,noreferrer"\)/, "WhatsApp order popup must use noopener,noreferrer");

const productJs = fs.readFileSync("product.js", "utf8");
assert.match(productJs, /try\{localStorage\.setItem\("pm_recently_viewed"/, "product.js must guard pm_recently_viewed writes against blocked storage");
assert.match(productJs, /try\{localStorage\.setItem\('pm_cart'/, "product.js must guard pm_cart writes against blocked storage");

const swJs = fs.readFileSync("sw.js", "utf8");
assert.match(swJs, /new Response\("",\s*\{\s*status:\s*504/, "sw.js must return a valid Response fallback instead of undefined offline");

const workerJs = fs.readFileSync("worker.js", "utf8");
assert.match(workerJs, /pathname === "\/sitemap\.xml"/, "worker.js must serve /sitemap.xml");

console.log("Site bugfix & optimization contract checks passed.");
