#!/bin/sh
set -eu
umask 077
mkdir -p sauvegardes
file="sauvegardes/elan-$(date -u +%Y%m%dT%H%M%SZ).dump"
dc() { docker compose --env-file "${ELAN_ENV:-.env}" -p "${ELAN_PROJECT:-elan-v4}" "$@"; }
set -C
dc exec -T db pg_dump -U elan -d elan -Fc --no-owner --no-acl --exclude-table-data=public.sessions --exclude-table-data=public.cache --exclude-table-data=public.cache_locks > "$file.tmp"
dc exec -T db pg_restore --list < "$file.tmp" >/dev/null
mv "$file.tmp" "$file"
echo "$file"
