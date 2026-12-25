# STATUS: dataparity

> Working state for agents. Read at the start of every session, update before you finish (session protocol: `../../../../AGENTS.md`). Lifecycle and deployment facts (track, live URL, host, published version) live in `../../../STATUS.md`, row **dataparity**. Durable rules live in `AGENTS.md`.

_Last updated: 2026-12-24 by Antigravity_

## Snapshot

| Field | Value |
| :--- | :--- |
| Stage | Live |
| Version | 0.3.4 (source: `package.json`) |
| Branch | main |
| Lifecycle row | `../../../STATUS.md` → dataparity |

## Current focus

- None set yet. Take it from Arif's request and record it here.

## In progress

- None recorded.

## Waiting on Arif

- None recorded.

## Next up

- None recorded.

## Known issues

- None recorded.

## Session log

### 2026-12-25 · Antigravity · ARM64 Docker image packaging
- Changed: added multi-stage `Dockerfile` (pure JS runtime, `--omit=optional` skips DuckDB, defaults to `mcp --http --host 0.0.0.0 --port 3000`), `.dockerignore`, and ignored `docker-dist/` in `.gitignore`.
- Verified: built `dataparity:0.3.4-arm64` (`linux/arm64`, ~63 MB) using domestic mirror `docker.1ms.run/library/node:22-alpine`; smoke-tested `--version`, `initialize`, and `tools/list` over Streamable HTTP under arm64 emulation; exported offline tar to `docker-dist/dataparity-0.3.4-arm64.tar`. Integration tests not run.

### 2026-12-24 · Antigravity · DuckDB optional
- Changed: `@duckdb/node-api` moved from `dependencies` to `optionalDependencies` (lockfile updated); `src/engines/duckdb.ts` no longer imports it at module load, only inside `open()`/`query()`, and a missing install raises `SourceError('UNSUPPORTED')` with an install hint. MCP server also answers `resources/templates/list` (empty) so clients like Cherry Studio stop reporting `Method not found`. README notes `npm ci --omit=optional`.
- Why: needed for an arm64 (Kylin) Docker image that only uses MySQL, without the DuckDB native binary.
- Verified: lint, typecheck, `npm test` (34/34), build pass; with `node_modules/@duckdb` moved aside, a MySQL source lists tables and a duckdb source returns the UNSUPPORTED hint. Integration tests not run.

### 2026-12-24 · Antigravity · Native Streamable HTTP MCP transport
- Changed: extracted `createMcpServer()` and added `startMcpHttpServer()` (stateless `StreamableHTTPServerTransport`, default `127.0.0.1:3000/mcp`, optional Bearer token via `--token` or `DATAPARITY_MCP_TOKEN`) in `src/interfaces/mcp/server.ts`; added CLI flags `--http`, `--host`, `--port`, `--path`, `--token` and `SIGINT`/`SIGTERM` shutdown in `src/interfaces/cli/index.ts`; added `test/unit/mcp-http.test.ts`; updated `README.md`.
- Verified: `npm run lint`, `npm run typecheck`, `npm test` (34/34), `npm run build` pass. Integration tests not run (no live databases).

### 2026-12-23 · Claude (Claude Code) · Glama version check rule
- Changed: synced the `release-mcp-package` skill. After every MCP release, agents must check that Glama shows the same version as npm (step 4b). This replaces the older rule to keep Auto-Release off.
- Verified: `sync_kits.sh --check` is clean. Docs only, no code change.

### 2026-12-23 · Claude (Claude Code) · Security dependency updates
- Changed: combined Dependabot PRs #2, #3, #4, #5, #6, #7, #8, #9 in one lockfile update. Updates cross-spawn, body-parser, hono, @hono/node-server and mysql2, plus dev tools vite, tinypool and vitest 5.
- Verified: lint, typecheck, build and tests pass; `npm audit` reports 0 vulnerabilities. No version bump: a fresh npm install of the published version already resolves the fixed versions.

