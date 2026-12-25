# 🚀 Vether Forex — Quick Start

Краткая инструкция по локальному запуску и работе с проектом.

## 🐳 Локальный запуск (1 команда)

```bash
cd VetherForex
docker-compose up -d
```

Всё поднимается в Docker с hot-reload:

| Сервис | Адрес |
|---|---|
| Frontend (Vue) | http://localhost:5173 |
| Backend (FastAPI) | http://localhost:8000 |
| Swagger API docs | http://localhost:8000/docs |
| PostgreSQL | `localhost:5433` (user `vether`, db `vether_forex`) |

Открой http://localhost:5173 → зарегистрируйся → готово.

Остановить / перезапустить:

```bash
docker-compose down          # остановить
docker-compose restart       # перезапустить
docker-compose logs -f       # логи
```

## 🌐 Продакшн

## 🌐 Окружения

| Окружение | Ветка | URL | База Neon |
|---|---|---|---|
| **Production** | `main` | https://vether-forex.onrender.com | `neondb` |
| **Stage** | `stage` | https://vether-forex-stage.onrender.com | `vether_stage` |
| **Dev** | `dev` | https://vether-forex-dev.onrender.com | `vether_dev` |

Это три отдельных бесплатных Render Web Service (`vether-forex`, `vether-forex-stage`, `vether-forex-dev`) со своими `SECRET_KEY`, `DATABASE_URL` и изолированными данными в одном Neon-проекте `vether-forex` (регион Oregon).

### Что ещё настроено

- **Схема:** один контейнер на каждый сервис раздаёт и собранный Vue, и `/api/*`
- **Health check:** `/health`
- **Переменные окружения Render:** `DATABASE_URL` (своя база Neon, задаётся вручную), `SECRET_KEY` (генерируется), `ALGORITHM=HS256`, `ACCESS_TOKEN_EXPIRE_MINUTES=1440`
- **Локальная разработка:** ветка `dev`; стабильные изменения — `dev → stage → main`

### Почему Neon, а не Render Postgres

Бесплатная Render PostgreSQL живёт только 30 дней. Neon Free — бессрочно: 1 ГБ на проект, 100 CU-часов compute/мес, автосон через 5 минут простоя (данные остаются, просыпается сам).

## 🔁 CI/CD

Workflow: `.github/workflows/ci-cd.yml`

- Триггеры: `push` и `pull_request` в `main`, `stage`, `dev`, плюс ручной запуск `workflow_dispatch`
- **build** (все ветки): проверка backend (`python3 -m compileall backend/app`) + сборка frontend (`npm ci && npm run build`)
- **deploy** (после успешной сборки, по ветке):
  - `dev` → `deploy-dev` → секрет `RENDER_DEPLOY_HOOK_DEV` → https://vether-forex-dev.onrender.com
  - `stage` → `deploy-stage` → секрет `RENDER_DEPLOY_HOOK_STAGE` → https://vether-forex-stage.onrender.com
  - `main` → `deploy-prod` → секрет `RENDER_DEPLOY_HOOK` → https://vether-forex.onrender.com

То есть рабочий процесс:

```bash
git checkout dev
# ... изменения ...
git commit -m "feat: ..."
git push origin dev        # → авто-деплой на dev-среду

# проверено на dev → вливаем в stage → затем в main
```

и через пару минут версия на нужном окружении — вручную ничего нажимать не нужно.

## 📁 Структура проекта

```
VetherForex/
├── backend/                  # FastAPI + SQLAlchemy
│   ├── app/
│   │   ├── models/           # users, trades, trading_systems, skills, notes
│   │   ├── schemas/          # Pydantic-схемы (Update — с Optional полями)
│   │   ├── routes/           # auth, trades, trading_systems, skills, notes
│   │   ├── utils/auth.py     # JWT + bcrypt
│   │   └── main.py           # роуты, CORS, раздача статики SPA
│   └── requirements.txt
├── frontend/                 # Vue 3 + Pinia + Router + Three.js + Tailwind
│   ├── src/
│   │   ├── components/       # layout, dashboard, three/, common/
│   │   ├── views/            # Login, Dashboard, Statistics, Journal, Skills, Notes, TradingSystem
│   │   ├── stores/auth.js
│   │   ├── i18n.js           # RU/EN переводы
│   │   └── router/
│   └── package.json
├── .github/workflows/ci-cd.yml
├── Dockerfile                # production: сборка frontend → Python-образ
├── docker-compose.yml        # локальная разработка
├── render.yaml               # Render Blueprint
├── design-snapshots/         # история версий 3D-дизайна
└── QUICKSTART.md
```

## 🎨 Возможности

- **Auth** — регистрация/логин, JWT + bcrypt
- **Dashboard** — последние сделки, быстрые действия, ссылка на статистику
- **Statistics** — детальная статистика:
  - пресеты периода (`Всё время`, `Этот месяц`, `Прошлый месяц`, `30 дней`, `7 дней`), выбор месяца и произвольный диапазон `С / По`
  - интерактивная кривая доходности: наведение/клик по точке — карточка сделки (пара, направление, вход/выход, лот, R:R, P&L, накопленный P&L, заметка)
  - кольцевая диаграмма win/loss/безубыток
  - бары P&L по парам и по месяцам (внутри одного месяца — по дням), клик по столбцу фильтрует период
  - LONG/SHORT, лучшая/худшая сделка, средняя прибыль/убыток, профит-фактор
- **Trading System** — стратегия и правила; повторное сохранение обновляет существующую систему
- **Journal** — сделки; `status`, `outcome` и `rr_ratio` считаются автоматически из P&L и цен
- **Skills** — навыки с уровнем 1–10 и прогрессом 0–100%
- **Notes** — заметки с категориями, тегами; закреплённые сверху
- **RU/EN** — переключатель языка на всех страницах (сохраняется в `localStorage`)
- **Мобильная версия** — выезжающее меню (гамбургер), сворачиваемый сайдбар на десктопе, скролл таблиц и графиков, адаптивные модалки
- **3D** — анимированная сцена гонки на логине и статичный 3D-фон со свечами и параллаксом от мыши внутри приложения

## 🔧 Полезные команды

```bash
# Frontend production build локально
cd frontend && npm run build

# Production Docker-образ
docker build -t vether-forex .
docker run -p 8080:8000 -e DATABASE_URL="postgresql://..." -e SECRET_KEY="change-me" \
  -e ALGORITHM=HS256 -e ACCESS_TOKEN_EXPIRE_MINUTES=1440 vether-forex

# Сбросить локальную БД
docker-compose down -v && docker-compose up -d

# Проверка health на проде
curl https://vether-forex.onrender.com/health
```

## 🐛 Troubleshooting

- **Render free засыпает** после 15 минут без трафика — первый запрос после паузы занимает до ~50 секунд (плюс просыпается Neon), дальше быстро.
- **`docker-compose up -d` не поднимает frontend** — проверь `VITE_API_PROXY_TARGET=http://backend:8000` в `docker-compose.yml`.
- **Изменения не попали на прод** — проверь вкладку **Actions** в GitHub: workflow должен быть зелёным; если упал `deploy` — проверь секрет `RENDER_DEPLOY_HOOK` в настройках репозитория.
- **Нужно вручную передеплоить** — Render → сервис `vether-forex` → **Manual Deploy → Deploy latest commit**.

---

**Happy Trading! 📈**
