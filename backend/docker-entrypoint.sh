#!/bin/sh
# Brings the database up to date, then starts the server given as arguments.
set -e
alembic upgrade head
python -m app.seed.loader
exec "$@"
