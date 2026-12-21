"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const root = path.resolve(__dirname, "..");
const read = file => fs.readFileSync(path.join(root, file), "utf8");

const sql = read("supabase/migrations/20261221003000_order_verification_flag.sql");
const admin = read("admin.js");
const css = read("admin.css");
assert.match(sql, /alter table public\.orders[\s\S]*?add column if not exists needs_verification/, "verification column is required");
assert.match(sql, /is_main_admin|has_admin_permission/, "flag must be admin-only");
assert.match(sql, /orders\.update/, "verification flag must use the real orders.update permission");
assert.doesNotMatch(sql, /orders\.manage/, "orders.manage is not a real RBAC key");
assert.match(admin, /data-fraud-phone=/, "fraud history action is required");
assert.match(admin, /bindFraudButtons/, "fraud panel controller is required");
assert.match(admin, /data-verification-toggle/, "verification flag toggle is required");
assert.match(admin, /delivered|returned|cancelled/, "history must count delivered/cancelled/returned orders");
assert.doesNotMatch(admin, /auto.?block/i, "must not auto-block customers");
assert.match(css, /\.fraud-panel/, "fraud panel styling is required");

console.log("Fraud history contract checks passed.");
