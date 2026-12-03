import bcrypt from "bcryptjs";
import crypto from "crypto";
import { getDb, initDb } from "../config/db.js";
import { env } from "../config/env.js";
import { categoryData, menuData } from "./menuData.js";

// No credentials belong in the source. The admin account is created only when
// ADMIN_USERNAME + ADMIN_PASSWORD are set; a dev machine without them gets a
// one-time random password printed in the console.
const ADMIN_USERNAME = env.adminBootstrapUsername;
const ADMIN_PASSWORD = env.adminBootstrapPassword;

export async function seedDatabase() {
  const db = await getDb();
  const categoryCount = await db.get("SELECT COUNT(*) AS count FROM categories");

  if (categoryCount.count === 0) {
    console.log("Seeding menu...");

    const itemIdByName = new Map();

    for (const category of categoryData) {
      const result = await db.run(
        `INSERT INTO categories (name, slug, description, accent, display_order, is_active)
        VALUES (?, ?, ?, ?, ?, 1)`,
        [category.name, category.slug, category.description, category.accent, category.displayOrder]
      );

      const items = menuData[category.slug] || [];
      for (const item of items) {
        const itemResult = await db.run(
          `INSERT INTO menu_items
            (category_id, name, description, price, image_key, badge, tags, option_groups,
            is_available, is_featured, display_order)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)`,
          [
            result.lastID,
            item.name,
            item.description,
            item.price,
            item.imageKey,
            item.badge || "",
            JSON.stringify(item.tags || []),
            JSON.stringify(item.optionGroups || []),
            item.isFeatured ? 1 : 0,
            item.displayOrder
          ]
        );
        itemIdByName.set(item.name, itemResult.lastID);
      }
    }

    // No sample orders: the dashboard starts at zero and fills up with real
    // transactions as customers order.
    console.log("Menu seeded.");
  }

  const adminCount = await db.get("SELECT COUNT(*) AS count FROM admin_users");
  if (adminCount.count === 0) {
    if (!ADMIN_USERNAME || !ADMIN_PASSWORD) {
      if (env.isProd) {
        throw new Error("No admin account exists and ADMIN_USERNAME/ADMIN_PASSWORD are not set.");
      }
    }
    const username = ADMIN_USERNAME || "admin";
    // Dev-only convenience: a random one-time password, never a baked-in default.
    const password = ADMIN_PASSWORD || crypto.randomBytes(9).toString("base64url");
    const hash = await bcrypt.hash(password, 10);
    await db.run(
      "INSERT INTO admin_users (username, password_hash, display_name) VALUES (?, ?, ?)",
      [username, hash, "MDNGHT Store Team"]
    );
    if (ADMIN_PASSWORD) console.log(`Admin account created (${username}).`);
    else console.warn(`[dev] Admin account created: ${username} / ${password}\n[dev] Set ADMIN_USERNAME and ADMIN_PASSWORD in .env to choose your own.`);
  }

  return true;
}

async function main() {
  await initDb();
  await seedDatabase();
  const db = await getDb();
  await db.close();
  console.log("Seed complete.");
}

if (process.argv[1] && process.argv[1].replaceAll("\\", "/").endsWith("backend/seed/seed.js")) {
  main().catch((error) => {
    console.error(error);
    process.exit(1);
  });
}
