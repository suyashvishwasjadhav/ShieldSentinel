# SecureWithAI 7-Day Demo Deployment Plan

Last reviewed: 2026-04-23

This document is written for the current repository shape:

- Frontend: Vite + React in `frontend/`
- Backend: FastAPI in `backend/api/`
- Background jobs: Celery workers
- Runtime dependencies: PostgreSQL, Redis, OWASP ZAP, scanner tools, Playwright/Chromium
- Local orchestration: Docker Compose in `backend/compose/docker-compose.yml`
- Gateway: Nginx routes `/` to the frontend, `/api/v1/*` and `/ws/*` to FastAPI

The goal is a reliable demo deployment for a few days of testing, not a production platform.

## Recommended Cloud Decision

Use one Azure Ubuntu VM with Docker Compose for the demo.

Why this is the best fit today:

- The app is already designed as a multi-container Compose stack.
- The scanners need heavy tools, workers, Redis, Postgres, ZAP, and browser automation.
- A single VM avoids splitting frontend/backend across different domains, which avoids cookie and CORS pain.
- GitHub Actions can deploy by SSH after build checks pass.
- You can stop or delete the VM after the demo to control cost.

Use GCP Compute Engine as the fallback if Azure student credit or quota blocks the VM size. Do not start with Cloud Run, Azure Static Web Apps, Vercel, or split serverless services for this 7-day demo. Those can work later, but they require more changes because this repo needs long-running workers, Redis, ZAP, WebSockets, file storage, and scanner binaries.

## Target Architecture

Use one public HTTPS URL:

```text
User browser
  -> https://<azure-dns-label>.<region>.cloudapp.azure.com
  -> host TLS reverse proxy on VM, port 443
  -> Docker Nginx gateway, port 99
     -> frontend web container, port 9998
     -> FastAPI api container, port 9997
        -> Postgres container
        -> Redis container
        -> Celery workers
        -> OWASP ZAP
```

Same-origin communication:

- Frontend calls API using `/api/v1`.
- Frontend WebSocket should use `wss://<same-host>/ws/...`.
- Browser cookies are first-party cookies because frontend and backend share one origin.
- CORS remains strict and simple because only the public HTTPS origin is allowed.

## Azure Services To Use

Create these Azure resources:

| Resource | Recommended choice | Purpose |
| --- | --- | --- |
| Resource group | `securewithai-demo-rg` | Keep all demo resources together so cleanup is one step. |
| VM | Ubuntu 22.04 or 24.04 LTS | Runs Docker Compose stack. |
| VM size | Start with 2 vCPU / 8 GB RAM, move to 4 vCPU / 16 GB if scans are slow | ZAP, Playwright, Semgrep, Trivy, and workers are memory-heavy. |
| Disk | 128 GB Standard SSD minimum | Scanner images and Docker layers can grow quickly. |
| Public IP | Standard static public IP | Stable inbound address for the demo. |
| DNS label | Azure public IP DNS label | Gives a usable hostname like `<label>.<region>.cloudapp.azure.com` without buying a domain. |
| Network security group | Allow 22, 80, 443 only | Do not expose Postgres, Redis, ZAP, Flower, API, or Vite ports directly. |

Cost notes:

- Azure for Students normally provides a limited student credit balance. You mentioned about `$77`; that should be enough for a short demo if you stop/delete resources when not testing.
- B-series VMs are cheap but use CPU credits. Heavy scans can burn credits and throttle. Use them for light demos; switch to a regular D-series style VM if scans feel slow.
- Public IPs and disks can still cost money while the VM is stopped. Delete the resource group after the demo if you are finished.
- Keep only one VM. Managed Postgres, managed Redis, Azure Container Apps, and load balancers are cleaner for production, but unnecessary cost and complexity for this week.

Official references:

- Azure for Students credit: https://azure.microsoft.com/free/students/
- Azure B-series CPU credit behavior: https://learn.microsoft.com/en-us/azure/virtual-machines/sizes/general-purpose/b-family
- Azure public IP DNS labels: https://learn.microsoft.com/azure/virtual-network/ip-services/public-ip-addresses

