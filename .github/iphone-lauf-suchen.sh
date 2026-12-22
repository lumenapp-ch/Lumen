#!/usr/bin/env bash
# Sucht einen erfolgreichen iPhone-Lauf (iphone-build.yml) dieses Repos, dessen Stand Datei für Datei dem jetzigen
# entspricht (gleicher Git-Baum) und dessen Mac-Übersetzer noch da ist. Gibt «lauf=<Nummer>» aus, sonst «lauf=».
# Findet es nichts oder antwortet GitHub nicht, baut release.yml das iPhone neu.
set -uo pipefail
BAUM=$(git rev-parse 'HEAD^{tree}')
LAEUFE=$(gh api "repos/$GITHUB_REPOSITORY/actions/workflows/iphone-build.yml/runs?status=success&per_page=30" \
  --jq '.workflow_runs[] | select(.event == "push" or .event == "workflow_dispatch") | select(.head_repository.full_name == .repository.full_name) | [.id, .head_sha] | join(" ")') || LAEUFE=''
while read -r LAUF SHA; do
  [ -n "$LAUF" ] || continue
  [ "$(gh api "repos/$GITHUB_REPOSITORY/git/commits/$SHA" --jq .tree.sha 2>/dev/null)" = "$BAUM" ] || continue
  DA=$(gh api "repos/$GITHUB_REPOSITORY/actions/runs/$LAUF/artifacts" --jq '[.artifacts[] | select(.name == "mac-uebersetzer" and .expired == false)] | length' 2>/dev/null) || DA=0
  if [ "$DA" -gt 0 ] 2>/dev/null; then
    echo "iPhone-Lauf $LAUF hat genau diesen Stand geprüft" >&2
    echo "lauf=$LAUF"; exit 0
  fi
done <<< "$LAEUFE"
echo "Kein iPhone-Lauf mit genau diesem Stand, es wird neu gebaut" >&2
echo 'lauf='
