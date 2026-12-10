# SWMS: Smart Waste Management System

> **Doorstep recyclable-waste pickup for Mangaluru.** Book a pickup on your phone, watch the collector arrive on a map, pay online, and earn reward points.

This README explains the whole project in simple English, so that anyone can read it from top to bottom and present the project. Jump to a section:

1. [The problem and our idea](#1-the-problem-and-our-idea)
2. [Meet the three apps (with screenshots)](#2-meet-the-three-apps)
3. [How a pickup works, step by step](#3-how-a-pickup-works-step-by-step)
4. [How the system is built](#4-how-the-system-is-built)
5. [Tech stack](#5-tech-stack)
6. [Main features](#6-main-features)
7. [Data we store](#7-data-we-store)
8. [Privacy and the DPDP Act](#8-privacy-and-the-dpdp-act)
9. [Security](#9-security)
10. [Install it on your phone or computer](#10-install-it-on-your-phone-or-computer)
11. [Run it on your own computer](#11-run-it-on-your-own-computer)
12. [Hosting and automatic updates](#12-hosting-and-automatic-updates)
13. [Free services we use](#13-free-services-we-use)
14. [Testing](#14-testing)
15. [Folder layout](#15-folder-layout)
16. [Presentation guide and likely questions](#16-presentation-guide-and-likely-questions)
17. [Honest status and future work](#17-honest-status-and-future-work)

---

## 1. The problem and our idea

**The problem.** Dry recyclable waste (plastic, paper, metal, glass, old electronics) often ends up mixed with wet waste and thrown away. Households do not know who will collect it, when, or what it is worth. Cities cannot see what is collected.

**Our idea.** One system that connects three groups:

| Group | What they get |
|---|---|
| **Citizens** | Book a doorstep pickup in a few taps, see the collector on a map, pay online, earn points for recycling |
| **Collectors** (field staff) | A simple list of their pickups, directions to each house, and a safe way to confirm the pickup |
| **City staff** (admins) | One dashboard that shows all pickups, collectors, money and complaints in real time |

## 2. Meet the three apps

All three apps talk to the same server and the same database.

### Customer app (for citizens)

| Sign in | Home | Pick waste types |
|:---:|:---:|:---:|
| ![Customer sign in](docs/images/customer-login.png) | ![Customer home](docs/images/customer-home.png) | ![Booking a pickup](docs/images/customer-schedule.png) |
| Sign in with an email address and a one-time code. | Points, impact numbers and the pickup in progress. | Choose what you are giving away. |

| Live tracking | Rewards | Eco Exchange |
|:---:|:---:|:---:|
| ![Live tracking](docs/images/customer-tracking.png) | ![Rewards](docs/images/customer-rewards.png) | ![Eco Exchange](docs/images/customer-exchange.png) |
| See the collector on a road map with distance and time. | Spend points on vouchers and eco gifts. | Buy and sell recyclables with neighbours. |

| Permission screen | Profile and privacy |
|:---:|:---:|
| ![Consent screen](docs/images/customer-consent.png) | ![Profile and privacy](docs/images/customer-profile.png) |
| New users read a short notice and choose what to agree to. | Change choices, download data or delete the account. |

### Collector app (for field staff)

| Sign in | Active pickup | Install page |
|:---:|:---:|:---:|
| ![Collector sign in](docs/images/collector-login.png) | ![Collector active pickups](docs/images/collector-active.png) | ![Collector install page](docs/images/collector-install.png) |
| Only phone numbers registered by the city office can sign in. | Each collector sees only their own pickups. | Shows how to install the app on any device. |

### Admin dashboard (for city staff)

![Admin dashboard](docs/images/admin-dashboard.png)

| Pickup requests | Collectors |
|:---:|:---:|
| ![Admin pickups](docs/images/admin-pickups.png) | ![Admin collectors](docs/images/admin-collectors.png) |

## 3. How a pickup works, step by step

1. The citizen picks waste types, a date and a time slot, and confirms the address.
2. The system assigns a nearby collector.
3. The collector accepts and drives to the house. The citizen sees the vehicle moving on the map.
4. When the collector arrives, the citizen shows a **4-digit code**. The collector types it in. This proves the right person is at the right door.
5. The collector weighs and collects the waste. The amount to pay is worked out from the price list.
6. The citizen pays online (or the payment is marked done).
7. The pickup is **completed**, and the citizen earns **eco points**.

```mermaid
stateDiagram-v2
    [*] --> REQUESTED: Citizen books
    REQUESTED --> ASSIGNED: System picks a collector
    ASSIGNED --> ACCEPTED: Collector accepts
    ACCEPTED --> EN_ROUTE: Collector starts driving
    EN_ROUTE --> ARRIVED: Collector reaches the house
    ARRIVED --> COLLECTING: 4-digit code checked
    COLLECTING --> COLLECTED: Waste handed over
    COLLECTED --> VERIFIED: Amount confirmed
    VERIFIED --> COMPLETED: Paid, points added
    REQUESTED --> CANCELLED: Citizen cancels
    ASSIGNED --> MISSED: Nobody home
    COMPLETED --> [*]
```

## 4. How the system is built

Think of it like a restaurant: the **apps** are the dining area and kitchen counter, the **server** is the kitchen, and the **database** is the store room.

```mermaid
flowchart LR
    C["Customer app<br/>(citizens)"] --> S
    A["Admin dashboard<br/>(city staff)"] --> S
    K["Collector app<br/>(field staff)"] --> S
    S["Server (API)<br/>Node.js + Express"] --> D[("PostgreSQL<br/>database")]
    S -. "live updates<br/>(server-sent events)" .-> C
    S -. live updates .-> K
    S -. live updates .-> A
    S --> M["Free map services<br/>OpenStreetMap + OSRM"]
    S --> E["Optional: payments (Razorpay),<br/>login-code and notice emails (Brevo)"]
```

Key ideas:

- **One server, three apps.** Every app uses the same set of rules, so numbers always match.
- **Live updates.** The server pushes changes (a collector moved, a pickup was accepted) to the screens instantly. Nobody has to refresh.
- **Fast and safe storage.** The server keeps working data in memory for speed and saves it to PostgreSQL, so nothing is lost on restart.
- **Installable.** All three apps are PWAs, so they can be installed like normal apps and keep working with a weak connection.

## 5. Tech stack

| Layer | Technology | Why we chose it |
|---|---|---|
| Customer app | React 19, TypeScript, Vite, Tailwind CSS 4 | Fast to build, easy to keep consistent |
| Admin dashboard | React 19, Vite, Framer Motion, Recharts | Rich charts and smooth screens |
| Collector app | React 19, Vite | Light and quick on phones |
| Installable app (PWA) | `vite-plugin-pwa` (service worker) | Install without an app store, auto-updates |
| Server | Node.js, Express, TypeScript | One language across the whole project |
| Database | PostgreSQL with Prisma | Reliable data and safe schema changes |
| Live updates | Server-sent events (SSE) | Simple, built into browsers |
| Login | One-time codes and signed tokens (JWT) | No passwords for citizens |
| Maps and routes | Leaflet, OpenStreetMap, OSRM | Free, no key needed |
| Payments (optional) | Razorpay | Common in India, test mode available |
| Email (free) | Brevo | Sends the sign-in code and privacy confirmations |
| Email (optional) | Brevo | Free plan, sends confirmations |
| Tests | Vitest, Supertest | Fast automatic checks |
| Hosting | Cloudflare Containers (server) and Pages (apps) | Global, low cost |
| Automatic deploys | GitHub Actions | Tests and publishes on every push |
| Android app | Trusted Web Activity built with Bubblewrap | A real APK from the same website |
| Design | "Emerald and Champagne" colours, IBM Plex Sans font | Calm, professional look |

## 6. Main features

**For citizens**
- Sign in with email address and a one-time code (no passwords)
- Book pickups by waste type, date and time slot, with price shown before booking
- Live map tracking with road distance and arrival time
- 4-digit doorstep code for safe handover
- Online payment and history
- Eco points, tiers and a rewards store
- Eco Exchange to buy and sell recyclables
- Complaints with status
- Privacy centre: change consent, download data, delete account

**For collectors**
- Phone-number login for registered staff only
- New, active and history lists, only their own pickups
- Accept, start, arrive, verify the code, complete
- Map and directions

**For city staff**
- Dashboard with real numbers: pickups, customers, revenue, complaints
- Charts of pickups over time and waste by material
- Live pickup activity and recent events
- Manage collectors, users, vendors, marketplace and rewards

**For everyone**
- Works on phones, tablets and computers
- Installable, with an Install page for every device
- Keyboard friendly, with skip links, screen-reader labels and reduced-motion support

## 7. Data we store

```mermaid
erDiagram
    USER ||--o| CUSTOMER_PROFILE : has
    USER ||--o{ ADDRESS : saves
    USER ||--o{ PICKUP : books
    COLLECTOR ||--o{ PICKUP : serves
    PICKUP ||--|{ PICKUP_ITEM : contains
    PICKUP ||--o{ PICKUP_STATUS_HISTORY : records
    PICKUP ||--o| DOORSTEP_OTP : "checked with"
    PICKUP ||--o| PAYMENT : "paid by"
    WASTE_TYPE ||--o{ PICKUP_ITEM : "is a"
    USER ||--o{ REWARD_LEDGER : earns
    USER ||--o{ COMPLAINT : raises
    USER ||--o{ CONSENT_RECORD : agrees
    USER ||--o{ EXCHANGE_LISTING : posts
```

The full list has 25 tables, including price rules, reward catalogue, notifications, achievements and exchange hubs. See `backend/prisma/schema.prisma`.

## 8. Privacy and the DPDP Act

SWMS follows India's **Digital Personal Data Protection Act, 2023**:

| Rule in the law | What SWMS does |
|---|---|
| Clear notice and consent | A short plain-language notice and separate tick boxes before first use |
| Adults only (no children's data) | Users confirm they are 18 or older |
| Only collect what is needed | Email is optional; optional choices (reminders, updates) are off by default |
| Right to withdraw consent | Change any choice from the Profile page at any time |
| Right to access | "Download my data" gives a file with everything stored |
| Right to erasure | "Delete my account" removes name and contact details. Payment and pickup records stay without identity, as the law requires records |
| Keep data only as long as needed | Login codes, doorstep codes and old notifications are deleted automatically every hour |
| Grievance officer | Name and contact are shown to users |
| Proof of consent | An append-only log records what was agreed, when and to which notice version |

The notice and the officer's details need to be reviewed by a lawyer and filled in by the organisation before real use.

## 9. Security

- **Signed sessions.** Citizens and collectors get signed tokens. Admins have their own login.
- **Each person sees only their own data.** A collector cannot see another collector's pickups. A citizen cannot see another citizen's.
- **Doorstep codes stay private.** The 4-digit code is never sent to other customers, and in production it is not sent to collectors either.
- **Safe by default.** The server refuses to start in production without proper secrets.
- **Secrets stay out of the code.** Keys and passwords are kept in GitHub secrets and environment files that are never committed.

## 10. Install it on your phone or computer

The apps are **PWAs**. No app store is needed.

| Device | Steps |
|---|---|
| **Android phone** | Open the customer app in Chrome, tap **Install**. Or use the APK (below) |
| **iPhone / iPad** | Open in Safari, tap Share, then **Add to Home Screen** |
| **Windows / Mac / Linux** | Open in Chrome or Edge, click the install icon in the address bar |

Every app also has an **Install** page that shows the right steps for your device.

### The Android APK (a file you can share)

- The APK is a small Android app that opens the live customer app full-screen.
- Share this link and anyone can download it: `https://github.com/SmartWaste26/SWMS/releases/download/android-latest/swms.apk` (it works once a maintainer has built it; see "Setting up the Android app" in section 12).
- Android may ask you to allow installs from outside the Play Store. This is normal.
- **It updates itself.** The APK shows the live website, so when the team updates the website everyone's app is updated too, with no new file to install.

## 11. Run it on your own computer

You need **Node.js 20 or newer** and **Docker** (for the database).

```bash
npm run install:all                      # install everything
cp backend/.env.example backend/.env     # Windows: copy backend\.env.example backend\.env
cp infra/.env.example infra/.env
npm run db:up                            # start the database
npm run db:migrate                       # create the tables
npm run dev:backend                      # start the server  (port 3000)
npm run dev:customer                     # customer app      (port 5175)
npm run dev:admin                        # admin dashboard   (port 5173)
npm run dev:collector                    # collector app     (port 5174)
```

If port 5432 is busy, set `POSTGRES_PORT` in `infra/.env` and use the same port in `DATABASE_URL` in `backend/.env`.

**Logins for local testing only**

| App | Address | Login |
|---|---|---|
| Customer app | http://localhost:5175 | `demo@swms.local` (a filled-in account with six weeks of history), or any email. In development the code is `1234` for the demo account and is shown on screen |
| Admin dashboard | http://localhost:5173 | `admin@swms.local` / `admin123` |
| Collector app | http://localhost:5174 | A registered collector phone, for example `9845012345`. The code is shown on screen |

In production these shortcuts do not exist.

**Useful commands**

| Command | What it does |
|---|---|
| `npm run build` | Build the three apps |
| `npm run lint` | Check types in the server and customer app |
| `npm test` | Run all tests |
| `npm run db:down` | Stop the database |

## 12. Hosting and automatic updates

The project is set up so that **when anyone with access pushes a change to the `main` or `Final` branch, from any computer, the live site updates by itself.**

```mermaid
flowchart LR
    P["Collaborator pushes<br/>to GitHub"] --> T["GitHub Actions<br/>runs all tests"]
    T -->|pass| A["Server updated<br/>(Cloudflare Containers)"]
    T -->|pass| W["3 apps updated<br/>(Cloudflare Pages)"]
    A --> L["Live site"]
    W --> L
    T -->|fail| X["Nothing changes.<br/>The team is told."]
    L --> U["Users and the Android app<br/>show the new version"]
```

| Part | Where it runs |
|---|---|
| Customer, admin and collector apps | One Cloudflare Pages site (`swms-2mi.pages.dev`) |
| Server (API) | Cloudflare Containers |
| Database | Hosted PostgreSQL (Neon or Supabase free plans) |
| Address | Free `pages.dev` address; one host, apps split by path |

### How the hosting fits together

| Part | Where it runs | Config |
|---|---|---|
| Server (API) | Cloudflare Containers: one container behind a small Worker | `infra/cloudflare/api/`, `backend/Dockerfile` |
| Customer, admin and collector sites | Cloudflare Pages (three projects) | `frontend/*/wrangler.jsonc` |
| Database | Hosted PostgreSQL (Neon or Supabase) | `DATABASE_URL` secret |
| Automatic deploys | GitHub Actions | `.github/workflows/deploy.yml` |

Each site has a small function (`frontend/*/functions/api/[[path]].js`) that passes `/api/*` to the server, so the browser only talks to one address and no CORS setup is needed. Only one server container runs on purpose: the server keeps working data in memory and saves it to Postgres, so all requests must reach the same instance.

### One-time setup (a repo admin does this once)

1. **Database.** Create a free Postgres database on Neon or Supabase and copy the connection string (on Neon it must end with `?sslmode=require`).
2. **Cloudflare token.** In the Cloudflare dashboard create an API token with *Workers Scripts: Edit*, *Cloudflare Pages: Edit*, *Containers: Edit* and *Account Settings: Read*. Note your Account ID.
3. **GitHub secrets** (repository, Settings, Secrets and variables, Actions, *Secrets*):

   | Secret | What it is |
   |---|---|
   | `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID` | From step 2 |
   | `DATABASE_URL` | From step 1 |
   | `SESSION_SECRET`, `ADMIN_TOKEN_SECRET` | Two different long random strings (`openssl rand -hex 32`) |
   | `ADMIN_EMAIL`, `ADMIN_PASSWORD_HASH` | Admin login. Make the hash inside `backend/` with `node -e "require('bcryptjs').hash('YOUR_PASSWORD',10).then(console.log)"` |
   | `GRIEVANCE_OFFICER_NAME`, `GRIEVANCE_EMAIL`, `GRIEVANCE_ADDRESS` | Shown to users under the DPDP Act |
   | `BREVO_API_KEY`, `MAIL_FROM_EMAIL` | Sends the sign-in codes by email (free Brevo plan). Needed for real users |
   | `GMAIL_USER`, `GMAIL_APP_PASSWORD` | Alternative to Brevo: Gmail SMTP with a Google app password. Render free may block SMTP ports, so Brevo is the safe choice |
   | `DEMO_MODE` | `true` shows each sign-in code on screen, so the site can be used and presented without any email service. Set it to `false` once Brevo is working, otherwise anyone could sign in as anyone |
   | `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET` | Optional. Online payments |

   Secrets left empty are simply not passed on.
3b. **Optional, Render redeploys.** Render has no GitHub auto-deploy. In Render, open the service, Settings, Deploy Hook, copy the URL and save it as the GitHub secret `RENDER_DEPLOY_HOOK`. Every push to main then redeploys the API after the tests pass.
4. **GitHub variables** (same page, *Variables*): `WEB_HOST` turns the website deploy on, and `API_HOST=cloudflare` turns on the Cloudflare API job (leave it unset when the API runs on Render). `API_ORIGIN`, the server's address (for example `https://api.yourdomain.in`, or the `swms-api.<account>.workers.dev` address shown after the first run).
5. **First deploy.** Push to `main` or `Final`, or run the workflow by hand from the Actions tab. The first run creates the single Pages project and builds all three apps into it.
6. **One address for everything.** The site is `https://swms-2mi.pages.dev`, with the customer app at `/`, the admin dashboard at `/admin/`, the collector app at `/collector/` and the API at `/api`. There are no subdomains. Set `API_ORIGIN` to the server's address and `WEB_HOST` to `swms-2mi.pages.dev`. A custom domain can be attached later in Cloudflare (Pages, Custom domains); a free name from [DigitalPlat FreeDomain](https://github.com/DigitalPlatDev/FreeDomain) needs a GitHub account that has not already claimed one.
7. **Until the server is online**, the three apps already load on the address above; only logging in needs the server, and until then `/api` answers "The SWMS server is not online yet".

After this, anyone who pushes to `main` or `Final` triggers: tests, then the server deploy, then the three sites. Pull requests run the tests only. Deploys run one at a time, so two people pushing together never clash.

Good to know:
- Cloudflare Containers needs a paid Workers plan. Check current pricing first.
- Database changes (migrations) are applied each time the server container starts.
- To run the server image locally: `docker build -t swms-api backend`, then `docker run -p 3000:3000 --env-file backend/.env swms-api`.
- The hosting files were checked for types and syntax and the Docker image was run locally, but nothing has been deployed yet, so expect small fixes on the first real run.

### Setting up the Android app

The Android app is a small shell (a Trusted Web Activity) that opens the live customer site full-screen. A manual GitHub Actions workflow, "Build Android app (APK)", builds it from `android/twa-manifest.template.json` and publishes `swms.apk` at the permanent link `https://github.com/<owner>/<repo>/releases/download/android-latest/swms.apk`. The site's Install page uses that link for its "Download APK" button. The repository must be public for strangers to download from it.

Do this after the website is live:

1. **Make a signing key.** Keep this file safe: if it is lost, phones can never update the app. With JDK 17 installed, run:

   ```powershell
   keytool -genkeypair -v -keystore swms.keystore -alias swms -keyalg RSA -keysize 2048 -validity 10000
   ```

   Use the same password for the keystore and the key. Never commit this file.
2. **Turn it into text for GitHub:**

   ```powershell
   [Convert]::ToBase64String([IO.File]::ReadAllBytes("swms.keystore")) | Set-Clipboard
   ```
3. **Add GitHub secrets** `ANDROID_KEYSTORE_BASE64` (that text) and `ANDROID_KEYSTORE_PASSWORD`.
4. **Add GitHub variable** `WEB_HOST`: the customer site's address without `https://` (for example `swms-2mi.pages.dev`). Optional: `ANDROID_PACKAGE_ID` (default `app.swms.customer`; it cannot change after publishing).
5. **Build:** Actions tab, "Build Android app (APK)", Run workflow. The log prints a line `SHA256: ...`.
6. **Link the app to the site.** Copy that SHA256 value into the GitHub variable `ANDROID_CERT_SHA256`, then re-run "Test and deploy". This publishes `/.well-known/assetlinks.json`, which makes Android hide the browser bar. Without it the app still works but shows a URL bar.
7. Install the APK on a phone and check that the bar is gone.

Phones ask permission to install apps from outside the Play Store. This is normal. The Android build has not been run yet because it needs the live site and your signing key.

### Settings to fill in before real use

Set these as GitHub secrets for the live site, or in `backend/.env` locally:

- `SESSION_SECRET`, `ADMIN_TOKEN_SECRET`: long random strings
- `ADMIN_EMAIL`, `ADMIN_PASSWORD_HASH`: the admin login
- `GRIEVANCE_OFFICER_NAME`, `GRIEVANCE_EMAIL`, `GRIEVANCE_ADDRESS`: required by the DPDP Act
- `DATABASE_URL`: the hosted PostgreSQL address
- Optional: `BREVO_API_KEY`, `MAIL_FROM_EMAIL` (email) and the Razorpay keys (payments)

## 13. Free services we use

| Need | Service | Cost and key |
|---|---|---|
| Map pictures | OpenStreetMap tiles with Leaflet | Free, no key |
| Address from a map point, and address search | OpenStreetMap Nominatim | Free, no key (fair-use limits) |
| Driving route, distance and time | OSRM public server | Free, no key |
| Email confirmations (optional) | Brevo | Free plan, needs a key |
| Hosting | Cloudflare | Pages is free. Containers needs a paid Workers plan |
| Database | Neon or Supabase | Free plans |
| Code, tests and deploys | GitHub and GitHub Actions | Free for public repositories |

## 14. Testing

- **47 server tests** check logins, who can see what, pickups, payments, rewards, the privacy features and the realtime privacy rule.
- **Customer app tests** check date and money formatting.
- Type checking runs on the server and customer app.
- Every push runs all of these in GitHub Actions before anything goes live.

Run them with `npm test` and `npm run lint`. The tests use the local database; reset demo data any time with `POST /api/dev/reset-seed`.

## 15. Folder layout

```
SWMS/
├── backend/              The server: API, database schema, tests, Dockerfile
│   ├── server/             Routes, services, adapters, realtime
│   ├── prisma/             Database schema and migrations
│   └── tests/              Automatic tests
├── frontend/
│   ├── customer-portal/    Citizen app   (port 5175)
│   ├── admin-dashboard/    Staff app     (port 5173)
│   └── collector-app/      Field app     (port 5174)
├── infra/                Local database and Cloudflare setup
├── android/              Template for the Android app
├── .github/workflows/    Automatic test, deploy and APK build
└── docs/                 Guides, design notes and the images used here
```

## 16. Presentation guide and likely questions

**A simple 8-slide plan**

1. **Problem:** recyclable waste is wasted; nobody connects households, collectors and the city.
2. **Idea:** one system, three apps, one live data source.
3. **Citizen demo:** book a pickup, track the collector (screenshots in section 2).
4. **Collector and admin demo:** accept a pickup, check the code; the dashboard updates live.
5. **How it works:** the diagram in section 4 and the pickup steps in section 3.
6. **Tech stack:** the table in section 5, with one line on why.
7. **Trust:** privacy (DPDP) and security, sections 8 and 9.
8. **Delivery:** installable apps, Android APK, automatic updates, section 12. Then the future work in section 17.

**Questions you may be asked**

| Question | Short answer |
|---|---|
| Why a PWA and not a native app? | One codebase works on every device, installs without a store, and updates instantly. The APK gives an Android-store-style file when needed |
| How do you know the right person is at the door? | The citizen shows a 4-digit code that the collector must type in |
| How do citizens see the collector move? | The server pushes location changes to the app using server-sent events |
| Why PostgreSQL? | Reliable, free, and works well with Prisma for safe changes |
| How is personal data protected? | Signed logins, each user sees only their own data, consent log, deletion and automatic clean-up |
| How do updates reach users? | Push to GitHub, tests run, Cloudflare publishes, users get the new version the next time they open the app |
| Which parts cost money? | Only Cloudflare Containers needs a paid plan. Maps, routes, database and code hosting have free plans |

## 17. Honest status and future work

**Done and tested:** the three apps, the server, login and permissions, consent/export/erasure, live tracking, install pages, the redesign, and automatic tests.

**Written but not yet run live** (needs the maintainer's accounts): Cloudflare hosting, the free domain, the automatic deploy and the Android APK build. These have setup guides and are ready for the first run.

**Still to do or improve**
- Fill in the Grievance Officer details and have a lawyer review the privacy notice.
- Keyboard and screen-reader testing across every screen, and a phone layout for the admin dashboard.
- Payments (Razorpay) need live keys. Collector login still uses a mobile number, so real SMS (MSG91) is needed for it; until then it relies on demo mode.
- The "day streak" tile is a placeholder number and should be removed or made real.
- Ideas for later: route planning for collectors, weight capture with a scale, Kannada and Hindi languages, a Google Play release.
