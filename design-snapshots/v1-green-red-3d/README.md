# Design Snapshot v1 — Green/Red 3D

**Дата фиксации:** 2026-12-25
**Описание:** «Кинематографичная» 3D-главная страница в стиле трейдинговой платформы.

## Что входит в версию

### Главная страница (вход/регистрация)
- Полноэкранная 3D-сцена `TradingScene3D.vue`:
  - 5 объёмных панелей с 3D-свечами (EUR/USD, XAU/USD, BTC/USDT, GBP/USD, US500)
  - зелёные бычьи / красные медвежьи свечи, неоновые ценовые линии (bloom)
  - кинематографичная камера — 7 ракурсов по кругу (как в промо-ролике)
  - 1800 частиц, сетка-пол, зелёные/красные источники света
  - параллакс от мыши
- Hero-блок слева: VETHER FOREX, бейдж «FOREX TRADING JOURNAL», 3 стат-карточки
- Glassmorphism-карточка входа/регистрации на русском
- Бегущая строка тикеров внизу — «живые» цены:
  - реальные курсы при загрузке (open.er-api.com) с fallback
  - тик каждые 2.2 сек, зелёная/красная подсветка изменения
  - накопленный % изменения со стрелками ▲/▼

### Палитра
| Токен | Цвет |
|-------|------|
| vether-bg | `#05070d` |
| vether-surface | `#0a1119` |
| vether-card | `#0e1622` |
| vether-border | `#1c2a3a` |
| vether-primary (бычий) | `#0ecb81` |
| vether-primary-light | `#35e0a1` |
| vether-accent (медвежий) | `#f6465d` |
| vether-warning | `#f0b90b` |

### Шрифты
- **Inter** — основной текст
- **JetBrains Mono** — цены, тикеры, числа

### Фоновый 3D для внутренних страниц
- `Background3D.vue` — 1600 частиц + wireframe-фигуры в зелёно-красной гамме

## Файлы снимка

```
v1-green-red-3d/
├── src/
│   ├── App.vue                              → frontend/src/App.vue
│   ├── views/LoginView.vue                  → frontend/src/views/LoginView.vue
│   ├── components/three/TradingScene3D.vue  → frontend/src/components/three/TradingScene3D.vue
│   ├── components/three/Background3D.vue    → frontend/src/components/three/Background3D.vue
│   ├── components/layout/AppLayout.vue      → frontend/src/components/layout/AppLayout.vue
│   └── assets/styles/main.css               → frontend/src/assets/styles/main.css
├── root/
│   ├── tailwind.config.js                   → frontend/tailwind.config.js
│   └── index.html                           → frontend/index.html
└── restore.sh                               — скрипт восстановления

```

## Как восстановить эту версию

```bash
bash ~/VetherForex/design-snapshots/v1-green-red-3d/restore.sh
```

После восстановления Vite HMR подхватит изменения автоматически (перезагрузка браузера не нужна, но можно обновить страницу).
