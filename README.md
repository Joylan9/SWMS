# SWMS: Smart Waste Management System

**SWMS helps people in Mangaluru get their recyclable waste picked up from their door.**
You book a pickup on your phone, watch the collector arrive on a map, pay online, and earn reward points.
City staff use a separate dashboard to run everything, and collectors use their own small app in the field.

This file explains the project in plain words. Technical details are further down.

---

## What is in this project?

There are three apps and one server. They all share the same data.

| Who uses it | App | What they can do |
|---|---|---|
| **Citizens** | Customer app | Book a pickup, track the collector live, pay, earn and spend reward points, sell or buy recyclables, report a problem |
| **City staff** | Admin dashboard | See all pickups, manage collectors and users, handle complaints, see numbers and charts |
| **Collectors** | Collector app | See pickups assigned to them, get directions, confirm the pickup with a 4-digit code the citizen shows |
| (behind the scenes) | Server | Stores the data and keeps all three apps up to date |

## How do I install the app on my phone or computer?

The apps are **PWAs** (web apps you can install). You do not need an app store.

- **Android phone:** open the customer app in Chrome and tap **Install**. Or download the shareable **APK file** (see below).
- **iPhone / iPad:** open the app in Safari, tap the Share button, then **Add to Home Screen**.
- **Windows / Mac / Linux:** open the app in Chrome or Edge and click the install icon in the address bar.

Every app also has an **Install** page that shows these steps for your device.

### The Android APK (shareable file)

The APK is a small Android app that opens the live customer app full-screen.

- Anyone can install it from the download link: `https://github.com/SmartWaste26/SWMS/releases/download/android-latest/swms.apk` (it works after the maintainer has built it once; see [docs/reference/android-apk.md](docs/reference/android-apk.md)).
- Share that link with others. They download the file and open it. Android may ask permission to install from outside the Play Store. This is normal.
- **Updates are automatic.** The APK shows the live website. When the team updates the website, everyone's installed app updates by itself, with no new APK and no reinstall. A new APK is only needed to change the app's name, icon or colours.

## Your privacy (India's DPDP Act)

SWMS is built to follow the Digital Personal Data Protection Act, 2023:

- Before using the app, you read a short plain-language notice and say yes to what you agree to. You must confirm you are 18 or older.
- You can change your choices, **download all your data**, or **delete your account** at any time from the Profile page.
- When you delete your account, your name and contact details are removed. Pickup and payment records stay, without your identity, because the law requires records of payments.
- Short-lived data, like login codes and doorstep codes, is deleted automatically.
- The app shows how to reach the Grievance Officer.

The notice text should be checked by a lawyer, and the Grievance Officer details must be filled in by the organisation (see "Settings you must fill in" below).

---

## For developers

### Tech stack

| Part | Built with |
|---|---|
| Customer app | React 19, TypeScript, Vite, Tailwind CSS 4 |
| Admin dashboard | React 19, Vite, Framer Motion, Recharts |
| Collector app | React 19, Vite |
| Installable web app (PWA) | `vite-plugin-pwa` with an auto-updating service worker |
| Server | Node.js, Express, TypeScript |
| Database | PostgreSQL with Prisma |
| Live updates | Server-sent events |
| Maps and routes | Leaflet, OpenStreetMap, OSRM (free, no keys) |
| Tests | Vitest and Supertest |
| Hosting | Cloudflare (Containers for the server, Pages for the apps) |
| Deploys | GitHub Actions |
| Android app | Trusted Web Activity built with Bubblewrap |
| Optional services | Razorpay (payments), MSG91 (SMS), Brevo (email) |

### Folder layout

```
SWMS/
├── backend/            The server: API, database schema, tests, Dockerfile
├── frontend/
│   ├── customer-portal/   Citizen app   (port 5175)
│   ├── admin-dashboard/   Staff app     (port 5173)
│   └── collector-app/     Field app     (port 5174)
├── infra/              Local database (Docker) and Cloudflare setup
├── android/            Template for the Android app
├── .github/workflows/  Automatic test, deploy and APK build
├── docs/               Design notes and setup guides
└── CLAUDE.md           Notes for AI coding assistants
```

Each of `backend/` and the three apps is its own npm project with its own `node_modules`.

### Run it on your computer

You need Node.js 20 or newer, and Docker (for the database).

```bash
npm run install:all                      # install everything
cp backend/.env.example backend/.env     # on Windows: copy backend\.env.example backend\.env
cp infra/.env.example infra/.env
npm run db:up                            # start the database
npm run db:migrate                       # create the tables
npm run dev:backend                      # start the server (port 3000)
npm run dev:customer                     # in other terminals: any of the apps
npm run dev:admin
npm run dev:collector
```

If port 5432 is busy, set `POSTGRES_PORT` in `infra/.env` and use the same port in `DATABASE_URL` in `backend/.env`.

### Logins for local testing

| App | Address | Login |
|---|---|---|
| Customer app | http://localhost:5175 | Any 10-digit number. The code (`1234` in development) is shown on screen |
| Admin dashboard | http://localhost:5173 | `admin@swms.local` / `admin123` |
| Collector app | http://localhost:5174 | A collector's registered phone, for example `9845012345`, and the code shown on screen |

These are for development only. In production the codes are never shown, and the server refuses to start without proper secrets.

### Useful commands

| Command | What it does |
|---|---|
| `npm run install:all` | Install all four projects |
| `npm run db:up` / `db:down` | Start / stop the database |
| `npm run db:migrate` | Apply database changes |
| `npm run build` | Build the three apps |
| `npm run lint` | Type-check the server and customer app |
| `npm test` | Run all tests |

The tests use the local database. If your demo data looks odd afterwards, reset it with `POST /api/dev/reset-seed` while the server runs.

### Putting it online (and keeping it updated)

The project is set up so that **a change merged to the `main` branch goes live by itself**:

1. A collaborator opens a pull request. GitHub runs the tests.
2. When it is merged to `main`, GitHub tests again, then updates the server and all three apps on Cloudflare.
3. Everyone using the website sees the new version the next time they open it. Installed apps and the APK update on their own.

A repo admin does the one-time setup (Cloudflare token, database, secrets, domain). Follow
[docs/reference/deployment.md](docs/reference/deployment.md), then
[docs/reference/android-apk.md](docs/reference/android-apk.md) for the Android app.

### Settings you must fill in

Before real use, set these (as GitHub secrets for the live site, or in `backend/.env` locally):

- `SESSION_SECRET`, `ADMIN_TOKEN_SECRET`: long random strings.
- `ADMIN_EMAIL`, `ADMIN_PASSWORD_HASH`: the admin login.
- `GRIEVANCE_OFFICER_NAME`, `GRIEVANCE_EMAIL`, `GRIEVANCE_ADDRESS`: required by the DPDP Act and shown to users.
- `DATABASE_URL`: the hosted PostgreSQL address.
- Optional: `BREVO_API_KEY`, `MAIL_FROM_EMAIL` (email), Razorpay keys (payments).

### More documentation

- [docs/reference/deployment.md](docs/reference/deployment.md): hosting on Cloudflare
- [docs/reference/android-apk.md](docs/reference/android-apk.md): building the Android app
- [docs/architecture/project-review-guide.md](docs/architecture/project-review-guide.md): how the system works inside
- [frontend/collector-app/README.md](frontend/collector-app/README.md): collector app details
