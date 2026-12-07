# CI workflows

Four workflows run from this directory. All are active.

| Workflow | File | Triggers | What it gates |
|---|---|---|---|
| **Test** | `test.yml` | push to `main`, `develop`, `copilot/**`, `release/**`; pull requests to `main`, `develop`, `release/**` | Install, build, server/client/cli tests, source checks, migration-safety and doc-index gates. Node 24. |
| **Security Vulnerability Scanning** | `security-scan.yml` | push to `main`, `develop`, `feature/*`, `security/*`; pull requests to `main`, `develop`; nightly at 02:00 UTC | Dependency audit, container scan, secret scan, CodeQL/Semgrep. A scheduled run reads the default branch's copy of the file. |
| **Build and Push Docker Images** | `docker-hub.yml` | push to `main`; tags matching `v*` | Builds the frontend and backend images and pushes them to Docker Hub. |
| **Dependency versions published** | `deps-published.yml` | pull requests that change a lockfile or `scripts/check-published-deps.mjs` | Asks the registry whether every version the PR adds actually exists. |

There is no `build.yml`, `lighthouse-ci.yml` or `staging-deployment.yml`; those
names are historical. The Test workflow already builds the client and server, and
performance checks are manual until a working Lighthouse job is restored.

Branch protection requires the `test (24.x)` check. A renamed matrix version
renames the required check, so change both together.
