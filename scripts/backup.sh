#!/usr/bin/env bash
# Weekly off-vendor backup: dump with a read-only role, encrypt, upload to R2, keep the last 8.
# Env: BACKUP_DATABASE_URL, BACKUP_PASSPHRASE, R2_BUCKET, AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY, R2_ENDPOINT
set -euo pipefail
stamp=$(date -u +%Y-%m-%d)
file="devproof-${stamp}.dump"
pg_dump --format=custom --no-owner --no-privileges --schema=public --schema=auth "$BACKUP_DATABASE_URL" -f "$file"
openssl enc -aes-256-cbc -pbkdf2 -iter 200000 -salt -in "$file" -out "$file.enc" -pass env:BACKUP_PASSPHRASE
rm "$file"
aws s3 cp "$file.enc" "s3://$R2_BUCKET/weekly/$file.enc" --endpoint-url "$R2_ENDPOINT"
# Retention: keep the newest 8 dumps.
aws s3 ls "s3://$R2_BUCKET/weekly/" --endpoint-url "$R2_ENDPOINT" | awk '{print $4}' | sort | head -n -8 | while read -r old; do
  [ -n "$old" ] && aws s3 rm "s3://$R2_BUCKET/weekly/$old" --endpoint-url "$R2_ENDPOINT"
done
echo "backup $file.enc uploaded"
# Restore: openssl enc -d -aes-256-cbc -pbkdf2 -iter 200000 -in X.enc -out X.dump -pass env:BACKUP_PASSPHRASE && pg_restore -d "$URL" X.dump
