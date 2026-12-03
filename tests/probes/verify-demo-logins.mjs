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

await p.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true });
await p.goto("http://localhost:3000/login.html", { waitUntil: "networkidle2" });
await new Promise((r) => setTimeout(r, 500));

// 1. Eye toggle on the login password field
ok("login eye toggle present", Boolean(await p.$('[data-pass-for="c-pass"]')));
await p.type("#c-pass", "secret123");
const typeBefore = await p.$eval("#c-pass", (el) => el.type);
await p.click('[data-pass-for="c-pass"]');
const typeAfter = await p.$eval("#c-pass", (el) => el.type);
const eyeOn = await p.$eval('[data-pass-for="c-pass"]', (el) => el.classList.contains("is-on"));
ok("eye reveals the password", typeBefore === "password" && typeAfter === "text", `${typeBefore} -> ${typeAfter}`);
ok("eye highlights while revealed", eyeOn);
await p.click('[data-pass-for="c-pass"]');
ok("eye hides again", (await p.$eval("#c-pass", (el) => el.type)) === "password");

// 2. Demo logins panel: five accounts, tap-to-fill
const rows = await p.$$eval(".demo-login", (els) => els.map((el) => ({
  username: el.querySelector("b")?.textContent,
  phone: el.getAttribute("data-phone"),
  password: el.getAttribute("data-password")
})));
ok("demo panel lists all 5 demo accounts", rows.length === 5, `${rows.length} rows`);
ok("panel shows phone AND password per row", rows.every((r) => r.phone && r.password), JSON.stringify(rows[0]));

// Eye shows the filled demo password
await rows[0] && await p.click(".demo-login");
const filled = await p.evaluate(() => ({
  phone: document.getElementById("c-phone").value,
  password: document.getElementById("c-pass").value
}));
ok("tapping a demo row fills phone + password", filled.phone === rows[0].phone && filled.password === rows[0].password, JSON.stringify(filled));
await p.click('[data-pass-for="c-pass"]');
ok("eye reveals the demo password", (await p.$eval("#c-pass", (el) => el.type)) === "text");

// 3. Signing in with the filled demo credentials works
await p.evaluate(() => document.getElementById("login-button").click());
await p.waitForFunction(() => location.pathname.endsWith("index.html") || location.pathname === "/", { timeout: 15000 });
ok("demo login succeeds from the panel", true, p.url());
await p.evaluate(() => localStorage.clear());

console.log(fail === 0 ? "DEMO-LOGINS PASS" : `DEMO-LOGINS ${fail} FAILED`);
await b.close();
process.exit(fail ? 1 : 0);
