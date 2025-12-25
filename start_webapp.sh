#!/bin/bash
# ============================================
# 🚀 JSON Schema Generator Web App Launcher
# ============================================

# Detect the directory of this script (project root)
PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
APP_FILE="$PROJECT_DIR/webapp.py"
REQ_FILE="$PROJECT_DIR/requirements.txt"
VENV_DIR="$PROJECT_DIR/venv"

echo "🚀 JSON Schema Generator Web App"
echo "================================="
echo ""

# --- Verify Python installation ---
if ! command -v python3 &>/dev/null; then
    echo "❌ Python 3 is not installed. Please install Python 3 first."
    exit 1
fi

# --- Verify pip installation ---
if ! command -v pip3 &>/dev/null; then
    echo "❌ pip3 is not installed. Please install pip3 first."
    exit 1
fi

# --- Create virtual environment if needed ---
if [ ! -d "$VENV_DIR" ]; then
    echo "📦 Creating virtual environment..."
    python3 -m venv "$VENV_DIR"
    echo "✅ Virtual environment created"
else
    echo "✅ Virtual environment already exists"
fi

# --- Activate environment ---
echo "🔧 Activating virtual environment..."
source "$VENV_DIR/bin/activate"

# --- Upgrade pip silently ---
python -m pip install --upgrade pip >/dev/null 2>&1

# --- Kill any existing servers ---
echo "🔄 Killing running servers..."
for PORT in 3333 5000; do
    if lsof -ti:$PORT >/dev/null; then
        echo "   🔄 Killing process on port $PORT..."
        lsof -ti:$PORT | xargs kill -9 2>/dev/null || true
    fi
done
pkill -f "python.*$APP_FILE" 2>/dev/null || true
echo "✅ All running servers stopped."
echo ""

# --- Install dependencies ---
if [ -f "$REQ_FILE" ]; then
    echo "📦 Installing dependencies..."
    pip install -r "$REQ_FILE"
else
    echo "⚠️  Warning: $REQ_FILE not found — skipping dependency install."
fi
echo ""

# --- Check that app exists ---
if [ ! -f "$APP_FILE" ]; then
    echo "❌ Error: $APP_FILE not found in $PROJECT_DIR"
    deactivate
    exit 1
fi

# --- Start the web app ---
echo "🌐 Starting web application..."
echo "📱 Open your browser and go to: http://localhost:3333"
echo "🛑 Press Ctrl+C to stop the server"
echo ""

python "$APP_FILE"
