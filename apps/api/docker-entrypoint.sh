#!/bin/sh
set -e

echo "[alex-joyeria-api] Ejecutando migraciones PostgreSQL..."
node dist-scripts/scripts/migrate.js

echo "[alex-joyeria-api] Verificando seed inicial idempotente..."
node dist-scripts/scripts/seed.js

echo "[alex-joyeria-api] Iniciando servidor NestJS..."
exec node dist/main.js
