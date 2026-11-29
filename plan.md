# Blendu — Modern Full-Scale Web Application Rebuild Plan

## 1. Executive Summary & Problem Analysis
The initial Blendu codebase was a 0.5% proof-of-concept utilizing static raw `.html` files, a legacy single-threaded Express process, placeholder 3D emoji graphics ("vibe-coded" mango, cherry, etc.), a single generic blender machine, very few fruits, and a 3D juice bottle laying sideways instead of standing proudly upright on a studio pedestal.

This plan details the full transition to a **production-grade Next.js (App Router) + TypeScript + Tailwind CSS** architecture ready for seamless zero-config deployment on **Vercel** or **Netlify**, featuring an expanded catalog of realistic fruits, 5 distinct commercial juicing & blending machines, realistic 3D bottle rendering, live mixology nutrition metrics, sound/vibration immersion, order management, and multi-channel checkout.

---

## 2. Target Architecture & Tech Stack

- **Framework**: Next.js 15 / React 19 (App Router)
- **Language**: TypeScript (strict mode)
- **Styling**: Tailwind CSS + Modern CSS Custom Properties
- **3D Graphics & Physics**: Three.js + Canvas Post-processing (PBR glass, procedural lathe, ambient occlusion, real-time fluid mixing)
- **Icons**: Lucide React
- **Asset Processing**: Sharp (for alpha-matting, crisp PNG cutouts, and asset optimization)
- **Backend & Serverless API Routes**:
  - `GET /api/catalog` — Expanded catalog of 16+ real fruits, 5 machines, programs, sizes, boosters
  - `POST /api/quote` — Server-side deterministic pricing engine with discount rules
  - `POST /api/orders` — Order intake with validation & payment simulation
  - `GET /api/orders/[id]` — Phone-authenticated real-time order tracking
  - `GET /api/admin/orders` — Admin key-authenticated orders feed
  - `PATCH /api/admin/orders/[id]` — Order status advancement & timeline logging
- **Hosting Targets**: Vercel & Netlify (fully serverless, zero local daemon requirements, automatic edge caching)

---

## 3. Key Enhancements & Problem Fixes

### A. Homepage Preservation & Framework Migration
- Retain the iconic, editorial aesthetic of the Blendu homepage:
  - 4-flavour hero slider (Berry, Kiwi, Banana, Strawberry)
  - Floating organic fruit pieces with parallax mouse/touch responsiveness and gentle bobbing physics
  - Typography: 'Baloo 2' (display) + 'Poppins' (body)
  - Animated slider tabs, slide-in nutritional & craft story drawer, direct navigation to Studio, Menu, and Track Order.
  - Fully reactive Next.js client components with smooth Framer/CSS transitions.

### B. Realistic Fruit Assets (Replacing 3D Emoji / "Vibe-Coded" Graphics)
- Eliminate all cartoonish 3D emojis.
- Provide crisp, photorealistic, transparent studio cutouts for all fruits:
  - Cavendish Banana, Wild Strawberry, Golden Kiwi, Highbush Blueberries
  - Alphonso Mango, Sweet Pineapple, Sun-ripened Orange, Crisp Granny Smith Apple
  - Ruby Watermelon, Georgia Peach, Sicilian Lemon, Bing Cherries
  - Wild Raspberries, Blackberries, Purple Passion Fruit, Dragon Fruit (Pitaya), Pomegranate
  - Fresh Mint & Ginger Root boosters.
- Standardized transparent alpha masks and dropshadows.

### C. 5 Distinct Juicing & Blending Machines
Instead of a single countertop blender, introduce 5 authentic machines with custom specs, 3D representations, blending mechanics, and sound/visual effects:
1. **Vortex Pro Commercial Blender** (38,000 RPM, vortex aeration, silky smoothies)
2. **Cold-Press Masticating Slow Juicer** (45 RPM crushing auger, 100% enzyme preservation, micro-filtered pure juice)
3. **Centrifugal Turbo Extractor** (High-speed micro-mesh spinning disc, rapid juice separation, crisp pulp-free finish)
4. **Nutri-Bullet Personal Nutri-Cup** (High-density fiber emulsifier, rapid single-serve shots)
5. **Hydraulic Citrus & Pomegranate Press** (Heavy mechanical lever press, zero bitter peel oil, pure cold nectar)

### D. Correct 3D Juice Bottle (Vertical Orientation & Studio Display)
- Fix the bottle orientation so it stands perfectly upright (vertical along Y-axis) on an illuminated studio turntable pedestal.
- Ultra-realistic PBR materials:
  - Double-sided refractive glass (`ior: 1.46`, `transmission: 0.98`, `roughness: 0.05`, `thickness: 0.35`)
  - Liquid column with realistic fluid HSL color blending matching selected fruits
  - Brushed stainless/aluminum screw cap with knurled grip texture
  - Studio HDRI lighting, soft contact shadows, and floating fruit particle effects
  - Dynamic high-resolution canvas label: custom juice name, fruit icons, volume (350ml/500ml/750ml), nutrition badge, and embossed Blendu watermark.

### E. Expanded Real-Time Mixology & Nutrition Engine
- Live nutritional calculation:
  - Calories (kcal), Natural Sugars (g), Vitamin C (% DV), Potassium (mg), Dietary Fiber (g), Hydration Index
- Taste Profile Radar / Meter:
  - Sweetness, Tartness/Acidity, Thickness/Body, Refreshment Score
- Wellness Boosters:
  - Organic Chia Seeds, Plant Protein Isolate, Spirulina Blue-Green Algae, Fresh Ginger Kick, Bee Pollen

### F. Multi-Page Full-Scale Application
- **`/`**: Editorial Hero Slider & Storytelling Storefront
- **`/studio`**: Fullscreen 3D Juice Studio (Fruit selector, Machine selector, Live blending animation, Label creator, Bottle inspection)
- **`/menu`**: Curated Signature Blends (Chef's creations ready for 1-click order or customization)
- **`/track`**: Interactive Live Order Tracker with step progression, estimated delivery map, and receipt download
- **`/admin`**: Analytics dashboard (revenue metrics, top fruits, machine stats) and live order status management
- **`/checkout`**: Modern multi-step checkout drawer/page (M-Pesa Express STK push simulation, Credit/Debit card, Apple Pay, Cash on delivery)

---

## 4. Execution Steps
1. **Initialize Next.js + TypeScript + Tailwind Architecture**:
   - Configure `package.json`, `tsconfig.json`, `tailwind.config.js`, `postcss.config.js`, `next.config.js`.
2. **Asset Pipeline & Photorealistic Fruit Library**:
   - Build transparent photorealistic assets for all 16+ fruits and boosters.
3. **Core Data Models & Serverless API Routes**:
   - Build `/api/catalog`, `/api/quote`, `/api/orders`, `/api/admin/orders`.
4. **Implement 3D Studio & Vertical Bottle Engine**:
   - Build reusable Three.js canvas component supporting 5 machines, liquid physics, upright bottle, and dynamic label generator.
5. **Rebuild Homepage in React/Tailwind**:
   - Perfect the iconic 4-flavor slider with responsive typography, smooth state transitions, and storytelling.
6. **Build Menu, Order Tracking, Checkout & Admin Dashboard**:
   - Modern UI components with instant reactivity and local/serverless persistence.
7. **Testing, Build & Vercel/Netlify Readiness**:
   - Run `npm run build` and verify clean compilation without errors. Verify responsive behavior across desktop and mobile.
