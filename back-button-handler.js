/* Global Android/browser Back handling for in-page overlays.
   Cart and category drawers retain their existing history handlers. */
(() => {
  "use strict";

  const STATE_KEY = "pmOverlayBack";
  const openStack = [];
  let sequence = 0;
  let historyToken = null;
  let historyEntryActive = false;
  let ignoreNextPop = false;

  function getActiveItems() {
    const items = [];
    const selector = [
      ".modal.show:not([hidden])",
      ".compare-modal:not([hidden])",
      ".photo-editor-modal:not([hidden])",
      ".product-image-viewer:not([hidden])",
      "dialog[open]",
      '[role="dialog"][aria-modal="true"]:not([hidden])',
      '[data-pm-back-overlay]:not([hidden])',
      "#bikeSelectorAdminTools:not([hidden])",
      "#pmLiveEditor:not([hidden])"
    ].join(",");

    document.querySelectorAll(selector).forEach((element) => {
      if (!element || !element.isConnected || element.hidden) return;
      if (element.getAttribute?.("aria-hidden") === "true") return;
      if (element.id === "pmCategoryDialog" || element.id === "cartDrawer") return;
      if (element.matches(".modal") && !element.classList.contains("show")) return;
      items.push({ key: element.id || element, element });
    });

    if (document.body.classList.contains("admin-menu-open")) {
      items.push({ key: "admin-sidebar-menu", adminMenu: true });
    }
    return items;
  }

  function closeItem(item) {
    if (item.adminMenu) {
      if (typeof window.setAdminMenu === "function") window.setAdminMenu(false);
      else {
        document.body.classList.remove("admin-menu-open");
        document.getElementById("adminMenuToggle")?.setAttribute("aria-expanded", "false");
      }
      document.getElementById("adminMenuToggle")?.focus?.();
      return;
    }

    const element = item.element;
    if (!element || !element.isConnected) return;

    if (element.classList.contains("product-image-viewer")) {
      if (typeof window.pmCloseProductImageViewer === "function") {
        window.pmCloseProductImageViewer();
      } else {
        element.remove();
        document.body.style.overflow = "";
      }
      return;
    }
    if (element.id === "photoEditorModal") {
      if (typeof window.closePhotoEditor === "function") window.closePhotoEditor();
      else element.hidden = true;
      return;
    }
    if (element.id === "pmLiveEditor") {
      const closeButton = document.getElementById("pmEditorClose");
      if (closeButton) closeButton.click();
      else element.hidden = true;
      return;
    }
    if (element.id === "bikeSelectorAdminTools" && typeof window.closeBikeSelectorManagers === "function") {
      window.closeBikeSelectorManagers();
      return;
    }
    if (element.id === "bikeSelectorScreen" && typeof window.closeBikeSelector === "function") {
      window.closeBikeSelector();
      return;
    }
    if (element.classList.contains("modal") && typeof window.hideModal === "function") {
      window.hideModal(element.id);
      return;
    }
    if (element.matches("dialog[open]") && typeof element.close === "function") {
      element.close();
      return;
    }

    const customClose = element.querySelector?.("[data-pm-back-close]");
    if (customClose) {
      customClose.click();
      return;
    }

    element.classList.remove("show", "is-open");
    element.hidden = true;
    if (element.id === "compareModal") document.getElementById("compareOpen")?.focus?.();
  }

  function pushOverlayHistoryEntry() {
    historyToken = "overlay-" + (++sequence) + "-" + Date.now().toString(36);
    history.pushState({ ...(history.state || {}), [STATE_KEY]: historyToken }, "", location.href);
    historyEntryActive = true;
  }

  function syncOverlays() {
    const active = getActiveItems();
    const activeKeys = new Set(active.map((item) => item.key));

    // Preserve opening order while removing overlays closed by their own UI.
    for (let i = openStack.length - 1; i >= 0; i--) {
      if (!activeKeys.has(openStack[i].key)) openStack.splice(i, 1);
    }
    active.forEach((item) => {
      if (!openStack.some((entry) => entry.key === item.key)) openStack.push(item);
    });

    // One history entry represents the whole open-overlay stack. This avoids
    // stale entries when a parent dialog closes several nested panels at once.
    if (openStack.length && !historyEntryActive) pushOverlayHistoryEntry();

    // If the last overlay was closed manually while our entry is current,
    // remove that entry. If another drawer sits above it, clean it when Back
    // returns to this same-URL entry instead of navigating away.
    if (!openStack.length && historyEntryActive && history.state?.[STATE_KEY] === historyToken) {
      ignoreNextPop = true;
      historyEntryActive = false;
      history.back();
    }
  }

  window.addEventListener("popstate", (event) => {
    if (ignoreNextPop) {
      ignoreNextPop = false;
      historyToken = null;
      return;
    }

    // Back may have closed a later cart/category drawer. In that case the
    // browser has returned to our overlay entry, so keep our overlay open.
    if (historyEntryActive && event.state?.[STATE_KEY] === historyToken) {
      if (!openStack.length) {
        const state = { ...(event.state || {}) };
        delete state[STATE_KEY];
        history.replaceState(state, "", location.href);
        historyEntryActive = false;
        historyToken = null;
      }
      return;
    }

    if (!openStack.length) {
      historyEntryActive = false;
      historyToken = null;
      return;
    }

    const top = openStack.pop();
    closeItem(top);
    if (openStack.length) pushOverlayHistoryEntry();
    else {
      historyEntryActive = false;
      historyToken = null;
    }
  });

  const observer = new MutationObserver(syncOverlays);
  observer.observe(document.documentElement, {
    subtree: true,
    childList: true,
    attributes: true,
    attributeFilter: ["class", "hidden", "aria-hidden", "style", "open"]
  });

  syncOverlays();
})();
