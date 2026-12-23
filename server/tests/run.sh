#!/usr/bin/env bash
# npm run api:test - tests the whole API on real MySQL (it must be running), using a
# throw-away database (maktabad_apitest) and a copy of the server. Your own data is not touched.
set -u
SERVER=$(cd "$(dirname "$0")/.." && pwd); X=${XAMPP:-/c/xampp}
A=$(mktemp -d); T=$(cygpath -m "$A"); mkdir -p "$A"/{server,src,tmp}
cp -r "$SERVER"/{public,src,bin} "$A/server/"; mkdir -p "$A"/server/storage/{files,media}; cp -r "$SERVER/../src/data" "$A/src/"
M="$X/mysql/bin/mysql.exe -u root -h 127.0.0.1"
export DATABASE_URL="mysql://root:@127.0.0.1:3306/maktabad_apitest" ADMIN_EMAIL=admin@maktabad.test ADMIN_PASSWORD=test-only-admin CORS_ORIGINS=https://localhost
export MAIL_DEMO=0 SMTP_USER= SMTP_PASSWORD= MAIL_FROM=books@maktabad.test
pids=(); trap 'kill "${pids[@]}" 2>/dev/null; $M -e "drop database if exists maktabad_apitest"; rm -rf "$A"' EXIT
$M -e "drop database if exists maktabad_apitest" || exit 1
(cd "$SERVER" && node node_modules/prisma/build/index.js migrate deploy 2>&1 | tail -1) || exit 1
cd "$X/php"; P="./php.exe -d error_log= -d upload_tmp_dir=$T/tmp"
$P "$T/server/bin/seed.php" >/dev/null && $P "$T/server/bin/seed.php" || exit 1
# 8191 demo payments on, 8192 off (and no email), 8193 a second server for "two clicks at once"
for x in 8191:1 8192:0 8193:1; do
  mail=smtp://127.0.0.1:8194; [ "$x" = 8192:0 ] && mail=
  SMTP_URL=$mail PAYMENTS_DEMO=${x#*:} $P -d upload_max_filesize=200M -d post_max_size=210M -S 127.0.0.1:${x%:*} -t "$T/server/public" "$T/server/public/index.php" >"$A/${x%:*}.log" 2>&1 & pids+=($!)
done
for i in $(seq 30); do curl -sf -m 2 http://127.0.0.1:8193/api/state >/dev/null && break; sleep .3; done
timeout 60 node "$(cygpath -m "$SERVER")/tests/api.test.mjs" http://127.0.0.1:8191 http://127.0.0.1:8192 http://127.0.0.1:8193; code=$?
grep -hiE "warning|fatal|exception" "$A"/819*.log | head
exit $code
