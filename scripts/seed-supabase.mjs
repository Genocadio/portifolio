import { createClient } from "@supabase/supabase-js";
import fs from "node:fs";
import path from "node:path";

function loadEnvFile(file) {
  if (!fs.existsSync(file)) return;
  for (const line of fs.readFileSync(file, "utf8").split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (!m || process.env[m[1]]) continue;
    let value = m[2];
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    }
    process.env[m[1]] = value;
  }
}

loadEnvFile(path.resolve(".env.local"));
loadEnvFile(path.resolve(".env"));

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY;

if (!url) {
  console.error("Missing NEXT_PUBLIC_SUPABASE_URL.");
  process.exit(1);
}
if (!serviceKey) {
  console.error("Missing SUPABASE_SERVICE_ROLE_KEY (service role / secret key).");
  console.error("Get it from Supabase Dashboard > Project Settings > API, then run:");
  console.error("  SUPABASE_SERVICE_ROLE_KEY=... node scripts/seed-supabase.mjs");
  process.exit(1);
}

const contentPath = path.resolve("data/portfolio.json");
const content = JSON.parse(fs.readFileSync(contentPath, "utf8"));
const supabase = createClient(url, serviceKey, { auth: { persistSession: false } });

const { data, error } = await supabase
  .from("portfolio_content")
  .upsert({ id: "main", content, published: true, updated_at: new Date().toISOString() })
  .select("id,published,updated_at");

if (error) {
  console.error("Seed failed:", error.message);
  console.error("Make sure you ran supabase/schema.sql in the Supabase SQL Editor first.");
  process.exit(1);
}

console.log("Seeded portfolio_content:", data?.[0] ?? { id: "main" });
