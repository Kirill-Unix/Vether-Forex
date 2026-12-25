# Vether Forex

Professional trading journal platform with stunning 3D visuals and comprehensive tracking tools.

![Vether Forex](https://img.shields.io/badge/Vether-Forex-6c5ce7?style=for-the-badge)
![Vue](https://img.shields.io/badge/Vue-3.4-4FC08D?style=flat-square&logo=vue.js)
![FastAPI](https://img.shields.io/badge/FastAPI-0.109-009688?style=flat-square&logo=fastapi)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-15-336791?style=flat-square&logo=postgresql)

## ✨ Features

- **🎯 Trading System** — Document your strategy, entry/exit rules, and risk management
- **📊 Trading Journal** — Track every trade with detailed analytics
- **🎓 Skills Tracker** — Monitor your trading skills development with progress tracking
- **📝 Notes** — Capture insights, ideas, and market observations
- **🎨 Stunning 3D UI** — Beautiful black-purple design with animated Three.js background
- **📈 Dashboard** — Real-time statistics and performance overview

## 🚀 Tech Stack

### Backend
- **FastAPI** — Modern Python web framework
- **PostgreSQL** — Robust relational database
- **SQLAlchemy** — SQL toolkit and ORM
- **JWT** — Secure authentication

### Frontend
- **Vue 3** — Progressive JavaScript framework
- **Three.js** — 3D graphics and animations
- **Tailwind CSS** — Utility-first CSS framework
- **Pinia** — State management
- **Vite** — Next generation frontend tooling

## 📋 Prerequisites

- Python 3.9+
- Node.js 18+
- Docker & Docker Compose (for PostgreSQL)

## 🛠️ Installation

### 1. Clone the repository

```bash
cd ~/VetherForex
```

### 2. Start PostgreSQL with Docker

```bash
docker-compose up -d
```

### 3. Setup Backend

```bash
cd backend

# Create virtual environment
python3 -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Start the server
uvicorn app.main:app --reload
```

Backend will be available at `http://localhost:8000`
API docs at `http://localhost:8000/docs`

### 4. Setup Frontend

```bash
cd frontend

# Install dependencies
npm install

# Start development server
npm run dev
```

Frontend will be available at `http://localhost:5173`

## 📖 Usage

1. **Register** — Create your account at the login page
2. **Dashboard** — View your trading statistics and recent activity
3. **Trading System** — Document your trading strategy and rules
4. **Journal** — Log your trades with entry/exit prices, P&L, and notes
5. **Skills** — Track your trading skills development
6. **Notes** — Capture market insights and ideas

## 🎨 Design

Vether Forex features a stunning black-purple theme with:
- Animated 3D particle background (Three.js)
- Glassmorphism UI elements
- Smooth transitions and animations
- Responsive design for all devices

## 🔒 Security

- JWT-based authentication
- Password hashing with bcrypt
- CORS protection
- Secure API endpoints

## 📝 API Endpoints

### Authentication
- `POST /api/auth/register` — Register new user
- `POST /api/auth/login` — Login
- `GET /api/auth/me` — Get current user

### Trading Systems
- `POST /api/trading-systems/` — Create trading system
- `GET /api/trading-systems/` — Get all systems
- `PUT /api/trading-systems/{id}` — Update system
- `DELETE /api/trading-systems/{id}` — Delete system

### Trades
- `POST /api/trades/` — Log new trade
- `GET /api/trades/` — Get all trades
- `GET /api/trades/stats/summary` — Get trade statistics
- `PUT /api/trades/{id}` — Update trade
- `DELETE /api/trades/{id}` — Delete trade

### Skills
- `POST /api/skills/` — Add skill
- `GET /api/skills/` — Get all skills
- `PUT /api/skills/{id}` — Update skill
- `DELETE /api/skills/{id}` — Delete skill

### Notes
- `POST /api/notes/` — Create note
- `GET /api/notes/` — Get all notes
- `PUT /api/notes/{id}` — Update note
- `DELETE /api/notes/{id}` — Delete note

## 🤝 Contributing

This is a personal project, but feel free to fork and customize!

## 📄 License

MIT License

## 🙏 Acknowledgments

- Three.js for the amazing 3D background
- Vue.js and FastAPI communities
- All traders who inspired this project

---

**Built with ❤️ for traders who value both functionality and aesthetics**
