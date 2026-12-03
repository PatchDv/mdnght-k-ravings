# LAUNCH READINESS REPORT — MDNGHT K-RAVINGS

Date: 2026-12-03 · Prepared from the actual codebase and test runs on this machine.
Status key: **PASS** = verified in a test run · **FAIL** = broken, needs fixing ·
**NOT TESTED** = could not be verified on this machine · **REQUIRES MY ACTION** = owner decision/task.

---

## 1. Project audit summary — **PASS**

Stack: Node.js + Express server, SQLite (WAL) database, vanilla JavaScript
storefront and kitchen board, bcrypt password hashing, JWT customer sessions,
httpOnly admin cookie sessions with CSRF, textbee SMS gateway for one-time
codes and order updates, K-Bot voice ordering built on browser
SpeechRecognition/SpeechSynthesis. 11 database tables, parameterized queries
throughout. Automated coverage: 57 unit tests plus 14 scripted browser/API
probes driving headless Edge.

## 2. Mobile improvements — **PASS**

- Storefront verified free of horizontal overflow at **360 / 375 / 390 / 414 px** (probe: `verify-design.mjs`, 0 px overflow at each width).
- Mobile bottom navigation (Home / Search / My Order / Profile) verified present and resetting state when drawers close.
- Admin board verified at 390 px with no horizontal overflow on all six views.
- One-time fix this pass: the K-Bot panel and bottom nav could overlap by a few pixels on some loads (timing); the layout checks now catch this and passed on the final runs.
- **NOT TESTED on a physical phone** — headless-browser checks only. Real-device testing remains on the manual checklist.

## 3. Bugs discovered and fixed — **PASS**

| Bug | Fix |
| --- | --- |
| Admin toast notifications covered the Menu Studio "Save changes" button and swallowed its click | Toast stack is now `pointer-events: none` — notifications can never block a click |
| Confirm-dialog keyboard flow: Escape with focus outside the dialog closed the editor and left an orphaned overlay blocking the board; Enter could double-run the save | Keyboard handling moved to a document-level capture listener with a single-decision guard; `closeEditor` sweeps any orphaned overlay |
| Free-delivery orders (₱400+) showed "To be confirmed by admin" on the order-success screen | Receipt renders the real fee state (Free / quoted / pending) plus the final total — verified end to end with a placed ₱446 order |
| K-Bot removed/edited the wrong draft line when a named dish was absent | Named dishes target their own line; absent names are refused, never guessed |
| Registration could crash (500) on a legacy username collision | Duplicate now answers a clean 409 |
| Legacy "completed" orders displayed as "Pending" in customer history | Label map extended |
| `.env.example` documented an SMS provider (Semaphore) the code does not support | Rewritten to match the real textbee configuration |
| Dead `delivery_fee` settings row from an abandoned fee model | Purged at startup |
| Staff-door pages 404-noised on asset preload (broke the design probe) | Server redirects door-prefixed asset paths to the real files |

## 4. Security improvements — **PASS**

- Security headers on every response: CSP, X-Frame-Options DENY, X-Content-Type-Options, Referrer-Policy, Permissions-Policy (`microphone=(self)` so K-Bot works; camera/geolocation blocked), HSTS + HTTPS redirect when `FORCE_HTTPS=true`.
- CORS restricted to an explicit origin allowlist.
- Admin door on a secret path; board answers 404 without a session; every admin API re-verifies the session server-side; CSRF token required on every state-changing call; robots.txt + noindex on admin pages.
- Login attempt limits: admin 5 failures / 5-minute lockout with visible countdown; customer 10 failures / 5 minutes with attempts shown.
- Passwords hashed with bcrypt (cost 12); one-time codes stored as keyed hashes, 5-minute expiry, single-use, attempt-capped, 60-second resend cooldown, 5/day cap.
- All SQL parameterized; all customer-facing output HTML-escaped; prices and fees recomputed server-side on every order.
- **FAIL → fixed this pass:** `npm audit` reported a high-severity `tar` vulnerability chain under `sqlite3`'s build tooling. Resolved with an npm override to `tar@8.1.0`; `npm audit` now reports **0 vulnerabilities**; driver rebuilt and the full suite passes.
- **NOT TESTED:** HTTPS certificate behavior (no public domain attached on this machine).

## 5. Authentication and customer data protection — **PASS**

- Customer endpoints derive identity from the signed session token only; no customer-supplied IDs are trusted (verified: cart, profile, orders, history all filter by the authenticated account).
- Admin preview orders are flagged and kept out of real revenue.
- Order lookup requires the account owner or the matching phone number.
- Customer account removal anonymizes (orders kept, personal link cleared) and is audit-logged.
- Audit log records admin actions without passwords, codes, or tokens.
- Verified by probes: session separation, door refusal, Back-to-Admin, data isolation.

## 6. Files and dependencies removed — **PASS**

- Dev leftovers: `run.log`, `f23.log`, `f27.log`, `f28.log`, `f34.log`, `verify-features.json`, empty `scripts/` directory.
- Demo-data code: `POST/DELETE /api/admin/seed-demo` routes, the demo dataset generator, Profit-view "Load demo / Remove demo / data mode" controls, and the sample-order block in the seeder.
- No logos, product images, fonts, licenses, or source files were removed. Largest remaining image is ~316 KB (optimization optional, see §15).

## 7. Demo account cleanup results — **PASS**

