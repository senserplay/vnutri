#!/bin/zsh
cd "${0:A:h}"
node server.mjs &
lab_server_pid=$!
trap 'kill "$lab_server_pid" 2>/dev/null' EXIT INT TERM
sleep 1
open 'http://localhost:4173'
wait "$lab_server_pid"
