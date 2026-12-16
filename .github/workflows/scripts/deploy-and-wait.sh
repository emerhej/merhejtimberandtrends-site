#!/usr/bin/env bash
# Starts the GitHub Pages deploy of main and waits for it to finish, so a request's reply on its
# issue can say whether the website really updated. Pushes made with the workflow token don't
# start other workflows, which is why the deploy is started here.
#
#   GH_TOKEN=... bash .github/workflows/scripts/deploy-and-wait.sh
#
# Writes url=<deploy run address> to $GITHUB_OUTPUT when set. Exits non-zero if the deploy fails or
# can't be found. A deploy that is cancelled because a newer one replaced it in the queue is
# followed to that newer one, which publishes the same commit or a later one.
set -uo pipefail

since=$(date -u -d '-30 seconds' +%Y-%m-%dT%H:%M:%SZ 2>/dev/null || date -u -v-30S +%Y-%m-%dT%H:%M:%SZ)
out=$(gh workflow run pages.yml --ref main 2>&1) || { echo "$out"; echo "Could not start the deploy."; exit 1; }
echo "$out"
id=$(grep -oE '/actions/runs/[0-9]+' <<<"$out" | grep -oE '[0-9]+$' | tail -1)

# Older gh versions don't print the new run's address: look it up.
for _ in $(seq 1 20); do
  [ -n "$id" ] && break
  sleep 3
  id=$(gh run list --workflow pages.yml --event workflow_dispatch --limit 10 --json databaseId,createdAt \
    --jq "[.[] | select(.createdAt >= \"$since\")] | last | .databaseId // empty")
done
[ -n "$id" ] || { echo "Could not find the deploy run."; exit 1; }

for _ in 1 2 3; do
  url="$GITHUB_SERVER_URL/$GITHUB_REPOSITORY/actions/runs/$id"
  [ -n "${GITHUB_OUTPUT:-}" ] && echo "url=$url" >> "$GITHUB_OUTPUT"
  echo "Waiting for $url"
  gh run watch "$id" --interval 10 > /dev/null
  conclusion=$(gh run view "$id" --json conclusion --jq .conclusion)
  echo "Deploy finished: $conclusion"
  [ "$conclusion" = success ] && exit 0
  [ "$conclusion" = cancelled ] || exit 1
  # Replaced in the queue by a newer deploy: follow that one.
  next=$(gh run list --workflow pages.yml --limit 10 --json databaseId,createdAt \
    --jq "[.[] | select(.createdAt >= \"$since\" and .databaseId > $id)] | last | .databaseId // empty")
  [ -n "$next" ] || exit 1
  id=$next
done
exit 1
