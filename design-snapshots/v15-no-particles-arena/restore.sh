#!/bin/bash
# Восстановление дизайна v15-no-particles-arena
set -e

SNAP_DIR="$(cd "$(dirname "$0")" && pwd)"
FRONTEND_DIR="$(cd "$SNAP_DIR/../../frontend" && pwd)"

echo "🔄 Восстанавливаю дизайн v15-no-particles-arena из:"
echo "   $SNAP_DIR"
echo "   → $FRONTEND_DIR"
echo ""

cp "$SNAP_DIR/src/App.vue" "$FRONTEND_DIR/src/App.vue"
cp "$SNAP_DIR/src/views/LoginView.vue" "$FRONTEND_DIR/src/views/LoginView.vue"
cp "$SNAP_DIR/src/components/three/TradingScene3D.vue" "$FRONTEND_DIR/src/components/three/TradingScene3D.vue"
cp "$SNAP_DIR/src/components/three/Background3D.vue" "$FRONTEND_DIR/src/components/three/Background3D.vue"
cp "$SNAP_DIR/src/components/layout/AppLayout.vue" "$FRONTEND_DIR/src/components/layout/AppLayout.vue"
cp "$SNAP_DIR/src/assets/styles/main.css" "$FRONTEND_DIR/src/assets/styles/main.css"
cp "$SNAP_DIR/root/tailwind.config.js" "$FRONTEND_DIR/tailwind.config.js"
cp "$SNAP_DIR/root/index.html" "$FRONTEND_DIR/index.html"

echo "✅ Дизайн v15-no-particles-arena восстановлен!"
echo "   Vite HMR применит изменения автоматически."
