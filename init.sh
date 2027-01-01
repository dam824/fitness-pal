#!/bin/sh
set -eu
umask 077
file=.env
port=8792
secure=true
case "${1:-}" in
  --qa) file=.env.qa; port=8793; secure=false ;;
  '') ;;
  *) echo "Utilisation : sh init.sh [--qa]" >&2; exit 1 ;;
esac
if [ -e "$file" ]; then echo "Configuration existante conservée."; exit 0; fi
command -v openssl >/dev/null
app=$(openssl rand -base64 32)
db=$(openssl rand -hex 32)
setup=$(openssl rand -hex 8)
if [ "$file" = .env.qa ]; then setup=''; fi
set -C
{
  echo "ELAN_PORT=$port"
  echo 'ELAN_BIND=127.0.0.1'
  echo "ELAN_HTTPS=$secure"
  echo "APP_KEY=base64:$app"
  echo "DB_PASSWORD=$db"
  echo "ELAN_SETUP=$setup"
  if [ "$file" = .env.qa ]; then
    echo 'ELAN_COOKIE=elan_qa_session'
    echo 'ELAN_ATTEMPTS=200'
  fi
} > "$file"
echo "Conserve $file en lieu sûr. Le code ELAN_SETUP sert à créer le premier compte sur le NAS."
