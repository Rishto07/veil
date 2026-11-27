# Agent worktrees (multi-agent organization)

POSEIDON (integration commander) keeps `main` buildable and commits the baseline. Independent
agent worktrees are prepared (non-destructive; no branch reset/force-push; nothing discarded).

## Ownership

- **ZEUS** (Claude Code): `src/core/`, `tests/unit/core/`, `docs/ENGINE_API.md`
- **ATHENA** (Antigravity): `src/components/`, `src/styles/`, `src/assets/`, UI tests
- **OLYMPUS** (Codex): `tests/e2e/`, `tests/security/`, `tests/fixtures/`, `docs/audit/`
- **POSEIDON**: `src/app/`, `src/hooks/`, `src/workers/`, `src/services/`, `src/contracts/`,
  config, deps, integration tests, build/deploy, docs, release.

## Created worktrees (already created from baseline `main`)

```sh
# from repo root
git worktree add .worktrees/zeus    -b agent/zeus
git worktree add .worktrees/athena  -b agent/athena
git worktree add .worktrees/olympus -b agent/olympus

# inside each worktree:
cd .worktrees/zeus    && npm ci
cd .worktrees/athena  && npm ci
cd .worktrees/olympus && npm ci
```

Contracts are shared source of truth (`src/contracts/`); changes coordinated explicitly. `.worktrees/` is gitignored.

## In this session

No separate ZEUS/ATHENA/OLYMPUS agents were running; POSEIDON implemented + integrated while
honoring ownership and not overwriting others' work. Worktrees above are ready for independent
agents to branch from baseline.

## Non-destructive git policy

No `git reset`, no `--force-push`, no branch deletion, no discarding uncommitted work.