## Why Not Cloud Run For This Demo

Cloud Run is attractive because it gives managed HTTPS URLs and supports WebSockets, but this repo is not currently shaped as one stateless HTTP service.

Main blockers for today:

- The backend depends on Redis, Postgres, Celery workers, and ZAP.
- WebSockets on Cloud Run are treated as long-running HTTP requests and are subject to request timeout limits.
- Open WebSocket connections keep instances active for billing.
- Worker queues and scanner processes need separate services or worker pools.
- You would need Cloud SQL, Memorystore, Artifact Registry, Cloud Build, and multiple service definitions.

Cloud Run can be a good later version after the demo, but the VM path is faster and less risky today.

Official reference:

- Cloud Run WebSockets behavior: https://docs.cloud.google.com/run/docs/triggering/websockets

## Pre-Push Safety Checklist

Before pushing to GitHub:

1. Do not commit any `.env` file.
2. Do not commit `frontend/node_modules/`, `frontend/dist/`, Python caches, Docker volumes, or local reports/uploads.
3. If this repository was ever pushed publicly with real keys, rotate the keys immediately.
4. Keep the repository private for the demo.
5. Add GitHub branch protection after the first successful deploy.

This repo currently has both `backend/.env` and `frontend/.env`. The key names show backend secrets are present in both places. Treat both as secret local files. The frontend should only receive public `VITE_*` values at build/runtime.

Recommended root `.gitignore`:

```gitignore
.env
*.env
backend/.env
frontend/.env
node_modules/
frontend/node_modules/
frontend/dist/
__pycache__/
*.pyc
.pytest_cache/
.DS_Store
backend/api/celerybeat-schedule
```

## Environment Strategy

For the demo, keep one real env file on the VM:

```text
backend/.env
```

GitHub should not store many individual secrets unless you prefer that. The simplest setup is one GitHub Actions secret named `BACKEND_ENV_FILE` containing the complete production-style contents of `backend/.env`.

Minimum backend env values:

| Variable | Demo value pattern |
| --- | --- |
| `ENVIRONMENT` | `production` |
| `ALLOWED_ORIGINS` | `https://<azure-hostname>` |
| `DATABASE_URL` | `postgresql://<user>:<password>@postgres:5432/<db>` |
| `POSTGRES_DB` | database name |
| `POSTGRES_USER` | database user |
| `POSTGRES_PASSWORD` | strong password |
| `REDIS_URL` | `redis://redis:6379/0` |
| `CELERY_BROKER_URL` | `redis://redis:6379/0` |
| `CELERY_RESULT_BACKEND` | `redis://redis:6379/0` |
| `JWT_SECRET` | long random string |
| `JWT_ALGORITHM` | `HS256` |
| `JWT_EXPIRE_DAYS` | `7` |
| `SECRET_KEY` | long random string |
| `GOOGLE_CLIENT_ID` | Google OAuth web client ID |
| `GOOGLE_CLIENT_SECRET` | Optional for current implicit flow, but keep if used later |
| `VITE_GOOGLE_CLIENT_ID` | Same public Google OAuth client ID |
| `VITE_WS_URL` | `wss://<azure-hostname>` |
| `VITE_API_URL` | Can be blank because current Axios base URL is `/api/v1` |
| `ZAP_API_KEY` | random string |
| `ZAP_URL` | `http://zap:8090` |
| `UPLOAD_DIR` | `/tmp/shieldsentinel/uploads` |
| `REPORTS_DIR` | `/tmp/shieldsentinel/reports` |
| `IDE_SESSIONS_DIR` | `/tmp/shieldsentinel/ide` |
| `SCAN_CONCURRENT_LIMIT` | `1` or `2` for demo |
| AI keys | Only add keys for providers you actually demo |

Generate strong local values:

