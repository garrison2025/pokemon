#!/usr/bin/env bash
set -euo pipefail
repo="${GITHUB_REPOSITORY:?}"
run="${GITHUB_RUN_ID:?}"
mode="${1:?}"
title='[Maintenance] Semi-monthly review required'
if [[ "${MAINTENANCE_DRILL:-}" == true ]]; then
  [[ "${GITHUB_REF:-}" == refs/heads/qa/maintenance-* ]] || exit 2
  title="[Maintenance QA] Isolated incident $run"
fi
existing=$(gh issue list --repo "$repo" --state open --limit 100 --json number,title --jq ".[] | select(.title == \"$title\") | .number")
if [[ "$mode" == fail ]]; then
  body="Maintenance failed or was cancelled. Review https://github.com/$repo/actions/runs/$run and its artifacts. No untested candidate may be promoted; inspect rollback status if needed."
  if [[ -n "$existing" ]]; then
    for issue in $existing; do gh issue comment "$issue" --repo "$repo" --body "$body"; done
  else
    gh issue create --repo "$repo" --title "$title" --body "$body"
  fi
elif [[ "$mode" == recover ]]; then
  for issue in $existing; do
    gh issue close "$issue" --repo "$repo" --comment "Recovered in successful maintenance run https://github.com/$repo/actions/runs/$run"
  done
else exit 2; fi
