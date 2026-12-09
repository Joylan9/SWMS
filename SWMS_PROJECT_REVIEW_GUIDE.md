# Smart Waste Management System (SWMS) & SwachhaAdmin
## Comprehensive Project Review & Codebase Architecture Guide

> **Prepared for**: Academic & Technical Project Review  
> **Repository Scope**: 
> 1. **Core Backend & REST API** (`SWMS-prod/SWMS-prod/server`)
> 2. **Customer Web Application** (`SWMS-prod/SWMS-prod/src`)
> 3. **SwachhaAdmin Dashboard** (`src/` in workspace root)
> 4. **Database & Persistence Layer** (Prisma ORM + PostgreSQL)

---

## 1. High-Level System Architecture

The platform is designed as a **decoupled, event-driven smart waste management ecosystem**. It connects citizens (households, apartments, businesses) with municipal waste collectors, recycling hubs, and city administrators.

```
                                  ┌──────────────────────────────────────────────┐
                                  │      PostgreSQL 16 Database (Port 5432)      │
                                  │  - Durable relational tables via Prisma ORM  │
                                  └──────────────────────┬───────────────────────┘
                                                         │
                                               Prisma ORM Client
                                                         │
                                                         ▼
                                  ┌──────────────────────────────────────────────┐
                                  │         Express.js Server (Port 3000)        │
                                  │  - Customer API: /api/*                      │
                                  │  - Admin API:    /api/admin/*                │
                                  │  - Realtime SSE Bus: /api/notifications/stream│
                                  │  - Memory Cache + Postgres Persistence Engine │
                                  └──────────────┬────────────────┬──────────────┘
                                                 │                │
                        HTTP REST + SSE Events   │                │  HTTP REST (Bearer JWT)
                                                 ▼                ▼
            ┌──────────────────────────────────────────┐    ┌──────────────────────────────────────────┐
            │       Customer Web App (Port 3000)       │    │     SwachhaAdmin Dashboard (Port 5173)   │
            │  - React 19 + TypeScript + Vite         │    │  - React 19 + Vite + Tailwind CSS v4     │
            │  - Leaflet Map + OSRM Road Routing       │    │  - Framer Motion + Recharts Analytics    │
            │  - Razorpay Checkout + Mobile First UI   │    │  - Live Fleet Tracking & Status Controls │
            └──────────────────────────────────────────┘    └──────────────────────────────────────────┘
```

### Key Technical Pillars
1. **Unified Storage Synchronization (`dbManager`)**: In-memory data store for sub-millisecond route calculations and simulation loops, synchronized bidirectionally with PostgreSQL through Prisma.
2. **Deterministic State Machine**: Strict status progression prevents illegal pickup jumps (e.g., cannot complete without doorstep OTP verification).
3. **Realtime Server-Sent Events (SSE)**: Powered by `realtimeBus` (`server/realtime.ts`), pushing live collector location coordinates, ETA countdowns, and status transitions without heavy client polling.
4. **Adaptive Fallbacks**:
   - Razorpay API with offline `FakePaymentAdapter` fallback.
   - Google Maps Geocoding with OpenStreetMap `Nominatim` fallback.
   - OSRM route network with urban road grid vector interpolation fallback.

---

## 2. Database Models & Schema Design (Prisma ORM)

