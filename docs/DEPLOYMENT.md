# Deployment

Two supported paths. Pick one:

- **[Managed hosting](#option-a--managed-hosting-recommended)** — Vercel + Railway/Render. Least ops work, generous free tiers, automatic HTTPS.
- **[Self-hosted VPS](#option-b--self-hosted-vps-hostinger)** — Hostinger VPS with Docker + Caddy, Postgres in a container on the same VPS.

---

## Before either option: generate production secrets

Never reuse the development secrets. Generate fresh ones:

```bash
openssl rand -base64 32   # AUTH_SECRET
openssl rand -base64 32   # JWT_ACCESS_SECRET
openssl rand -base64 32   # JWT_REFRESH_SECRET
```

Store them in your host's secret manager (Vercel/Railway environment variables, or a `.env.production` file that is **never committed**).

---

## Option A — Managed hosting (recommended)

### 1. Database — Neon, Supabase, or Railway Postgres

Create a Postgres 16 instance and copy its connection string. If your provider offers connection pooling, use the **pooled** URL for `DATABASE_URL` and the **direct** URL for `DIRECT_URL` (Prisma migrations need a direct connection).

### 2. Redis — Upstash or Railway Redis

Create an instance, copy the connection URL.

### 3. API — Railway, Render, or Fly.io

Deploy from your GitHub repo. Settings:

| Setting | Value |
|---|---|
| Root directory | repository root (not `apps/api`) |
| Build command | `pnpm install --frozen-lockfile && pnpm --filter @invergis/database exec prisma generate && pnpm --filter @invergis/api build` |
| Start command | `pnpm --filter @invergis/database exec prisma migrate deploy && node apps/api/dist/main.js` |
| Port | `4000` |

Environment variables:

```
NODE_ENV=production
DATABASE_URL=<from step 1>
DIRECT_URL=<from step 1>
REDIS_URL=<from step 2>
JWT_ACCESS_SECRET=<generated>
JWT_REFRESH_SECRET=<generated>
JWT_ACCESS_TTL=15m
JWT_REFRESH_TTL=30d
NEXT_PUBLIC_WEB_URL=https://your-web-domain.com
API_PORT=4000
```

Add AWS and OpenAI keys here too if you're using photo upload or AI features.

Note the deployed API URL — you need it next.

### 4. Web — Vercel

Import the repo. Settings:

| Setting | Value |
|---|---|
| Framework preset | Next.js |
| Root directory | `apps/web` |
| Install command | `cd ../.. && pnpm install --frozen-lockfile` |
| Build command | `cd ../.. && pnpm --filter @invergis/web build` |

Environment variables:

```
AUTH_SECRET=<generated>
AUTH_TRUST_HOST=true
NEXTAUTH_URL=https://your-web-domain.com
NEXT_PUBLIC_API_URL=<API URL from step 3>
```

### 5. Point the API back at the web app

Go back to your API host and set `NEXT_PUBLIC_WEB_URL` to the Vercel domain. This is what the API's CORS config allows — if it's wrong, every browser request fails with a CORS error.

### 6. Seed the first admin user

The seed script creates the company, roles, permissions, and an admin login. Run it **once** against production:

```bash
DATABASE_URL="<production url>" SEED_ADMIN_EMAIL="you@yourcompany.com" pnpm db:seed
```

With no `SEED_ADMIN_PASSWORD` set, the seed generates a random password and prints it once. Save it, log in, and change it.

---

## Option B — Self-hosted VPS (Hostinger)

Postgres, the web app, the API and Caddy run in Docker on one VPS. The API
reaches Postgres by its service name (`postgres:5432`); its data lives in the
`pgdata` volume and no database port is exposed. Caddy serves both apps over HTTPS and renews certificates itself.
Requires Ubuntu 22.04/24.04 with at least 2 GB RAM (Hostinger KVM 1 or larger).

### 1. DNS

Create two `A` records pointing at the VPS IP, e.g. `hrms.yourdomain.com` and
`api.hrms.yourdomain.com`. Wait until they resolve (`dig +short <name>`) before
first start, or Caddy can't get certificates.

### 2. Clone with a read-only deploy key

The repo is private. On the VPS, as root:

```bash
ssh-keygen -t ed25519 -N "" -f ~/.ssh/id_ed25519
cat ~/.ssh/id_ed25519.pub
```

Add that key in GitHub → repo Settings → Deploy keys (leave write access off), then:

```bash
git clone git@github.com:invergis/hrms.git /opt/hrms
bash /opt/hrms/deploy/setup-vps.sh
```

The setup script installs Docker, opens only ports 22/80/443, adds 2 GB swap
for builds, and creates `/opt/hrms/.env.production` from the template.

### 3. Configure

Edit `/opt/hrms/.env.production`. Set `POSTGRES_PASSWORD`, and use the same
password, percent-encoded (`@` → `%40`, `,` → `%2C`), in `DATABASE_URL` and
`DIRECT_URL` (`postgresql://appuser:<encoded>@postgres:5432/appdb`). Copy
`ENCRYPTION_KEY`, `JWT_*` and `AUTH_SECRET` from the current host — a different
`ENCRYPTION_KEY` makes existing encrypted PII unreadable.

To move existing data in, start only Postgres
(`docker compose … up -d postgres`), `pg_dump -Fc` the old database, and
`pg_restore --no-owner --no-acl` it into `appdb` before starting the API.

### 4. Start

```bash
/opt/hrms/deploy/deploy.sh
```

Migrations run when the API container starts. Check
`https://api.hrms.yourdomain.com/api/health` and log in on the web domain.
Logs: `docker compose -f docker-compose.prod.yml logs -f api`.

### Updating

Run `/opt/hrms/deploy/deploy.sh` again — it pulls `main` and rebuilds.

---

## Production checklist

Before you let real users in:

- [ ] Changed the seeded admin password
- [ ] All three secrets freshly generated (not the dev ones)
- [ ] `.env.production` is gitignored and not committed
- [ ] HTTPS working on both domains
- [ ] `NEXT_PUBLIC_WEB_URL` on the API matches the real web domain (CORS)
- [ ] Database backups configured — managed providers usually do this; self-hosted does **not**, see below
- [ ] CI passing on `main`

### Database backups (self-hosted)

Nothing backs up your Postgres volume automatically. `deploy/backup-db.sh`
writes a `pg_dump` to `/root/db-backups` and keeps 14 days. Install it as a
nightly cron (21:30 UTC = 03:00 IST):

```bash
echo '30 21 * * * root /opt/hrms/deploy/backup-db.sh >> /var/log/hrms-db-backup.log 2>&1' \
  > /etc/cron.d/hrms-db-backup
/opt/hrms/deploy/backup-db.sh   # run once now to check it works
```

Restore (stops the API, replaces the data):

```bash
docker compose -f docker-compose.prod.yml --env-file .env.production stop api
docker compose -f docker-compose.prod.yml --env-file .env.production exec -T postgres \
  pg_restore -U appuser -d appdb --clean --if-exists --no-owner --no-acl < /root/db-backups/<file>.dump
docker compose -f docker-compose.prod.yml --env-file .env.production start api
```

Also turn on Hostinger's automatic VPS backups (hPanel → VPS → Backups).

Store copies off-server. A backup on the same machine as the database is not a backup.

---

## Security configuration

Three environment variables control features that are inert until set. The app
runs without them, but with reduced functionality — deliberately, so a missing
value degrades visibly rather than failing silently.

### PII encryption (required before real employee data)

```bash
openssl rand -base64 32   # → ENCRYPTION_KEY
```

Encrypts SSNs, visa numbers, and passport numbers with AES-256-GCM before they
reach the database. The API returns only masked values (`•••••••6789`) — full
plaintext never leaves the server.

**Without it**, those fields are stored in plaintext and a warning is logged at
startup.

**Losing the key means losing every encrypted value.** There is no recovery.
Store it in your secrets manager and back it up separately from the database —
a backup encrypted with a key stored only in that same backup is not a backup.

Values written before the key was configured stay readable; new writes are
encrypted. Both formats coexist safely.

### Email delivery

Set `SMTP_PASSWORD`, then fill in host, port, username, and from-address under
**Settings → Email**. Only the password is an environment variable — the rest is
per-company configuration.

Verify with **Settings → Email → Test connection** before relying on it.

**Without it**, password reset generates a valid token and logs the reset link
to the server console instead of emailing it. Fine for development; users can't
self-serve in production.

### File uploads

Uploads go directly from browser to the bucket via short-lived presigned URLs —
file bytes never pass through the API. Type and size are validated at presign
time (10 MB documents, 5 MB images), and downloads use presigned GETs that
expire in 5 minutes, so the bucket stays private.

Two providers are supported. **If both are configured, R2 is used.**

#### Cloudflare R2 (recommended)

```
R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET
```

Setup:

1. Cloudflare dashboard → **Storage & databases → R2** → enable it (a card is
   required even on the free tier; nothing is charged under 10 GB)
2. **Create bucket** — e.g. `invergis-hrms`, location Automatic
3. **Manage R2 API Tokens → Create API token**
   - Permission: **Object Read & Write**
   - Scope it to that single bucket, not all buckets
4. Copy the Access Key ID, Secret Access Key, and Account ID

**The secret is displayed once.** Lose it and you create a new token.

Chosen over S3 for two reasons: the 10 GB free tier is permanent rather than
expiring after 12 months, and setup is a token rather than a set of IAM and
bucket policies — misconfigured S3 buckets are a well-known source of data
exposure, and this system stores ID documents and visa copies.

#### AWS S3

```
AWS_REGION, AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY, AWS_S3_BUCKET
```

If you use S3, the bucket must **block all public access**. Objects are written
with SSE-AES256; R2 encrypts at rest automatically and rejects that header, so
the service only sends it on S3.

#### Verifying

`GET /api/health` confirms the app is up. On startup the API logs which
provider is active:

```
Object storage ready — Cloudflare R2, bucket "invergis-hrms"
```

If it instead warns that storage isn't configured, the variables aren't
reaching the API — check that `.env` was copied to `apps/api/.env`.

**Without either provider**, upload controls explain that storage isn't
configured rather than failing on click.

---

## Known gaps

Honest list of what still isn't production-hardened:

- **Backups tab is a stub.** The Settings > Backups UI records backup entries
  but doesn't dump the database or upload to S3. Use the cron job above.
- **No rate limiting specific to login.** There's a global 100 req/min throttle
  plus per-account lockout after repeated failures, but a dedicated tighter
  limit on auth endpoints would be better.
- **Cost per hire is not tracked.** Recruitment spend isn't captured anywhere,
  so the dashboard shows it as unavailable rather than fabricating a number.
- **SMS is not implemented.** Settings stores provider details, but no messages
  are sent.
