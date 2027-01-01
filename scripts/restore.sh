#!/bin/sh
# Restauration dans une base neuve uniquement, avant le démarrage de l’API.
set -eu
file=${1:?Indique le fichier .dump}
test -r "$file"
dc() { docker compose --env-file "${ELAN_ENV:-.env}" -p "${ELAN_PROJECT:-elan-v4}" "$@"; }
dc up -d --wait db
dc exec -T db pg_restore --list < "$file" >/dev/null
count=$(dc exec -T db psql -U elan -d elan -Atc "select count(*) from pg_tables where schemaname='public'")
if [ "$count" != 0 ]; then
 echo "Restauration refusée. Utilise une base vierge dans un projet distinct." >&2
 exit 1
fi
dc exec -T db pg_restore -U elan -d elan --no-owner --no-acl --single-transaction --exit-on-error < "$file"
echo "Base restaurée. Démarre les autres services."
