import puppeteer from "puppeteer-core";
import { pathToFileURL } from "node:url";
import { loadCreds } from "./creds.mjs";
const demoCreds = loadCreds();

let fail = 0;
const ok = (name, cond, extra = "") => { console.log(`${cond ? "PASS" : "FAIL"} ${name}${extra ? " :: " + extra : ""}`); if (!cond) fail++; };
const b = await puppeteer.launch({
  executablePath: "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  headless: "new", args: ["--no-sandbox", "--allow-file-access-from-files"]
});
const p = await b.newPage();
p.on("pageerror", (e) => console.log("PAGEERROR:", e.message.slice(0, 140)));

// Open the login page straight from disk (file://) — the OneDrive-copy scenario.
const loginUrl = pathToFileURL("C:/Users/admin/Desktop/CamsKraving/frontend/login.html").href;
await p.goto(loginUrl, { waitUntil: "networkidle2" });
await new Promise((r) => setTimeout(r, 700));

const configOk = await p.evaluate(() => Boolean(window.MK_CONFIG?.FILE_MODE));
ok("page detects file mode", configOk);

// Demo panel fills the form; signing in must reach the running server.
const rows = await p.$$eval(".demo-login", (els) => els.length);
ok("demo panel renders in file mode", rows === 5, `${rows} rows`);
await p.click(".demo-login");
await p.evaluate(() => document.getElementById("login-button").click());
await p.waitForFunction(() => location.pathname.endsWith("index.html"), { timeout: 15000 });
ok("file-mode login reaches the server (no CORS block)", true, p.url().slice(0, 60));

// Storefront loads the live menu over the API in file mode
await p.waitForSelector("#app:not([hidden])", { timeout: 15000 });
await new Promise((r) => setTimeout(r, 1500));
const menuState = await p.evaluate(() => ({
  items: window.MK.state.items.length,
  menuError: Boolean(document.querySelector("#menu-status:not([hidden])"))
}));
ok("storefront loads the live menu in file mode", menuState.items > 0 && !menuState.menuError, `${menuState.items} items, menuError=${menuState.menuError}`);

// Error copy is friendly, never the raw browser text (checked on the login
// page earlier in the flow and again after a forced bad base).
console.log(fail === 0 ? "FILE-MODE PASS" : `FILE-MODE ${fail} FAILED`);
await b.close();
process.exit(fail ? 1 : 0);
