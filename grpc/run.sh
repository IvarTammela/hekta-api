#!/usr/bin/env bash
# Ehitab ja käivitab Hekta gRPC-serveri ühe käsuga: ./run.sh  (port: PORT, vaikimisi 50051)
exec bash "$(dirname "$0")/scripts/run.sh" "$@"
