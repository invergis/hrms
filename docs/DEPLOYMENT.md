# Deployment

Two supported paths. Pick one:

- **[Managed hosting](#option-a--managed-hosting-recommended)** — Vercel + Railway/Render. Least ops work, generous free tiers, automatic HTTPS.
- **[Self-hosted Docker](#option-b--self-hosted-docker)** — one VPS, full control, you manage backups and TLS.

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
DATABASE_URL="<production url>" pnpm db:seed
```

Then **log in and change the password immediately** — the seeded one (`ChangeMe!123`) is in this repo's git history.

---

## Option B — Self-hosted Docker

Requires a VPS with Docker installed (2GB RAM minimum).

```bash
git clone https://github.com/invergis/hrms.git
cd hrms
cp .env.example .env.production
```

Edit `.env.production` with real values:

```
POSTGRES_PASSWORD=<strong password>
AUTH_SECRET=<generated>
JWT_ACCESS_SECRET=<generated>
JWT_REFRESH_SECRET=<generated>
NEXT_PUBLIC_API_URL=https://api.yourdomain.com
NEXT_PUBLIC_WEB_URL=https://yourdomain.com
```

Then:

```bash
docker compose -f docker-compose.prod.yml --env-file .env.production up -d --build
docker compose -f docker-compose.prod.yml --env-file .env.production exec api pnpm db:seed
```

Migrations run automatically on API container start.

### TLS

The compose file serves plain HTTP on ports 3000 and 4000. **Do not expose those directly to the internet.** Put a reverse proxy in front — Caddy is the least effort since it handles certificates automatically:

```caddyfile
yourdomain.com {
    reverse_proxy localhost:3000
}

api.yourdomain.com {
    reverse_proxy localhost:4000
}
```

### Updating

```bash
git pull
docker compose -f docker-compose.prod.yml --env-file .env.production up -d --build
```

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

Nothing backs up your Postgres volume automatically. At minimum, a nightly cron:

```bash
0 2 * * * docker compose -f /path/to/docker-compose.prod.yml exec -T postgres \
  pg_dump -U invergis invergis_hrms | gzip > /backups/hrms-$(date +\%F).sql.gz
```

Store copies off-server. A backup on the same machine as the database is not a backup.

---

## Known gaps

Honest list of what isn't production-hardened yet:

- **Employee SSNs are stored unencrypted.** The schema has a TODO for column-level encryption. If you're handling real SSNs, address this before go-live — see `docs/DATA_MODEL_NOTES.md`.
- **Backups tab is a stub.** The Settings > Backups UI records backup entries but doesn't actually dump the database or upload to S3. Use the cron job above.
- **Email/SMS are not wired up.** Settings stores connection details as secret references, but no email actually sends — password reset generates a token without delivering it.
- **No rate limiting on login specifically.** There's a global 100 req/min throttle; a dedicated tighter limit on auth endpoints would be better.
- **Cost-per-hire is not tracked.** The recruitment dashboard shows it as unavailable rather than fabricating a number.
