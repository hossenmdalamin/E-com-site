const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");

const js = fs.readFileSync("admin.js", "utf8");
const start = js.indexOf("function updateAdminNavScrollState()");
const end = js.indexOf("\nwindow.addEventListener('scroll',updateAdminNavScrollState", start);
assert.ok(start >= 0 && end > start, "Admin navigation scroll-state function must exist.");

const functionSource = js.slice(start, end);
assert.match(functionSource, /scrollY>90/, "Compact mode should retain the existing 90px enter threshold.");
assert.match(functionSource, /scrollY<40/, "Compact mode should use a separate lower exit threshold.");

function createHarness() {
  const classes = new Set();
  const sidebar = {
    classList: {
      contains: name => classes.has(name),
      add: name => classes.add(name),
      remove: name => classes.delete(name)
    }
  };
  return {
    classes,
    sidebar,
    update(scrollY, isMobile = true, hasSidebar = true) {
      const context = {
        document: { querySelector: () => hasSidebar ? sidebar : null },
        window: { scrollY, matchMedia: () => ({ matches: isMobile }) }
      };
      vm.runInNewContext(functionSource + "\nupdateAdminNavScrollState();", context);
    }
  };
}

const nav = createHarness();
nav.update(0);
assert.equal(nav.classes.has("sidebar-compact"), false, "Navigation starts expanded at the top.");
nav.update(91);
assert.equal(nav.classes.has("sidebar-compact"), true, "Scrolling down past 90px enables compact mode.");
nav.update(85);
assert.equal(nav.classes.has("sidebar-compact"), true, "Small upward movement must not expand the navigation.");
nav.update(60);
assert.equal(nav.classes.has("sidebar-compact"), true, "Navigation remains compact inside the hysteresis band.");
nav.update(41);
assert.equal(nav.classes.has("sidebar-compact"), true, "Navigation stays compact until it nears the top.");
nav.update(39);
assert.equal(nav.classes.has("sidebar-compact"), false, "Scrolling above the 40px exit threshold expands navigation.");
nav.update(80);
assert.equal(nav.classes.has("sidebar-compact"), false, "Small downward movement below the enter threshold stays expanded.");
nav.update(91);
assert.equal(nav.classes.has("sidebar-compact"), true, "Crossing the enter threshold enables compact mode again.");
nav.update(250, false);
assert.equal(nav.classes.has("sidebar-compact"), false, "Desktop widths always remove compact mode.");
nav.update(250, true);
assert.equal(nav.classes.has("sidebar-compact"), true, "Returning to mobile at a scrolled position restores compact mode.");

const noSidebar = createHarness();
assert.doesNotThrow(() => noSidebar.update(120, true, false), "Missing sidebar should be handled safely.");

console.log("PASS: mobile admin navigation uses stable scroll hysteresis without repeated compact/expanded toggling.");
