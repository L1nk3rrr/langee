#!/bin/zsh
cd -- "${0:A:h}" || exit 1
if curl -fsS --max-time 1 http://127.0.0.1:4173/api/dashboard 2>/dev/null | /usr/bin/grep -q '"lessons"'; then
  open 'http://127.0.0.1:4173/'
  exit 0
fi
if ! node -e "require('node:sqlite')" >/dev/null 2>&1; then
  if [[ -s "${NVM_DIR:-$HOME/.nvm}/nvm.sh" ]]; then
    source "${NVM_DIR:-$HOME/.nvm}/nvm.sh"
    nvm use 24 --silent >/dev/null
  fi
fi
if ! node -e "require('node:sqlite')" >/dev/null 2>&1; then
  echo 'Для Caiet потрібен Node.js 24 або новіший.'
  exit 1
fi
node server.js &
caiet_pid=$!
trap 'kill "$caiet_pid" 2>/dev/null' EXIT
for n in {1..50}; do
  if curl -fsS http://127.0.0.1:4173/api/dashboard >/dev/null 2>&1; then
    open 'http://127.0.0.1:4173/'
    break
  fi
  sleep 0.1
done
wait "$caiet_pid"
