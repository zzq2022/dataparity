---
name: release-mcp-package
description: >-
  Standard release, CI, npm OIDC Trusted Publishing, GitHub Release, Official MCP Registry,
  and Glama workflow for all npm MCP servers and agent CLI packages in LIVE/mcp-cli/
  (open-sdr, dataparity, cite-path, agentsensor-mcp, agenttrial). Use whenever bumping a
  version, preparing or cutting a release, publishing to npm or the Official MCP Registry,
  updating release/CI workflows, or debugging a failed release.
---

# Release & Pipeline Runbook (`LIVE/mcp-cli/`)

All 5 packages in `LIVE/mcp-cli/` share one standardized, zero-secret GitHub Actions pipeline:
**Git tag `vX.Y.Z`** → **Verify & build** → **npm OIDC Trusted Publish (`--provenance`)** → **GitHub Release** → **Official MCP Registry (`github-oidc`)** *(for the 4 MCP repos)* → **Glama** *(Auto-Release, then check the version matches npm: step 4b)*.

## Non-Negotiable Rules

1. **Always ask Arif first** before bumping a version, creating a tag, publishing to npm / MCP Registry, or pushing to GitHub.
2. **Never run `npm publish` locally.** Releases publish from GitHub Actions via npm OIDC Trusted Publishing (`node-version: '24'`, `npm@^11.5.1`, `--provenance --access public`) with zero stored `NPM_TOKEN`.
3. **Never rename the release workflow filename.** npm Trusted Publisher is bound to the exact filename configured on npmjs.com:
   - `open-sdr`, `dataparity`, `cite-path`, `agenttrial` → `.github/workflows/release.yml`
   - `agentsensor-mcp` → `.github/workflows/publish.yml`
4. **Never add `.smithery.mcpb` bundles.** Smithery is not used; build only the standard Claude Desktop `.mcpb` bundle where applicable (`open-sdr`, `cite-path`).
5. **Keep CI actions on Node 24-native versions** (`actions/checkout@v7`, `actions/setup-node@v7`) and keep `mcp-publisher validate` + metadata sync checks in `ci.yml` on all MCP repos.

---

## Package Map & Version Files to Sync

Every file listed for a repo **must** carry the exact same `X.Y.Z` version before tagging `vX.Y.Z`:

| Repo | npm Package | Release Workflow | MCP Registry (`mcp-registry.yml`) | Files That Must Match `X.Y.Z` |
| :--- | :--- | :--- | :--- | :--- |
| `open-sdr` | `opensdr-mcp` | `release.yml` | Yes (`io.github.arif-js/opensdr-mcp`) | `package.json`, `package-lock.json`, `server.json` (`version` & `packages[0].version`), `mcpb/manifest.json` |
| `dataparity` | `dataparity` | `release.yml` | Yes (`io.github.arif-js/dataparity`) | `package.json`, `package-lock.json`, `server.json` (`version` & `packages[0].version`), `src/interfaces/mcp/server.ts`, `src/interfaces/cli/index.ts` |
| `cite-path` | `citepath` | `release.yml` | Yes (`io.github.arif-js/citepath`) | `package.json`, `package-lock.json`, `server.json` (`version` & `packages[0].version`) |
| `agentsensor-mcp` | `agentsensor-mcp` | `publish.yml` | Yes (`io.github.arif-js/agentsensor`) | `package.json`, `package-lock.json`, `server.json` (`version` & `packages[0].version`) |
| `agenttrial` | `agenttrial` | `release.yml` | N/A *(CLI only)* | `package.json`, `package-lock.json` |

*(For MCP repos, also confirm `package.json` `mcpName` == `server.json` `name` and `package.json` `name` == `server.json` `packages[0].identifier`.)*

---

## Step-by-Step Release Procedure

### 1. Pre-flight (before bumping)
- Confirm a clean working tree on `main` (`git status`, `git pull --ff-only`).
- Ask Arif to confirm the target semver bump (`patch`, `minor`, or `major`).
- Run the repo's full local verification suite:
  - `open-sdr`: `npm run lint && npm run typecheck && npm test && npm run build && npm run check:pack && npm run build:mcpb`
  - `dataparity`: `npm run lint && npm run typecheck && npm test && npm run build`
  - `cite-path`: `npm run lint && npm run typecheck && npm test && npm run build && npm run test:e2e && npm run eval:fixtures && npm audit --omit=dev --audit-level=high`
  - `agentsensor-mcp`: `npm run lint && npm run typecheck && npm run build && npm test`
  - `agenttrial`: `npm run build && npm test && npm run demo`

### 2. Bump & Sync Versions
1. Bump `package.json` + `package-lock.json`:
   ```bash
   npm version X.Y.Z --no-git-tag-version
   ```
2. Update every other version file listed in the **Package Map** table above (`server.json` both fields, `mcpb/manifest.json`, `dataparity` CLI/MCP constants).
3. Update `CHANGELOG.md` if the repo maintains one (e.g. `open-sdr` reads `## [X.Y.Z]` from `CHANGELOG.md` for release notes).
4. Re-run the repo's local verification suite. For the 4 MCP repos, also validate `server.json`:
   ```bash
   mcp-publisher validate
   ```

