"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const root = path.resolve(__dirname, "..");
const read = file => fs.readFileSync(path.join(root, file), "utf8");

const sql = read("supabase/migrations/20261221002000_order_workspace.sql");
const admin = read("admin.js");
const css = read("admin.css");
assert.match(sql, /create table if not exists public\.order_internal_notes/, "internal note table is required");
assert.match(sql, /enable row level security/, "internal notes must use RLS");
assert.match(sql, /has_admin_permission|is_main_admin/, "internal notes must be admin-only");
assert.match(admin, /data-order-note=/, "order note editor is required");
assert.match(admin, /from\('order_internal_notes'\)/, "note save must write to the private table");
assert.match(admin, /data-order-edit-save/, "order edit save action is required");
assert.match(admin, /data-print-invoice/, "invoice print action is required");
assert.match(admin, /window\.open\(/, "print must open a printable view");
assert.match(sql, /on public\.order_items[\s\S]*?for update[\s\S]*?orders\.update/, "order item quantity edits need an admin UPDATE policy");
assert.match(sql, /grant update[\s\S]*?on table public\.order_items/, "order item UPDATE grant is required");
assert.match(admin, /orders'\)\.update\(\{total:/, "quantity edits must recalculate stored order total");
assert.match(css, /\.order-workspace/, "workspace styling is required");

console.log("Order workspace contract checks passed.");
