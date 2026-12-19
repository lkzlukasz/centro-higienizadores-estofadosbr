#!/usr/bin/env bash
# Executa migrações + testes num Postgres local descartável.
# Uso: PGHOST=/tmp PGPORT=54329 PGUSER=postgres ./supabase/tests/run.sh
set -euo pipefail
cd "$(dirname "$0")/../.."
DB=cphe_test
psql -q -c "drop database if exists $DB" -c "create database $DB"
for f in supabase/tests/supabase_stub.sql supabase/migrations/*.sql; do
  psql -q -d $DB -v ON_ERROR_STOP=1 -f "$f"
done
psql -q -d $DB -v ON_ERROR_STOP=1 -f supabase/tests/rls_test.sql 2>&1 | grep -E 'NOTICE|ERROR|PASSARAM' | sed 's/.*NOTICE:  //'
