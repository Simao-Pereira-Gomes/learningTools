#!/bin/sh
# Rejects commits on main and on branches that do not follow the naming rule.
# A detached HEAD (rebase, bisect) is left alone.
branch=$(git symbolic-ref --quiet --short HEAD) || exit 0

case "$branch" in
  main)
    echo "Commits to main are not allowed. Start a branch: git switch -c feat/<slug>" >&2
    exit 1 ;;
  feat/?*|fix/?*|chore/?*|docs/?*|refactor/?*|test/?*|ticket/[0-9]*-?*|worktree-agent-?*|claude/?*)
    exit 0 ;;
esac

echo "Branch '$branch' does not follow the naming rule." >&2
echo "Use feat/, fix/, chore/, docs/, refactor/, test/ or ticket/<number>-<slug>." >&2
echo "Rename it: git branch -m <new-name>" >&2
exit 1
