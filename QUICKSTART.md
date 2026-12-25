# 🚀 Quick Start Guide

## Первый запуск (5 минут)

### 1. Запустите PostgreSQL
```bash
cd ~/VetherForex
docker-compose up -d
```

### 2. Запустите Backend (в первом терминале)
```bash
cd ~/VetherForex/backend
python3 -m venv venv
source venv/bin/activate  # Windows: venv\Scripts\activate
pip install -r requirements.txt
uvicorn app.main:app --reload
```

Backend запущен на http://localhost:8000

### 3. Запустите Frontend (во втором терминале)
```bash
cd ~/VetherForex/frontend
npm install
npm run dev
```

Frontend запущен на http://localhost:5173

### 4. Откройте браузер
Перейдите на http://localhost:5173 и создайте аккаунт!

---

## 📁 Структура проекта

```
VetherForex/
├── backend/              # FastAPI backend
│   ├── app/
│   │   ├── models/      # Database models
│   │   ├── schemas/     # Pydantic schemas
│   │   ├── routes/      # API endpoints
│   │   └── utils/       # Utilities
│   └── requirements.txt
├── frontend/            # Vue 3 frontend
│   ├── src/
│   │   ├── components/  # Vue components
│   │   ├── views/       # Pages
│   │   ├── stores/      # Pinia stores
│   │   └── three/       # 3D background
│   └── package.json
└── docker-compose.yml   # PostgreSQL
```

---

## 🎨 Основные возможности

### 1. Dashboard
- Общая статистика торговли
- Win rate, total P&L, average R:R
- Recent trades
- Quick actions

### 2. Trading System
- Документация стратегии
- Entry/Exit rules
- Risk management
- Notes

### 3. Trading Journal
- Логирование сделок
- Pair, direction, entry/exit prices
- P&L tracking
- Notes и mistakes

### 4. Skills Tracker
- Отслеживание навыков
- Level (1-10)
- Progress (0-100%)
- Categories

### 5. Notes
- Быстрые заметки
- Categories и tags
- Pinned notes
- Rich content

---

## 🔧 Полезные команды

### Backend
```bash
# Запустить сервер
uvicorn app.main:app --reload

# API документация
open http://localhost:8000/docs
```

### Frontend
```bash
# Development server
npm run dev

# Build for production
npm run build
```

### Database
```bash
# View logs
docker-compose logs postgres

# Stop database
docker-compose down

# Reset database
docker-compose down -v
docker-compose up -d
```

---

## 🎯 Первые шаги в приложении

1. **Регистрация** — Создайте аккаунт
2. **Trading System** — Опишите свою стратегию
3. **First Trade** — Запишите первую сделку в Journal
4. **Skills** — Добавьте навыки для отслеживания
5. **Notes** — Сохраните важные инсайты

---

## 🐛 Troubleshooting

### Backend не запускается
```bash
# Проверьте PostgreSQL
docker-compose ps

# Перезапустите database
docker-compose restart postgres
```

### Frontend не запускается
```bash
# Очистите кэш
rm -rf node_modules package-lock.json
npm install
```

### Порт занят
```bash
# Измените порт в vite.config.js
server: {
  port: 3000  # или любой другой
}
```

---

## 📞 Поддержка

Если возникли проблемы:
1. Проверьте логи backend/frontend
2. Убедитесь что PostgreSQL запущен
3. Проверьте что все зависимости установлены

---

**Happy Trading! 📈💰**
