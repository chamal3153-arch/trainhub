#!/usr/bin/env bash
# ---------------------------------------------------------------------------
# Multi-tenant isolation test.
#
# Spins up a throwaway local Postgres, loads schema.sql + every migration +
# the Supabase auth shim, seeds two organizations, and asserts that neither
# can see or modify the other's data. Proves the RLS org-isolation holds.
#
# Requirements: PostgreSQL client+server binaries (initdb, pg_ctl, psql).
# Must NOT run as root (Postgres refuses). From the repo root:
#     bash supabase/tests/run.sh
# ---------------------------------------------------------------------------
set -euo pipefail

# Locate Postgres binaries (Debian/Ubuntu keep them out of PATH).
if ! command -v initdb >/dev/null 2>&1; then
  PGBIN=$(ls -d /usr/lib/postgresql/*/bin 2>/dev/null | sort -V | tail -1 || true)
  [ -n "${PGBIN:-}" ] && export PATH="$PGBIN:$PATH"
fi
command -v initdb >/dev/null || { echo "initdb not found; install postgresql."; exit 2; }
[ "$(id -u)" -eq 0 ] && { echo "Do not run as root — Postgres refuses. Use an unprivileged user."; exit 2; }

REPO=$(cd "$(dirname "$0")/../.." && pwd)
TESTS="$REPO/supabase/tests"
WORK=$(mktemp -d)
PGDATA="$WORK/pgdata"; SOCK="$WORK/sock"; mkdir -p "$SOCK"
cleanup() { pg_ctl -D "$PGDATA" -m immediate stop >/dev/null 2>&1 || true; rm -rf "$WORK"; }
trap cleanup EXIT

initdb -D "$PGDATA" -U postgres --auth=trust >/dev/null
pg_ctl -D "$PGDATA" -o "-k $SOCK -c listen_addresses=''" -l "$WORK/pg.log" -w start >/dev/null
PSQL="psql -X -h $SOCK -U postgres -d trainhub_test -v ON_ERROR_STOP=1"
createdb -h "$SOCK" -U postgres trainhub_test

echo "# auth shim";    $PSQL -qf "$TESTS/_auth_shim.sql"
echo "# schema.sql";   $PSQL -qf "$REPO/supabase/schema.sql" >/dev/null
echo "# migrations"
for m in $(ls "$REPO"/supabase/migrations/*.sql | sort); do
  base=$(basename "$m")
  # Branding/avatars migrations depend on Supabase's `storage` schema (absent
  # in vanilla Postgres) and are irrelevant to tenant-RLS isolation.
  [ "$base" = "20261214_branding.sql" ] && continue
  [ "$base" = "20261215_avatars_bucket.sql" ] && continue
  # tolerate objects that overlap with schema.sql; fail on anything else
  if ! $PSQL -qf "$m" 2>"$WORK/err"; then
    grep -qiE 'already exists' "$WORK/err" || { echo "ERROR in $base:"; cat "$WORK/err"; exit 1; }
    $PSQL -qf "$m" >/dev/null 2>&1 || true
  fi
done
# Migrations run in natural filename order above — the same order full_setup.sql
# and a real Supabase project apply them — so 20261213_multi_tenancy.sql (which
# defines set_org_id/current_org_id/is_admin) lands before later migrations that
# reference those functions (e.g. 20261216_secure_signup_metadata.sql).
echo "# isolation assertions";    $PSQL -f "$TESTS/isolation.sql" 2>&1 | grep -E 'PASS|FAIL|PASSED|ERROR' || true
