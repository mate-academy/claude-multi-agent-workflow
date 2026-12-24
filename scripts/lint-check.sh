#!/usr/bin/env bash
set -euo pipefail

if [ -d "course-api" ] && [ -f "course-api/package.json" ]; then
  npm --prefix course-api run --silent lint || true
fi
