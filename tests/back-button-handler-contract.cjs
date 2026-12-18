const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");

const handlerSource = fs.readFileSync("back-button-handler.js", "utf8");
const appSource = fs.readFileSync("app.js", "utf8");
const workerSource = fs.readFileSync("sw.js", "utf8");

function makeClassList(initial = "") {
  const values = new Set(initial.split(" ").filter(Boolean));
  return {
    contains(value) { return values.has(value); },
    add(value) { values.add(value); },
    remove(...items) { items.forEach(value => values.delete(value)); }
  };
}

function makeElement({ id, className = "", hidden = false } = {}) {
  return {
    id,
    hidden,
    isConnected: true,
    classList: makeClassList(className),
    style: {},
    getAttribute() { return null; },
    matches(selector) {
      if (selector === ".modal") return this.classList.contains("modal");
      if (selector === "dialog[open]") return this.tagName === "DIALOG" && this.open === true;
      return false;
    },
    querySelector() { return null; },
    remove() { this.isConnected = false; }
  };
}

function createHarness(elements, extraWindow = {}) {
  const listeners = {};
  let observerCallback = null;
  const body = { classList: makeClassList(""), style: {} };
  const byId = new Map(elements.filter(element => element.id).map(element => [element.id, element]));
  const document = {
    body,
    documentElement: {},
    querySelectorAll() {
      return elements.filter(element => element.isConnected && !element.hidden);
    },
    getElementById(id) { return byId.get(id) || null; }
  };
  const window = {
    ...extraWindow,
    addEventListener(type, callback) {
      (listeners[type] ||= []).push(callback);
    }
  };
  const entries = [{ state: { page: "storefront" } }];
  let position = 0;
  const history = {
    get state() { return entries[position]?.state ?? null; },
    pushState(state) {
      entries.splice(position + 1);
      entries.push({ state });
      position++;
    },
    replaceState(state) { entries[position] = { state }; },
    back() {
      if (position <= 0) return;
      position--;
      for (const callback of listeners.popstate || []) callback({ state: this.state });
    }
  };
  class FakeMutationObserver {
    constructor(callback) { observerCallback = callback; }
    observe() {}
  }
  vm.runInNewContext(handlerSource, {
    window,
    document,
    history,
    location: { href: "https://parts-market.pages.dev/" },
    MutationObserver: FakeMutationObserver,
    Date
  });
  return {
    sync() { observerCallback?.(); },
    back() { history.back(); },
    getCurrentIndex() { return position; },
    getCurrentState() { return history.state; }
  };
}

// Product image viewer: Back must run its real dismissal routine.
{
  const viewer = makeElement({ id: "productImageViewer", className: "product-image-viewer" });
  let dismissCalls = 0;
  const harness = createHarness([viewer], {
    pmCloseProductImageViewer() {
      dismissCalls++;
      viewer.remove();
    }
  });
  harness.sync();
  assert.equal(harness.getCurrentIndex(), 1, "opening the image viewer must add an in-page history entry");
  harness.back();
  assert.equal(dismissCalls, 1, "Back must call the image viewer cleanup routine");
  assert.equal(viewer.isConnected, false, "Back must close the image viewer");
  assert.equal(harness.getCurrentIndex(), 0, "closing the image viewer must stay on the current page");
  assert.equal(harness.getCurrentState().page, "storefront");
}

// Photo Editor: Back must close the editor instead of leaving the admin page.
{
  const editor = makeElement({ id: "photoEditorModal", className: "photo-editor-modal" });
  let closeCalls = 0;
  const harness = createHarness([editor], {
    closePhotoEditor() {
      closeCalls++;
      editor.hidden = true;
    }
  });
  harness.sync();
  assert.equal(harness.getCurrentIndex(), 1, "opening Photo Editor must add an in-page history entry");
  harness.back();
  assert.equal(closeCalls, 1, "Back must call closePhotoEditor()");
  assert.equal(editor.hidden, true, "Back must hide Photo Editor");
  assert.equal(harness.getCurrentIndex(), 0, "closing Photo Editor must not navigate away");
  assert.equal(harness.getCurrentState().page, "storefront");
}

// Nested overlays: close only the most recently opened overlay on each Back.
{
  const parent = makeElement({ id: "parentModal", className: "modal show" });
  const child = makeElement({ id: "photoEditorModal", className: "photo-editor-modal" });
  let editorCloseCalls = 0;
  const harness = createHarness([parent, child], {
    closePhotoEditor() {
      editorCloseCalls++;
      child.hidden = true;
    },
    hideModal(id) {
      assert.equal(id, "parentModal");
      parent.classList.remove("show");
      parent.hidden = true;
    }
  });
  harness.sync();
  harness.back();
  assert.equal(editorCloseCalls, 1, "the topmost nested overlay must close first");
  assert.equal(parent.hidden, false, "the underlying modal must remain open");
  assert.equal(harness.getCurrentIndex(), 1, "the remaining overlay must retain its Back step");
  harness.back();
  assert.equal(parent.hidden, true, "the underlying modal must close on the next Back");
  assert.equal(harness.getCurrentIndex(), 0, "all overlay history entries must be cleared");
}

// With no overlay, the handler must not create a same-page history entry.
{
  const harness = createHarness([]);
  assert.equal(harness.getCurrentIndex(), 0);
  harness.back();
  assert.equal(harness.getHistoryLength(), 1);
}

// The storefront cleanup and cache-busting contract must stay connected.
assert.ok(appSource.includes("window.pmCloseProductImageViewer=dismiss"));
assert.ok(appSource.includes("document.body.style.overflow=previousBodyOverflow"));
assert.ok(handlerSource.includes('".product-image-viewer:not([hidden])"'));
assert.ok(handlerSource.includes('".photo-editor-modal:not([hidden])"'));
assert.ok(handlerSource.includes('"#pmLiveEditor:not([hidden])"'));
assert.ok(workerSource.includes('parts-market-pwa-theme-center-v16'));
assert.ok(workerSource.includes('back-button-handler.js?v=global-back-v2'));

for (const file of ["index.html", "admin.html", "product.html", "track.html", "live-preview.html"]) {
  const html = fs.readFileSync(file, "utf8");
  assert.ok(html.includes("back-button-handler.js?v=global-back-v2"),
    file + " must load the updated Back handler");
}

console.log("Global Back overlay contract tests passed.");
