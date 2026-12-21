"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const root = path.resolve(__dirname, "..");
const read = file => fs.readFileSync(path.join(root, file), "utf8");

const sql = read("supabase/migrations/20261221000000_smart_product_search.sql");
assert.match(sql, /CREATE OR REPLACE FUNCTION public\.normalize_storefront_search/, "search normalizer function is required");
assert.match(sql, /brake|ব্রেক/, "Bengali/English synonym mapping is required");
assert.match(sql, /braek|typo/, "common typo alias is required");
assert.match(sql, /regexp_split_to_table/, "token-wise matching is required");
assert.match(sql, /normalize_storefront_search\(\s*concat_ws/, "both query and product text must be normalized");
assert.match(sql, /CREATE OR REPLACE FUNCTION public\.get_storefront_products_page/, "pagination signature must be preserved by recreation");
assert.match(sql, /p_search text DEFAULT ''/, "p_search argument must remain unchanged");

console.log("Smart product search contract checks passed.");
