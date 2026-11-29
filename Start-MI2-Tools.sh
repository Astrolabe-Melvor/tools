#!/bin/sh
# Astrolabe Tools. Linux and Steam Deck: run "sh Start-MI2-Tools.sh" (or chmod +x it once and double-click).
cd "$(dirname "$0")" || exit 1
NODE=node
[ -x ./node ] && NODE=./node
if ! "$NODE" --version >/dev/null 2>&1; then
  echo "Node.js is not installed. Install it (Fedora: sudo dnf install nodejs), or put the Linux 'node' program from https://nodejs.org next to this script."
  exit 1
fi
"$NODE" server.js "$@"
