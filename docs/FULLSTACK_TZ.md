# Mo‘jiza 777 — Yagona Full-Stack Texnik Topshiriq va Arxitektura Hujjati (Frontend + Backend)

> **Hujjat maqsadi:** Ushbu hujjat **«Mo‘jiza 777»** (Qarshi shahri, O‘zbekiston) qandolat uyi ekotizimining **eng oxirgi amaldagi holati** bo‘yicha yagona boshdan-oyoq (**Frontend + Backend + Edge/Infra + DB**) texnik spetsifikatsiyasi hisoblanadi. Audit, onboarding va texnik tekshiruvlar (shu jumladan **Claude Code** tahlili) uchun yagona haqiqat manbai sifatida tayyorlangan.
>
> **Oldingi `docs/BACKEND_TZ.md` va `docs/FRONTEND_TZ.md` (v2.0) hujjatlaridan farqi:** Ular eski versiyani (Next.js 14 / 46 sahifa / Flyway V1–V18) aks ettirardi; ushbu hujjat esa joriy repozitoriydagi **Next.js 15.5 + React 19 + Spring Boot 4.1.2 + Flyway V1–V26 + 3 ta subdomen panel + POS/Kassa + Himoyalangan Monitor + Gemini AI + Excel Import + 80mm Termal Chek** holatini to‘liq aks ettiradi.

---

## 1. Umumiy Ma’lumot va Texnologik Stek

