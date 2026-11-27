#!/usr/bin/env bash
# Ehitab ja käivitab Hekta SOAP-serveri ühe käsuga: ./run.sh  (port: PORT, vaikimisi 8000)
exec bash "$(dirname "$0")/scripts/run.sh" "$@"
