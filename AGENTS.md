# Agent rules

These rules apply to future demo-building agents working in this repository.

## Planning

Plan with `skills/project-planning/SKILL.md` and keep the plan in `apps/<kebab-slug>/PLAN.md`.

## Scope of a demo run

A demo run only adds or updates files inside its own `apps/<kebab-slug>/`. Never touch other apps or root files. Never create a new repository.

## App requirements

Each app is self-contained and runs with `bun install && bun run dev`. Include `apps/<kebab-slug>/bunfig.toml` with `[install] minimumReleaseAge = 259200` before installing, and a short README.

## Pull requests

One pull request per demo. Every demo PR must include BOTH at least one screenshot AND at least one video of the running app. Not optional.

## Public repository

This repo is public: never commit secrets; use `.env.example` and fall back to sample data when a key is missing.
