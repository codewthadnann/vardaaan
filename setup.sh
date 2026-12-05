#!/usr/bin/env bash
set -euo pipefail

# Vardaan Edit Kit & Studio - One-command setup (Mac / Linux)
DIR="$(cd "$(dirname "$0")" && pwd)"

echo "=== Vardaan Edit Kit & Studio Setup ==="

# 1. Check Node.js 22+
if ! command -v node >/dev/null 2>&1; then
  echo "[ERROR] Node.js 22+ is required. Install from https://nodejs.org/"
  exit 1
fi
NODE_MAJOR=$(node -v | sed 's/^v//' | cut -d. -f1)
if [ "$NODE_MAJOR" -lt 22 ]; then
  echo "[ERROR] Node.js $(node -v) found, but 22+ is required. Upgrade from https://nodejs.org/"
  exit 1
fi
echo "[OK] Node.js $(node -v)"

# 2. Check FFmpeg
if command -v ffmpeg >/dev/null 2>&1; then
  echo "[OK] FFmpeg $(ffmpeg -version | head -n1 | awk '{print $3}')"
elif [ -x "$HOME/.local/node/bin/ffmpeg" ]; then
  echo "[OK] FFmpeg ($HOME/.local/node/bin/ffmpeg)"
else
  echo "[WARN] FFmpeg not found. Installing via npm (ffmpeg-static)..."
  npm install -g ffmpeg-static
fi

# 3. Check Python 3.9+ & install requirements
if ! command -v python3 >/dev/null 2>&1; then
  echo "[ERROR] Python 3.9+ is required."
  exit 1
fi
echo "[OK] Python $(python3 --version)"
python3 -m pip install --upgrade pip >/dev/null 2>&1 || true
python3 -m pip install -r "$DIR/requirements.txt"
echo "[OK] Python packages installed (pillow, numpy)"

# 4. Install skills into ~/.claude/skills
bash "$DIR/install.sh"

# 5. Optional self-test
if [ "${1:-}" = "--test" ]; then
  echo ""
  echo "Running self-test..."
  python3 "$DIR/selftest.py"
fi

echo ""
echo "Setup complete!"
echo "  - Run self-test:    python3 selftest.py"
echo "  - Start Studio UI:  cd studio && npm start"
echo "  - Use in Claude:    /vardaan-edit"