```bash
openssl rand -hex 32
```

Important: `ENVIRONMENT=production` makes cookies `Secure`. That is correct, but it means HTTPS is mandatory. If the site is opened over plain HTTP, login cookies will not work.

## Frontend And Backend Communication

The current frontend API client is already good for a same-origin deployment:

- `frontend/src/lib/api.ts` uses `baseURL: "/api/v1"`.
- Nginx gateway proxies `/api/v1/` to the FastAPI container.
- Cookies use `withCredentials: true`.

For WebSockets, set this in `backend/.env` before deploy:

```text
VITE_WS_URL=wss://<azure-hostname>
```

Without that, `frontend/src/pages/app/ScanResult.tsx` and `frontend/src/pages/app/IDEView.tsx` can fall back to `ws://localhost:8000`, which will fail in a deployed browser.

Recommended future code hardening:

```ts
const defaultWsUrl =
  `${window.location.protocol === "https:" ? "wss:" : "ws:"}//${window.location.host}`;

const wsUrl = import.meta.env.VITE_WS_URL || defaultWsUrl;
```

Apply that pattern in:

- `frontend/src/pages/app/ScanResult.tsx`
- `frontend/src/pages/app/IDEView.tsx`

## CORS And Cookie Plan

Use one public HTTPS origin:

```text
https://<azure-hostname>
```

Set:

```text
ALLOWED_ORIGINS=https://<azure-hostname>
ENVIRONMENT=production
```

Why this works:

- Frontend and backend are same-origin.
- API calls go to `/api/v1`, so the browser sends the auth cookie naturally.
- `SameSite=strict` is acceptable because the app and API share the same site.
- `Secure=true` is correct because Caddy/Nginx terminates HTTPS at the VM.
- CORS still exists for protection, but normal app traffic does not depend on cross-origin requests.

Do not deploy frontend and backend to separate domains for this demo unless you are ready to change cookie policy, CORS, OAuth origins, and API URLs.

## Google OAuth Update

The current React code uses `@react-oauth/google` with `useGoogleLogin` and `flow: "implicit"`, then sends the Google access token to:

```text
POST /api/v1/auth/google/verify
```

For this current flow, update the Google Cloud OAuth client:

1. Go to Google Cloud Console -> APIs & Services -> Credentials.
2. Open the OAuth 2.0 Client ID used by the app.
3. Add this Authorized JavaScript origin:

```text
https://<azure-hostname>
```

4. Keep existing local origins for development if needed:

```text
http://localhost:9998
http://localhost:99
```

5. Set both env vars:

```text
GOOGLE_CLIENT_ID=<client-id>
VITE_GOOGLE_CLIENT_ID=<client-id>
```

Current code does not appear to require a redirect URI because it uses popup/implicit login, not an authorization-code callback route. If you later change to auth-code flow, add an exact HTTPS redirect URI and backend callback route.

Security hardening to do after the demo:

- In `backend/api/core/google_auth.py`, verify the returned token audience (`aud`) matches `GOOGLE_CLIENT_ID`.
- Prefer authorization-code flow with PKCE for a stronger web auth setup.

Official references:

- Google OAuth web app origins and redirect URI concepts: https://support.google.com/googleapi/answer/6158849
- Google OAuth policy requirements: https://developers.google.com/identity/protocols/oauth2/policies

## VM Setup Process

High-level manual setup:

1. Create Azure VM with Ubuntu.
2. Add DNS label to the public IP.
3. Open only ports 22, 80, 443 in NSG.
4. SSH into VM.
5. Install Docker and Docker Compose plugin.
6. Install Caddy or another host-level TLS reverse proxy.
7. Clone the private GitHub repo.
8. Create `backend/.env` on the VM.
9. Start the stack.
10. Confirm health and login.

Example VM commands:

```bash
sudo apt-get update
sudo apt-get install -y ca-certificates curl git ufw

curl -fsSL https://get.docker.com | sudo sh
sudo usermod -aG docker "$USER"

