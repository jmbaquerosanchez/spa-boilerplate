#!/usr/bin/env bash
# Configures on GitHub the repository of a project created from this template. It can run again:
# each step sets the same values.
#
# It needs the GitHub CLI, logged in with permission to administer the repository, and it runs from
# the clone, whose origin is the repository. main has to exist on GitHub already.
set -euo pipefail

repo=$(gh repo view --json nameWithOwner --jq .nameWithOwner)
echo "Configuring $repo"

# Only squash. The commit that lands on main takes the title of the PR as its subject, which is why
# CI checks that title with commitlint, and the messages of the commits of the branch as its body.
gh api --method PATCH "repos/$repo" --silent \
  -F allow_squash_merge=true \
  -F allow_merge_commit=false \
  -F allow_rebase_merge=false \
  -f squash_merge_commit_title=PR_TITLE \
  -f squash_merge_commit_message=COMMIT_MESSAGES \
  -F delete_branch_on_merge=true
echo "✓ Merging only with squash, with the title of the PR, and deleting the branch"

# main only advances through a PR that is up to date with it and has passed the jobs of
# .github/workflows. Also for the administrators: otherwise the protection would not apply to the
# owner of a personal repository.
protection='{
  "required_status_checks": {
    "strict": true,
    "checks": [
      { "context": "verify" },
      { "context": "lighthouse" },
      { "context": "pr-title" }
    ]
  },
  "enforce_admins": true,
  "required_pull_request_reviews": { "required_approving_review_count": 0 },
  "restrictions": null
}'
if output=$(gh api --method PUT "repos/$repo/branches/main/protection" \
  --silent --input - <<<"$protection" 2>&1); then
  echo "✓ main only advances through a PR with the CI jobs passed"
elif [ "$(gh repo view --json visibility --jq .visibility)" = PRIVATE ]; then
  echo "! main is not protected: on the free plan, GitHub only protects the branches of public"
  echo "  repositories. Run this script again when the repository is public."
else
  echo "$output" >&2
  exit 1
fi
