# Akash Medicals, Gorakhpur — Cinematic 3D Web & Virtual Pharmacy Demo

A mobile-first, cinema-grade frontend demonstration built for the **Solvrex** internship presentation. Combines a **Medical Blue** visual system (`#071D36`, `#1769E0`, `#66D9EF`, `#EAF4FF`, `#F8FAFC`), real-time instanced **Three.js / React Three Fiber** bottle-opening choreography, an **interactive virtual pharmacy tour** with sliding glass doors and four clickable hotspots, a searchable medicine directory, printable **A5 Counter QR Standee**, and a **LocalStorage-backed Staff Admin Dashboard** with **SheetJS** Excel/CSV upload & validation.

> **Important:** This is a **frontend-only demonstration**. All medicine listings marked as sample/seeded are illustrative. Official licence numbers, pharmacist identity, opening hours, and WhatsApp number remain **Pending confirmation** until supplied by the client.

---

## Verified Client Brief Facts
- **Business Name:** Akash Medicals
- **Address:** Betiahata, Shastri Chowk Road, Gorakhpur
- **Phone:** `+91 79056 40340`
- **Justdial Rating (recorded in brief):** `5.0` from `35` ratings
- **No Online Ordering:** Availability check & counter QR only — no cart, checkout, or payment.

---

## System Architecture & Security Separation

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for the complete module breakdown and production migration plan.

- **Presentation Layer:** `PublicPharmacySite.tsx`, `VirtualPharmacyTour.tsx`, `QrStandeeCard.tsx`, `BrandUI.tsx`
- **3D & Motion Engine:** `HeroBottleExperience.tsx`, `QrScanScene.tsx`, `SceneGuard.tsx` (completely isolated from `/admin` — `/admin` loads **0 WebGL canvases**)
- **Service & Repository Boundary:** `src/lib/services/inventoryRepository.ts` (`InventoryRepository` contract + `LocalStorageInventoryRepository`), `src/lib/services/authService.ts` (`demoAuthService`)
- **Security Audit:**
  - Zero server secrets, API keys, database strings, or bypass tokens in `src/` or `NEXT_PUBLIC_*`.
  - `.env*`, `.vercel`, `.next`, and `node_modules` excluded via `.gitignore`.
  - Search indexing disabled (`robots: { index: false, follow: false }`); Vercel Deployment Protection (`vercel_authentication`) active.
  - Staff Login and LocalStorage persistence are explicitly marked **demo-only**.

---

## Performance & Mobile Optimization Results

### Architectural & Rendering Optimizations Applied
1. **Dynamic Viewport & Aspect-Aware 3D Framing:** Replaced the fixed mobile `h-[340px]` canvas container with a full-bleed `100dvh` stage and mathematical FOV bounding (`mobileBaseZ >= 7.2`) so the bottle, unscrewed cap, and bursting capsules stay 100% unclipped on `320px–430px` screens. Added `scroll-mt-[76px]` so sticky nav never covers anchor headings.
2. **GPU Instancing & Draw-Call Reduction:** Consolidated 40 cap knurls + 18 capsules (top, bottom, seam ring) + 9 tablets into **5 `THREE.InstancedMesh`es** (>90% draw-call reduction: ~135+ draw calls → ~12 draw calls on hero).
3. **Eliminated Per-Frame Shadow FBO Passes:** Replaced live `<ContactShadows>` render-to-texture blurs on both 3D scenes with baked radial canvas shadow planes.
4. **Adaptive Quality & Resource Disposal:** Capped mobile DPR (`[1, 1.25]`), reduced mobile particle counts (`12 + 6`), halved bottle label texture VRAM (`1024×512`), pre-allocated scratch `Object3D`/`Vector3`/`Quaternion` instances outside `useFrame`, and disposed geometries/textures cleanly on unmount.
5. **Off-Screen & Hidden-Tab Pausing:** `IntersectionObserver` + `visibilitychange` switches `frameloop="never"` when off-screen or tab-hidden, and lazy-mounts `QrScanScene` only when scrolled near `#qr`.
6. **Zero Scroll-Handler React Re-renders:** Top scroll progress bar uses GPU `transform: scaleX(...)` directly via ref.

### Measured Before vs After (Playwright on Local Production Build)

| Metric | Before Optimization | After Optimization |
| --- | --- | --- |
| **360×640 Mobile Hero Framing** | Bottle bottom & top capsules clipped at `h-[340px]` edge | **100% unclipped** bottle, cap, and burst (`after-mobile-360-640.png`) |
| **Hero WebGL Draw Calls (Capsules/Knurls/Tablets)** | ~135+ individual mesh draw calls + live `<ContactShadows>` pass | **~12 draw calls** (`5 InstancedMesh`es) + baked radial shadow plane |
| **Canvases Mounted at Hero Load** | `3` (Hero + QR 3D + QR 2D) | **`2`** (`QrScanScene` lazy-mounts near `#qr`) |
| **Console Warnings on Load** | `4` | **`1`** (`0` errors) |
| **Anchor `#availability` Heading Offset** | Covered / flush under header | **`headingTop >= headerBottom`** cleanly below sticky navbar |
| **Mobile Scroll FPS (`360×640` / `390×844`)** | `61 fps` (headless desktop GPU emulation) | **`61 fps`**, `17 ms` worst frame, `204 ms` LCP |
| **3D Assets Loaded on `/admin`** | `0` canvases | **`0` canvases** |

---

## Routes, Demo Credentials & Excel Assets
- **Public Site:** `/`
- **Staff Admin Dashboard:** `/admin` (`admin@akashmedicals.demo` / `akash2026` — demo-only, **Auto-fill** button included)
- **Sample Workbooks:**
  - `demo-assets/Akash-Medicals-Demo-Stock.xlsx` (36 valid records)
  - `demo-assets/Akash-Medicals-Invalid-Test.xlsx` (5 mixed rows: 1 valid, 4 invalid)
- **Captures & Screen Recording:** `demo-screenshots/` (including `akash-medicals-demo.mp4` 1280×720 recording)

---

## Remaining Limitations
- Real-world low-end smartphone hardware frame rate was not measured physically in this environment; mobile metrics above reflect headless Chromium viewport/touch emulation at `320px–1024px`. Please verify directly on your phone using the deployed Vercel URL.
- Browser `localStorage` is device-local with demo-only client authentication (no backend database yet).
- Official Form 20/21 licence numbers, pharmacist name/registration/photo, opening hours, and WhatsApp number remain **Pending confirmation** from client papers.
