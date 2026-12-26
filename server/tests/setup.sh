#!/usr/bin/env bash
# npm run api:test - tests the first-time setup page's API on real MySQL, with throw-away databases,
# a throw-away MySQL user and a copy of the server without .env. Your own data is not touched.
set -u
unset DATABASE_URL
SERVER=$(cd "$(dirname "$0")/.." && pwd); X=${XAMPP:-/c/xampp}
A=$(mktemp -d); T=$(cygpath -m "$A"); mkdir -p "$A"/{server/storage/files,server/storage/media,server/prisma,src,tmp}
cp -r "$SERVER"/{public,src,bin} "$A/server/"; cp -r "$SERVER/prisma/migrations" "$A/server/prisma/"; cp -r "$SERVER/../src/data" "$A/src/"
M="$X/mysql/bin/mysql.exe -u root -h 127.0.0.1"
CLEAN="drop database if exists maktabad_setuptest; drop database if exists maktabad_setupother; drop user if exists mk_setuptest@localhost, mk_setuptest@'127.0.0.1'"
pid=; trap 'kill $pid 2>/dev/null; $M -e "$CLEAN"; rm -rf "$A"' EXIT
$M -e "$CLEAN; create database maktabad_setupother; create table maktabad_setupother.users (id int); insert into maktabad_setupother.users values (7);" || exit 1
for h in localhost 127.0.0.1; do $M -e "create user mk_setuptest@'$h' identified by 'p@s:s/w#\"%41 \$x'; grant all on maktabad_setuptest.* to mk_setuptest@'$h'" || exit 1; done
cd "$X/php"
./php.exe -d error_log= -d upload_tmp_dir="$T/tmp" -S 127.0.0.1:8195 -t "$T/server/public" "$T/server/public/index.php" >"$A/8195.log" 2>&1 & pid=$!
for i in $(seq 30); do curl -s -m 2 http://127.0.0.1:8195/api/setup >/dev/null && break; sleep .3; done
timeout 60 node "$(cygpath -m "$SERVER")/tests/setup.test.mjs" http://127.0.0.1:8195 "$T/server" "$(cygpath -m "$X")"; code=$?
# Prisma must accept the tables the setup page made
if [ $code = 0 ]; then
  (cd "$SERVER" && DATABASE_URL="mysql://root:@127.0.0.1:3306/maktabad_setuptest" timeout 60 node node_modules/prisma/build/index.js migrate status 2>&1 | grep -i "up to date") || { echo "FAIL prisma does not accept the tables"; code=1; }
fi
grep -hiE "warning|fatal" "$A/8195.log" | head
exit $code