| Qatlam | Texnologiya / Versiya | Asosiy Vazifasi |
|---|---|---|
| **Backend Runtime & Framework** | Java 17, Spring Boot `4.1.2` (`pom.xml`) | REST API, biznes mantiq, SSE oqim, schedulers |
| **Xavfsizlik** | Spring Security 6, OAuth2 Resource Server (HMAC-SHA256 JWT), BCrypt | `HttpOnly` cookie sessiyalari, rol va metod darajasidagi RBAC |
| **Ma’lumotlar bazasi** | PostgreSQL 16, Spring Data JPA / Hibernate, `JdbcClient`, HikariCP, Flyway (`V1`–`V26`) | ACID tranzaksiyalar, JSON/SQL hisobotlar, versiyalangan migratsiyalar |
| **Kesh & Fayl / Excel / AI** | Caffeine Cache, Thumbnailator + ImageIO WebP, AWS SDK S3 v2, Apache POI `5.4.1`, Google Gemini REST API | Tez o‘qish keshi, rasm optimizatsiyasi, R2/S3 yuklash, Excel import/export, AI maslahatchi |
| **Frontend Framework** | Next.js `15.5.29` (App Router), React `19.3.1`, TypeScript `5.7.2` | SSR/SSG vitrina, dinamik panellar, middleware routing |
| **UI, State & i18n** | Tailwind CSS `3.4.16`, Zustand `5`, React Query `5`, `next-intl` `3.26` (`uz`/`ru`), `lucide-react`, `framer-motion`, `embla-carousel-react`, `react-hook-form` + `zod` | 2 tilli interfeys, savat/sevimlilar/buyurtmalar saqlash, interaktiv UI |
| **Edge Proxy & Deploy** | Caddy 2 (`caddy:2-alpine`), Docker Compose | Avto-TLS (Let's Encrypt), 4 ta host routing, CSP/security headerlar |
| **CI/CD** | GitHub Actions (`.github/workflows/backend-test.yml`) | Surefire unit testlar, PostgreSQL 16 Flyway IT smoke test, `tsc`, `next build` |

### Asosiy Biznes Qoidalari
* **Valyuta:** O‘zbek so‘mi (`so‘m` / `сум`), butun sonlarda va Java’da `Math.addExact()` orqali overflow nazorati bilan hisoblanadi.
* **O‘lchov birliklari (`UnitType`):** `PIECE` (dona — butun son) va `KG` (kilogramm — `minQuantity` va `quantityStep` bilan kasr son).
* **Vaqt zonasi:** Barcha sana/vaqt operatsiyalari, Flyway/Hibernate va jadval vazifalari `Asia/Tashkent` (`UTC+5`) bo‘yicha ishlaydi (`ShopTime.now()`).
* **Tillar:** O‘zbekcha lotin (`uz`, sukut bo‘yicha) va Ruscha (`ru`) — barcha katalog, tort variantlari va kontent maydonlari `nameUz`/`nameRu` shaklida saqlanadi.

---

## 2. Tizim Arxitekturasi va 3 Subdomenli Izolyatsiya

Xavfsizlik va cookie izolyatsiyasi uchun ommaviy vitrina va xodim panellari **host darajasida** (`Caddyfile` + `frontend/src/middleware.ts`) ajratilgan. `JwtCookieService` domen atributisiz host-only cookie beradi — shuning uchun har bir subdomen sessiyasi boshqa subdomenlardan butunlay ajralgan.

```mermaid
flowchart TD
    subgraph Clients ["Mijozlar va Qurilmalar"]
        PublicWeb["Mijoz Sayti (mujiza777.uz)"]
        AdminWeb["Admin Paneli (admin.mujiza777.uz)"]
        PosWeb["Do'kon Kassasi POS (kassa.mujiza777.uz)"]
        MonitorWeb["Do'kon Monitori / TV (monitor.mujiza777.uz)"]
        TMA["Telegram Mini App"]
    end

    subgraph Edge ["Caddy 2 Reverse Proxy (:80 / :443)"]
        Caddy["Auto SSL + Security Headers + CSP\nAsosiy domenda /admin*, /kassa*, /monitor*, /kiosk* -> 404"]
    end

    subgraph App ["Docker Tarmog'i"]
        Next["Next.js 15 App + Middleware (:3000)\nAPI Proksi: /api/[...path] & /uploads/*"]
        Boot["Spring Boot 4 Backend API (:8081)"]
    end

    subgraph Data ["Baza va Tashqi Xizmatlar"]
        PG[("PostgreSQL 16 (V1..V26)")]
        Storage["Local ./uploads yoki S3/R2"]
        TG["Telegram Bot API"]
        Gemini["Google Gemini AI"]
    end

    PublicWeb & AdminWeb & PosWeb & MonitorWeb & TMA -->|HTTPS| Caddy
    Caddy -->|Sahifa so'rovlari| Next
    Caddy -->|/api/* va /uploads/*| Boot
    Next -->|Internal HTTP API_INTERNAL_URL| Boot
    Boot --> PG
    Boot --> Storage
    Boot --> TG
    Boot --> Gemini
```

### Hostlar va Yo‘nalishlar Jadvali

| Panel | Production Host | Middleware Rewrite (`middleware.ts`) | Lokal Dev URL | Kirish Ruxsati |
|---|---|---|---|---|
| **Mijoz Vitrina** | `{$PUBLIC_DOMAIN}`, `www.*` | `/uz/*`, `/ru/*` (`next-intl`), ichki yo‘llar Caddy’da `404` | `http://localhost:3000/uz` | Hamma (ochiq) |
| **Admin Panel** | `admin.{$PUBLIC_DOMAIN}` | `/` → `/admin`, `/login` → `/admin/login`, `/*` → `/admin/*` | `http://localhost:3000/admin/login` | `ADMIN`, `STAFF` |
| **Kassa (POS)** | `kassa.{$PUBLIC_DOMAIN}` | `/` → `/kassa`, `/login` → `/kassa/login` | `http://localhost:3000/kassa/login` | `CASHIER`, `ADMIN` |
| **Monitor (Kiosk)** | `monitor.{$PUBLIC_DOMAIN}` | `/` → `/monitor`, `/login` → `/monitor/login` | `http://localhost:3000/monitor/login` | `MONITOR`, `ADMIN` |

* **Qidiruv tizimlaridan yopish (`frontend/src/app/robots.ts`):** `/admin`, `/admin/*`, `/kassa`, `/kassa/*`, `/monitor`, `/monitor/*`, `/kiosk`, `/kiosk/*`, `/api/*` va `/*/order/*` sahifalari `*`, `Googlebot` va `YandexBot` uchun bloklangan.
* **Eski `/kiosk` yo‘llari:** `/kiosk` va `/[lang]/kiosk` sahifalari avtorizatsiyasiz ochilmasligi uchun `/monitor` ga yo‘naltiradi (`redirect('/monitor')`).

---

## 3. Frontend Arxitekturasi (`frontend/`)

### 3.1. Sahifalar Ro‘yxati (App Router)

#### Ommaviy Vitrina (`frontend/src/app/[lang]/...`, `lang ∈ {'uz', 'ru'}`)
* `/[lang]` — Bosh sahifa (Hero slider, hikoyalar/aksiyalar, toifalar, ommabop mahsulotlar, Tort konstruktori CTA, VIP Keytering, Filiallar).
* `/[lang]/catalog` va `/[lang]/catalog/[categorySlug]` — Katalog, real-time qidiruv, toifalar va allergen/parhez filtrlari.
* `/[lang]/product/[slug]` — Mahsulot sahifasi (ko‘p rasmli galereya, dona/kg kalkulyator, tarkib/KBJU, o‘xshash tavsiyalar).
* `/[lang]/cake-builder` — Interaktiv maxsus tort konstruktori (vazn, qatlam ta’mi, krem, bezak, qo‘shimcha xizmat, yozuv, namuna rasm yuklash, jonli narx hisobi).
* `/[lang]/cart` — Savat, miqdor boshqaruvi, bepul yetkazish chegarasi indikatori.
* `/[lang]/checkout` — Rasmiylashtirish (`PICKUP` / `DELIVERY`, Yandex xarita / GPS, vaqt oynasi sig‘imi, sovg‘a rejimi `isGift`, promokod tekshiruvi, `Idempotency-Key` UUID).
* `/[lang]/order/[token]` — Real vaqt SSE (`/api/public/orders/track/{token}/stream`) buyurtma kuzatuvi, 4 xonali `pickupCode`, QR kod (`src/lib/qr.ts`), va `NEW`/`PRICE_PENDING` holatida mijoz tomonidan bekor qilish.
* `/[lang]/orders` — Brauzer tarixidagi buyurtmalar ro‘yxati va **1 bosishda qayta buyurtma (Reorder)**.
* `/[lang]/promotions`, `/[lang]/promotions/[slug]` — Aksiyalar va batafsil promo sahifalar.
* `/[lang]/branches`, `/[lang]/catering`, `/[lang]/about`, `/[lang]/delivery-payment`, `/[lang]/favorites`, `/[lang]/privacy`, `/[lang]/offer`.

#### Admin Panel (`frontend/src/app/admin/...`)
`admin/layout.tsx` `GET /api/admin/auth/me` orqali sessiyani tekshiradi (`CASHIER` → `/kassa`, `MONITOR` → `/monitor`, kirmagan → `/admin/login` ga yo‘naltiradi; ovozli signal `playNewOrderChime` boshqaruviga ega):
* `/admin/login` — Rolga mos avtomatik yo‘naltirish (`CASHIER` → `/kassa`, `MONITOR` → `/monitor`, boshqalar → `/admin`).
* `/admin` — **Buyurtmalar boshqaruvi (Live):** holat tablari (`NEW`, `PRICE_PENDING`, `CONFIRMED`, `PREPARING`, `READY`, `DELIVERING`, `COMPLETED`, `CANCELLED`), maxsus tort narxini tasdiqlash modali, Excel eksport, **80mm termal kvitansiya** chop etish (`THERMAL_PRINT_CSS`).
* `/admin/kassa` — **Kassa Hisoboti (`ADMIN`):** bugun / kecha / 7 kun / 30 kun / ixtiyoriy sana kesimida jami POS tushumi, naqd vs terminal taqsimoti, chegirmalar, kassirlar va filiallar kesimi, cheklar jurnali (`ThermalReceiptModal` bilan qayta chop etish).
* `/admin/analytics` — Online + umumiy biznes analitika (davr, kunlik grafik, soatlik faollik, top mahsulotlar, tashrif va savatga solish statistikasi).
* `/admin/products` — Mahsulotlar CRUD, mavjudlik, `posOnly` belgisi, **Excel shablon yuklab olish va ommaviy import**.
* `/admin/categories`, `/admin/promotions`, `/admin/content`, `/admin/vacancies` — Katalog, bannerlar, sayt kontenti va vakansiyalar boshqaruvi.
* `/admin/catering-requests`, `/admin/promo-codes`, `/admin/delivery-slots` — Keytering arizalari, promokodlar va 2 soatlik yetkazish oynalari sig‘imi.
* `/admin/cake/types`, `/admin/cake/options`, `/admin/cake/showcase` — Tort konstruktori turlari, variantlari va vitrinasi.
* `/admin/branches`, `/admin/settings` — Filiallar, do‘kon sozlamalari, mavsumiy tema (`DEFAULT`, `NAVRUZ`, `HAYIT`, `MARCH_8`, `NEW_YEAR`), yetkazish tarifi.
* `/admin/staff` — Xodimlar yaratish va boshqarish (`ADMIN`, `STAFF`, `CASHIER`, `MONITOR`, `COURIER`).
* `/admin/audit-log` — O‘zgartirib bo‘lmaydigan admin harakatlari jurnali.

#### Mustaqil Kassa (POS) (`frontend/src/app/kassa/...`)
* `/kassa/login` — Kassir (`CASHIER` / `ADMIN`) kirish sahifasi.
* `/kassa` — To‘liq tezkor sotuv ish stoli: kategoriya filtrlari + qidiruv, `posOnly` hamda sayt mahsulotlari, bazada yo‘q **erkin narxli mahsulot** qo‘shish modali, naqd/terminal tanlash, chegirma, oxirgi chekni qayta ochish va **`ThermalReceiptModal`** orqali `80mm` termal printerga chop etish.

#### Himoyalangan Do‘kon Monitori (`frontend/src/app/monitor/...`)
* `/monitor/login` — Do‘kon ekrani (`MONITOR` / `ADMIN`) kirish sahifasi.
* `/monitor` — `KioskView` komponenti (`KioskAttractMode` screensaver, `KioskBoutiqueClock`, `KioskProductModal`, `QrCodeSvg`, `uz`/`ru` til almashish, fullscreen va chiqish tugmasi `onLogout`).

### 3.2. Klient Holati (Zustand), Proksi va PWA
* **Stores (`frontend/src/stores/`):** `cart.ts` (savat va mill-cent/butun so‘m hisobi), `favorites.ts`, `my-orders.ts` (buyurtmalar tarixi va `Reorder`).
* **API & Media Proksi:**
  * `frontend/src/app/api/[...path]/route.ts` — Barcha `/api/*` so‘rovlarini `API_INTERNAL_URL` (`http://127.0.0.1:8081` yoki `http://backend:8081`) ga 15s timeout bilan proksi qiladi (Docker/Caddy’siz holatda ham CORS muammosini yechadi).
  * `next.config.mjs` — `/uploads/:path*` rewrite, `images.unoptimized: true` (rasmlar backendda upload payti WebP ga kichraytiriladi) va qat’iy CSP headerlar.
* **PWA (`frontend/src/app/manifest.ts`):** `display: 'standalone'`, `start_url: '/'`, `icon-192.png`, `icon-512.png` — subdomenlardan (`kassa.*`, `monitor.*`) to‘g‘ridan-to‘g‘ri Windows/Desktop ilovasi sifatida o‘rnatishga moslangan.
* **Termal Chop Etish (`frontend/src/components/pos/ThermalReceiptModal.tsx`):** `THERMAL_PRINT_CSS` orqali `@page { size: 80mm auto; margin: 0; }`, `html/body` eni `80mm`, barcha non-receipt kontentga `print:hidden` qo‘llaniladi.

---

## 4. Backend Arxitekturasi (`src/main/java/uz/akmal/mujiza/`)

### 4.1. Modullar Xaritasi

| Paket | Mas’uliyati |
|---|---|
| `admin` | Kirish/chiqish, parolni almashtirish, xodimlarni boshqarish, `AdminUser` va `AdminRole` |
| `ai` | Google Gemini API integratsiyasi (`AiAssistantService`, fallback modellar, `PublicAiController`) |
| `audit` | `AuditService` va `AuditLog` — barcha muhim admin mutatsiyalari (IP, foydalanuvchi, harakat, obyekt) |
| `cake` | `CakeType`, `CakeOption`, `CakeRequest`, tort narxi hisobi, `Caffeine` keshi (`CAKE_CONFIG`) |
| `catalog` | `Category`, `Product` (`posOnly`, allergenlar, parhez teglari, ko‘p rasmlar), `ProductExcelService` |
| `catering` | To‘y va tadbirlar uchun `CateringRequest` qabuli va admin status boshqaruvi |
| `common` | `RateLimiter` (sliding window + `@Scheduled` tozalash), `BusinessException`, `GlobalExceptionHandler`, `ShopTime` |
| `config` | `CacheConfig`, `SchedulingConfig`, `OpenApiConfig`, `InitialAdminSeeder` |
| `file` | `FileStorageService` (`LocalFileStorageService` / `S3FileStorageService`), `ImageProcessor` (Thumbnailator + WebP), kunlik yetim rasm tozalash |
| `marketing` | `Promotion`, `PromoCode` (`PERCENT` / `FIXED`, atomik foydalanish hisobi), bannerlar |
| `notification` | Telegram bot xabarlari (`OrderNotificationMessageBuilder`), callback tugmalari (`TelegramUpdatePoller`), kunlik hisobot (`TelegramDailyReportService`) |
| `order` | Onlayn buyurtma va POS sotuv (`CustomerOrder`, `OrderItem`, `DeliverySlot`, `OrderStreamService` SSE, `PosServiceImpl`) |
| `report` | `AnalyticsRepository` (`JdbcClient` SQL), `VisitTracker`, `OrderExcelExporter` (Apache POI) |
| `security` | `SecurityConfig`, `JwtService`, `JwtCookieService`, `JwtAuthenticationFilter`, `AdminUserDetailsService` |
| `shop` | `Branch` va `ShopSettings` (ish soatlari, yetkazish narxi, `SeasonTheme`) |

### 4.2. Xavfsizlik, RBAC va JWT Sessiyalari
* **Stateless JWT + `HttpOnly` Cookie (`MUJIZA_TOKEN`):** `SameSite=Strict`, HTTPS muhitda `COOKIE_SECURE=true`.
* **Sessiya muddatlari (`JwtService`):**
  * `ADMIN`, `STAFF`, `CASHIER`, `COURIER`: **12 soat** (`app.jwt.expiration-hours:12`).
  * `MONITOR`: **30 kun** (`app.jwt.monitor-expiration-days:30`) — TV va kiosk ekranlari qayta login so‘ramasdan barqaror ishlashi uchun.
* **Parol yangilanganda eski tokenlarni bekor qilish:** `AdminUser.passwordChangedAt` va `AdminPrincipal.rejectsIssuedAt(jwt.getIssuedAt())` orqali parol almashtirilgandan oldin berilgan tokenlar darhol rad etiladi.
* **Rollar Matritsasi (`SecurityConfig` + `@PreAuthorize`):**
  * `ADMIN`: To‘liq huquq (sozlamalar, xodimlar, audit, analitika, POS hisobot `/summary` & `/report`, Excel import/eksport, filiallar, promokodlar, tort konstruktori).
  * `STAFF`: Buyurtmalar, holat/narx tasdiqlash, mahsulot mavjudligi, kategoriyalar/aksiyalarni ko‘rish, keytering so‘rovlari.
  * `CASHIER`: Faqat `/api/admin/pos/products`, `/api/admin/pos/sales`, `GET /api/admin/categories/**`, `/api/admin/auth/me` va `/change-password` (`pos/report`, `pos/summary` va admin endpointlarda `403`).
  * `MONITOR`: Faqat `/api/admin/auth/me` va `/change-password` (POS va barcha admin ma’lumotlarida `403`).
  * `COURIER`: Auth endpointlar; kuryer oqimi Telegram bot va kelgusi kengaytma uchun ajratilgan.

### 4.3. Rate Limiting (`RateLimiter`)
* `login-ip:<ip>` — 15 daqiqada max 20 ta urinish (`AdminAuthController`)
* `login-user:<ip>:<username>` — 15 daqiqada max 8 ta urinish (`AdminAuthController`)
* `ai-chat-ip:<ip>` — daqiqasiga max 20 ta so‘rov (`PublicAiController`)
* `order-ip:<ip>` / `order-phone:<phone>` — daqiqasiga max 5 ta buyurtma (`PublicOrderController`)
* `order-cancel:<ip>` — soatiga max 20 ta bekor qilish (`PublicOrderController`)
* `promo-ip:<ip>` / `promo-phone:<phone>` — daqiqasiga max 5 ta tekshiruv (`PublicPromotionController`)
* `cake-order:<ip>` — soatiga max 5 ta tort arizasi (`PublicCakeOrderController`)
* `catering:<ip>` — soatiga max 5 ta keytering arizasi (`PublicCateringController`)
* `upload:<ip>` — soatiga max 10 ta mijoz rasm yuklashi (`PublicFileController`)

### 4.4. To‘liq API Endpointlar Ro‘yxati

#### Ommaviy API (`/api/public/**` — autentifikatsiyasiz)
* **Katalog va Kontent:** `GET /api/public/categories`, `GET /api/public/products`, `GET /api/public/products/{slug}`, `GET /api/public/products/{slug}/recommendations`
* **Aksiyalar & Promokod:** `GET /api/public/promotions`, `GET /api/public/promotions/{slug}`, `GET /api/public/banners`, `POST /api/public/promo/validate` (yoki `/validate`)
* **Do‘kon & Yetkazish:** `GET /api/public/branches`, `GET /api/public/settings`, `GET /api/public/delivery/slots`
* **Tort Konstruktori:** `GET /api/public/cake-builder/config`, `POST /api/public/cake-builder/price`, `POST /api/public/cake-orders`, `POST /api/public/files/cake-reference`
* **Buyurtmalar & Kuzatuv:** `POST /api/public/orders` (`Idempotency-Key` UUID shart), `GET /api/public/orders/track/{token}`, `POST /api/public/orders/track/{token}/cancel`, `GET /api/public/orders/track/{token}/stream` (SSE)
* **AI, Keytering, Statistika:** `POST /api/public/ai/chat`, `POST /api/public/catering-requests`, `POST /api/public/analytics/track`
* **Health:** `GET /actuator/health` (faqat holat: `show-details=never`)

#### Auth & Xodimlar API (`/api/admin/auth/**`, `/api/admin/staff/**`)
* `POST /api/admin/auth/login`, `POST /api/admin/auth/logout` (ochiq)
* `GET /api/admin/auth/me`, `POST /api/admin/auth/change-password` (`ADMIN`, `STAFF`, `CASHIER`, `MONITOR`, `COURIER`)
* `GET /api/admin/staff`, `POST /api/admin/staff`, `PUT /api/admin/staff/{id}` (`ADMIN`)

#### POS (Kassa) API (`/api/admin/pos/**`)
* `GET /api/admin/pos/products` — Sayt + `posOnly` mahsulotlar (`ADMIN`, `CASHIER`)
* `POST /api/admin/pos/sales` — Tezkor kassa sotuvini qayd etish, `OrderSource.POS` va `cashierUsername` yozish (`ADMIN`, `CASHIER`)
* `GET /api/admin/pos/summary` — Kunlik tushum va oxirgi cheklar (`ADMIN`)
* `GET /api/admin/pos/report` — Sana oralig‘i (`from`, `to`) bo‘yicha to‘liq kassa hisoboti (`ADMIN`)

#### Admin Boshqaruv API (`/api/admin/**`)
* **Buyurtmalar:** `GET /api/admin/orders`, `GET /{id}`, `PATCH /{id}/status`, `PATCH /{id}/confirm-price` (`ADMIN`, `STAFF`), `GET /api/admin/orders/export` (`ADMIN`)
* **Katalog & Fayl:** `GET /api/admin/categories` (`ADMIN`, `STAFF`, `CASHIER`), `GET /{id}`, `POST`, `PUT /{id}`, `DELETE /{id}`; `GET /api/admin/products`, `GET /{id}`, `PATCH /{id}/availability` (`ADMIN`, `STAFF`), `POST`, `PUT /{id}`, `DELETE /{id}`, `GET /import-template`, `POST /import` (`ADMIN`); `POST /api/admin/files/upload` (`ADMIN`)
* **Marketing, Keytering, Tort:** `/api/admin/promotions/**`, `/api/admin/promo-codes/**`, `/api/admin/catering-requests/**`, `/api/admin/cake/types/**`, `/api/admin/cake/options/**`, `/api/admin/delivery-slots/**`
* **Tahlil, Filiallar, Sozlamalar, Audit:** `/api/admin/analytics/{summary,daily,hourly,top-products}`, `/api/admin/branches/**`, `/api/admin/settings`, `/api/admin/audit-log` (`ADMIN`)

---

## 5. Ma’lumotlar Bazasi Sxemasi (PostgreSQL 16 + Flyway `V1`–`V26`)

| Jadval | Yaratilgan Migratsiya | Asosiy Maydonlar / Vazifasi |
|---|---|---|
| `categories` | `V2` | `slug`, `name_uz`/`ru`, `image_url`, `sort_order`, `is_active`, `is_deleted` |
| `products`, `product_images`, `product_allergens`, `product_diet_tags` | `V3`, `V8`, `V26` | Narx, chegirma, `unit_type` (`PIECE`/`KG`), `min_quantity`, `quantity_step`, `pos_only` |
| `admin_users` | `V4`, `V21` | `username`, `password_hash`, `role`, `is_active`, `password_changed_at`, `last_login_at` |
| `branches`, `shop_settings` | `V5`, `V6`, `V10` | Filiallar manzili/koordlari, do‘kon ish soatlari, yetkazish narxi, `season_theme` |
| `orders`, `order_items`, `order_status_history` | `V7`, `V12`, `V14`, `V23`, `V26` | `order_number`, `tracking_token`, `pickup_code`, `idempotency_key`, `order_source` (`ONLINE`/`POS`), `cashier_username`, `product_id` (POS erkin tovarlar uchun nullable), `is_gift` |
| `promotions`, `promo_codes` | `V9`, `V11` | Banner/aksiyalar, `PERCENT`/`FIXED` promokodlar, ishlatish limiti |
| `delivery_slots` | `V13`, `V25` | 2 soatlik vaqt oynalari va kunlik sig‘im (`09:00`–`23:00` sukut bo‘yicha seed) |
| `catering_requests` | `V15` | To‘y va korporativ tadbir so‘rovlari |
| `cake_types`, `cake_options`, `cake_requests`, `cake_request_options` | `V16`, `V17`, `V22` | Maxsus tort turlari, ta’m/krem/bezak/qo‘shimcha variantlar, mijoz arizalari (`PRICE_PENDING`) |
| `audit_log` | `V18` | Admin harakatlari tarixi (kim, qachon, IP, nima o‘zgartirdi) |

### Buyurtma Holat Mashinasi (`OrderStatus.canMoveTo`)
* `NEW` / `PRICE_PENDING` → `CONFIRMED`
* `CONFIRMED` → `PREPARING`
* `PREPARING` → `READY`
* `READY` → `DELIVERING` (`DELIVERY` bo‘lsa) yoki `COMPLETED` (`PICKUP` bo‘lsa)
* `DELIVERING` → `COMPLETED`
* Yakuniy bo‘lmagan har qanday bosqichdan `CANCELLED` ga o‘tish mumkin; `COMPLETED` va `CANCELLED` yakuniy holatlar.

### Fon Vazifalari (`@Scheduled`)
* `OrderStreamService`: har `25_000` ms da faol SSE ulanishlarga heartbeat yuboradi.
* `TelegramUpdatePoller`: har `1500` ms da bot callback/xabarlarini tekshiradi.
* `TelegramDailyReportService`: har kuni `22:00` (`Asia/Tashkent`, `app.telegram.daily-report-cron`) da kunlik hisobot yuboradi.
* `UnusedCakeFileCleanup`: har kuni `04:15` (`Asia/Tashkent`) da ishlatilmagan tort namunasi fayllarini tozalaydi.
* `RateLimiter`: har `10` daqiqada eskirgan limit yozuvlarini tozalaydi.

---

## 6. Muhit O‘zgaruvchilari, Deploy va Tekshiruvlar

### Muhim `.env` O‘zgaruvchilari (`.env.example`)
* **Baza va Xavfsizlik:** `DB_NAME`, `DB_USERNAME`, `DB_PASSWORD`, `DB_ADMIN_PASSWORD`, `JWT_SECRET` (kamida 32 belgi), `ADMIN_USERNAME`, `ADMIN_PASSWORD`
* **Domenlar:** `PUBLIC_DOMAIN`, `PUBLIC_BASE_URL`, `NEXT_PUBLIC_SITE_URL`, `CORS_ALLOWED_ORIGINS` *(subdomenlarda CORS muammosi bo‘lmasligi uchun `admin.<domain>`, `kassa.<domain>`, `monitor.<domain>` ham `CORS_ALLOWED_ORIGINS` ga kiritilishi kerak; agar so‘rovlar Caddy/Next orqali same-origin kelsa cookie bir domen ichida ishlaydi)*
* **Saqlash:** `STORAGE_TYPE` (`local` yoki `s3`), `S3_ENDPOINT`, `S3_BUCKET`, `S3_ACCESS_KEY`, `S3_SECRET_KEY`, `S3_PUBLIC_URL`
* **Integratsiyalar:** `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID`, `TELEGRAM_ALLOWED_USER_IDS`, `GEMINI_API_KEY`, `GEMINI_MODEL`

### Test va Build Buyruqlari
```bash
# Backend unit testlar (Windows: .\mvnw.cmd -o test)
./mvnw test

# PostgreSQL Flyway migratsiya & advisory-lock smoke IT (CI dagi kabi)
./mvnw failsafe:integration-test failsafe:verify

# Frontend tekshiruvlari
cd frontend
npm run lint
npx tsc --noEmit
npm run build
```

---

## 7. Claude Code Audit Uchun Asosiy E’tibor Nuqtalari

Claude Code bilan tekshiruv o‘tkazilganda quyidagi amaliy arxitektura nuqtalariga alohida e’tibor berish foydali:
1. **Multi-Host CORS va Production `.env`:** Agar brauzer API ga to‘g‘ridan-to‘g‘ri emas, Caddy `/api/*` proksisi orqali murojaat qilsa ham, har ehtimolga qarshi `CORS_ALLOWED_ORIGINS` da `https://admin.<domain>`, `https://kassa.<domain>`, `https://monitor.<domain>` originlarini ham tekshirish; shuningdek `SPRING_PROFILES_ACTIVE=prod` da `COOKIE_SECURE=true` yoqilganini tasdiqlash.
2. **Kassa Hisoboti Masshtablanishi (`PosServiceImpl.getReport`):** Agar kunlik POS cheklari soni juda ko‘payib ketsa (masalan, 30 kunlik davrda o‘n minglab chek), `getReport` uchun SQL agregatsiya va pagination qo‘llash (`AnalyticsRepository` uslubida).
3. **Single-Node In-Memory Holatlar (`RateLimiter` va `VisitTracker`):** Hozir bitta server (`docker-compose.yml`) uchun mo‘ljallangan va xotirada ishlaydi; agar kelajakda bir nechta backend instansiyasi (horizontal scaling) yoqilsa, Redis’ga ko‘chirish kerak bo‘ladi.
4. **Caddy DNS Yozuvlari:** Production’da Caddy SSL chiqarishi uchun DNS’da asosiy domen (`@`, `www`) bilan birga `admin`, `kassa`, `monitor` A/AAAA yozuvlari ham server IP siga yo‘naltirilgan bo‘lishi shart.
5. **Kuryer Oqimi:** `AdminRole.COURIER` backend enum va auth darajasida tayyorlangan, lekin hozirgi kuryer harakatlari asosan Telegram bot orqali bajariladi.
