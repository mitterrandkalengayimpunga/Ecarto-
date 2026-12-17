#!/usr/bin/env bash
# Lance les migrations et les tests SQL sur une base Postgres LOCALE et jetable.
# Jamais sur le projet Supabase réel.
#
# Prérequis : un Postgres local (psql) et un utilisateur qui peut créer une base.
# Usage : npm run test:sql
#   Variables possibles : PGHOST, PGUSER, PGPORT (sinon valeurs par défaut de psql).
set -euo pipefail

cd "$(dirname "$0")/.."
BASE="ecarto_test_$$"
PSQL=(psql -X -q -v ON_ERROR_STOP=1 -o /dev/null)

nettoyer() { dropdb --if-exists "$BASE" >/dev/null 2>&1 || true; }
trap nettoyer EXIT

createdb "$BASE"
"${PSQL[@]}" -d "$BASE" -f supabase/tests/_supabase_local.sql
for m in supabase/migrations/*.sql; do
  echo "Migration : $m"
  "${PSQL[@]}" -d "$BASE" -f "$m"
done

echec=0
for t in supabase/tests/[!_]*.sql; do
  echo "Test : $t"
  if ! "${PSQL[@]}" -d "$BASE" -f "$t"; then
    echec=1
  fi
done

if [ "$echec" -ne 0 ]; then
  echo "ÉCHEC : au moins un test SQL a échoué."
  exit 1
fi
echo "Tous les tests SQL passent."
