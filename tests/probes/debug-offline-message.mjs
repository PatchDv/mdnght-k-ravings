import puppeteer from "puppeteer-core";
import { pathToFileURL } from "node:url";
import { loadCreds } from "./creds.mjs";
const demoCreds = loadCreds();
const b = await puppeteer.launch({
  executablePath: "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  headless: "new", args: ["--no-sandbox"]
});
const p = await b.newPage();
await p.goto(pathToFileURL("C:/Users/admin/Desktop/CamsKraving/frontend/login.html").href, { waitUntil: "networkidle2" });
await new Promise((r) => setTimeout(r, 500));
await p.click(".demo-login");
await p.evaluate(() => document.getElementById("login-button").click());
await new Promise((r) => setTimeout(r, 1500));
const state = await p.evaluate(() => ({
  error: document.getElementById("login-error")?.textContent || "",
  onLogin: location.pathname.endsWith("login.html")
}));
console.log(JSON.stringify(state));
ok = (n, c) => console.log(`${c ? "PASS" : "FAIL"} ${n}`);
ok("friendly message shown (no raw 'Failed to fetch')", /npm start/i.test(state.error) && !/failed to fetch/i.test(state.error));
await b.close();