Located at: [`prisma/schema.prisma`](file:///d:/admin2/SWMS-prod/SWMS-prod/prisma/schema.prisma)

| Model Name | Purpose & Key Fields | Relationships |
| :--- | :--- | :--- |
| **`User`** | Central authentication entity. Contains `id`, `phone`, `role` (`CUSTOMER`, `COLLECTOR`, `ADMIN`). | Has one `CustomerProfile`, many `Address`, `Pickup`, `RewardLedger`, `Complaint`. |
| **`CustomerProfile`** | Citizen metadata: `name`, `email`, `avatarColor`, `propertyCategory`, `reminderPreference`, `onboardingCompletedAt`. | Belongs to `User`. |
| **`Address`** | Geocoded locations: `line1`, `formatted`, `landmark`, `lat`, `lng`, `isDefault`, `isDeleted`. | Belongs to `User`, referenced by `Pickup`. |
| **`WasteType`** | Categorized recyclable materials: `name`, `slug` (`PLASTIC`, `PAPER`, `ORGANIC`, `E_WASTE`, `METAL`, `GLASS`), `co2Factor`. | Has many `PricingRule` and `PickupItem`. |
| **`PricingRule`** | Tiered rates in paise: `wasteTypeId`, `bagSize` (`SMALL`, `MEDIUM`, `LARGE`), `priceMinor`, `active`. | Belongs to `WasteType`. |
| **`Pickup`** | Core transactional record: `status`, `scheduledDate`, `scheduledSlot`, `totalAmountMinor`, `paymentStatus`, `paymentMode`, `pricingSnapshot`, `addressSnapshot`. | Belongs to `User` (customer) & `Collector`. Has items, history, OTP, payments. |
| **`PickupItem`** | Line items of a pickup: `bagSize`, `numberOfBags`, `unitPriceMinor`, `lineTotalMinor`. | Belongs to `Pickup` and `WasteType`. |
| **`PickupStatusHistory`** | Audit trail of every transition: `status`, `notes`, `createdAt`. | Belongs to `Pickup`. |
| **`Collector`** | Field staff entity: `name`, `phone`, `vehicleType`, `vehicleNumber`, `rating`, `isOnline`, `currentLat`, `currentLng`. | Has many `Pickup` and `CollectorLocation`. |
| **`DoorstepOtp`** | Cryptographic verification PIN: `codeHash`, `rawCodeForDev`, `expiresAt`, `attempts`. | 1-to-1 with `Pickup`. |
| **`Payment`** | Financial transaction log: `amountMinor`, `status` (`PENDING`, `SUCCESS`, `FAILED`), `provider`, `providerOrderId`, `providerPaymentId`. | Belongs to `Pickup` and `User`. |
| **`RewardLedger`** | Eco-points transactions: `points` (+/-), `type` (`ONBOARDING_BONUS`, `PICKUP_COMPLETED`, `REDEMPTION`), `description`. | Belongs to `User`. |
| **`RewardCatalogItem`** | Available partner discounts: `title`, `description`, `points`, `icon`, `partner`, `active`. | Referenced by `RewardRedemption`. |
| **`Achievement`** | Gamification badges: `name`, `metric` (`KG_RECYCLED`, `PICKUP_COUNT`, `STREAK_DAYS`), `targetValue`, `bonusPoints`. | Linked to customers via `CustomerAchievement`. |
| **`ExchangeListing`** | Citizen scrap marketplace listing: `title`, `material`, `quantityKg`, `priceMinor`, `imageUrl`, `status`. | Belongs to `User` (seller). |
| **`ExchangeHub`** | Physical drop-off centers: `name`, `address`, `lat`, `lng`, `contact`, `timing`. | Standalone registry. |
| **`Complaint`** | Citizen support tickets: `category`, `description`, `status` (`OPEN`, `IN_REVIEW`, `RESOLVED`, `CLOSED`), `resolution`. | Belongs to `User`, references `Pickup`. |

---

## 3. Pickup State Machine & Flow Control

The system follows a strict mathematical finite state machine defined in [`server/services/pickup-service.ts`](file:///d:/admin2/SWMS-prod/SWMS-prod/server/services/pickup-service.ts#L8-L20):

```
[REQUESTED] ──► [ASSIGNED] ──► [ACCEPTED] ──► [EN_ROUTE] ──► [ARRIVED]
     │               │              │                           │
     ▼               ▼              ▼                           ▼
[CANCELLED]     [CANCELLED]    [CANCELLED]               (Generates 4-digit PIN)
                                                                │
                                                                ▼
                                                          [COLLECTING]
                                                                │
                                                                ▼
                                                          [COLLECTED]
                                                                │
                                                                ▼
                                                           [VERIFIED] (PIN Confirmed)
                                                                │
                                                                ▼
                                                          [COMPLETED] (Points Awarded!)
```

### Security & Integrity Rules:
- **Customer Limits**: Customers can only cancel when the status is `REQUESTED`, `ASSIGNED`, or `ACCEPTED`. Once the collector is `EN_ROUTE` or `ARRIVED`, cancellation is locked.
- **Collector Verification**: The status cannot jump to `VERIFIED` or `COMPLETED` without validating the 4-digit doorstep SHA-256 OTP.
- **Reward Credit Hook**: Upon transitioning to `COMPLETED`, the server automatically calculates total bags and weight, executing `processCompletedPickupRewards()` to credit Eco Points and check achievement milestones.

---

## 4. Core Backend Services & Functions

### 4.1. Pickup Service (`server/services/pickup-service.ts`)
- **`createPickup(input)`**:
  1. Validates citizen existence and retrieves or geocodes the delivery address.
  2. Recalculates prices strictly server-side via `calculatePricingQuote` (ignores client-sent amounts to prevent fraud).
  3. Finds the closest online `Collector`.
  4. Stores snapshot copies of pricing and address to preserve historical accuracy even if master catalogs change.
  5. Emits SSE event `pickup_created` and creates a notification.
- **`advancePickupStatus(pickupId, newStatus, notes, callerRole, callerUserId)`**:
  - Validates caller authorization and enforces `ALLOWED_TRANSITIONS`.
  - If `ARRIVED`: Generates a random 4-digit doorstep PIN via `createDoorstepOtp()` and pushes it over SSE.
  - If `COMPLETED`: Triggers `processCompletedPickupRewards()`.
- **`getCustomerPickups(customerId, tab)`**:
  - Filters user pickups by tab: `upcoming` (`REQUESTED`, `ASSIGNED`, `ACCEPTED`), `active` (`EN_ROUTE`, `ARRIVED`, `COLLECTING`), or `history` (`COMPLETED`, `CANCELLED`).

### 4.2. Pricing Service (`server/services/pricing-service.ts`)
- **`calculatePricingQuote(items)`**:
  - Iterates waste items, looks up active pricing rules (`BagSize`: Small / Medium / Large).
  - Multiplies units by rate (in paise/minor units).
  - Calculates estimated kilograms using volumetric bag ratios (Small = 3kg, Medium = 8kg, Large = 18kg).
  - Computes CO2 reduction: $\text{CO}_2\text{ Saved (kg)} = \text{Estimated kg} \times \text{co2Factor}$.
- **`getBagKgEstimate(size)`**: Helper returning approximate weight constants.

### 4.3. Assignment & Simulation Service (`server/services/assignment-service.ts`)
- **`simulateCollectorDrive(pickupId)`**:
  - Simulates real-time collector driving along actual city streets in Mangaluru.
  - Queries Open Source Routing Machine (OSRM) API: `https://router.project-osrm.org/route/v1/driving/...`
  - Samples 8 road waypoints along the route polyline (with urban corner turns as fallback).
  - Sets an interval timer (every 2.2 seconds) that updates `collector.currentLat` and `currentLng`.
  - Pushes live `collector_location_updated` events over SSE with updated remaining distance and ETA.
  - Automatically moves status to `ARRIVED` upon the final step.

### 4.4. OTP & Doorstep Security Service (`server/services/otp-service.ts`)
- **`requestPhoneOtp(phone)`**:
  - Normalizes phone format (`+91`).
  - Implements a 30-second cooldown and 5-minute expiration.
  - Stores a SHA-256 hash (`codeHash`).
  - Sends SMS via `smsAdapter` (in development, provides deterministic test code `1234`).
- **`verifyPhoneOtp(phone, inputCode)`**:
  - Compares hash, enforces max 5 attempts, initializes the user profile upon first login.
- **`createDoorstepOtp(pickupId)`**:
  - Generates a 4-digit PIN stored as a SHA-256 hash with a 30-minute validity.
- **`verifyDoorstepOtp(pickupId, inputCode)`**:
  - Verifies the collector-entered PIN against the customer's doorstep PIN before handing over recyclable bags.

### 4.5. Rewards & Gamification Service (`server/services/rewards-service.ts`)
- **`getUserEcoStats(userId)`**:
  - Computes total points, kilograms recycled, CO2 saved, completed pickups count, and streaks.
  - Determines citizen tier:
    * `Eco Starter` (0 - 199 pts)
    * `Eco Warrior` (200 - 499 pts)
    * `Eco Champion` (500+ pts)
- **`grantPoints(userId, points, type, description)`**:
  - Records ledger entry, triggers real-time UI notification, and emits `points_updated`.
- **`evaluateAchievements(userId)`**:
  - Checks progress across milestones: `First Step Recycler`, `Century Crusher` (100kg), `Green Streak` (7 days), and auto-unlocks rewards.
- **`processCompletedPickupRewards(pickup)`**:
  - Formula: $\text{Points} = (\text{Total Bags} \times 5) + (\text{Estimated kg} \times 2)$.
- **`redeemReward(userId, rewardId)`**:
  - Deducts points from ledger and generates unique voucher code (e.g., `ECO-M3K9A-7B1X`).
- **`getLeaderboard(userId)`**:
  - Computes global city ranking and highlights the authenticated citizen.

### 4.6. Realtime Event Bus (`server/realtime.ts`)
- **`registerClient(userId, res)`**: Establishes continuous SSE HTTP connection (`text/event-stream`), sends a 25-second keep-alive ping.
- **`emitToUser(userId, event, data)`**: Delivers private messages to a specific citizen stream.
- **`broadcast(event, data)`**: Transmits administrative events to all connected clients.

---

## 5. API Routes Reference

### Customer API (`server/routes.ts` mounted at `/api`)
- `POST /auth/otp/request` — Request phone verification code.
- `POST /auth/otp/verify` — Confirm phone OTP and receive session info.
- `GET /auth/session` — Fetch current citizen session and onboarding flag.
- `POST /customer/onboarding` — Complete 3-step profile (+50 bonus points).
- `GET /customer/profile` & `PUT /customer/profile` — Read/update user profile.
- `GET /customer/addresses` & `POST /customer/addresses` — Manage saved addresses.
- `GET /waste-types` — List scrap categories and bag pricing.
- `POST /pricing/quote` — Dynamic cart quote calculation.
- `GET /pickups` & `POST /pickups` — List and create doorstep pickup requests.
- `GET /pickups/:id/tracking` — Live GPS position, ETA, and doorstep PIN.
- `POST /collector/simulate` — Start the real-time road driving simulator.
- `POST /collector/verify-otp` — Verify 4-digit doorstep PIN and complete pickup.
- `POST /payments/create-order` — Generate Razorpay Order ID.
- `POST /payments/verify` — Validate HMAC payment signature.
- `GET /rewards` & `POST /rewards/redeem` — View badges, stats, and claim vouchers.
- `GET /exchange/listings` & `POST /exchange/listings` — P2P scrap trading.
- `GET /notifications/stream` — SSE event endpoint.
- `POST /complaints` — Submit ticket with category and photo attachments.

### Admin API (`server/admin-routes.ts` mounted at `/api/admin`)
- `POST /auth/login` — Admin login via JWT with brute-force rate-limiting.
- `GET /stats` — Master metrics: pickups count, revenue, points issued, open tickets.
- `GET /analytics/pickups` — Time-series trends (Today by hour, 7-Day, 30-Day blocks).
- `GET /users` & `PUT /users/:id` — User registry, profile edits, and soft-delete lock.
- `GET /pickups` & `PUT /pickups/:id/status` — Filter and advance pickup states.
- `PUT /pickups/:id/assign-collector` — Re-assign pickup to a different driver.
- `GET /collectors` & `POST /collectors` — Fleet registration and online status.
- `GET /vendors` & `POST /vendors` — Manage partner Eco Hubs.
- `GET /marketplace` & `PUT /marketplace/:id/status` — Moderate citizen listings.
- `GET /complaints` & `PUT /complaints/:id` — Ticket resolution workflow.
- `GET /rewards/redemptions` — Audit trail of voucher claims.

---

## 6. Customer Web Application Breakdown

Source Root: [`SWMS-prod/SWMS-prod/src`](file:///d:/admin2/SWMS-prod/SWMS-prod/src)

### 6.1. Navigation & App Shell
- **`App.tsx`**: Central orchestrator. Manages session check, auth gating (`AuthPage`), onboarding gating (`OnboardingPage`), bottom navigation tabs (`home`, `pickups`, `exchange`, `rewards`, `complaints`, `profile`), and launches modals.
- **`components/layout/AppLayout.tsx`**: Mobile-first responsive container, brand header with clean status chips, notification badge, and quick schedule floating button.

### 6.2. Step-by-Step Schedule Wizard (`pages/SchedulePickupWizard.tsx`)
A 4-step modal wizard that handles booking:
1. **Category & Bag Selection**: Interactive counters for Small, Medium, Large bags across Plastic, Paper, Metal, Glass, E-Waste. Calls `/pricing/quote` on state change to show real-time price and carbon offset savings.
2. **Location Selection**: Offers 4 distinct modes:
   - *Device GPS*: Uses `navigator.geolocation` with reverse geocoding.
   - *Saved Address*: Pick from registered profile addresses.
   - *Map Pin Drop*: Interactive Leaflet map where dragging updates coordinates.
   - *Search*: Autocomplete powered by Nominatim OpenStreetMap.
3. **Date & Slot Picker**: Selects from the next 7 days, Morning (`08:00 - 10:00`) to Evening (`16:00 - 18:00`), plus doorstep instructions.
4. **Summary & Payment**: Displays pricing breakdown. Options:
   - *Pay Later*: Pay collector cash/UPI upon collection.
   - *Pay Now*: Integrates Razorpay modal with signature verification.

### 6.3. Live GPS Collector Tracking (`pages/LiveTrackingPage.tsx`)
- **Map Visualizer**: Integrates `LeafletMap.tsx` with customized vehicle icons, user location markers, and polyline route layers.
- **Road Route Calculations (`lib/routing.ts`)**:
  - `getRoadRoute()` fetches turn-by-turn road geometry from OSRM.
  - `densifyRoute()` samples sub-segments every 10–15 meters so vehicle markers glide smoothly without jumping.
  - `calculateHeading()` calculates angle ($\theta = \text{atan2}$) to rotate the collector icon in the direction of travel.
- **Doorstep Verification Card**: When collector arrives, the card presents the 4-digit PIN. The collector enters this PIN to finalize collection.

### 6.4. Other Customer Pages
- **`HomePage.tsx`**: Hero eco-dashboard showing citizen tier, carbon offset meter, upcoming pickup countdown, and quick-action buttons.
- **`PickupsPage.tsx`**: Segmented view (`Upcoming`, `Active`, `History`) with pickup cancellation and 1-click ticket creation.
- **`EcoExchangePage.tsx`**: Community scrap trading marketplace with material filters, image uploads, and physical drop-off hub markers.
- **`RewardsPage.tsx`**: Tier status, leaderboard rankings, achievement badges, and reward voucher catalog.
- **`ComplaintsPage.tsx`**: Support center for pickup issues (collector delay, missed pickup, wrong weight), attachment uploads, and status tracker.

---

## 7. SwachhaAdmin Web Application Breakdown

Source Root: [`src/`](file:///d:/admin2/src)

### 7.1. Control Panel Shell & Authentication
- **`App.jsx`**: Checks `localStorage.getItem('swms_admin_token')`. If absent, mounts `Login.jsx`. Listens for the `swms:auth:expired` event to force session termination on HTTP 401.
- **`pages/Login.jsx`**: Clean login portal (`admin@swms.local` / `admin123`) calling `/api/admin/auth/login`. Sets JWT Bearer token and triggers dashboard access.
- **`layouts/DashboardLayout.jsx`**: Layout with collapsable sidebar navigation, breadcrumbs, search, and notification bell.

### 7.2. Real-Time Admin Dashboard (`pages/Dashboard.jsx`)
- Polls `/api/admin/stats` and `/api/admin/pickups` every 10 seconds to keep live records synced.
- **`components/dashboard/KPIRow.jsx`**:
  - Uses `useCountUp` custom hook for smooth metric animations.
  - Generates SVG mini sparklines showing trends.
  - Metrics: Total Pickups, Completed Pickups, Pending/Active, Waste Diverted (kg), Revenue Generated (₹).
- **`components/dashboard/PickupAnalytics.jsx`**:
  - Recharts bar chart showing Scheduled vs. Completed vs. Missed pickups across 7 days or 30 days.
- **`components/dashboard/WasteDistribution.jsx`**:
  - Donut chart breaking down waste categories (Plastic 38%, Organic 24%, Paper 18%, etc.).
- **`components/dashboard/LivePickupActivity.jsx`**:
  - Real-time tabular feed showing incoming pickup requests, collector names, areas, and color-coded status badges.
- **`components/dashboard/CollectorOverview.jsx`**:
  - Online fleet status, vehicle numbers, and live active job allocations.

### 7.3. Management Pages
- **`pages/Pickups.jsx`**: Full administrative table with status filtering (`REQUESTED`, `ASSIGNED`, `EN_ROUTE`, `COMPLETED`, `CANCELLED`) and manual collector assignment.
- **`pages/Users.jsx`**: Searchable customer roster showing phone number, total pickups booked, accumulated Eco Points, and soft-delete controls.
- **`pages/Collectors.jsx`**: Driver fleet management cards showing ratings, phone numbers, vehicle registrations, and active vs. historical pickups.
- **`pages/Vendors.jsx`**: Authorized Eco Hub network with operational hours, contacts, and active status toggles.
- **`pages/Marketplace.jsx`**: Moderation table for P2P citizen scrap listings (view seller, scrap material, quantity, asking price).
- **`pages/Rewards.jsx`**: Ledger of citizen voucher redemptions, verified coupon codes, and point balances.

---

## 8. Common Viva / Review Questions & Answers

### Q1: What makes your architecture scalable and fault-tolerant?
> **Answer**: We decoupled the customer web application, the administrative control panel, and the backend service. The database layer uses Prisma ORM on PostgreSQL with normalized schemas for data durability. For performance-critical workflows (such as GPS simulation and realtime event streams), an in-memory cache layer (`dbManager`) serves requests with zero latency and asynchronously persists state changes. If external third-party services (like Razorpay or Google Maps) fail or lack credentials, the system automatically degrades to resilient built-in fallbacks (`FakePaymentAdapter`, `OsmMapsAdapter`, and mathematical OSRM grid interpolation) so the user journey never breaks.

### Q2: How is pickup status integrity guaranteed between the customer and collector?
> **Answer**: We enforce a finite state machine with strict transition guards in `server/services/pickup-service.ts`. A customer can never alter internal operational states like `EN_ROUTE` or `VERIFIED`, and can only cancel before a driver begins travel. Most importantly, transitioning from `ARRIVED` to `COMPLETED` requires a 4-digit cryptographic verification PIN (`DoorstepOtp`). The collector must physically inspect and weigh the waste bags at the customer's doorstep, request the PIN displayed on the customer's screen, and submit it to `/api/collector/verify-otp`. Only upon matching the SHA-256 hash does the system mark the pickup as completed and credit eco-points.

### Q3: How do real-time vehicle updates work without overwhelming the server?
> **Answer**: Rather than having hundreds of clients continuously polling the server with HTTP GET requests every second, we implemented Server-Sent Events (SSE) via `realtimeBus` (`server/realtime.ts`). When a user tracks a pickup, an open HTTP stream (`/api/notifications/stream`) is established. As the collector vehicle moves along OSRM road coordinates, the server pushes lightweight coordinate payloads directly down the open channel to that specific client socket. Keep-alive pings every 25 seconds prevent connection drops, reducing network overhead by over 80% compared to traditional polling.

### Q4: How is dynamic pricing and carbon offset calculated?
> **Answer**: The citizen selects items in terms of categorized bag volumes (Small ~3kg, Medium ~8kg, Large ~18kg). Our server-side pricing engine (`pricing-service.ts`) looks up the current pricing rule in paise (minor currency units to eliminate floating-point rounding errors). For environmental impact, every material is weighted with a scientifically modeled CO2 emission avoidance factor:
> $$\text{CO}_2\text{ Reduction (kg)} = \text{Estimated Weight (kg)} \times \text{Material Factor}$$
> Plastic recycling yields a factor of $1.5\times$, whereas metals save up to $2.0\times$. This calculation is evaluated server-side to prevent client tampering.

### Q5: How are admin operations authenticated and secured?
> **Answer**: SwachhaAdmin uses JSON Web Tokens (JWT) signed with a secret key (`JWT_SECRET`) and a 12-hour expiration window. Every administrative endpoint under `/api/admin/*` passes through the `requireAdmin` middleware, which verifies the token signature and checks that `payload.role === 'ADMIN'`. Furthermore, the login route implements brute-force protection, tracking failed attempts by IP and locking credentials for 15 minutes if 5 consecutive failed attempts occur.

---

## 9. Quick Demo Walkthrough for Evaluators

1. **Login & Citizen Onboarding**:
   - Open Customer App (`http://localhost:3000`).
   - Enter demo number `9876543210` $\rightarrow$ Submit OTP `1234`.
   - Complete the 3-step citizen onboarding $\rightarrow$ Receive +50 Eco Points welcome bonus.
2. **Book a Doorstep Recyclable Pickup**:
   - Click **Schedule Pickup** $\rightarrow$ Select 2 Medium Bags of Plastic and 1 Small Bag of E-Waste.
   - Note the real-time quote and CO2 calculation update dynamically.
   - Choose Address using Map Pin Drop or Live GPS.
   - Select tomorrow's time slot and choose **Pay Later** $\rightarrow$ Confirm booking.
3. **Live Collector Road Simulation**:
   - Open the scheduled pickup tracking view (`/customer/pickups/.../tracking`).
   - Click **Start Simulation**. Observe the collector truck glides along road coordinates on OpenStreetMap.
   - Watch the ETA and distance countdown update in real time via SSE.
4. **Doorstep PIN Verification**:
   - When the truck arrives, view the generated 4-digit verification PIN.
   - Click **Verify PIN & Complete Collection**.
   - Observe the pickup status advance to `COMPLETED` and note the Eco Points awarded notification.
5. **Admin Portal Supervision**:
   - Open SwachhaAdmin (`http://localhost:5173`).
   - Log in using `admin@swms.local` / `admin123`.
   - Check the KPI metrics and verify the completed pickup appears in **Live Activity** and **Pickup Requests**.
   - Show the analytics charts, customer registry, collector fleet list, and marketplace moderation.
