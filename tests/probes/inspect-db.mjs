import { open } from "sqlite";
import sqlite3 from "sqlite3";
import { fileURLToPath } from "node:url";
const db = await open({ filename: fileURLToPath(new URL("../../backend/database.sqlite", import.meta.url)), driver: sqlite3.Database });
const rows = await db.all("SELECT action, username, detail, created_at FROM admin_audit WHERE action LIKE 'admin_login%' ORDER BY id DESC LIMIT 12");
for (const r of rows) console.log([r.created_at, r.action, r.username, r.detail].join(" | "));
const hash = await db.get("SELECT password_hash FROM admin_users WHERE username = 'admin'");
console.log("hash prefix:", hash.password_hash.slice(0, 7));
await db.close();
