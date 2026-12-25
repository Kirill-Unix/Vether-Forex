# Design Snapshot v13 — Fast & Dramatic

**Дата:** 2026-12-25
**Изменения относительно v12:**
- Болид едет ровнее: разворот кузова следует за трассой почти мгновенно (`slerp dt*25` вместо dt*5 — убран занос/лаг в поворотах), крен уменьшен до ±0.06 (было ±0.18)
- Графики драматичнее: новая генерация свечей — `drift = bias * 0.55`, шум ±0.75 для трендовых (было ±1.3), ±1.2 для боковиков:
  - bias усилены: bull 1.9, crash −1.95, gold 1.55, btc 2.1, moon 2.05, crash2 −1.85
  - свечи почти монотонно растут/падают — сильные ралли и обвалы
- Быстрее переключения: сцены 2.2–2.8с (были 3.4–4.8), 15 сцен, цикл ~38с, средний кат ~2.5с
- DECK: chart → race trackside → chart → race low → chart → race chase → chart → leaderboard → chart → race trackside → chart → race wide (2.8) → podium → moon chart → chart
- Обостряющий буст: cap 0.055, factor 1.5 (для коротких сцен), чтобы успеть добраться до P1 к подиуму

Восстановление: `bash ~/VetherForex/design-snapshots/v13-fast-drama/restore.sh`
