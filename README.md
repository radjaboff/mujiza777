<div align="center">

  # 🎂 MO'JIZA 777
  ### Premium Artisan Bakery & Luxury Confectionery E-Commerce Platform

  [![Java 17](https://img.shields.io/badge/Java-17-ED8B00?style=for-the-badge&logo=openjdk&logoColor=white)](https://www.oracle.com/java/)
  [![Spring Boot 3](https://img.shields.io/badge/Spring_Boot-3.x-6DB33F?style=for-the-badge&logo=springboot&logoColor=white)](https://spring.io/projects/spring-boot)
  [![Next.js 15](https://img.shields.io/badge/Next.js-15_(App_Router)-black?style=for-the-badge&logo=next.js&logoColor=white)](https://nextjs.org/)
  [![TypeScript](https://img.shields.io/badge/TypeScript-5.x-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
  [![PostgreSQL 16](https://img.shields.io/badge/PostgreSQL-16-336791?style=for-the-badge&logo=postgresql&logoColor=white)](https://www.postgresql.org/)
  [![Docker](https://img.shields.io/badge/Docker-Enabled-2496ED?style=for-the-badge&logo=docker&logoColor=white)](https://www.docker.com/)
  [![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-3.4-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=white)](https://tailwindcss.com/)
  [![CI/CD](https://img.shields.io/badge/GitHub_Actions-Automated_CI-2088FF?style=for-the-badge&logo=github-actions&logoColor=white)](https://github.com/radjaboff/mujiza777/actions)

  <p align="center">
    <strong>A high-performance, full-stack enterprise web application built for the premier confectionery brand "Mo'jiza 777" in Qarshi, Uzbekistan.</strong>
    <br />
    Featuring modern headless architecture, real-time custom cake construction, telegram bot dispatch, strict financial precision, and bank-grade security.
  </p>

  <p align="center">
    <a href="#-key-features">Key Features</a> •
    <a href="#-system-architecture">Architecture</a> •
    <a href="#-tech-stack">Tech Stack</a> •
    <a href="#-getting-started">Getting Started</a> •
    <a href="#-security--reliability">Security</a> •
    <a href="#-api--admin-showcase">Admin Showcase</a>
  </p>

</div>

---

## 🌟 Key Features

### 🛒 Customer Experience & Storefront
* **🎨 Interactive Custom Cake Builder:** Real-time multi-step cake visualizer allowing customers to select tiers, sponge bases, artisan fillings, exterior coatings, custom inscriptions, and decorative accessories with instantaneous dynamic pricing.
* **⚡ High-Speed Headless Catalog:** Server-rendered Next.js 15 catalog with instant category filtering, real-time debounced search, dietary/allergen tagging (`NUTS`, `GLUTEN`, `DAIRY`, `HALAL`), and browser history popstate synchronization.
* **🛍️ Resilient Cart & Instant Checkout:** Client-side persisted cart with mathematical precision checks, automated discount vouchers, promotional banners, delivery time-slot reservations, and anonymous gift ordering.
* **🌐 Native Internationalization (i18n):** Full localized multi-language support (Uzbek `uz` and Russian `ru`) with SEO-optimized dynamic metadata and canonical alternates.
* **📱 Progressive Web App (PWA) & Mobile First:** Fluid responsive design, installable standalone desktop/mobile web app (`manifest.ts`), touch-optimized swipeable stories, QR order tracking, haptic audio feedback, and seamless Telegram Mini-App (TMA) integration.
* **🤖 Google Gemini AI Pastry Concierge:** Interactive conversational assistant (`POST /api/public/ai/chat`) with IP rate limiting (20 req/min), live catalog context, and multilingual Uzbek/Russian cake recommendations.

### 🏢 Isolated Operations & 3-Subdomain Panels

To keep staff workflows separated from public shoppers and isolate host-only authentication cookies, internal consoles are split across dedicated subdomains in [`Caddyfile`](Caddyfile) and [`middleware.ts`](frontend/src/middleware.ts) (while the public domain returns `404` for `/admin*`, `/kassa*`, `/monitor*`, and `/kiosk*`, and `robots.ts` blocks search indexing):

| Panel | Production Host | Local Dev URL | Allowed Roles | Purpose |
| :--- | :--- | :--- | :--- | :--- |
| **Customer Storefront** | `mujiza777.uz` | `/uz`, `/ru` | Public | Catalog, Custom Cake Builder, Cart, Checkout, Order Tracking |
| **Admin Control Center** | `admin.mujiza777.uz` | `/admin/login` | `ADMIN`, `STAFF` | Orders, Analytics, Catalog & Excel Import, Staff, Settings, POS Reports |
| **Store POS (Kassa)** | `kassa.mujiza777.uz` | `/kassa/login` | `CASHIER`, `ADMIN` | Cashier sales terminal, `posOnly` products, custom pricing & 80mm thermal receipts |
| **Store Display Monitor** | `monitor.mujiza777.uz` | `/monitor/login` | `MONITOR`, `ADMIN` | Protected TV/kiosk menu board, Attract Mode slideshow & 30-day session persistence |

### 👑 Enterprise Admin Control Center
* **📊 Business Intelligence & POS Reporting:** Live revenue metrics, average order value (AOV), daily visit counters, downloadable Excel order audits, and `ADMIN`-only POS daily/date-range cash vs. card reports (`/admin/kassa`).
* **📦 Complete Catalog & Excel Bulk Import:** Dynamic control of products (`posOnly` store-only flag), categories, pricing, seasonal discounts with automated countdown timers, unit controls (pieces vs. kg), downloadable `.xlsx` template (`/api/admin/products/import-template`), and bulk spreadsheet import (`/api/admin/products/import`).
* **🚚 Smart Delivery & Logistics Dispatch:** Pre-seeded delivery slot management (`V25`), branch-specific pickup schedules, radius calculation, and operational store hours toggling.
* **👥 Staff RBAC, Long-Lived Monitor Sessions & Audit Trails:** Role-Based Access Control (`ADMIN`, `STAFF`, `CASHIER`, `MONITOR`, `COURIER`) with 12-hour JWT sessions for staff/cashiers, **30-day JWT + cookie sessions** (`app.jwt.monitor-expiration-days=30`) for `MONITOR` screens, and tamper-proof security audit logging.
* **🥂 VIP Event & Catering Inquiries:** Dedicated lead management funnel for wedding banquets, corporate dessert bars, and bespoke catering celebrations.

### 🧾 Standalone Store POS (`kassa`) & Display Monitor (`monitor`)
* **🖨️ 80mm Thermal Receipt Printing:** Shared `ThermalReceiptModal` and `@page { size: 80mm auto; margin: 0; }` print stylesheet producing crisp top-aligned thermal receipts cleanly for both POS sales and online order printouts without browser header/footer clutter.
* **🏷️ Flexible Counter Checkout:** Supports storefront + POS-only catalog items, custom open-price items, cash/card payment tracking, discounts, and per-cashier sale attribution (`cashierUsername`, `OrderSource`).
* **📺 Authenticated Kiosk Display:** Protected digital boutique menu board with automatic Attract Mode screensaver, live clock widget, bilingual `uz`/`ru` toggle, and quick logout support.

### 🤖 Automation & Notifications
* **📲 Telegram Bot Integration:** Instant push notifications dispatched to managers upon order placement with inline keyboard status progression (`ACCEPT`, `COOKING`, `READY`, `DELIVERED`).
* **🔄 Daily Automated Reports:** Scheduled cron service compiling nightly sales reconciliations and order completion metrics sent directly to store leadership.

---

## 🏗️ System Architecture

The project adheres to a clean separation of concerns between multi-host client rendering, edge gateway, and transactional backend services.

```mermaid
flowchart TD
    subgraph Client ["Client Layer"]
        Web["Public Storefront (mujiza777.uz)"]
        AdminUI["Admin Center (admin.mujiza777.uz)"]
        PosUI["Store POS / Kassa (kassa.mujiza777.uz)"]
        MonitorUI["Display Monitor (monitor.mujiza777.uz)"]
        TMA["Telegram Web App (TMA)"]
    end

    subgraph Edge ["Edge & Reverse Proxy"]
        Caddy["Caddy Server 2 (Auto SSL, Subdomain Routing, 404 Edge Guard, CSP)"]
    end

    subgraph Services ["Application Layer"]
        Frontend["Next.js 15 SSR + Host Middleware (:3000)"]
        Backend["Spring Boot 3 REST API (:8081)"]
    end

    subgraph DataStore ["Persistence & External Services"]
        PG[("PostgreSQL 16 + 26 Flyway Migrations")]
        S3["Cloudflare R2 / Local Media Storage"]
        TG["Telegram Bot API Dispatcher"]
        Gemini["Google Gemini AI API"]
    end

    Web & AdminUI & PosUI & MonitorUI & TMA -->|HTTPS| Caddy
    Caddy -->|Page & App Routes| Frontend
    Caddy -->|/api/* Requests| Backend
    Frontend -->|Internal RPC| Backend
    Backend -->|JPA / Hibernate| PG
    Backend -->|Asset Storage| S3
    Backend -->|Bot Notifications| TG
    Backend -->|AI Pastry Recommendations| Gemini
```

---

## 💻 Tech Stack

| Domain | Technology | Description |
| :--- | :--- | :--- |
| **Frontend Framework** | **Next.js 15.5 (App Router)** | Server Components, Streaming SSR, Host Middleware, and Static Site Generation |
| **Language** | **TypeScript 5.x** | Strict mode typing across all views, stores, and API clients |
| **Styling** | **Tailwind CSS 3.4** | Custom luxury palette (Emerald Green `#244B2B` & Artisan Gold `#D4AF37`) + 80mm thermal `@media print` |
| **State Management** | **Zustand + LocalStorage** | Ultra-lightweight persistent client stores for Cart and Favorites |
| **Backend Framework**| **Spring Boot 3.3.x** | High-throughput Java enterprise REST platform |
| **Security & Auth** | **Spring Security 6 + JWT** | Stateless token auth with `HttpOnly`, `SameSite=Strict`, `Secure` host-only cookies & 5-role RBAC |
| **AI Integration** | **Google Gemini API** | Contextual pastry concierge with model fallbacks and per-IP rate limiting |
| **Database** | **PostgreSQL 16 + Flyway** | Relational ACID store with 26 automated evolutionary migration scripts |
| **Connection Pool** | **HikariCP** | High-performance JDBC connection pooling with leak detection |
| **Proxy & Gateway** | **Caddy 2** | Multi-subdomain reverse proxy with automated Let's Encrypt TLS and HTTP/3 |
| **DevOps & CI/CD** | **Docker & GitHub Actions** | Containerized builds, unit tests, PostgreSQL migration smoke IT & frontend checks |

---

## 🛡️ Security & Reliability Engineering

* **Financial & Arithmetic Overflow Guard:** All monetary totals utilize Java `Math.addExact()` and strict range constraints (`@Max`) to eliminate integer overflow risks. Client pricing logic strictly computes integer mill-cents to prevent JavaScript IEEE-754 floating-point inaccuracies.
* **Hardened Content Security Policy (CSP):** Rigorous CSP headers with zero `'unsafe-eval'` directives, restricting image, frame, and connect origins solely to required domain endpoints (Telegram API, Yandex Maps, Unsplash).
* **Idempotent Order Creation:** Order submissions require client-generated UUID idempotency keys, eliminating duplicate credit charges or repeated orders from accidental double-clicks or unstable mobile connections.
* **Database Disaster Recovery:** Hardened zero-data-loss backup and restore automation (`restore-db.sh`) configured with PostgreSQL `--exit-on-error` validation to guarantee rollback consistency.
* **Tamper-Proof Audit Logging:** Critical actions (price modifications, permission grants, and state overrides) are immutably archived with admin IP addresses, usernames, and timestamp vectors.

---

## 🚀 Getting Started

### Prerequisites
* **Java:** OpenJDK 17 or higher
* **Node.js:** v20.x or v22.x LTS (with `npm`)
* **Database:** PostgreSQL 16
* **Docker:** Docker Desktop or Docker Engine with Docker Compose (v2.x)

### 1. Clone the Repository
```bash
git clone https://github.com/radjaboff/mujiza777.git
cd mujiza777
```

### 2. Configure Environment Variables
Create your local environment file from the pre-configured template:
```bash
cp .env.example .env
```
*(All production secrets and database passwords in `.env` are automatically ignored by `.gitignore`)*.

---

### 3. Run with Docker Compose (Recommended)
Launch the entire containerized stack with a single command:
```bash
docker compose up -d --build
```
The application will be live at:
* **Web Storefront:** `http://localhost:3000/uz`
* **Admin Panel:** `http://localhost:3000/admin/login`
* **Store POS (Kassa):** `http://localhost:3000/kassa/login`
* **Display Monitor:** `http://localhost:3000/monitor/login`
* **Backend REST API:** `http://localhost:8081/api`
* **API Documentation:** `http://localhost:8081/swagger-ui.html`

---

### 4. Manual Local Development

#### Backend (Spring Boot):
```bash
# Run database migrations and start backend
./mvnw spring-boot:run
```

#### Frontend (Next.js):
```bash
cd frontend
npm install
npm run dev
```
Open [http://localhost:3000/uz](http://localhost:3000/uz) in your browser.

---

## 🧪 Testing & Quality Assurance

The codebase maintains rigorous quality gates verified via automated workflows:

```bash
# Run Frontend Linting (0 warnings, 0 errors)
cd frontend && npm run lint

# Run Frontend Type-Check
npx tsc --noEmit

# Run Backend Unit Tests (124+ tests)
./mvnw test

# Run PostgreSQL Flyway Integration Smoke Test
./mvnw failsafe:integration-test failsafe:verify
```

---

## 📂 Project Directory Structure

```text
mujiza777/
├── .github/workflows/       # GitHub Actions automated CI pipelines
├── docker/                  # PostgreSQL initialization & container configurations
├── docs/                    # Technical specifications, architecture docs & manuals
├── frontend/                # Next.js 15 Client Application
│   ├── messages/            # i18n localization dictionaries (uz.json, ru.json)
│   ├── public/              # Optimized static media & original brand vector favicons
│   ├── src/
│   │   ├── app/             # Next.js App Router ([lang], admin, kassa, & monitor panels)
│   │   ├── components/      # Modular UI components (ai, cake-builder, catalog, kiosk, pos, etc.)
│   │   ├── lib/             # API client, pricing math engine, QR utils & formatters
│   │   └── stores/          # Lightweight Zustand state containers
├── scripts/                 # Automated database backup and restore shell scripts
├── src/                     # Spring Boot 3 Backend Application
│   ├── main/java/uz/akmal/mujiza/
│   │   ├── admin/           # Administrative security & RBAC staff management
│   │   ├── ai/              # Google Gemini AI pastry concierge & rate-limited chat API
│   │   ├── cake/            # Custom 3D cake builder catalog & pricing services
│   │   ├── catalog/         # Product, category, Excel bulk import & discount domain
│   │   ├── catering/        # VIP banquet event inquiries & leads
│   │   ├── common/          # Rate limiters, global exception handlers & slug utils
│   │   ├── notification/    # Telegram bot webhook, updates & daily reporting
│   │   ├── order/           # Online checkout & POS register state machine & reporting
│   │   └── security/        # JWT filter, 30-day monitor sessions, role rules & CORS
│   └── main/resources/
│       ├── db/migration/    # 26 Flyway versioned SQL migrations
│       └── application.properties
├── Caddyfile                # Production TLS edge proxy configuration
├── docker-compose.yml       # Production multi-service orchestration
└── pom.xml                  # Maven dependencies & build lifecycle
```

---

## 📄 License & Attribution

Developed with craftsmanship by **[Akmal Rajabov](https://github.com/radjaboff)**.  
All brand emblems, visual design assets, and pastry trade names are property of **"Mo'jiza 777" Confectionery House**.

<div align="center">
  <sub>Built with passion, precision, and modern software engineering principles.</sub>
</div>
