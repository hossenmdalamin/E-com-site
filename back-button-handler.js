/* Global Android/browser Back handling for in-page overlays.
   Existing cart and category drawers keep their own history handlers. */
(() => {
  "use strict";

  const STATE_KEY = "pmOverlayBack";
  const entries = [];
  let sequence = 0;
  let ignoreNextPop = false;

  function activeItems() {
    const items = [];
    const selector = [
      ".modal.show",
      ".compare-modal:not([hidden])",
      ".photo-editor-modal:not([hidden])",
      '[role="dialog"][aria-modal="true"]:not([hidden])',
      "#bikeSelectorAdminTools:not([hidden])"
    ].join(",");

    document.querySelectorAll(selector).forEach((element) => {
      if (element.id === "pmCategoryDialog") return; // already history-aware in app.js
      if (element.id === "cartDrawer") return;       // already history-aware in app.js
      items.push({ key: element.id || element, element });
    });

    if (document.body.classList.contains("admin-menu-open")) {
      items.push({ key: "admin-sidebar-menu", adminMenu: true });
    }
    return items;
  }

  function isActive(item) {
    if (item.adminMenu) return document.body.classList.contains("admin-menu-open");
    const element = item.element;
    if (!element || !element.isConnected || element.hidden) return false;
    if (element.matches(".modal")) return element.classList.contains("show");
    if (element.id === "bikeSelectorAdminTools") return !element.hidden;
    return true;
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

    if (element.id === "photoEditorModal" && typeof window.closePhotoEditor === "function") {
      window.closePhotoEditor();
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

    element.classList.remove("show", "is-open");
    element.hidden = true;
    if (element.id === "compareModal") document.getElementById("compareOpen")?.focus?.();
  }

  function syncHistoryWithOverlays() {
    const active = activeItems();
    const activeKeys = new Set(active.map((item) => item.key));

    // If a user closed an overlay with its own close button, discard its
    // matching history entry so the next Back press does not close the page.
    while (entries.length && !activeKeys.has(entries[entries.length - 1].item.key)) {
      const removed = entries.pop();
      if (history.state?.[STATE_KEY] === removed.token) {
        ignoreNextPop = true;
        history.back();
        return;
      }
    }

    // Push one same-URL history entry for each newly opened overlay.
    active.forEach((item) => {
      if (entries.some((entry) => entry.item.key === item.key)) return;
      const token = "overlay-" + (++sequence) + "-" + Date.now().toString(36);
      entries.push({ item, token });
      history.pushState({ ...(history.state || {}), [STATE_KEY]: token }, "", location.href);
    });
  }

  window.addEventListener("popstate", (event) => {
    if (ignoreNextPop) {
      ignoreNextPop = false;
      syncHistoryWithOverlays();
      return;
    }

    const top = entries[entries.length - 1];
    if (!top) return;

    // A later overlay (or the cart/category drawer) may have been opened
    // above this one. If Back returned to this entry, leave it open.
    if (event.state?.[STATE_KEY] === top.token) return;

    entries.pop();
    closeItem(top.item);
    syncHistoryWithOverlays();
  });

  const observer = new MutationObserver(syncHistoryWithOverlays);
  observer.observe(document.documentElement, {
    subtree: true,
    childList: true,
    attributes: true,
    attributeFilter: ["class", "hidden", "aria-hidden"]
  });

  syncHistoryWithOverlays();
})();