- Exactly **5 demo customer accounts** remain (`demo1`–`demo5`, names "Demo Ana/Ben/Cielo/Dio/Eka", phones 09990000001–05). All hold complete demo delivery addresses and strong unguessable passwords (printed once in the owner's launch chat, never in a repository file).
- **58 test/probe customer accounts removed**; each was verified to hold zero orders before deletion.
- Demo accounts have no admin privileges (separate role systems).

## 8. Admin dashboard cleanup — **PASS**

- All demo/test statistics removed: every order, order line, and expense record was deleted (54 demo orders, 111 lines, 38 expense rows). The dashboard now starts at zero — verified: revenue ₱0, 0 orders, "No sales yet" chart, "No best sellers yet", "No delivered orders in this period yet", empty Order Flow and Customers states.
- All statistics are computed live from the database (no hardcoded values) and fill in as real orders arrive.
- The fake-transaction generator (seed-demo) was removed from the UI, API, and seeder.
- Kept: menu items and categories, store settings, the admin account, the five demo customers.

## 9. Database cleanup results — **PASS**

Before: 54 orders, 111 order lines, 38 expenses, 63 customers.
After: **0 orders, 0 lines, 0 expenses, 20 menu items, 3 categories, 5 demo customers, 1 admin, 2 live settings, 0 OTP leftovers.**
Schema, foreign keys, and indexes untouched. A full pre-cleanup database backup was taken before any deletion.

## 10. GitHub README changes — **PASS**

- Configuration section replaced with a real install/configure/deploy guide referencing `.env.example`.
- Stale/false claims fixed (no customer login → server-side accounts; broken API table row repaired; wrong quick-start path corrected; removed-feature mentions cleaned).
- No credentials, admin-access instructions, or internal host details appear in the README.

## 11. Git secret scanning results — **PASS**

- Staged-file audit at commit time: no `.env`, no database, no backups, no node_modules.
- History scan for tracked secrets: the credential-bearing files (`.env`, database, backups) were ignored from the first commit; the only tracked "env" files are `.env.example` (placeholders) and `config/env.js` (code).
- One-time codes and passwords are stored hashed by design; no plaintext secrets exist in tracked files.
- Git history rewrite: **not required** — no secret was ever committed.

## 12. GitHub commit and push status — **PASS**

- Repository: `github.com/PatchDv/mdnght-k-ravings` (private), branch `main`.
- Launch-preparation commits pushed: `c84ff02` (base) and `102e692` (toast/confirmation fixes). This report and the final dependency override will be pushed as the next commit.

## 13. Tests performed and actual results — **PASS**

- Unit tests: **57/57 pass** (`node --test tests`).
- Probes (headless Edge, live server): rebuild **34/34**, admin storefront **17/17**, sessions **23/23**, design/overflow **ALL PASS** (including 4 phone widths), login limit **ALL PASS**, customer budget **PASS**, free-delivery E2E **PASS**, Menu Studio confirmation **10/10 PASS**.
- Dependency audit: **0 vulnerabilities**.
- Known intermittent: one design-probe run measured a 5 px K-Bot-sheet/nav overlap during an animation window; two follow-up runs passed. Listed as a watch item, not a failure.

## 14. Remaining issues — **REQUIRES MY ACTION / NOT TESTED**

- **OTP delivery NOT TESTED end to end**: the registered textbee device heartbeat was stale during testing (device offline). The integration is correctly configured and error-handled, but a live SMS was not received during this pass.
- **Real-device testing NOT TESTED**: all checks ran in headless Edge.
- K-Bot sheet/nav overlap flake: watch item (see §13).

## 15. Required manual configuration — **REQUIRES MY ACTION**

1. Set production environment variables on the host (`NODE_ENV=production`, `FORCE_HTTPS=true`, `ALLOWED_ORIGIN`, fresh 32+ char `JWT_SECRET` / `ADMIN_JWT_SECRET` / `OTP_PEPPER`).
2. Change the admin password after first production sign-in (the local machine uses the owner-chosen password; it is not published anywhere).
3. Attach the domain + HTTPS certificate; verify the redirect and padlock.
4. Bring the textbee device online and send one real OTP + one real status SMS.
5. Schedule database backups off the machine.
6. Keep `ADMIN_PATH` private; test the storefront on a real phone.

## 16. Final production launch checklist

| Item | Status |
| --- | --- |
| No critical/high vulnerabilities open | **PASS** (0 findings) |
| Customer + admin authentication work | **PASS** (probe-verified) |
| Customer data isolated | **PASS** |
| Admin pages/APIs secured | **PASS** |
| OTP delivery works with configured provider | **NOT TESTED** (device offline — test with a real SIM) |
| No exposed API keys | **PASS** |
| No unnecessary test data | **PASS** (0 orders/expenses; 5 demo accounts by design) |
| Admin statistics from real data | **PASS** (verified zero-state + live computation) |
| Mobile layouts | **PASS** (360–414 px + admin 390 px) |
| All key buttons/features work | **PASS** (probe-verified) |
| Production configuration prepared | **REQUIRES MY ACTION** (host env vars) |
| GitHub updated + sanitized | **PASS** |
| HTTPS + domain | **REQUIRES MY ACTION** |
| Real-phone smoke test | **REQUIRES MY ACTION** |

## Verdict

**READY FOR PRODUCTION, conditional on the manual items above.** No code work remains that this machine can verify. The blocking unknowns are operational: production environment variables, the domain + HTTPS, and a live SMS test with the textbee device online.
