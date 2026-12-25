# Vether Forex

Professional Forex trading journal with 3D visuals, detailed statistics and a clean Tech Noir UI.

## 🌐 Environments

| Environment | Git branch | URL | Neon database |
|---|---|---|---|
| **Production** | `main` | https://vether-forex.onrender.com | `neondb` |
| **Stage** | `stage` | https://vether-forex-stage.onrender.com | `vether_stage` |
| **Dev** | `dev` | https://vether-forex-dev.onrender.com | `vether_dev` |

Each environment is a separate Render Web Service (`vether-forex`, `vether-forex-stage`, `vether-forex-dev`) with its own `SECRET_KEY`, `DATABASE_URL` and isolated data.

![Vether Forex](https://img.shields.io/badge/Vether-Forex-6c5ce7?style=for-the-badge)
![Vue](https://img.shields.io/badge/Vue-3.4-4FC08D?style=flat-square&logo=vue.js)
![FastAPI](https://img.shields.io/badge/FastAPI-0.109-009688?style=flat-square&logo=fastapi)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-18-336791?style=flat-square&logo=postgresql)
![Docker](https://img.shields.io/badge/Docker-ready-2496ED?style=flat-square&logo=docker)
![Render](https://img.shields.io/badge/Deploy-Render-46E3B7?style=flat-square)

## ✨ Features

- **🔐 Auth** — registration and login with JWT (HTTP bearer token) and bcrypt password hashing
- **✉️ Password reset** — `forgot password` sends a 6-digit code to the user's email (valid 15 minutes, max 5 attempts, single-use, stored as HMAC-SHA256 hash); reset form in the login modal (request code → enter code + new password)
- **⚙️ Background email delivery** — password reset emails are sent asynchronously by a **Celery** task through **Gmail SMTP** (`smtp.gmail.com:587` STARTTLS / app password) using a styled HTML email template + plain-text fallback; Redis is the Celery broker (falls back to in-process eager execution when `REDIS_URL` is not set)
- **📊 Dashboard** — recent trades, quick actions and link to detailed statistics
- **📈 Statistics** — dedicated page with flexible period filters:
  - presets (`All time`, `This month`, `Last month`, `30 days`, `7 days`), month picker and custom `from` / `to` date range
  - interactive equity curve: hover or click any point to inspect the trade (pair, direction, entry/exit, lot, R:R, P&L, cumulative P&L, notes)
  - win/loss/breakeven donut chart and trade counters
  - P&L bar charts by currency pair and by month (switches to daily breakdown inside a single month)
  - click a month/day bar to filter the whole statistics page to that period
  - LONG/SHORT breakdown, best/worst trade, average win/loss, profit factor, gross profit/loss
- **🎯 Trading System** — document your strategy, entry/exit rules and risk management; saving updates the existing system instead of creating duplicates
- **📒 Trading Journal** — log trades; status, outcome (`win`/`loss`/`breakeven`) and R:R are calculated automatically from P&L, prices, SL and TP
- **🎓 Skills Tracker** — monitor skills with level (1–10), progress (0–100%) and categories
- **📝 Notes** — quick notes with categories, tags and pinned-first ordering
- **🌍 i18n** — Russian / English switcher on every page (login and app), choice persisted in `localStorage`
- **📱 Responsive UI** — mobile-friendly layout: slide-in sidebar drawer with hamburger button, collapsible desktop sidebar (icons-only mode), horizontally scrollable tables and charts, compact modals
- **🎨 Tech Noir design** — dark glassmorphism UI, animated Three.js race scene on the login page and a static 3D candlestick chart background with mouse parallax inside the app

## 🚀 Tech Stack

### Backend
- **FastAPI** + **Uvicorn**
- **PostgreSQL** + **SQLAlchemy**
- **python-jose** (JWT) + **bcrypt**
- Serves the built frontend static files in production (single container, SPA fallback)

### Frontend
- **Vue 3** (Composition API, `<script setup>`)
- **Pinia**, **Vue Router 4**, **Axios**
- **Three.js** (login scene, static app background, postprocessing bloom)
- **Tailwind CSS** + Vite

### Background tasks
- **Celery 5** + **Redis** broker — background email delivery
- **Jinja2** HTML email template (`backend/app/templates/password_reset.html`)
- **Gmail SMTP** with App Password (STARTTLS, port 587)

### Infrastructure
- **Docker** multi-stage build (Node builds frontend → Python image serves API + static)
- **Render** Web Service (Docker, free plan) — https://vether-forex.onrender.com
- **Neon** PostgreSQL (free plan, no expiry, US West 2 Oregon)
- **GitHub Actions** CI/CD

## 📁 Project Structure

```
Vether-Forex/
├── backend/
│   ├── app/
│   │   ├── models/          # SQLAlchemy models
│   │   ├── schemas/         # Pydantic schemas
│   │   ├── routes/          # auth, trades, trading_systems, skills, notes
│   │   ├── tasks/email.py   # Celery task: send password reset email (Gmail SMTP)
│   │   ├── templates/       # password_reset.html email template
│   │   ├── celery_app.py    # Celery configuration
│   │   ├── utils/auth.py    # JWT / bcrypt helpers
│   │   └── main.py          # FastAPI app, CORS, static SPA serving
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── components/      # layout, dashboard, three.js backgrounds, common
│   │   ├── views/           # Login, Dashboard, Statistics, Journal, Skills, Notes, TradingSystem
│   │   ├── stores/          # Pinia auth store
│   │   ├── i18n.js          # RU/EN dictionaries + reactive locale
│   │   └── router/
│   └── package.json
├── .github/workflows/ci-cd.yml
├── Dockerfile               # production image (frontend build + backend)
├── docker-compose.yml       # local dev: postgres + redis + worker + backend + frontend
├── render.yaml              # Render Blueprint (3 web services: prod / stage / dev)
├── .env.example             # env template (DB, Gmail SMTP, Redis)
└── QUICKSTART.md            # quick start на русском
```

## 🛠️ Quick Start (Docker)

Run the whole stack — PostgreSQL, backend and frontend with hot reload — with one command:

```bash
git clone git@github.com:Kirill-Unix/Vether-Forex.git
cd Vether-Forex
docker-compose up -d
```

| Service | URL |
|---|---|
| Frontend | http://localhost:5173 |
| Backend API | http://localhost:8000 |
| Swagger docs | http://localhost:8000/docs |
| PostgreSQL | `localhost:5433` (user `vether`, db `vether_forex`) |
| Redis | `localhost:6379` |

Containers: `vether_postgres`, `vether_redis`, `vether_backend`, `vether_worker` (Celery worker), `vether_frontend`.

For real password reset emails, copy `.env.example` to `.env` in the repo root and fill in Gmail SMTP credentials (`SMTP_USER`, `SMTP_PASSWORD` — Google App Password). Without SMTP credentials the reset code is written to the worker/backend log (development fallback).

Open http://localhost:5173 and create an account.

### Run without Docker (optional)

```bash
# PostgreSQL only
docker-compose up -d postgres

# Backend
cd backend
python3 -m venv venv && source venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload

# Frontend (another terminal)
cd frontend
npm install
npm run dev
```

## 🌐 Production Deployment

Production runs as **one Docker container on Render** (FastAPI serves both `/api/*` and the built Vue SPA) with external **Neon PostgreSQL** databases (one per environment: `neondb`, `vether_stage`, `vether_dev`).

### Render Web Services (Blueprint `render.yaml`)

- `vether-forex` — branch `main`, plan Free, region Oregon (US West)
- `vether-forex-stage` — branch `stage`, plan Free, region Oregon
- `vether-forex-dev` — branch `dev`, plan Free, region Oregon
- Build: root `Dockerfile` (multi-stage: `npm ci && npm run build` → copy `dist` into Python image)
- Health check: `/health`
- `DATABASE_URL` is marked `sync: false` in `render.yaml` and set manually for each service in the Render dashboard
- Separate `SECRET_KEY` per service (generated by Render)

### Environment Variables

| Variable | Description | Example |
|---|---|---|
| `DATABASE_URL` | PostgreSQL connection string (Neon, `sslmode=require`) | `postgresql://user:pass@ep-xxx-pooler...neon.tech/neondb?sslmode=require&channel_binding=require` |
| `SECRET_KEY` | JWT signing secret | generated by Render |
| `ALGORITHM` | JWT algorithm | `HS256` |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | Token lifetime | `1440` |
| `SMTP_HOST` | SMTP host | `smtp.gmail.com` |
| `SMTP_PORT` | SMTP port (STARTTLS) | `587` |
| `SMTP_USER` | Gmail address used to send emails | `you@gmail.com` |
| `SMTP_PASSWORD` | Gmail **App Password** (16 chars) | `xxxx xxxx xxxx xxxx` |
| `SMTP_FROM` | From header (optional) | `Vether Forex <you@gmail.com>` |
| `RESET_CODE_EXPIRE_MINUTES` | Reset code TTL | `15` |
| `FRONTEND_URL` | Frontend base URL | `https://vether-forex.onrender.com` |
| `REDIS_URL` | Celery broker URL (Redis) | `rediss://...` |
| `RUN_CELERY_WORKER` | Set to `1` to start a Celery worker inside the web container when `REDIS_URL` is set | `0` default |
| `PORT` | Port Render passes to the container | `8000` default |

> **Gmail App Password:** enable 2-Step Verification in your Google Account → Security → App passwords → generate a 16-character password for "Mail". Use your Gmail address as `SMTP_USER` and that app password as `SMTP_PASSWORD`. Regular account passwords are not accepted by Gmail SMTP.
>
> **Background worker:** locally and in Docker Compose, `redis` + `worker` services run Celery properly. In a single Render container, set `REDIS_URL` (for example a free Render Key Value instance) and `RUN_CELERY_WORKER=1` — the entrypoint starts `celery worker` in the background before Uvicorn; alternatively run a separate Celery worker. Without `REDIS_URL`, Celery runs tasks eagerly in-process.

### Why Neon instead of Render Postgres?

Render's free PostgreSQL expires 30 days after creation (plus 14-day grace). Neon's Free plan has no expiry:

- 1 GB storage per project, 100 CU-hours compute/month
- scale-to-zero after 5 minutes of inactivity (data is kept, wakes automatically)
- region `US West 2 (Oregon)` — same as the Render service
- no credit card required

### Local production build

```bash
docker build -t vether-forex .
docker run -p 8080:8000 \
  -e DATABASE_URL="postgresql://..." \
  -e SECRET_KEY="change-me" \
  -e ALGORITHM="HS256" \
  -e ACCESS_TOKEN_EXPIRE_MINUTES="1440" \
  vether-forex
# open http://localhost:8080
```

## 🔁 CI/CD

Workflow: `.github/workflows/ci-cd.yml` (GitHub Actions)

- **Triggers:** push and pull requests for `main`, `stage`, `dev`, plus manual `workflow_dispatch`
- **Job `build`** (all branches):
  - `python3 -m compileall -q backend/app` — backend sanity check
  - `npm ci && npm run build` in `frontend/` — production frontend build
- **Deploy jobs** (after `build` succeeds, one per branch):
  - `dev` branch → `deploy-dev` → Render Deploy Hook `RENDER_DEPLOY_HOOK_DEV` → https://vether-forex-dev.onrender.com
  - `stage` branch → `deploy-stage` → Render Deploy Hook `RENDER_DEPLOY_HOOK_STAGE` → https://vether-forex-stage.onrender.com
  - `main` branch → `deploy-prod` → Render Deploy Hook `RENDER_DEPLOY_HOOK` → https://vether-forex.onrender.com

Flow: `git push origin dev` (or `stage` / `main`) → GitHub Actions checks → matching Render Deploy Hook → new version live on the corresponding environment.

> Deploy Hook URLs are stored only in GitHub Actions secrets and are not committed to the repository.

## 📡 API Endpoints

All endpoints are prefixed with `/api`. Authenticated endpoints require `Authorization: Bearer <token>`.

### Auth
| Method | Path | Description |
|---|---|---|
| POST | `/api/auth/register` | Register `{email, username, password}` |
| POST | `/api/auth/login` | Login (form-data `username`, `password`) → `access_token` |
| POST | `/api/auth/forgot-password` | Send 6-digit reset code to `{email}` (always returns generic 200) |
| POST | `/api/auth/reset-password` | `{email, code, new_password}` — verify code and set new password |
| GET | `/api/auth/me` | Current user |

### Trades
| Method | Path | Description |
|---|---|---|
| POST | `/api/trades/` | Create trade |
| GET | `/api/trades/` | List trades (newest first; `skip`, `limit`, `status_filter`) |
| GET | `/api/trades/{id}` | Get trade |
| PUT | `/api/trades/{id}` | Partially update trade (all fields optional) |
| DELETE | `/api/trades/{id}` | Delete trade |
| GET | `/api/trades/stats/summary` | Summary stats for closed trades |
| GET | `/api/trades/stats/detailed` | Detailed stats; optional `start_date`, `end_date` (`YYYY-MM-DD`, inclusive) |

**Detailed stats response** includes: `totalTrades`, `winningTrades`, `losingTrades`, `winRate`, `totalProfit`, `avgProfit`, `avgRR`, `breakevenTrades`, `openTrades`, `cancelledTrades`, `bestTrade`, `worstTrade`, `avgWin`, `avgLoss`, `profitFactor`, `grossProfit`, `grossLoss`, `long`, `short`, `byPair`, `equityCurve`, `byMonth`, `byDay`, `period`.

**Password reset flow:** `forgot-password` invalidates previous codes, creates a 6-digit code valid for 15 minutes (HMAC-SHA256 hashed in `password_reset_codes`, max 5 attempts, single-use) and enqueues `app.tasks.email.send_password_reset_email` in Celery, which sends a styled HTML email via Gmail SMTP. `reset-password` verifies the code, updates the bcrypt password hash and marks all user codes as used.

**Trade calculation rules:**
- if `exit_price` or `profit_loss` is provided without an explicit `status`, the trade becomes `closed`
- `outcome` is derived from `profit_loss`: `> 0` → `win`, `< 0` → `loss`, `0` → `breakeven`
- `rr_ratio` is calculated from `entry_price`, `stop_loss`, `take_profit` (direction-aware for LONG/SHORT)
- `entry_date` / `exit_date` are filled automatically if missing
- statistics use only `closed` trades: `winRate = wins / closed * 100`, `avgRR = average(rr_ratio)` formatted as `1:xx`, `profitFactor = grossProfit / grossLoss`

### Trading Systems
| Method | Path | Description |
|---|---|---|
| POST | `/api/trading-systems/` | Create trading system |
| GET | `/api/trading-systems/` | List systems |
| GET | `/api/trading-systems/{id}` | Get system |
| PUT | `/api/trading-systems/{id}` | Partially update system |
| DELETE | `/api/trading-systems/{id}` | Delete system |

### Skills
| Method | Path | Description |
|---|---|---|
| POST | `/api/skills/` | Add skill |
| GET | `/api/skills/` | List skills |
| GET | `/api/skills/{id}` | Get skill |
| PUT | `/api/skills/{id}` | Partially update skill |
| DELETE | `/api/skills/{id}` | Delete skill |

### Notes
| Method | Path | Description |
|---|---|---|
| POST | `/api/notes/` | Create note |
| GET | `/api/notes/` | List notes (pinned first) |
| GET | `/api/notes/{id}` | Get note |
| PUT | `/api/notes/{id}` | Partially update note |
| DELETE | `/api/notes/{id}` | Delete note |

## 🔒 Security

- Passwords hashed with bcrypt (10 rounds)
- JWT authentication with configurable secret and expiry
- All resources are scoped to the authenticated user
- Secrets (`.env`, `DATABASE_URL`, deploy hook) are never committed
- CORS restricted to local dev origins; production frontend and API share the same origin

## 📄 License

MIT License
