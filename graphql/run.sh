#!/usr/bin/env bash
# Ehitab ja käivitab Hekta GraphQL-serveri ühe käsuga: ./run.sh  (port: PORT, vaikimisi 4000)
exec bash "$(dirname "$0")/scripts/run.sh" "$@"
