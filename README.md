# MarketMate AI — Smart Marketing Assistant for Small Businesses

MarketMate AI is a full-stack marketing workspace designed for small business owners, local cafes, retail shops, salons, and home-based sellers. It connects a business profile, product catalog, rule-based customer segmentation, margin-safe promotional offers, Gemini AI copy/strategy generation, and MongoDB-aggregated campaign analytics in one accessible application.

---

## Architecture Overview

- **Frontend**: React 19 + Vite, Tailwind CSS v4, React Router, Recharts, React Hook Form + Zod, Axios, Lucide Icons
- **Backend**: Node.js + Express REST API, JWT access tokens (15m) + HTTP-only refresh token rotation, bcrypt password hashing, RBAC (`owner` / `admin`), Helmet, CORS allowlist, express-rate-limit, Multer file uploads, Swagger/OpenAPI docs (`/api/docs`)
- **Database**: MongoDB + Mongoose ODM (14 schemas with indexes, ownership isolation, and aggregation pipelines; automatic `mongodb-memory-server` fallback in dev/test when `MONGODB_URI` is unset)
- **AI Layer**: Isolated `AIProvider` service (`server/services/aiProvider.ts`) powered by `@google/genai` (`gemini-4-hydrogen`) with structured JSON schemas, retries, timeouts, and honest error propagation

---

## Folder Structure

```
├── server.ts                  # Main Express + Vite / static production entrypoint (Port 3000)
├── server/
│   ├── app.ts                 # Express app factory (security middleware, routes, Swagger)
│   ├── config/
│   │   ├── env.ts             # Environment variable loader with secure runtime JWT secret fallback
│   │   ├── db.ts              # MongoDB Atlas / local / embedded MongoMemoryServer connector
│   │   └── swagger.ts         # OpenAPI 3.0 specification
│   ├── middleware/
│   │   ├── auth.ts            # JWT authentication, RBAC role & business ownership checks
│   │   ├── errorHandler.ts    # Centralized error formatter
│   │   ├── rateLimit.ts       # Rate limiters for auth, AI, and general APIs
│   │   ├── upload.ts          # Safe 5MB image upload handler
│   │   └── validate.ts        # Zod validation & NoSQL operator injection guard
│   ├── models/                # 14 Mongoose schemas (User, Business, Product, Campaign, Customer, etc.)
│   ├── routes/                # Modular REST routers (/api/auth, /api/businesses, /api/products, ...)
│   └── services/
│       ├── aiProvider.ts      # Gemini AI service layer with retries & strict schema validation
│       ├── analyticsService.ts# MongoDB aggregation pipelines over stored metrics
│       ├── offerService.ts    # Margin & max-discount guardrail validator
│       ├── segmentationService.ts # Explainable rule-based customer segmentation
│       └── activityService.ts # Audit & workspace activity logger
├── src/
│   ├── api/client.ts          # Axios instance with in-memory JWT & automatic refresh rotation
│   ├── components/            # DashboardLayout, BusinessModelContent, ConfirmDialog, ErrorBoundary
│   ├── context/               # AuthContext, ToastContext
│   └── pages/                 # Landing, Auth, Onboarding, Overview, 11 Workspace Modules, Admin Console
├── tests/
│   └── marketmate.test.ts     # Automated Vitest + Supertest unit & E2E integration suite
├── Dockerfile
├── docker-compose.yml
└── .env.example
```

---

## Setup & Installation

1. **Install dependencies**:
   ```bash
   npm install
   ```

2. **Configure environment variables**:
   Copy `.env.example` to `.env` and fill in your values:
   - `GEMINI_API_KEY`: Server-side Google Gemini API key.
   - `MONGODB_URI`: MongoDB Atlas connection string (optional in local dev—if left empty, an embedded persistent MongoDB instance starts automatically in `.data/mongodb`).
   - `APP_URL`: Public app URL (default `http://localhost:3000`).
   - `CORS_ORIGINS`: Comma-separated allowed origins if hosting frontend separately.

3. **Run in development**:
   ```bash
   npm run dev
   ```
   Opens on `http://localhost:3000` with API documentation at `http://localhost:3000/api/docs`.

4. **Build and run in production**:
   ```bash
   npm run build
   npm start
   ```

---

## Automated Testing

Run the Vitest + Supertest suite (unit tests for segmentation & offer margin rules, authentication & RBAC, cross-business data isolation, CSV import, analytics aggregation, and mocked AI workflows):

```bash
npm test
```

Type-check with TypeScript:

```bash
npm run lint
```

---

## Deployment Guide

### MongoDB Atlas
1. Create a free M0 cluster in MongoDB Atlas.
2. Add a database user and allowlist your backend host IP (or configure VPC peering).
3. Set `MONGODB_URI` in your hosting environment.

### Backend + Full-Stack Node Hosting (Render / Docker)
1. Deploy using the included `Dockerfile` or Node service:
   - Build Command: `npm install && npm run build`
   - Start Command: `npm start`
2. Set `NODE_ENV=production`, `PORT=3000`, `MONGODB_URI`, `GEMINI_API_KEY`, `APP_URL`, and `JWT_ACCESS_SECRET` / `JWT_REFRESH_SECRET` in Render's environment panel.

### Frontend on Vercel (Optional Split Deployment)
If deploying the frontend separately on Vercel, set a rewrite or `VITE_API_BASE_URL` proxy pointing to your Render backend URL and add the Vercel domain to `CORS_ORIGINS` on the backend.

---

## External Integration Boundaries

- **Google Gemini API**: Configured server-side via `GEMINI_API_KEY`. Never falls back to fake AI text.
- **Social Media Publishing**: Campaigns marked `Active` are managed/planned inside MarketMate AI with Copy Brief export; direct auto-publishing to Meta/X/LinkedIn requires platform-specific OAuth app approval.
- **Subscriptions / Billing**: Subscription tiers in Settings operate in Demo/Planned mode without payment collection until a payment gateway (e.g. Stripe) is connected.
- **Password Reset Email**: Generates cryptographically hashed reset tokens in MongoDB; outbound email delivery requires configuring `SMTP_HOST`.

---

## Troubleshooting

- **AI generation returns 503 `AI_NOT_CONFIGURED`**: Ensure `GEMINI_API_KEY` is set in your server environment / Secrets panel.
- **Embedded MongoDB download slow on first start**: Provide a `MONGODB_URI` pointing to local MongoDB or MongoDB Atlas to skip `mongodb-memory-server` startup.
- **401 errors after server restart**: If `JWT_ACCESS_SECRET` is not set in `.env`, the server generates a secure runtime key on boot; sign in again or set persistent secrets in production.
