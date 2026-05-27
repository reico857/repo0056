#!/bin/bash
set -e

PGDATA=/var/lib/postgresql/data

if [ ! -s "$PGDATA/PG_VERSION" ]; then
    echo "Initializing PostgreSQL data directory..."
    gosu postgres initdb
fi

echo "Starting PostgreSQL..."
gosu postgres pg_ctl -D "$PGDATA" -o "-c listen_addresses='127.0.0.1'" -w start

until pg_isready -h 127.0.0.1 -p 5432 -U postgres; do
    echo "Waiting for PostgreSQL to start..."
    sleep 1
done

echo "Configuring PostgreSQL users and database..."

gosu postgres psql -v ON_ERROR_STOP=1 -c "ALTER USER postgres WITH PASSWORD 'password123';"

if ! gosu postgres psql -tAc "SELECT 1 FROM pg_roles WHERE rolname = 'admin'" | grep -q 1; then
    gosu postgres psql -v ON_ERROR_STOP=1 -c "CREATE ROLE admin WITH LOGIN PASSWORD 'password123' CREATEDB;"
fi

if ! gosu postgres psql -tAc "SELECT 1 FROM pg_database WHERE datname = 'nest_schema'" | grep -q 1; then
    gosu postgres createdb -O admin nest_schema
fi

cd /app

echo "Running Prisma migrations..."
npx prisma db push

echo "Seeding database..."
npx prisma db seed

echo "Starting NestJS application..."
exec node dist/src/main.js
