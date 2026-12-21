# Mastodon 4.7.10 security upgrade (2026-12-21)

## Scope and outcome {#scope-and-outcome}

On Dec 21, 2026 (JST), Mustard upgraded from Mastodon 4.7.9 to 4.7.10 while retaining Ruby 4.0.10, Nori search and the existing Streaming image. Deployment and scoped operational checks passed in operator-provided output. This is not evidence of a full regression or security audit. The preceding host maintenance is recorded in the [weekly maintenance record](../operations/weekly-maintenance-and-security-review-2026-12-21.md).

## Source integration {#source-integration}

- Started from clean branch `upgrade-4.7.9`, checkpoint `d98a425234`. Fetched official [v4.7.10](https://github.com/mastodon/mastodon/releases/tag/v4.7.10), commit `780d9f0af4b72c84fd0d17a62609887d1582cc4f`, and merged without conflicts on `upgrade-4.7.10`, resulting in `05cc60ef78`.
- Ancestry of the previous release, upstream tag and BUILD-001 checkpoint `980eebf947` passed. The diff comprised 17 files, 121 insertions and 40 deletions. No changes were found in the Dockerfile, Ruby version, dependency lockfiles, Streaming directory or migration directories. The whitespace check passed.
- The source branch was subsequently pushed to [GitHub](https://github.com/thanksstevenkim/mastodon-v2/tree/upgrade-4.7.10). No source-branch PR merge was demonstrated.

## Image and isolated verification {#image-and-isolated-verification}

The new local image identity was verified:

~~~text
mustardkim/mastodon-mustard:v4.7.10-ruby4.0.10-05cc60ef78
sha256:ef96daebf43e0f8a36f985b8a4761b40fc60c982440c6e1cd10f4693df80c4eb
~~~

Image architecture amd64, size 785,114,704 bytes (previous 812,296,549 bytes), UID/GID 991:991 and Ruby 4.0.10 were checked. The first standalone version probe failed because Rails was not initialized; the version source showed 4.7.10 and the running Rails application later confirmed it. A default Bundler check failed attempting to write the lockfile; the network-disabled retry with `BUNDLE_FROZEN=true` and `BUNDLE_WITHOUT=development:test` reported dependencies satisfied. No permission relaxation was necessary.

Selected gem versions were ssrf_filter 1.6.0, uri 1.1.2, crass 1.0.9 and sanitize 7.0.4.

## Dependency audit boundary {#dependency-audit-boundary}

The initial host audit invocation failed because rbenv did not have the project Ruby version installed. The subsequent advisory review was not a clean audit. Seven findings were identified (three high, two medium, one low and one unknown). Both old and candidate images had the same active bundle versions for all five affected gems:

| Gem | 4.7.9 and 4.7.10 |
| --- | --- |
| action_text-trix | 2.1.19 |
| crass | 1.0.9 |
| jwt | 2.10.3 |
| omniauth | 2.4.2 |
| premailer | 1.29.0 |

The patch deployment proceeded without re-resolving dependencies because these findings were already present in the previous image and the upstream application patch remained useful. Equal versions do not establish lack of vulnerability or exploitability. Treat the findings as unresolved and track upstream fixes; this was not an audit pass or a waiver of the findings.

## Deployment and rollback {#deployment-and-rollback}

No new migration files were found. The active Compose files were the base file and override. The initial configuration backup attempt failed before modification because of directory permissions; the retry used scoped sudo and confirmed the backup matched the original. Only the effective Web and Sidekiq image references changed. Both containers were recreated; DB, Elasticsearch, Redis and Streaming were not recreated. No DB migration, search reindex or rollback was performed.

Preserved rollback resources:

~~~text
mustardkim/mastodon-mustard:v4.7.9-ruby4.0.10-d98a425234
sha256:4e7fa686b5804459afa918631caad394c1492b9cecf87d432f507f1b5cc45505
/opt/mastodon/docker-compose.override.yml.pre-4.7.10.20261221T054847Z.bak
~~~

Streaming remained on `mustardkim/mastodon-mustard:v4.7.3-streaming-node24.22.1`.

## Post-deployment evidence {#post-deployment-evidence}

| Check | Observed result |
| --- | --- |
| Compose services | 6/6 healthy |
| Web and Sidekiq image references | Expected 4.7.10 tag |
| Rails Mastodon / Ruby | 4.7.10 / 4.0.10 |
| Nori read routing | true |
| Elasticsearch mismatched indexes | [] |
| Sidekiq queues | All six size 0, latency 0.0 s |
| Sidekiq retry / dead / scheduled | 34 / 847 / 41 |
| Public Mastodon health | HTTP 200, 0.082158 s |
| Public Subway bot | HTTP 200, 0.297766 s |

The website monitor recorded HTTP 502 at 05:49 UTC during deployment, then HTTP 200 at 05:50 UTC with Healthchecks success delivery reported. The subsequent failed-unit list was empty. Exact interruption duration was not measured; the operator reported posting the completion notice.

## Publication and follow-up {#publication-and-follow-up}

The source branch push and Docker Hub image push completed according to the terminal output. The registry reported the following manifest digest, distinct from the local image ID:

~~~text
sha256:feb37db5ee2dcc9fc179ffd69f5c31c4e799b8e6484b47e1d79cd674443abc8f
~~~

Preserve the 4.7.9 rollback resources and inherited BUILD-001 patch. Track the unresolved dependency advisories separately rather than treating this upgrade as a clean audit. Full regression, functional federation/search and backup restoration were not tested. No additional production change was indicated by the scoped health checks.