### 3. Commit, Tag & Push (only after Arif approves)
```bash
git add -A
git commit -m "chore: release vX.Y.Z"
git tag vX.Y.Z
git push origin main --tags
```

### 4. Verify the Automated Pipeline
Watch the GitHub Actions run triggered by `vX.Y.Z` (`gh run list --limit 3`):
1. **Version sync check** passes (`tag == package.json == server.json`).
2. **Build & tests** pass.
3. **npm OIDC Trusted Publish** succeeds (idempotent — skips if `X.Y.Z` is already on npm).
4. **GitHub Release** `vX.Y.Z` is created/updated (with `.tgz`, `.mcpb`, `SHA256SUMS` where configured).
5. **MCP Registry job** (`mcp-registry.yml`) waits for npm CDN propagation and publishes `server.json` via GitHub OIDC.
6. Confirm live:
   - `npm view <pkg> version` returns `X.Y.Z`
   - For MCP repos: `curl -s "https://registry.modelcontextprotocol.io/v0/servers?search=arif-js"` includes the server
   - **Glama** must show the same version as npm. Always do step 4b.

### 4b. Check Glama matches npm (required after every release)
Arif wants Glama to pick up new releases on its own, with the same version as npm. A release is not done until this check passes. Servers on Glama: `opensdr-mcp`, `dataparity`, `agentsensor`, `citepath`, `seekpack`. AgentTrial is not an MCP server and is not on Glama.

1. Open `https://glama.ai/mcp/servers/arif-js/<server>/admin/releases` (needs Arif's signed in browser) and read the **Auto-Release** switch. If it is **off**, do step 4c instead. If you can't open the page, ask Arif.
2. If it is **on**, do not build or release by hand. Wait. Past automatic builds started 2 to 2.5 hours after the GitHub Release, and Glama's queue can add more time.
3. Compare the versions:
   ```bash
   npm view <pkg> version
   curl -sL https://glama.ai/mcp/servers/arif-js/<server> | grep -oE 'version[\\", ]+[0-9]+\.[0-9]+\.[0-9]+' | head -1
   ```
   Then confirm on `/admin/releases` that `X.Y.Z` is **Latest**, and that its build test log shows `serverInfo` version `X.Y.Z`.
4. Tell Arif the result with both version numbers, and write it in the project's `STATUS.md`. If you can't wait for Glama, write the check as an open follow up there, so the next agent does it.
5. If Glama shows a different version, or nothing new after 6 hours, stop and tell Arif. Do not press **Make Release** while Auto-Release is on.

Rules that keep the versions equal:
- **Never release by hand while Auto-Release is on.** Glama then releases the same version twice and makes up a new number. This is how agentsensor `0.1.4` and dataparity `0.3.3` appeared on Glama only. Glama versions can't be deleted or reused.
- **Pinned commit SHA** must be empty while Auto-Release is on. A pin ships old code under the new number.
- **Build steps** must build from source (`npm ci`, `npm run build`), never install a fixed npm version.
- Create the GitHub Release only after npm publish succeeds. The release workflows already do this.

### 4c. Release on Glama by hand (only if Auto-Release is off)
1. Only start when `npm view <pkg> version` already shows `X.Y.Z` and the GitHub Release `vX.Y.Z` exists.
2. Open `https://glama.ai/mcp/servers/arif-js/<server>/admin/dockerfile`.
3. Set **Pinned commit SHA** to the full commit of tag `vX.Y.Z` (`git rev-parse vX.Y.Z^{commit}`), and check the build steps rule above.
4. Press **Build** once. Do not press it again while a build is running.
5. When the test shows Success, check its log shows `serverInfo` version `X.Y.Z`.
6. Press **Make Release**, set Version to `X.Y.Z` (Glama suggests a wrong number), and publish.
7. Check `/admin/releases` shows `X.Y.Z` as Latest, and tell Arif.
8. Before anyone turns Auto-Release on, clear the pin and save it with **Build**.

### 5. Post-Release Docs Sync
- Update the package's version row in `Web & Others/STATUS.md` and `Web & Others/AGENTS.md`.
- Add a session log entry to the project's `STATUS.md`.

---

## Troubleshooting & Recovery

- **`mcp-registry` failed after npm publish succeeded** (e.g. `server.json` schema error or npm CDN timeout):
  - Do **not** bump npm again if the published npm tarball already contains the matching `mcpName`.
  - Fix `server.json` on `main`, push, and re-run only the registry job:
    ```bash
    gh workflow run mcp-registry.yml --ref main
    ```
- **`mcp-registry` rejected because `mcpName` was missing on npm**:
  - Ensure `"mcpName": "io.github.arif-js/<repo>"` is in `package.json`, bump a patch version, and cut a new `vX.Y.Z` tag.
- **First-time npm OIDC failure on a package** (e.g. `agenttrial`):
  - Confirm Trusted Publisher is configured on `npmjs.com → <package> → Settings → Trusted Publisher → GitHub Actions` with exact owner `arif-js`, repo name, and workflow filename (`release.yml` or `publish.yml`).
- **`cite-path` CI failed on `Dependency audit`**:
  - Run `npm audit fix`, verify `npm audit --omit=dev --audit-level=high` exits `0`, re-run tests/e2e/evals, and commit `package-lock.json`.
