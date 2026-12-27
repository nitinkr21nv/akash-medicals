# Akash Medicals, Gorakhpur — Cinematic 3D Web Demo

A modern, mobile-first frontend demonstration built for the **Solvrex** internship presentation. Features a **medical blue** design system, real-time **React Three Fiber / Three.js** unscrewing medicine bottle with erupting blue-and-white capsules, reversible **GSAP ScrollTrigger** storytelling, an **interactive virtual pharmacy tour** with animated glass doors and four clickable hotspots, a searchable medicine directory, printable **A5 Counter QR Standee**, and a full **LocalStorage-backed Staff Admin Dashboard** with **SheetJS** Excel/CSV upload & validation.

> **Important:** This is a **frontend-only demonstration**. All medicine listings and upload entries marked as sample/seeded are illustrative. Official licence numbers, pharmacist identity, opening hours, and WhatsApp number remain **Pending confirmation** until supplied by the client.

## Verified Client Brief Facts
- **Business Name:** Akash Medicals
- **Address:** Betiahata, Shastri Chowk Road, Gorakhpur
- **Phone:** `+91 79056 40340`
- **Justdial Rating (recorded in brief):** `5.0` from `35` ratings
- **No Online Ordering:** Availability check & counter QR only — no cart, checkout, or payment.

## Tech Stack
- **Framework:** Next.js 16 (App Router, Turbopack), TypeScript, Tailwind CSS v4
- **3D & Motion:** Three.js, React Three Fiber, Drei, GSAP, ScrollTrigger, Motion
- **Utilities:** SheetJS (`xlsx`), `qrcode.react`, Lucide React, `clsx`, `tailwind-merge`
- **Persistence (Demo):** Browser `localStorage` + `sessionStorage`

## Routes & Demo Credentials
- **Public Site:** `/`
- **Staff Admin Dashboard:** `/admin`
  - **Email:** `admin@akashmedicals.demo`
  - **Password:** `akash2026`
  - *(Demo-only client-side authentication — NOT production security; an **Auto-fill** button is provided.)*

## Local Setup
```bash
pnpm install
pnpm run dev
# Build for production
pnpm run build
pnpm start
```

## Sample Excel Workbooks (`demo-assets/`)
- `demo-assets/Akash-Medicals-Demo-Stock.xlsx` — 36 formatted illustrative medicine records (with autofilter & column widths).
- `demo-assets/Akash-Medicals-Invalid-Test.xlsx` — 5 mixed rows (1 valid, 4 invalid) to showcase upload validation without corrupting existing stock.

## 3D Assets & Imagery Sources
- **Real-time 3D Bottle, Screw Cap, Capsules, Tablets & QR Scene:** Custom procedural Three.js `LatheGeometry` and PBR materials (`src/components/three/HeroBottleExperience.tsx`, `src/components/three/QrScanScene.tsx`). No paid external 3D models or copyrighted assets required.
- **Architectural Concept Visuals:** Custom AI-generated illustrative concept renders (`public/images/pharmacy-exterior-blue.jpg`, `public/images/pharmacy-interior-blue.jpg`) — clearly labelled as illustrative concepts, not photographs of the actual premises.

## Known Limitations
- LocalStorage state is browser-local and does not sync across separate devices.
- Official drug licence numbers, pharmacist details, photo, opening hours, and WhatsApp number must be confirmed against original client documents before production launch.
- Search engine indexing is disabled (`noindex, nofollow`) for demo protection.
