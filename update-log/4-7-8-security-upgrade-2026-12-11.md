# Mastodon 4.7.8 security upgrade (2026-12-11)

## Scope and outcome {#scope-and-outcome}

Mustard was upgraded from Mastodon 4.7.7 to 4.7.8 on Dec 11, 2026 (JST), retaining Ruby 4.0.10 and custom Nori-backed Korean search. Deployment and scoped operational verification completed based on operator-provided terminal output. The operator reported posting the completion notice. This is a maintenance update within the 4.7 series, not a major-version migration.

The [official release](https://github.com/mastodon/mastodon/releases/tag/v4.7.8) was published on Dec 10 UTC (Dec 11 JST). The release information retrieved by the operator includes an open redirect fix ([GHSA-38fc-4fgh-83hr](https://github.com/mastodon/mastodon/security/advisories/GHSA-38fc-4fgh-83hr)), restrictions on quote policy changes and revocation by non-functional users, forwarding FEP-8b32 Object Integrity Proofs, a vendored VCDI 2.0 JSON-LD context and dependency updates. The fetched [upstream comparison](https://github.com/mastodon/mastodon/compare/v4.7.7...v4.7.8) also included a Redis credential parsing fix.

## Source integration and image build {#source-integration-and-image-build}

- All six Compose services were healthy before deployment; public health returned HTTP 200; 3.2T filesystem space was available.
- Initial local branch `upgrade-4.7.7`, commit `672c514c81`, clean working tree. Official tag `v4.7.8` resolved to `5abde8da5a790f6009a13b9399f38fc4839d25e9`.
- Created `upgrade-4.7.8`; merged without conflicts. Staged diff check passed: 14 upstream commits, 26 files changed, 270 insertions and 181 deletions.
- Ruby references remained at 4.0.10; six tracked Nori files remained. No staged Nori, Featured Tag, search-index or database migration path changes were reported.
- Local source checkpoint: `05b81bb576`. The prescribed commit command bypassed local Git hooks for this invocation; full automated tests and source-branch remote push are not confirmed.

One new image was built and verified:

```text
mustardkim/mastodon-mustard:v4.7.8-ruby4.0.10-05b81bb576
sha256:30bb44282147082c8a3370f90f6a5492c5a720915cb918e80db1ea86eaf721d9
```

The isolated, network-disabled image check confirmed base Mastodon 4.7.8, Ruby 4.0.10, three Nori source files, `lib/json-ld/safe_rdf.rb`, `config/initializers/json_ld_vcdi2.rb`, FFmpeg/ffprobe 9.0.2 and libvips 8.18.5. Image size was 1,145,375,673 bytes versus 1,120,350,955 bytes previously. File presence is not a functional regression test.

The inspected Streaming-related paths between upstream 4.7.3 and 4.7.8 showed only a change to the main Dockerfile. The existing custom Streaming image was retained and restarted without rebuilding; the inspection does not establish equivalence of every possible runtime dependency.

## Deployment and rollback preparation {#deployment-and-rollback-preparation}

Seven daily DB archives dated Dec 3–9 UTC were listed before deployment. Archive existence does not establish integrity or restore readiness. No new DB migration or search reindex was performed.

The prior Web/Sidekiq image was confirmed present:

```text
mustardkim/mastodon-mustard:v4.7.7-ruby4.0.10-672c514c81
sha256:2c4e229d00fdab197766616febb2ef423b006a58c91c5e503266d35833c7ba8d
```

The Compose override was copied and compared before modification:

```text
/opt/mastodon/docker-compose.override.yml.bak-pre-4.7.8-20261210T174037Z
```

The backup timestamp is Dec 11, 02:40:37 JST. Effective Compose service configuration comparison confirmed only the Web and Sidekiq image references changed. Deployment used:

```bash
docker compose up -d --no-deps --no-build --pull never web sidekiq
docker compose restart --no-deps streaming
```

Web and Sidekiq started on the new image; Streaming restarted on `mustardkim/mastodon-mustard:v4.7.3-streaming-node24.22.1`. PostgreSQL, Elasticsearch, Redis and host Nginx were outside the change scope. No rollback was exercised.

## Post-deployment evidence {#post-deployment-evidence}

| Check | Observed result |
| --- | --- |
| PostgreSQL, Elasticsearch, Redis, Web, Sidekiq, Streaming | 6/6 healthy |
| Web and Sidekiq image | v4.7.8-ruby4.0.10-05b81bb576 |
| Origin Web health | OK |
| Public HTTPS health | HTTP 200 |
| Local Streaming health | OK |
| Rails Mastodon version | 4.7.8 |
| Rails Ruby version | 4.0.10 |
| Nori read routing enabled | true |
| Admin Elasticsearch mismatched indexes | [] |

Scoped technical verification completed; no additional restart or reindex is indicated by these observations. Full federation, media processing, search behavior and application regression testing were not performed. Exact service interruption duration was not measured.

## Follow-up {#follow-up}

- Preserve the previous image and dated Compose override for rollback.
- User-facing completion notice was reported posted by the operator; its published content was not independently inspected. Remote source-branch push remains unconfirmed.
- BUILD-001 is a separate proposed build-performance improvement. The [previous 4.7.7 record](4-7-7-security-upgrade-2026-12-03.md) measured 2298.5 seconds for the final recursive ownership-change step. The operator reported recurring late-build slowness during this update, but no current per-step timings were supplied. Investigate the actual bottleneck and compare equivalent builds before changing the Dockerfile; do not assume identical causation or a measured speedup. No optimization or benchmark has been executed in this update.
- The Dec 13 backup encryption and isolated restore-test design checkpoint remains separate.
