"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const root = path.resolve(__dirname, "..");
const read = file => fs.readFileSync(path.join(root, file), "utf8");

const sql = read("supabase/migrations/20261221001000_stock_movements.sql");
const admin = read("admin.js");
assert.match(sql, /create table if not exists public\.stock_movements/, "movement table is required");
assert.match(sql, /create or replace function public\.adjust_product_stock/, "stock adjustment RPC is required");
assert.match(sql, /for update/, "RPC must lock the product row");
assert.match(sql, /next_stock\s*<\s*0|would go negative|stock cannot go negative/i, "RPC must reject negative stock");
assert.match(sql, /insert into public\.stock_movements/, "RPC must record movement history");
assert.match(sql, /enable row level security/, "movement table must use RLS");
assert.match(admin, /db\.rpc\(['"]adjust_product_stock['"]/, "admin stock editor must use the safe RPC");

console.log("Stock safety contract checks passed.");
