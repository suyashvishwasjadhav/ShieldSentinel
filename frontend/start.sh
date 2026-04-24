#!/usr/bin/env bash
set -euo pipefail

# -- Aesthetic Config --
PURPLE='\033[0;35m'
GREEN='\033[0;32m'
CYAN='\033[0;36m'
NC='\033[0m'
BOLD='\033[1m'

echo -e "${PURPLE}${BOLD}>>> ShieldSentinel Frontend Starter${NC}"

# Navigate to frontend directory
cd "$(dirname "$0")"

# Check node_modules
if [ ! -d "node_modules" ]; then
    echo -e "${CYAN}First time setup: Installing dependencies...${NC}"
    npm install
fi

echo -e "${CYAN}Releasing port 9998...${NC}"
lsof -ti:9998 | xargs kill -9 2>/dev/null || true

echo -e "${GREEN}Starting React/Vite server on port 9998 (STRICT)...${NC}"
# Force port 9998 matches the new system architecture and strictPort prevents fallback
npm run dev -- --port 9998 --strictPort
