#!/usr/bin/env bash
# Gera o card de compartilhamento a partir de scripts/og-card.svg.
set -euo pipefail
cd "$(dirname "$0")/.."
rsvg-convert -w 1200 -h 630 scripts/og-card.svg -o static/og.png
echo "Gerado static/og.png"