sudo apt-get install -y caddy
```

Log out and back in after adding your user to the Docker group.

Clone and boot:

```bash
git clone git@github.com:<owner>/<repo>.git ~/SecureWithAI
cd ~/SecureWithAI
nano backend/.env
cd backend
./start.sh up
```

Caddyfile example on the VM:

```caddyfile
<azure-hostname> {
  reverse_proxy 127.0.0.1:99
}
```

Reload Caddy:

```bash
sudo caddy validate --config /etc/caddy/Caddyfile
sudo systemctl reload caddy
```

## Current Compose Notes

The compose file currently maps these host ports:

- Gateway: `99:80`
- API: `9997:9997`
- Frontend dev server: `9998:9998`
- Postgres: `5432:5432`
- Redis: `6379:6379`
- ZAP: `8090:8090`
- Flower: `9999:9999`

For the demo VM, the Azure NSG should expose only 22, 80, and 443. Even if Docker binds internal service ports to the VM, the cloud firewall should block them publicly.

Better hardening before demo:

- Bind internal service ports to localhost only, or remove host mappings for Postgres, Redis, ZAP, API, frontend, and Flower.
- Keep only the gateway reachable by Caddy on `127.0.0.1:99`.
- Add Docker Compose profiles for `flower` and possibly `zap` if you want to run on a smaller VM.

Also note: `backend/start.sh` says ZAP and Flower are skipped by default, but `backend/compose/docker-compose.yml` currently does not put those services behind profiles. In the current file, they will start by default.

## CI/CD Plan With GitHub Actions

Pipeline behavior:

1. On pull request: run frontend install/build and backend import checks.
2. On push to `main`: run checks, then SSH to the VM.
3. VM pulls latest code, writes env file from GitHub secret, rebuilds containers, runs health check.
4. If deployment fails, keep the previous containers running where possible and inspect logs.

GitHub repository secrets:

| Secret | Purpose |
| --- | --- |
| `AZURE_VM_HOST` | Azure DNS hostname or IP |
| `AZURE_VM_USER` | SSH username |
| `AZURE_VM_SSH_KEY` | Private key allowed to SSH into VM |
| `BACKEND_ENV_FILE` | Full content of production `backend/.env` |

Example `.github/workflows/deploy.yml`:

```yaml
name: Build and Deploy Demo

on:
  pull_request:
  push:
    branches: [main]

jobs:
  frontend:
    runs-on: ubuntu-latest
    defaults:
      run:
        working-directory: frontend
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 20
          cache: npm
          cache-dependency-path: frontend/package-lock.json
      - run: npm ci
      - run: npm run build
        env:
          VITE_GOOGLE_CLIENT_ID: demo-build-only
          VITE_WS_URL: ws://localhost

  backend:
    runs-on: ubuntu-latest
    defaults:
      run:
        working-directory: backend/api
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-python@v5
        with:
          python-version: "3.11"
      - run: python -m pip install --upgrade pip
      - run: pip install -r requirements.txt
      - run: python -m compileall .

  deploy:
    needs: [frontend, backend]
    if: github.ref == 'refs/heads/main' && github.event_name == 'push'
    runs-on: ubuntu-latest
    steps:
      - name: Deploy over SSH
        uses: appleboy/ssh-action@v1.2.0
        with:
          host: ${{ secrets.AZURE_VM_HOST }}
          username: ${{ secrets.AZURE_VM_USER }}
          key: ${{ secrets.AZURE_VM_SSH_KEY }}
          script: |
            set -euo pipefail
            cd ~/SecureWithAI
            git checkout main
            git pull --ff-only origin main
            cat > backend/.env <<'ENVEOF'
            ${{ secrets.BACKEND_ENV_FILE }}
            ENVEOF
            cd backend
            ./start.sh up
            sleep 20
            docker compose --env-file .env -f compose/docker-compose.yml ps
            curl -fsS http://127.0.0.1:99/health