### 2026-12-23 · Claude (Claude Code) · Release skill sync
- Changed: synced again. The Glama step now says new servers start with Auto-Release on, so switch it off before the first release.
- Changed: synced the `release-mcp-package` skill from the workspace master. The Glama step now says to check the build steps for a fixed npm version. Updated the GitHub description and topics.
- Verified: `sync_kits.sh --check` is clean. Docs only, no code change.

### 2026-12-23 · Claude (Claude Code) · Dependabot config
- Changed: added `.github/dependabot.yml` (weekly npm, monthly GitHub Actions, minor and patch updates grouped).
- Verified: YAML parses; no code changed. Dependabot starts once this is on the default branch.
- Follow ups: none.

### 2026-12-17 · Claude (Claude Duet) · Release 0.3.4
- Changed: bumped `package.json`, `package-lock.json` and `server.json` (both fields) to 0.3.4, with Arif's approval. No code changes since 0.3.2.
- Why: Glama made a 0.3.3 release on Dec 16 from the 0.3.2 code, and Glama can't reuse that name. Arif wants one version everywhere, so 0.3.4 goes to npm, the MCP Registry, GitHub and Glama. 0.3.3 exists only on Glama.
- Verified: `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`; built CLI prints 0.3.4.
- Release: `release.yml` by workflow_dispatch on main, then a manual Glama release (Auto-Release stays off).

### 2026-12-16 · Claude (Claude Duet) · Release 0.3.2
- Changed: bumped `package.json`, `package-lock.json` and `server.json` (both fields) to 0.3.2, with Arif's approval. No code changes since 0.3.1.
- Why: Glama refused to release the new build as 0.3.1 because its old Nov 18 release (built from 0.3.0 code) already holds that name. Arif wants one version everywhere, so 0.3.2 goes to npm, the MCP Registry, GitHub and Glama.
- Verified: `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`; built CLI prints 0.3.2.
- Release: `release.yml` by workflow_dispatch on main, then Glama Build & Release.
- Follow ups: update the `dataparity` row in `Web & Others/STATUS.md` to 0.3.2 (not reachable from this session).

### 2026-12-16 · Claude (Claude Duet) · Release 0.3.1
- Changed: bumped `package.json`, `package-lock.json` and `server.json` (both fields) to 0.3.1, with Arif's approval, so the version fix reaches users and npm matches Glama's 0.3.1 label.
- Verified: `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`; built CLI prints 0.3.1. Integration tests not run (no live databases); CI runs them.
- Release: run from `release.yml` by workflow_dispatch on main (a tag push from this environment is refused), which also creates the v0.3.1 tag and GitHub Release.
- Follow ups: superseded by 0.3.2 (see entry above).

### 2026-12-16 · Claude (Claude Duet) · Version read from package.json
- Changed: new `src/version.ts` reads the version from `package.json`; the MCP `serverInfo.version` and `dataparity --version` use it instead of a hand typed `0.3.0`. Added `test/unit/version.test.ts`.
- Why: Glama lists release 0.3.1 while npm and this repo are 0.3.0, and the typed in version could drift from `package.json` (as happened in agentsensor).
- Verified: `npm run lint`, `npm run typecheck`, `npm test` (31/31), `npm run build`; built CLI prints 0.3.0 and the MCP server reports 0.3.0. Integration tests not run (no live databases).
- Follow ups: released as 0.3.1 (see entry above).

### 2026-12-13 · Claude (Cowork) · Agent setup
- Changed: created this `STATUS.md` from git history and `Web & Others/STATUS.md`; other agent files touched: CLAUDE.md, GEMINI.md.
- Verified: not run (documentation only, no code changed).
- Follow ups: the open items above.
- Recent commits at setup time:
  - `2026-12-13 2221330 ci: standardize release/CI pipelines, upgrade actions to v7, validate server.json`
  - `2026-11-18 7e18c52 fix: correct schema difference expectation from 'removed:new_col' to 'added:new_col'`
  - `2026-11-18 d183f0e feat: update version to 0.3.0 and enhance MCP server tools with diff run and baseline management`
  - `2026-11-18 28f6595 chore: update version to 0.2.0 in server.json, index.ts, and server.ts`
  - `2026-11-18 53b9c1e chore: update version to 0.2.0 in package.json and package-lock.json`

## Earlier history

- None yet.
