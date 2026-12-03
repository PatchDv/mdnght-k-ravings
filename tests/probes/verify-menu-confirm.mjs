import puppeteer from "puppeteer-core";
import { loadCreds } from "./creds.mjs";
const demoCreds = loadCreds();

let fail = 0;
const ok = (name, cond, extra = "") => { console.log(`${cond ? "PASS" : "FAIL"} ${name}${extra ? " :: " + extra : ""}`); if (!cond) fail++; };
const b = await puppeteer.launch({
  executablePath: "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  headless: "new", args: ["--no-sandbox"]
});
const p = await b.newPage();
p.on("pageerror", (e) => console.log("PAGEERROR:", e.message.slice(0, 140)));

// Replace an input's whole value: click, select-all, type.
async function replaceInput(selector, value) {
  await p.click(selector);
  await p.keyboard.down("Control");
  await p.keyboard.press("a");
  await p.keyboard.up("Control");
  await p.keyboard.type(value);
}

// Admin sign-in → board → Menu view
await p.setViewport({ width: 1360, height: 900 });
await p.goto("http://localhost:3000/staff-portal-x7k2", { waitUntil: "networkidle2" });
await p.type("#login-user", "admin");
await p.type("#login-pass", demoCreds.adminPassword);
await p.evaluate(() => document.getElementById("login-button").click());
await p.waitForFunction(() => location.pathname.endsWith("/board"), { timeout: 15000 });
await p.waitForSelector("#admin-app:not([hidden])");
await new Promise((r) => setTimeout(r, 1200));
await p.evaluate(() => document.querySelector('[data-view="menu"]')?.click());
await new Promise((r) => setTimeout(r, 1000));

// Open the first dish's editor
const dish = await p.evaluate(() => {
  const btn = document.querySelector("[data-edit]");
  return btn ? { id: Number(btn.dataset.edit), name: btn.getAttribute("aria-label").replace("Edit ", "") } : null;
});
ok("a dish editor is reachable", Boolean(dish), JSON.stringify(dish));
await p.evaluate(() => document.querySelector("[data-edit]").click());
await p.waitForSelector("#edit-name", { timeout: 5000 });
const oldName = await p.$eval("#edit-name", (el) => el.value);
const oldPrice = await p.$eval("#edit-price", (el) => Number(el.value));
const newName = `${oldName} II`;
const newPrice = oldPrice + 5;

// Change name + price, press Save → confirmation dialog with old → new rows
await replaceInput("#edit-name", newName);
await replaceInput("#edit-price", String(newPrice));
await p.click("#editor-save");
await p.waitForSelector(".save-confirm-scrim", { timeout: 5000 });

const dialogText = await p.evaluate(() => document.querySelector(".save-confirm-scrim")?.innerText.replace(/\s+/g, " "));
ok("confirm dialog appears", Boolean(dialogText), dialogText?.slice(0, 120));
ok("dialog shows old → new price", dialogText?.includes(String(oldPrice)) && dialogText?.includes(String(newPrice)), "price rows");
ok("dialog shows old → new name", dialogText?.includes(oldName) && dialogText?.includes(newName), "name rows");

// Escape cancels: dialog closes, editor stays, old values restored
await p.keyboard.press("Escape");
await new Promise((r) => setTimeout(r, 300));
ok("Escape closes the confirm dialog", !(await p.$(".save-confirm-scrim")));
const restored = await p.evaluate(() => ({
  name: document.getElementById("edit-name")?.value,
  price: Number(document.getElementById("edit-price")?.value)
}));
ok("Cancel restores the old name and price", restored.name === oldName && restored.price === oldPrice, JSON.stringify(restored));

// Redo the change; Save → dialog; Enter confirms and the dish is saved
await replaceInput("#edit-name", newName);
await replaceInput("#edit-price", String(newPrice));
await p.click("#editor-save");
await p.waitForSelector(".save-confirm-scrim", { timeout: 5000 });
await p.keyboard.press("Enter");
await p.waitForFunction(() => !document.querySelector(".save-confirm-scrim"), { timeout: 8000 });
await new Promise((r) => setTimeout(r, 1200));
const savedDish = await p.evaluate(async (id) => {
  const r = await fetch("/api/admin/menu");
  const body = await r.json();
  const item = body.data.items.find((i) => i.id === id);
  return item ? { name: item.name, price: item.price } : null;
}, dish.id);
ok("Enter confirms and the dish is saved with the new name", savedDish?.name === newName, savedDish?.name || "not found");
ok("saved dish carries the new price", savedDish?.price === newPrice, `price ${savedDish?.price}`);

// Double-dialog guard: open the editor again, change the price, Save, and
// while the confirm dialog is open, focus the editor name input (behind the
// scrim) and press Enter — a second dialog must NOT stack.
await p.evaluate(() => document.querySelector("[data-edit]")?.click());
await p.waitForSelector("#edit-name", { timeout: 5000 });
await replaceInput("#edit-price", String(oldPrice));
await p.click("#editor-save");
await p.waitForSelector(".save-confirm-scrim", { timeout: 5000 });
await p.evaluate(() => document.getElementById("edit-name").focus());
await p.keyboard.press("Enter");
await new Promise((r) => setTimeout(r, 400));
const scrimCount = await p.evaluate(() => document.querySelectorAll(".save-confirm-scrim").length);
ok("Enter behind the dialog does not stack a second one", scrimCount <= 1, `${scrimCount} scrim(s) open`);

// Cleanup: restore the dish's original name and price through the dialog
await p.keyboard.press("Escape");
await new Promise((r) => setTimeout(r, 300));
await p.evaluate(() => document.querySelector("[data-edit]")?.click());
await p.waitForSelector("#edit-name", { timeout: 5000 });
await replaceInput("#edit-name", oldName);
await replaceInput("#edit-price", String(oldPrice));
await p.click("#editor-save");
await p.waitForSelector(".save-confirm-scrim", { timeout: 5000 });
await p.keyboard.press("Enter");
await p.waitForFunction(() => !document.querySelector(".save-confirm-scrim"), { timeout: 8000 });
await new Promise((r) => setTimeout(r, 1200));
const finalDish = await p.evaluate(async (id) => {
  const r = await fetch("/api/admin/menu");
  const body = await r.json();
  const item = body.data.items.find((i) => i.id === id);
  return item ? { name: item.name, price: item.price } : null;
}, dish.id);
ok("dish restored to its original name and price", finalDish?.name === oldName && finalDish?.price === oldPrice, finalDish ? `${finalDish.name} @ ${finalDish.price}` : "not found");

console.log(fail === 0 ? "MENU-CONFIRM PASS" : `MENU-CONFIRM ${fail} FAILED`);
await b.close();
process.exit(fail ? 1 : 0);
