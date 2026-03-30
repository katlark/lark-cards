#!/usr/bin/env sh
set -eu

export HOST="${HOST:-0.0.0.0}"
export PORT="${PORT:-3000}"
export DATABASE_URL="${DATABASE_URL:-file:/data/lark-cards.db}"

mkdir -p /data

./node_modules/.bin/prisma migrate deploy

exec ./node_modules/.bin/react-router-serve ./build/server/index.js
