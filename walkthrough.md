# Security Summary

We conducted a comprehensive full-stack security, efficiency, and accessibility review across MarketMate AI's Express backend, MongoDB data layer, React frontend, and npm dependency tree (`bun audit`: 0 known vulnerabilities across 428 packages).

### Reviewed Files
- `server/app.ts`
- `server/routes/auth.ts`, `server/routes/businesses.ts`, `server/routes/products.ts`, `server/routes/customers.ts`, `server/routes/analytics.ts`, `server/routes/campaigns.ts`, `server/routes/content.ts`, `server/routes/offers.ts`, `server/routes/insights.ts`
- `server/services/quotaService.ts`, `server/services/segmentationService.ts`
- `server/middleware/auth.ts`, `server/middleware/validate.ts`, `server/middleware/rateLimit.ts`, `server/middleware/upload.ts`
- `src/api/client.ts`, `src/pages/ProductsPage.tsx`, `src/pages/LandingPage.tsx`, `src/components/DashboardLayout.tsx`, `src/pages/CampaignPlannerPage.tsx`, `src/pages/CustomersPage.tsx`, `src/pages/AnalyticsPage.tsx`, `src/pages/OverviewPage.tsx`
- `tests/marketmate.test.ts`

### Issues Resolved

| Category | Severity | Location | Fix Applied |
| :--- | :--- | :--- | :--- |
| Spreadsheet formula injection in CSV export | Medium | `server/routes/customers.ts` | Updated `escapeCsv()` to prefix values beginning with `=`, `+`, `-`, `@`, tab, or carriage return with `'` inside quoted CSV cells. |
| Unsafe URL schemes in product/social fields | Medium | `server/routes/products.ts`, `server/routes/businesses.ts`, `src/pages/ProductsPage.tsx` | Validated `imageUrl` (allowing only `/uploads/...` or `http(s)://`) and rejected `javascript:` / `data:` / `vbscript:` schemes in `socialLinks`, paired with a UI `isSafeImageUrl` render check. |
| Unenforced monthly AI quota limit | Medium | `server/services/quotaService.ts`, `server/routes/content.ts`, `campaigns.ts`, `offers.ts`, `insights.ts` | Created `assertWithinAiQuota()` and `recordAiQuotaUsage()` and enforced `429 AI_QUOTA_LIMIT_REACHED` before invoking Gemini AI across all generation endpoints. |
| Cross-site cookie refresh CSRF exposure | Medium | `server/routes/auth.ts`, `src/api/client.ts` | Added `verifyCookieCsrf()` on `/api/auth/refresh` and `/api/auth/logout` alongside `X-Requested-With: XMLHttpRequest` headers from the frontend client. |
| Non-constant-time admin passcode comparison | Low | `server/routes/auth.ts` | Replaced direct string equality against `env.adminPasscode` with SHA-256 `crypto.timingSafeEqual` comparison. |
| Sequential database writes on CSV imports & segmentation | Low | `server/services/segmentationService.ts`, `server/routes/customers.ts`, `analytics.ts`, `campaigns.ts` | Replaced per-row sequential saves with `insertMany` / `bulkWrite` batches and short-circuited empty campaign metric aggregations. |

### Safeguards Verified

| Safeguard | Scope & Mechanism |
| :--- | :--- |
| Tenant & Role Isolation | Every business resource route uses `authenticate` + `requireBusiness` and scopes queries by `req.user.businessId`; `/api/admin/*` requires `role === 'admin'`. |
| Session & Token Security | 15-minute signed JWT access tokens kept in memory only, paired with HttpOnly refresh cookies, rotation, and reuse family revocation. |
| Input & Query Hardening | Global `sanitizeNoSql` middleware blocks `$`-prefixed operators and null bytes before Zod schema validation on all write payloads. |
| Rate Limiting & CORS | Layered `apiRateLimiter`, `authRateLimiter`, and `aiRateLimiter` paired with explicit origin allowlists and same-host checks on `/api/*`. |
| Dependency Hygiene | Zero known dependency vulnerabilities verified via `bun audit`. |

---

## PoC Verification

All findings were verified with end-to-end automated regression tests in `tests/marketmate.test.ts` (running Express + MongoDB Memory Server via Vitest):

1. **CSV Formula Neutralization (`/api/customers/export`)**:
   - Step 1: Authenticated business owner posts a customer named `=CMD|'/C calc'!A0` with source `@evil` and location `=SUM(1,2)` to `POST /api/customers`.
   - Step 2: Owner requests `GET /api/customers/export`.
   - Result: Response returns `200 text/csv` containing `'=CMD|'/C calc'!A0`, `'@evil`, and `"'=SUM(1,2)"`, neutralizing formula execution in Excel and Google Sheets.

2. **Unsafe URL Scheme Rejection (`POST /api/products`, `PUT /api/businesses/me`)**:
   - Step 1: Authenticated business owner submits `imageUrl: "javascript:alert(1)"` to `POST /api/products` and `socialLinks: { instagram: "javascript:alert(1)" }` to `PUT /api/businesses/me`.
   - Result: Both endpoints reject the payloads with HTTP `400`, and `ProductsPage.tsx` enforces `isSafeImageUrl()` prior to rendering `<img src>`.

3. **Monthly AI Quota Enforcement (`POST /api/content/generate`)**:
   - Step 1: Owner B's `Subscription` record reaches `aiGenerationsUsed: 25` against `monthlyAiLimit: 25`.
   - Step 2: Owner B calls `POST /api/content/generate`.
   - Result: `assertWithinAiQuota()` halts execution before calling the AI provider and returns HTTP `429` (`AI_QUOTA_LIMIT_REACHED`).

4. **Cross-Site Cookie CSRF & NoSQL Operator Blocking (`/api/auth/refresh`, `/api/auth/login`)**:
   - Step 1: Request with untrusted `Origin: https://attacker.example.com` posts to `/api/auth/refresh` (rejected with `403 CORS_FORBIDDEN`), and a cross-site request with `Sec-Fetch-Site: cross-site` without a trusted origin posts to `/api/auth/refresh` (rejected with `403 CSRF_BLOCKED` by `verifyCookieCsrf()`).
   - Step 2: Login payload `{ "email": { "$gt": "" }, "password": "Password123!" }` is posted to `/api/auth/login`.
   - Result: `sanitizeNoSql()` rejects the request with HTTP `400` (`UNSAFE_INPUT`).
