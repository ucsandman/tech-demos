# Plan: agent-browser food bank demo

## Goal

Show how agent-browser's `--observe` option reveals what each browser action actually did, including a failure the mock portal hides behind a success message.

## Single-user MVP

A local Bun app with three pieces:

1. A mock food-bank portal on localhost with clearly fictional surplus lots and pickup sites.
2. A scripted agent (no LLM) that drives a real, pinned `agent-browser` against that portal in a fresh isolated session and allocates lots to sites.
3. A one-screen dashboard: start the run, then inspect each step's screenshot, accessibility snapshot, and `--observe` result (page delta plus network).

Hidden-failure scenario: one assignment paints "Assigned successfully" in the portal while `POST /portal/api/assign` returns HTTP 500. The dashboard flags that step because `--observe` recorded the failed request.

## Out of scope

LLM calls, API keys, auth, real websites, databases, multi-user state, git hooks.

## Outcome-oriented tasks

1. **Plan and scaffold.** Expand this plan. Add `bunfig.toml` with `[install] minimumReleaseAge = 259200` before any install. Scaffold Vite + React, then shadcn/ui. Pin `agent-browser`.
2. **Mock portal.** Serve fictional lots and sites. Successful assigns persist in memory. One designated lot returns 500 after the UI already showed success.
3. **Scripted agent.** Fresh `--session` per run, `--allowed-domains` limited to loopback, `--json --observe` on every page-changing command. Capture screenshot + snapshot after each step. Parse real CLI JSON; never fake observation payloads.
4. **Dashboard.** Start/reset, live step list, screenshot, accessibility tree, observation (delta + network failed/pending/pageErrors). Make the hidden failure obvious next to the portal's success copy.
5. **Hidden-failure test.** Unit-test the detector against a real-shaped observation fixture (page success + `network.failed`).
6. **Docs and run.** README covers `bun install && bun run dev` and the one-time `agent-browser install`. Verify a real run locally.

## Stack

| Choice | Rationale |
| --- | --- |
| Bun | Repo default runtime, package manager, and script runner. |
| Vite + React | Official scaffold; one-screen dashboard does not need Next.js or TanStack Start. |
| Bun.serve | Same process can host the mock portal, run API, SSE, and screenshots. |
| shadcn/ui (Nova) | Compact, prebuilt dashboard chrome without custom primitives. |
| `agent-browser@0.45.1` | Current npm latest as of 2026-12-15; exact pin. `--observe` is a global flag on page-mutating commands. |

`--observe` contract (from current docs): `agent-browser --observe click @e3` (or `AGENT_BROWSER_OBSERVE=1`). JSON reply adds `data.observation` with the `snapshot --delta` body (`full` / `unchanged` / `delta`) plus, when network is allowed, `data.observation.network` (`waitedMs`, `settled`, `requests`, `pending`, `failed`, `pageErrors`).

Session isolation: `--session <fresh-id>` per run. Domain lock: `--allowed-domains "127.0.0.1,localhost"`.

## Layout

```
apps/agent-browser-food-bank/
  PLAN.md
  README.md
  bunfig.toml
  package.json
  portal/                 mock HTML/CSS/JS + in-memory assign API
  src/server/             Bun.serve, run orchestration, SSE
  src/agent/              scripted agent-browser driver + observe parser
  src/dashboard/          Vite React UI
  tests/                  hidden-failure detection
```

## Testing

- `bun test` for hidden-failure detection (critical logic).
- Manual/real run: start dashboard, execute allocation, confirm the failed assign is visible in `--observe` output.

## Deferred

- LLM-driven allocation
- Recording video inside the dashboard (PR walkthrough video is separate)
- Persisting runs across process restarts
- Auth, real food-bank systems, multi-user
