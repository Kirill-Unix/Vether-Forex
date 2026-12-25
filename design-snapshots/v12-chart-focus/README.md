# Design Snapshot v12 — Chart Focus

**Дата:** 2026-12-25
**Изменения относительно v11:**
- Трибуны выровнены по **нормали трассы** (perpendicular к tangent) на равном расстоянии (halfW + 8.5), равномерно по дуге (12 шт.) — стоят ровно и параллельно дороге
- Больше графиков:
  - Добавлены **4 фоновых графика-спутника** вокруг главного (USD/JPY H1, ETH/USDT M5, AUD/USD M15, DXY H4), scale 0.46–0.5, за главной панелью; на каждой графиковой сцене растут синхронно с главным
  - Добавлены 2 новых основных графика: `crash2` (GBP/USD·M15 -1.86%) и `side2` (USD/JPY·H1 ±0.38%) — чередуются в бакетах по `chartVariantTick`
- Перебалансирован DECK в пользу графиков (~63% времени): 8 графиковых сцен (3.8с каждая + moon 4.8с), 4 гоночные (2.4–4.2с), leaderboard 3.4с, podium 4.2с
- Порядок: chart → race trackside → chart → chart → race low → chart → leaderboard → chart → race chase → chart → race wide → podium → moon chart → chart
- updateChart/resetScene поддержали baseScale/basePos/baseRotY для спутников

Восстановление: `bash ~/VetherForex/design-snapshots/v12-chart-focus/restore.sh`
