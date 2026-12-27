# Akash Medicals — System Architecture & Production Migration Blueprint

## 1. Current Frontend-Demo Architecture (Separation of Concerns)

| Layer | Directory / Files | Responsibility |
| --- | --- | --- |
| **Presentation UI** | `src/components/PublicPharmacySite.tsx`, `src/components/VirtualPharmacyTour.tsx`, `src/components/QrStandeeCard.tsx`, `src/components/BrandUI.tsx` | Responsive layouts, accessible HTML, no direct storage/Excel coupling. |
| **3D & Motion Engine** | `src/components/three/HeroBottleExperience.tsx`, `src/components/three/QrScanScene.tsx`, `src/components/three/SceneGuard.tsx` | GPU-instanced Three.js scenes, viewport-aware camera math, visibility throttling, WebGL & reduced-motion fallbacks. Completely decoupled from `/admin`. |
| **State & Domain Store** | `src/lib/store.ts`, `src/lib/types.ts`, `src/lib/mock-data.ts` | Reactive state hooks via `useSyncExternalStore`, stock counts, CRUD operations. |
| **Data & Auth Services** | `src/lib/services/inventoryRepository.ts`, `src/lib/services/authService.ts`, `src/lib/excel.ts` | Pluggable repository contract (`InventoryRepository`), demo auth boundary, SheetJS workbook parsing & validation. |
| **Admin Portal** | `src/app/admin/page.tsx`, `src/components/AdminDashboard.tsx` | Staff management UI (loads 0 KB of Three.js bundles). |

---

## 2. Security Audit Summary (Frontend Demo)

- **No Server Secrets Exposed:** Zero `NEXT_PUBLIC_*` private keys, API tokens, database strings, or Vercel bypass tokens exist in `src/`.
- **`.gitignore` Hygiene:** `.env*`, `.vercel`, `.next`, `node_modules`, and `*.tsbuildinfo` are excluded from Git.
- **Explicit Demo Boundaries:**
  - `demoAuthService` (`src/lib/services/authService.ts`) is strictly marked as client-side demo-only authentication.
  - `localStorageInventoryRepository` (`src/lib/services/inventoryRepository.ts`) stores illustrative sample stock locally in the visitor's browser only — never real patient records, PII, or production credentials.
  - Search indexing is disabled (`robots: { index: false, follow: false }`), and Vercel Deployment Protection is enabled.

---

## 3. Future Production Backend Architecture (When Client Approves Launch)

To upgrade from frontend demo to production without rewriting the UI:

1. **Server-Side Authentication & RBAC:**
   - Replace `demoAuthService` with Next.js server-verified sessions (e.g., Auth.js / Supabase Auth with `HttpOnly`, `Secure`, `SameSite=Lax` cookies).
   - Enforce `ROLE_PHARMACY_OWNER` / `ROLE_STAFF` on every write endpoint; store only salted Argon2/bcrypt hashes server-side.
2. **PostgreSQL Database & Row-Level Security:**
   - Tables: `stores`, `medicines`, `licences`, `pharmacists`, `stock_uploads`, `audit_logs`.
   - Public `GET` queries return only verified store metadata and sanitized stock status (`in_stock | low_stock | out_of_stock`).
3. **Inventory & Bulk Upload API (`/api/inventory`, `/api/inventory/import`):**
   - Implement `ApiInventoryRepository` conforming to `InventoryRepository`.
   - Parse and validate uploaded `.xlsx`/`.csv` files **server-side** (file size limits, MIME checks, strict Zod schema validation, transactional upserts).
4. **Rate Limiting, Audit Logging & Compliance:**
   - Apply sliding-window rate limits (Upstash Redis / Vercel WAF) on `/api/auth/*` and `/api/inventory/*`.
   - Log every licence edit, pharmacist edit, and Excel upload to an immutable `audit_logs` table (`actor_id`, `timestamp`, `ip_hash`, `diff_summary`) for FSDA inspection readiness.
