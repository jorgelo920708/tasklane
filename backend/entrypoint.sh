#!/bin/sh
set -eu

# A newly mounted volume is owned by root; only initialization needs that UID.
if [ "$(id -u)" = "0" ]; then
  mkdir -p /keys
  chown app:app /keys
  chmod 700 /keys
  exec gosu app "$@"
fi

exec "$@"
