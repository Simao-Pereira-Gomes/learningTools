# Branching

- `main` changes only through a pull request. Direct pushes, force pushes and deletion are blocked by the GitHub ruleset `protect-main`, for admins too.
- Branch from an up-to-date `main`, named `feat/`, `fix/`, `chore/`, `docs/`, `refactor/`, `test/` followed by a short slug, or `ticket/<issue-number>-<slug>`. Tool-generated `claude/` and `worktree-agent-` branches are also accepted.
- `npm install` installs the Husky hooks in `.husky/`; run it in each new clone and worktree. They reject commits on `main` and badly named branches, then run Prettier on staged files, `npm run check` and `npm run test`.
