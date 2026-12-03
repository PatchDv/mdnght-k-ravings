import { open } from "sqlite";
import sqlite3 from "sqlite3";
import { fileURLToPath } from "node:url";
const db = await open({ filename: fileURLToPath(new URL("../../backend/database.sqlite", import.meta.url)), driver: sqlite3.Database });
const items = await db.all("SELECT id, name, price, is_available FROM menu_items WHERE id <= 3 ORDER BY id");
for (const i of items) console.log([i.id, i.name, i.price, "available=" + i.is_available].join(" | "));
await db.close();
