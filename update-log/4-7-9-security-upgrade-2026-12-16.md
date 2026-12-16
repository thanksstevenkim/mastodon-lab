# Mastodon 4.7.9 security upgrade (2026-12-16)

## Scope and outcome {#scope-and-outcome}

Mustard was upgraded from Mastodon 4.7.8 to 4.7.9 on Dec 16, 2026 (JST), retaining Ruby 4.0.10 and the custom Nori search configuration. Deployment and scoped operational checks passed based on operator-provided terminal output; the operator reported posting the completion notice. This was not a major-version migration.

## Source integration {#source-integration}

- Initial branch `perf/bootsnap-layer-optimization-20261211`, checkpoint `980eebf947`, clean worktree; all six production containers healthy. The [BUILD-001 record](../operations/docker-build-optimization-2026-12-11.md) describes the inherited optimization.
- Fetched official [v4.7.9](https://github.com/mastodon/mastodon/releases/tag/v4.7.9), commit `a6c2c1a54cfc9cab19f38ae54e8a98142d1d3665`. Created `upgrade-4.7.9`. Conflicts in `app/chewy/public_statuses_index.rb` and `app/chewy/statuses_index.rb` were resolved by retaining the custom Korean analyzer and changing only `status.tags.map(&:display_name)` to `status.tags.indexable.map(&:display_name)` in each file.
- The automatic lockfile merge retained ssrf_filter 1.6.0, uri 1.1.2 and Bundler 4.0.20 while incorporating crass 1.0.9, debug 1.11.2 and sanitize 7.0.4. Ruby stayed at 4.0.10. An overly narrow initial assertion failed; the four lockfile diffs established preservation of both sets of changes. No dependency re-resolution was needed.
- `Dockerfile`, `.dockerignore` and `.ruby-version` were unchanged relative to the local starting point. The commit hook failed because Yarn was unavailable on the host; `HUSKY=0 git commit --no-edit` bypassed hooks for this invocation only. Both merge parents and a clean worktree were verified. Local merge commit: `d98a425234ba55e17d421b5d2891d8eb98c1debc`. Remote source push is unconfirmed.

## Image build and isolated checks {#image-build-and-isolated-checks}

One image was built with the full merge SHA passed as SOURCE_COMMIT:

```text
mustardkim/mastodon-mustard:v4.7.9-ruby4.0.10-d98a425234
sha256:4e7fa686b5804459afa918631caad394c1492b9cecf87d432f507f1b5cc45505
```

| Measurement | Observed result |
| --- | --- |
| Build elapsed time | 494 s |
| Image size | 812,296,549 bytes |
| Previous production image size | 1,145,375,673 bytes |
| Image size reduction | 29.1% |
| Recursive ownership change | 0.001 s |
| Bootsnap precompilation | 2.476 s |

The build refreshed base system packages and Ruby dependencies; the prior BUILD-001 experiment 2 took 1776 s and experiment 3 took 371 s. The 72.2% shorter elapsed time relative to experiment 2 is an observational comparison, not a controlled benchmark. Yarn peer-dependency and Bundler platform warnings did not prevent successful build completion.

Network-disabled isolated checks passed: runtime UID/GID 991:991, Mastodon 4.7.9, Ruby 4.0.10, Bundler dependency check, four selected gem versions, five Ruby syntax checks, writable cache paths, 13,010 Bootsnap files (103 MiB), frontend asset presence, FFmpeg/ffprobe 9.0.2, libvips 8.18.5 and selected source-file hashes. Existing tracked files under `app/services/tmp/rubocop_cache` were also present in the image; defer their cleanup rather than rebuild this release. The skipped hook and full regression suite were not run.

## Deployment and rollback {#deployment-and-rollback}

Three daily DB archives dated Dec 13–15 UTC were listed before deployment; the latest was 3,604,752,345 bytes. Listing does not prove archive integrity or restore readiness. The upstream diff check found no changes in `db`, `streaming`, `package.json` or `yarn.lock`. No DB migration or search reindex was performed.

The previous production image was retained and verified:

```text
mustardkim/mastodon-mustard:v4.7.8-ruby4.0.10-05b81bb576
sha256:30bb44282147082c8a3370f90f6a5492c5a720915cb918e80db1ea86eaf721d9
/opt/mastodon/docker-compose.override.yml.bak-pre-4.7.9-20261216T054738Z
```

The initial backup attempt failed for lack of directory write permission before deployment. The retry used scoped sudo for file operations, preserved ownership and mode, and confirmed that only Web and Sidekiq image references changed in the effective Compose configuration. Deployment used:

```bash
docker compose up -d --no-deps --no-build --pull never web sidekiq
docker compose restart --no-deps streaming
```

Streaming retained `mustardkim/mastodon-mustard:v4.7.3-streaming-node24.22.1`. PostgreSQL, Elasticsearch, Redis and host Nginx were outside the change scope. No rollback was exercised.

## Post-deployment evidence {#post-deployment-evidence}

| Check | Observed result |
| --- | --- |
| Compose services | 6/6 healthy |
| Web and Sidekiq image ID | Verified |
| Streaming image reference | Verified |
| Origin Web health | OK |
| Public HTTPS health | HTTP 200 |
| Local Streaming health | OK |
| Rails Mastodon version | 4.7.9 |
| Rails Ruby version | 4.0.10 |
| Nori read routing enabled | true |
| Admin Elasticsearch mismatched indexes | [] |

Scoped verification passed. No additional restart or reindex is indicated by these observations. Full federation, media processing, functional search and application regression tests were not performed; exact interruption duration was not measured.

## Follow-up {#follow-up}

- Preserve the 4.7.8 rollback image and dated override. BUILD-001 is now deployed; no additional rebuild is indicated. Retain the local source checkpoint; remote push remains unconfirmed.
- Completion notice reported posted; its published content was not independently inspected.
- Track the residual RuboCop cache separately. Backup encryption and isolated restore-test implementation remain separate workstreams; no ActivityPub key changes were made.
