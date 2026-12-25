# Design Snapshot v17 — Smooth Finish

**Дата:** 2026-12-25
**Изменения относительно v16:**
- Камера гонок сглажена: `camSmoothPos/camSmoothLook` exponential damping (pos dt*6, look dt*8), тряска уменьшена (0.04/0.03)
- Плавные переключения на таблице лидеров: `boardAnim` — каждая строка плавно скользит к новой позиции (ease dt*8), доска перерисовывается каждый кадр пока видна; drawBoard(standings, podium, rowPos)
- Финиш на самом прямом участке трассы: `findFinishU()` ищет участок с минимальной кривизной (окно ±0.06 lap); от него считаются гантри, стартовая линия, финиш-камера и стартовый сдвиг пелотона в `setupFinishPack` (startU = finishU − 0.41)
- Баннер победы на финише: 3D-панель «VETHER WINS · P1 · FINISH» над финишной линией, появляется в момент, когда наш болид выходит на P1 (в финишной сцене) с pop-анимацией (easeOutBack) и вспышкой

Восстановление: `bash ~/VetherForex/design-snapshots/v17-smooth-finish/restore.sh`