```

Official reference:

- GitHub Actions encrypted secrets: https://docs.github.com/actions/automating-your-workflow-with-github-actions/creating-and-using-encrypted-secrets

## Deployment Day Checklist

Before first deploy:

1. Create Azure VM and DNS label.
2. Confirm hostname resolves.
3. Configure Caddy for HTTPS.
4. Add Google OAuth Authorized JavaScript origin.
5. Create GitHub secrets.
6. Push repo to GitHub private repository.
7. Push to `main` and wait for Actions.

After deploy:

```bash
curl -fsS https://<azure-hostname>/health
curl -fsS https://<azure-hostname>/api/v1/health
```

Browser checks:

1. Open `https://<azure-hostname>`.
2. Login with Google.
3. Open DevTools -> Application -> Cookies.
4. Confirm `ss_access_token` exists, is `HttpOnly`, `Secure`, and has expected SameSite value.
5. Start one small URL scan.
6. Confirm WebSocket scan progress updates.
7. Generate or view a report.
8. Check container health:

```bash
cd ~/SecureWithAI/backend/compose
docker compose --env-file ../.env ps
docker compose --env-file ../.env logs --tail=200 api
```

## Demo Operating Rules

Keep scans controlled:

- `SCAN_CONCURRENT_LIMIT=1` initially.
- Run ZAP active scans only against targets you own or have permission to test.
- Avoid scanning large public domains during the demo.
- Prefer small test apps and intentionally vulnerable labs.
- Keep worker concurrency low on a small VM.

Recommended worker settings for small VM:

- Recon worker: concurrency 1 or 2
- DAST worker: concurrency 1
- SAST worker: concurrency 1
- AI/report worker: concurrency 1

## Backup And Rollback

Backup before demo:

```bash
cd ~/SecureWithAI/backend/compose
docker compose --env-file ../.env exec postgres sh -lc 'pg_dump -U "$POSTGRES_USER" "$POSTGRES_DB"' > ~/securewithai-demo.sql
```

Rollback approach:

```bash
cd ~/SecureWithAI
git log --oneline -5
git switch --detach <previous-good-commit>
cd backend
./start.sh up
```

For a quick reset of demo data:

```bash
cd ~/SecureWithAI/backend/compose
docker compose --env-file ../.env down
docker volume rm compose_postgres_data compose_redis_data
docker compose --env-file ../.env up -d --build
```

Only run the volume reset if you are comfortable deleting demo data.

## Cost Control Checklist

Every day after testing:

1. Stop the stack if not needed:

```bash
cd ~/SecureWithAI/backend
./start.sh stop
```

2. Stop or deallocate the VM from Azure Portal when done testing for the day.
3. Delete unused Docker images:

```bash
docker system prune -af
```

After the final demo:

1. Download any reports you need.
2. Delete the entire Azure resource group.
3. Confirm Azure cost analysis stops increasing.

## Known Risks For Demo

These are acceptable for a 7-day demo if understood:

- Single VM means no high availability.
- Container Postgres is not a managed production database.
- No object storage for uploads/reports.
- Secrets live on the VM in `backend/.env`.
- Current frontend container runs a Vite dev server in compose.
- Current Docker images install many scanner tools during build, so first deploy can be slow.
- Current OAuth backend verification should check token audience more strictly before production.
- Current compose exposes internal service ports on the VM; block them at Azure NSG or tighten compose ports.

## Production Later

After the demo, move toward:

- Frontend static hosting with CDN.
- Backend API on Cloud Run/Azure Container Apps or Kubernetes.
- Managed Postgres.
- Managed Redis.
- Separate Celery worker services.
- Object storage for uploads/reports.
- Secret Manager or Key Vault.
- Proper preview/staging environments.
- Domain name plus managed TLS.
- Full test suite and security scans in CI.
- Observability: logs, metrics, traces, alerts.

For today, keep it simple: one HTTPS hostname, one VM, one Compose stack, one GitHub Actions deployment path.
