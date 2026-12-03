import puppeteer from "puppeteer-core";
import { pathToFileURL } from "node:url";
import { loadCreds } from "./creds.mjs";
const demoCreds = loadCreds();
const b = await puppeteer.launch({
  executablePath: "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  headless: "new", args: ["--no-sandbox", "--allow-file-access-from-files"]
});
const p = await b.newPage();
await p.goto(pathToFileURL("C:/Users/admin/Desktop/CamsKraving/frontend/login.html").href, { waitUntil: "networkidle2" });
await new Promise((r) => setTimeout(r, 500));

const probe = await p.evaluate(async () => {
  const out = { origin: location.origin, href: location.href.slice(0, 60) };
  try {
    const r = await fetch("http://localhost:3000/api/health");
    out.healthStatus = r.status;
    out.healthAcao = r.headers.get("access-control-allow-origin");
    out.healthBody = (await r.json()).message?.slice(0, 40);
  } catch (e) {
    out.healthError = e.message.slice(0, 80);
  }
  return out;
});
console.log(JSON.stringify(probe, null, 1));

// real login attempt from the page
const login = await p.evaluate(async () => {
  try {
    const r = await fetch("http://localhost:3000/api/customers/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username: "demo1", password: "x" })
    });
    return { status: r.status, acao: r.headers.get("access-control-allow-origin") };
  } catch (e) {
    return { error: e.message.slice(0, 60) };
  }
});
console.log("login probe:", JSON.stringify(login));
await b.close();
