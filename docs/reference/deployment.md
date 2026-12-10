# Deploying SWMS to Cloudflare

How it fits together:

| Part | Where it runs | Config |
|---|---|---|
| API | Cloudflare Containers (one container, behind a small Worker) | `infra/cloudflare/api/`, `backend/Dockerfile` |
| Customer, admin and collector sites | Cloudflare Pages (three projects) | `frontend/*/wrangler.jsonc` |
| Database | Hosted PostgreSQL (Neon or Supabase) | `DATABASE_URL` secret |
| Deploys | GitHub Actions on every push to `main` | `.github/workflows/deploy.yml` |

Each site has a Pages Function (`frontend/*/functions/api/[[path]].js`) that passes `/api/*` to the API, so the browser only talks to one address and no CORS setup is needed.

Only one API container runs on purpose: the API keeps working data in memory and saves it to Postgres, so all requests must reach the same instance.

## One-time setup (repo admin)

1. **Database.** Create a free Postgres database on Neon or Supabase. Copy the connection string (it must end with `?sslmode=require` on Neon).
2. **Cloudflare token.** In the Cloudflare dashboard create an API token with *Workers Scripts: Edit*, *Cloudflare Pages: Edit* and *Containers: Edit* (plus *Account Settings: Read*). Note your Account ID.
3. **GitHub secrets** (repo, Settings, Secrets and variables, Actions, *Secrets*):

   | Secret | What it is |
   |---|---|
   | `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID` | From step 2 |
   | `DATABASE_URL` | From step 1 |
   | `SESSION_SECRET`, `ADMIN_TOKEN_SECRET` | Two different long random strings (`openssl rand -hex 32`) |
   | `ADMIN_EMAIL`, `ADMIN_PASSWORD_HASH` | Admin login. Make the hash with `node -e "require('bcryptjs').hash('YOUR_PASSWORD',10).then(console.log)"` inside `backend/` |
   | `GRIEVANCE_OFFICER_NAME`, `GRIEVANCE_EMAIL`, `GRIEVANCE_ADDRESS` | Shown to users under the DPDP Act |
   | `BREVO_API_KEY`, `MAIL_FROM_EMAIL` | Optional. Confirmation emails |
   | `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET` | Optional. Online payments |

   Secrets you leave empty are simply not passed on.
4. **GitHub variables** (same page, *Variables*): `API_ORIGIN` (the API address, for example `https://api.yourdomain.in`, or the `swms-api.<account>.workers.dev` address from the first run) and, once the APK exists, `APK_URL`.
5. **First deploy.** Push to `main` (or run the workflow by hand from the Actions tab). The first run creates the three Pages projects.
6. **Custom domain.** Add your domain to Cloudflare, then in the dashboard attach `app.`, `admin.` and `collect.` subdomains to the three Pages projects and `api.` to the `swms-api` Worker.

After this, anyone who merges to `main` triggers: tests, then API deploy, then the three sites. Pull requests run the tests only.

## Notes

- The Cloudflare Containers beta needs a paid Workers plan. Check current pricing before relying on it.
- Database migrations run each time the container starts (`prisma migrate deploy`).
- To run the API image locally: `docker build -t swms-api backend` then `docker run -p 3000:3000 --env-file backend/.env swms-api`.
- The configuration was checked for types and syntax but not deployed from this machine, because no Cloudflare credentials are available here. Expect to fix small things on the first real run.
