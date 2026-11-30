#!/usr/bin/env bash
set -euo pipefail
expected="$1"
stage="$2"
[[ "$GITHUB_REF" == refs/heads/qa/maintenance-v62-drill ]] || exit 2
[[ "$expected" =~ ^[0-9a-f]{40}$ ]] || exit 2
[[ "$stage" == candidate || "$stage" == restored ]] || exit 2
mkdir -p qa-output
for i in $(seq 1 35); do
  gh api "repos/$GITHUB_REPOSITORY/commits/$expected/check-runs" > "qa-output/$stage-checks.json"
  if STAGE="$stage" node --input-type=module -e "import fs from 'node:fs';const s=process.env.STAGE,d=JSON.parse(fs.readFileSync('qa-output/'+s+'-checks.json'));const c=d.check_runs.find(x=>x.name==='Cloudflare Pages');if(!c||c.status!=='completed'||c.conclusion!=='success')process.exit(1);const url=c.output.summary.match(/https:\/\/[a-z0-9-]+\.pokemon-5nj\.pages\.dev/)?.[0];if(!url)process.exit(1);console.log(url);fs.writeFileSync('qa-output/'+s+'-url.txt',url);"; then break; fi
  sleep 15
done
test -s "qa-output/$stage-url.txt"
url=$(cat "qa-output/$stage-url.txt")
node scripts/deployment-evidence.mjs verify "$url" "$expected"
cp qa-output/deployment-verification.json "qa-output/$stage-verification.json"
printf '{"stage":"%s","commit":"%s","origin":"%s","pass":true}\n' "$stage" "$expected" "$url"
