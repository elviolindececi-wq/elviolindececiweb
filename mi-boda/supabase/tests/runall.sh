#!/bin/bash
# Arranca Postgres local (si no corre) y ejecuta las suites de seguridad sobre todas las migraciones.
sudo -n rm -f /tmp/pg/data/postmaster.pid 2>/dev/null
psql -h /tmp/pg -p 5544 -U postgres -Atc "select 1" >/dev/null 2>&1 || { sudo -n -u postgres /usr/lib/postgresql/16/bin/pg_ctl -D /tmp/pg/data -o "-p 5544 -k /tmp/pg" -l /tmp/pg/log start >/dev/null; sleep 2; }
P="psql -h /tmp/pg -p 5544 -U postgres"; M=/home/claude/evdc-web/mi-boda/supabase
reset(){ $P -qc "drop database if exists pwe" && $P -qc "create database pwe" && $P -d pwe -q -f /home/claude/pwe/stub.sql 2>/dev/null
 $P -d pwe -qc "alter default privileges in schema public revoke all on tables from anon, authenticated, service_role"
 for f in $(ls $M/0*.sql | sort); do $P -d pwe -q -v ON_ERROR_STOP=1 -f $f 2>&1 | grep -v NOTICE; done
 $P -d pwe -q -f /home/claude/pwe/test.sql >/dev/null 2>&1; }
for t in cases song_cases claim_cases welcome_cases payment_cases quote_cases; do reset; python3 /home/claude/pwe/$t.py | grep -E "FAIL|pruebas"; done
