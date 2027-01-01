# Current Operations Status

> **Last documented checkpoint:** 2027-01-01 (JST).
>
> This is the latest **recorded decision and observed-result index**, not a live production dashboard. It covers the NIST cryptographic transition impact assessment, SSH host-key, origin certificate and TLS protocol reviews, R2 maintenance, backup permission hardening and the latest Ubuntu maintenance, Nginx, Mastodon/Ruby security-patch and weekly health checkpoints; silence about other workstreams does not prove their health or completion.

## Next checkpoint

**NIST cryptographic transition impact assessment completed Jan 1.** The sampled SSH connection negotiated a hybrid key exchange when explicitly selected; default client preference still selected P-256, and administrator authentication was not verified in these probes. Cloudflare Full (strict) retained; origin TLS and federation migration remain separate. Backup design remains unapplied; consider age 1.4.0+ hybrid recipients with isolated validation and separate cutover approval. GitHub SSH authentication succeeded in one sampled session; deployment paths unverified. No environment changes. Next candidates: scoped SSH client preference review and hybrid backup implementation planning; no dates or changes authorized. See [impact assessment](operations/nist-cryptographic-transition-impact-assessment-2027-01-01.md).

**Mastodon 4.7.10 deployed and scoped verification passed Dec 21.** Ruby 4.0.10, Nori and existing Streaming retained; 6/6 healthy, HTTP 200 for Mastodon and Subway bot, mismatches `[]`, zero queued jobs. Source branch and image push confirmed. Preserve 4.7.9 rollback resources. Seven dependency audit findings remain unresolved and were present in both images; no clean audit claim. Track upstream fixes, not an automatic dependency rebuild.

**Weekly health/security review and selective Ubuntu maintenance completed Dec 21.** No sustained disruption established by scoped traffic observations. Docker 29.10.2 verified after reboot; six healthy Mastodon containers, both bots running, RAID `[UU]`, zero failed units after stabilization. Nine PostgreSQL/libpq package updates deferred; review separately. Seven Mastodon backup archives and seven Subway backup successes observed, with recurring copy errors preceding success; restoration not tested. No additional immediate production change indicated.

**CRYPTO-006/007 backup encryption and isolated restore-test design approved Dec 13.** Adopt age with two independent recipients and private identities outside production; maintain existing backups until isolated validation and separate cutover approval. Host tool/space inventory completed; no package installation, key creation, encryption or restore test. Production archive encryption remains unapplied. Jan 1 impact assessment recommends a post-quantum hybrid recipient design; no implementation or cutover authorized.

**Mastodon 4.7.9 deployed and verified Dec 16 (historical, superseded Dec 21).** Ruby 4.0.10 and Nori retained; six healthy services, origin and Streaming health OK, public HTTP 200, mismatches `[]`. Completion notice reported posted. BUILD-001 deployed. The 4.7.8 rollback resources were preserved at that checkpoint; its successor now uses 4.7.9 as the immediate rollback target. The Dec 16 source push remains unconfirmed.

**BUILD-001 deployed Dec 16.** Local optimization commit `980eebf947ba12fb2c4a72cfc38608c58e61a594` inherited by `d98a425234`. New image 812,296,549 bytes vs 1,145,375,673 bytes (29.1% smaller); 494s observed build, 0.001s ownership change, 2.476s Bootsnap. Scoped deployment verification passed. Residual tracked RuboCop cache cleanup deferred; remote push unconfirmed.

**CRYPTO-002 SSH host-key dependency review completed Dec 11.** SSH configuration validation passed; independent administrator connection with explicitly selected Ed25519 host key and backup Ed25519 authentication key succeeded with strict trust verification. Existing host keys and algorithm policies retained by operator decision. No SSH change or restart. Backup encryption/restore-test design subsequently approved Dec 13.

**CRYPTO-003 origin TLS certificate review completed Dec 10.** Existing RSA-2048 Origin CA certificate retained by operator decision; ECC migration deferred. Cloudflare showed Full (strict) with automatic management; three named IPv4 loopback probes passed certificate chain and hostname verification. No production change. Separate SSH host-key dependency review completed Dec 11; backup encryption/isolated restore-test design subsequently approved Dec 13.

**CRYPTO-004 TLS review and Cloudflare edge hardening completed Dec 8.** Minimum edge TLS raised from 1.0 to 1.2; origin and post-change public negotiation each matched all 16 expected outcomes. Scoped service checks passed. Retain current Nginx configuration by operator decision; revisit the broad global TLS directive before HTTPS virtual-host/default-server changes. No immediate server change indicated. Separate backup encryption/restore-test design approved Dec 13.

**CRYPTO-006/007 backup protection review and permission hardening completed Dec 7.** Six local targets hardened; Compose and access checks passed. First subsequent scheduled DB backup present (3,576,980,523 bytes); seven archives retained, Nov 30–Dec 6 UTC. No further server change or manual rerun indicated. DB archive encryption remains unapplied; isolated encryption/restore-test design approved Dec 13.

**Ubuntu kernel update and controlled reboot completed Dec 6.** Running 155 kernel; six Mastodon containers healthy, both bots running, no failed systemd units, public HTTPS 200, Nori enabled and mismatches `[]`. Preserve 149/151 kernels. No additional server changes indicated by the scoped checks. User-facing maintenance notices reported posted; no full restore or bot functional test. Continue scheduled maintenance without duplicate work.

**Mastodon 4.7.7, 4.7.8 and 4.7.9 are historical; 4.7.10 is current at the Dec 21 checkpoint.** The earlier 4.7.7 notice and source-branch remote push remain unconfirmed in its historical record; the immediate rollback target is 4.7.9; retain existing historical resources. Weekly R2 media-cache maintenance remains in regular operation by the previous decision; the Nov 29 timer execution has not been independently verified in this update. No duplicate cleanup is required absent an alert, failure or configuration change.

## Workstream status

| Workstream | Latest recorded state | Boundary / next action |
| --- | --- | --- |
| NIST cryptographic transition assessment | **Completed Jan 1:** scoped SSH, origin TLS/Cloudflare, federation, backup candidate and GitHub review | No operational change; follow-up candidates require separate scoped approval; see the [assessment](operations/nist-cryptographic-transition-impact-assessment-2027-01-01.md) |
| CRYPTO-006/007 backup encryption and isolated restore-test design | **Design approved Dec 13; reassessed Jan 1:** age, two independent recipients, isolated validation and guarded cutover; 1.4.0+ hybrid recipients proposed | No keys generated, encryption applied or restore tested; package provenance and implementation pending |
| CRYPTO-002 SSH host-key dependency review | **Completed Dec 11:** strict Ed25519 host-key verification and independent backup-key authentication succeeded; existing keys retained | Jan 1: hybrid negotiation observed without user authentication; default client P-256 and override preference observed; no SSH changes, fresh authenticated access or simulated key removal |
| CRYPTO-003 origin TLS certificate review | **Completed Dec 10:** retained RSA-2048 Origin CA certificate; Full (strict) observed; 3/3 named IPv4 loopback trust and hostname checks passed | ECC migration deferred; no configuration change; actual proxy-to-origin negotiation, per-host overrides, IPv6 and Authenticated Origin Pulls unverified |
| CRYPTO-004 TLS protocol review | **Completed Dec 8:** Cloudflare minimum TLS 1.0 → 1.2; 16/16 origin and 16/16 post-change public outcomes matched; scoped endpoint checks passed | Nginx unchanged; global legacy directive retained by decision; IPv6 origin negotiation, full application functions and actual edge-to-origin connection not tested |
| CRYPTO-006/007 backup protection and permissions | **Completed Dec 7:** six targets hardened; access and Compose checks passed; first subsequent scheduled backup and rotation observed | No restart or manual backup; archive encryption not applied, integrity and full restore untested; Dec 13 design approved; implementation and testing pending |
| Ubuntu kernel update and controlled reboot | **Completed Dec 6:** 149 → 155; automatic recovery, six healthy containers, both bots running, public HTTP 200; no failed units | Preserve old kernels; no further restart indicated; individual backup/snapshot execution and functional bot tests not verified |
| Mastodon 4.7.10 security upgrade (Ruby 4.0.10 retained) | **Deployed and verified Dec 21:** six healthy services, Nori enabled, mismatches `[]`, public health HTTP 200; source and image pushed; completion notice reported posted | Preserve 4.7.9 rollback resources; seven existing dependency findings unresolved; full regression not performed |
| Weekly health/security review and selective host maintenance | **Completed Dec 21:** Docker 29.10.2, reboot cleared, all six Mastodon containers healthy, both bots running, no failed units after stabilization | Nine PostgreSQL/libpq updates deferred; backup listing and job success observed, restoration not tested; no attack attribution |
| Mastodon 4.7.9 security upgrade (Ruby 4.0.10 retained; historical) | **Deployed and verified Dec 16:** 6/6 healthy; local and public health OK, Nori enabled, mismatches `[]`; notice reported posted | Historical 4.7.8 rollback resources; full regression and Dec 16 remote source push unconfirmed |
| BUILD-001 image build performance | **Deployed Dec 16:** 494s build, 812,296,549 bytes (29.1% smaller); runtime and scoped production checks passed | Residual tracked RuboCop cache cleanup deferred; no rebuild needed; remote source push unconfirmed |
| Mastodon 4.7.7 security upgrade (historical) | **Deployed and verified Dec 3; superseded Dec 11** | Historical; earlier notice and source-branch remote push unconfirmed |
| Nginx USN-9182-1 security patch | **Installed Nov 22; verified Nov 27:** `nginx` / `nginx-common` installed and candidate `1.24.0-2ubuntu7.21`; running master binary hash matches installed binary; configuration passes, service active, public HTTPS health 200 | Installation actor unconfirmed; no manual update or restart needed; prior origin HTTP/2 decision unchanged, negotiation not retested |
| R2 media legacy cleanup | Historical media/preview-card batches completed | Do not rerun previously successful deletion batches |
| Residual nested-path media | **Preserved by decision**: 73,071 objects; 14.601 GiB based on rounded inventory | No broad removal or recovery without specific grounds |
| DB–R2 consistency | Limited samples only; one remote account header still unrecovered | No full integrity claim or automatic remedial batch |
| DB backup isolation | **Completed**: private `mustard-db-backups` with scoped credentials; seven historical archives copied | Name/size comparisons only; full restore/hash checks not completed |
| Scheduled DB backup | **Dec 21:** Cron active; seven daily archives dated Dec 14–20 UTC listed, latest 3,620,796,850 bytes | Listing only; no full restore/hash validation or process exit-code check |
| Seven-day DB backup retention | **Configured Nov 17; seven archives listed Dec 21** | Dec 14–20 UTC in latest listing; no restore test |
| R2 credential scope | Dedicated media/backup tokens installed; historical broad administrator token revoked | No repeat rotation needed absent new evidence |
| Historical backup originals in media bucket | **Seven Nov 8–14 archives explicitly deleted Nov 23**; post-delete file listing empty | Old recovery points no longer available; no change to preserved media objects |
| Weekly remote-media cache cleanup | **First automatic run succeeded Nov 22**; 0 eligible media removed; Healthchecks notifier logged `DELIVERED` | Normal weekly operation; next scheduled Nov 29 04:00 JST; provider-side receipt not independently checked |
| Operational documentation | Dec 21 weekly maintenance and 4.7.10 bilingual records and status update included in this change | CI, merge and Pages publication tracked separately |

## NIST cryptographic transition impact assessment checkpoint (Jan 1)

- Revised NIST overview and algorithm-specific timelines reviewed. The two sampled server SSH handshakes selected classical P-256 by default and a hybrid KEX when explicitly selected. Host key authentication was Ed25519; administrator login was not verified. Effective client preference differed from the built-in default. GitHub SSH authentication succeeded using Ed25519 after classical P-256 key exchange; other CI/deployment paths remain unverified.
- Host Nginx/OpenSSL 1.24.0/3.0.13; Cloudflare automatic SSL/TLS running Full (strict), automatic key exchange and both compliance constraints off. Actual edge-to-origin group unverified; do not force a hybrid-only origin policy. Mastodon web container Ruby 4.0.10/OpenSSL 3.5.10; upstream federation signing migration and interoperability remain separate.
- age not installed; locally cached Ubuntu 24.04 candidate predates built-in hybrid support. Recommend evaluating age 1.4.0+ with two independent hybrid recipients under the existing isolation, key custody, validation and separately approved cutover design. No key generation, package installation, service/configuration change, deployment, archive encryption or restore test. See [full operations record](operations/nist-cryptographic-transition-impact-assessment-2027-01-01.md).

## Mastodon 4.7.10 security upgrade checkpoint (Dec 21)

- Official `v4.7.10` merged without conflicts on `upgrade-4.7.10`, checkpoint `05cc60ef78`; previous release and BUILD-001 ancestry verified. No migration, Streaming or dependency lockfile changes. Frozen Bundler check passed; seven advisory findings remained in both images.
- Image `mustardkim/mastodon-mustard:v4.7.10-ruby4.0.10-05cc60ef78` (785,114,704 bytes) deployed to Web/Sidekiq only; 4.7.9 image and `/opt/mastodon/docker-compose.override.yml.pre-4.7.10.20261221T054847Z.bak` preserved. Source and image push confirmed; registry manifest `sha256:feb37db5ee2dcc9fc179ffd69f5c31c4e799b8e6484b47e1d79cd674443abc8f`.
- Six healthy services, Rails Mastodon 4.7.10 / Ruby 4.0.10, Nori enabled and mismatches `[]`, all six queues empty, public Mastodon and bot HTTP 200. Monitor recovered from 502 at 05:49 UTC to 200 at 05:50 UTC; no failed units after recovery. Completion notice reported posted. See [full update log](update-log/4-7-10-security-upgrade-2026-12-21.md).

## Weekly health/security review and host maintenance checkpoint (Dec 21)

- External WARP+ warning reviewed; no attack attribution established. Nginx aggregation reported 101,644 requests and 26 5xx; no scoped Nginx warnings. Seven Mastodon archives dated Dec 14–20 UTC listed; seven Subway backup jobs reported success despite preceding copy errors. No restore tested.
- APT simulation selected 41 upgrades and no new or removed packages. Nine PostgreSQL/libpq packages remained deferred after maintenance; host cluster 18 online, 17 down. Reboot-required flag cleared with kernel 155 retained. Docker server 29.10.2, RAID `[UU]`, six healthy Mastodon containers, both bots running and zero failed units after stabilization. See [weekly maintenance record](operations/weekly-maintenance-and-security-review-2026-12-21.md).

## Mastodon 4.7.9 security upgrade checkpoint (Dec 16; historical)

- Local merge `d98a425234ba55e17d421b5d2891d8eb98c1debc` inherited BUILD-001 and official v4.7.9. Both index conflicts resolved preserving Nori and upstream indexable-tag filtering; existing dependency updates retained. Hook bypassed because host Yarn unavailable.
- Image `mustardkim/mastodon-mustard:v4.7.9-ruby4.0.10-d98a425234` built in 494s; 812,296,549 bytes. Isolated checks passed; residual tracked RuboCop cache present. Full regression not run.
- Only Web/Sidekiq image references changed; existing Streaming restarted. Rollback image 4.7.8 and `/opt/mastodon/docker-compose.override.yml.bak-pre-4.7.9-20261216T054738Z` preserved. No migration or reindex.
- Six healthy services; origin and Streaming health OK, public HTTP 200, Rails Mastodon 4.7.9 / Ruby 4.0.10, Nori enabled and mismatches `[]`. Notice reported posted. Remote source push and exact interruption duration unconfirmed. See [full upgrade log](update-log/4-7-9-security-upgrade-2026-12-16.md).

## Mastodon 4.7.8 security upgrade checkpoint (Dec 11; historical)

- Official `v4.7.8` merged without conflicts into `upgrade-4.7.8`, local checkpoint `05b81bb576`. Ruby 4.0.10 and tracked custom Nori/Featured Tag files preserved. No migration or search-index path changes reported.
- Built and isolated-checked `mustardkim/mastodon-mustard:v4.7.8-ruby4.0.10-05b81bb576`; version, Nori files, JSON-LD files, FFmpeg/ffprobe 9.0.2 and libvips 8.18.5 confirmed. Previous image retained; only Web/Sidekiq Compose image references changed. Dated override backup `/opt/mastodon/docker-compose.override.yml.bak-pre-4.7.8-20261210T174037Z` retained.
- Web and Sidekiq recreated; existing Streaming image restarted. All six healthy; origin and Streaming health OK, public HTTP 200, Rails Mastodon 4.7.8, Ruby 4.0.10, Nori enabled and mismatches `[]`. No new migration, reindex or unrelated service restart. Seven DB archives dated Dec 3–9 UTC listed; no restore test.
- Completion notice reported posted. Full regression testing, exact interruption duration and remote source-branch push unconfirmed. BUILD-001 subsequently completed as a separate local optimization experiment; see its checkpoint below. See [full upgrade log](update-log/4-7-8-security-upgrade-2026-12-11.md).

## BUILD-001 Docker build optimization checkpoint (Dec 11)

- Experiment 1 combined two layers, saving approximately 75 MB; isolated validation passed. Experiment 2 timed recursive ownership change at 1599.245s and Bootsnap at 2.475s; total 1776s. Local tmp inventory: 234 MiB and 36,976 files; no tracked tmp files; the final source COPY included this directory.
- Experiment 3 retained runtime-user precompilation and added tmp exclusion in `.dockerignore`. Total 371s, recursive ownership 0.001s, Bootsnap 6.333s. Image size 812,211,533 bytes; 79.1% observed time reduction vs experiment 2 and 29.1% size reduction vs existing 4.7.8 image. Sequential cache-assisted observations, not controlled repeated benchmarks.
- Isolated validation: UID/GID 991, runtime write permissions, 13,010 cache files / 103 MiB, no RuboCop or RSpec cache, Bundler and Bootsnap checks, Mastodon 4.7.8 / Ruby 4.0.10, seven selected file hashes, assets and media-tool versions passed. Full Rails startup and production integration untested.
- Accepted two-file patch committed locally as `980eebf947ba12fb2c4a72cfc38608c58e61a594` on `perf/bootsnap-layer-optimization-20261211`; clean worktree. Experiment image was built before commit with original SOURCE_COMMIT. Remote push not confirmed. No production image or container replacement; inherit the patch in the next upgrade. See [full operations record](operations/docker-build-optimization-2026-12-11.md).

## SSH host-key dependency review checkpoint (Dec 11)

- SSH socket and service active; `sshd -t` passed. Configured host keys include Ed25519, ECDSA and RSA-3072; SHA-1 ssh-rsa absent from inspected host-key algorithm allowlist.
- Separate client explicitly selected Ed25519 host-key authentication with strict existing trust verification and backup Ed25519 administrator key. Fingerprint matched server inventory and known_hosts; remote hostname assertion and exit status 0 observed. Negotiated classical ECDH P-256 and AES-128-GCM; configured hybrid key-exchange candidate was not negotiated.
- Operator approved retaining all existing host keys, algorithm settings and trust entries. No SSH configuration edit, key removal or restart. Other clients, automation dependencies, default algorithm selection, privilege escalation and simulated removal not tested. Reassess on relevant security guidance changes, suspected compromise, renewal or separately scoped policy change. See [full operations record](operations/ssh-host-key-dependency-review-2026-12-11.md).

## Origin TLS certificate review checkpoint (Dec 10)

- One unique certificate referenced by four HTTPS server blocks (default and three named hosts); Cloudflare dashboard listed one matching certificate. All DNS records proxied per operator report. Current zone mode Full (strict), automatic management enabled.
- Direct IPv4 loopback checks with the Cloudflare RSA Origin CA root, SNI and strict hostname verification succeeded for mustard.blog, pick.mustard.blog and signup.mustard.blog. TLS 1.3, `TLS_AES_256_GCM_SHA384`, RSA-PSS/SHA-256 and X25519 observed. No new public endpoint or full application test.
- Retain existing certificate by operator decision; no issuance, revocation, configuration change or restart. Reassess on relevant security guidance changes, suspected compromise, certificate renewal or HTTPS restructuring. Actual Cloudflare-to-origin negotiation, per-host overrides, IPv6 and Authenticated Origin Pulls not verified. See [full operations record](operations/origin-tls-certificate-review-2026-12-10.md).

## TLS protocol review checkpoint (Dec 8)

- Nginx active and configuration syntax valid. IPv4 loopback default/no-SNI and three named hosts rejected TLS 1.0/1.1 and negotiated TLS 1.2/1.3 (16/16). Origin certificate trust/hostname and IPv6 negotiation not verified.
- Four public names previously accepted all four protocol versions (8/16 policy outcomes). Operator changed Cloudflare minimum TLS from 1.0 to 1.2; post-change public probes rejected both legacy protocols and allowed both modern protocols with certificate verification (16/16).
- Mastodon health and instance API, Subway bot WebFinger and signup bot local health returned HTTP 200; signup webhook GET returned expected 405. Initial signup root probe returned 404 and was replaced with established endpoint checks. Full signup, federation and R2 object transfer not tested.
- Nginx configuration retained explicitly; no reload, restart, certificate change or container recreation. Global legacy directive remains a consistency issue; reassess before HTTPS virtual-host/default-server changes. Actual Cloudflare-to-origin protocol and legacy client share not measured. See [full operations record](operations/nginx-tls-protocol-hardening-2026-12-08.md).

## Backup protection review and permission hardening checkpoint (Dec 7)

- Pre-change: four environment files at 644; backup script and Rclone configuration directory at 775. No other enumerated Ubuntu group members, additional ACLs or matching Compose bind mounts. The backup script and Rclone directory became 700; four environment files became 640 root:ubuntu. Existing 600 files were retained. Operator access, shell syntax and Compose configuration checks passed.
- First post-change scheduled invocation at Dec 7 04:00:01 JST; new archive dated Dec 6 UTC (3,576,980,523 bytes; object modification time 04:12:29 JST). At 09:44:05 JST, seven archives dated Nov 30–Dec 6 UTC were listed and Nov 29 was absent. This establishes observed delivery and rotation, not process exit status or archive integrity.
- No service restart, credential rotation, manual backup or policy change. No official notice required by the scoped decision. DB archive encryption remains unapplied; full restoration and cryptographic integrity untested. Dec 13 encryption/isolated restore-test design subsequently approved; implementation pending. See [full operations record](operations/backup-permission-hardening-2026-12-07.md).

## Ubuntu kernel update and controlled reboot checkpoint (Dec 6)

- APT installed 155.155 with 5 upgrades, 7 new packages, 0 removals; 149/151 retained. Initramfs and GRUB checks passed. Reboot loaded 155 and restart-required flag cleared.
- Website monitor recorded HTTP 502 at 14:03–14:06 JST and HTTP 200 at 14:07, with failure/success notification delivery reported in server logs. Web/Sidekiq health checks recovered around 14:06:47–49; all six containers healthy by 14:07:45, both bots running. Exact outage duration not measured.
- Final checks: RAID [UU], cron active/enabled, timers scheduled, zero failed units, public HTTP 200, Mastodon 4.7.7 / Ruby 4.0.10, Nori enabled, mismatches `[]`. Seven DB archives observed before reboot (Nov 29–Dec 5 UTC); no restore or post-reboot backup execution verified.
- Operator reported advance and completion notices posted. See [full maintenance record](operations/ubuntu-kernel-155-controlled-reboot-2026-12-06.md).

## Mastodon 4.7.7 security upgrade checkpoint (Dec 3)

- Official `v4.7.7` merged without conflicts into local branch `upgrade-4.7.7`, commit `672c514c81`. Ruby 4.0.10 and the custom Nori/Featured Tag changes were preserved; no database migration or search-index file changes were reported.
- One image build completed: `mustardkim/mastodon-mustard:v4.7.7-ruby4.0.10-672c514c81`. Initial isolated version-check and backup-permission errors were resolved before deployment; no rebuild was needed.
- Prior 4.7.6 image presence confirmed; Compose override backed up at `/opt/mastodon/docker-compose.override.yml.bak-pre-4.7.7-20261202T153525Z`. Only Web and Sidekiq image references changed; both containers were recreated.
- Final observed checks: Web and Sidekiq healthy; origin health OK; public HTTPS health 200; Rails Mastodon 4.7.7, Ruby 4.0.10; Nori enabled; Elasticsearch mismatches `[]`. No DB migration, reindex or unrelated service restart performed.
- Scoped operational verification complete, not a full regression audit. Remote source-branch push and user-facing notice remain unconfirmed. See [full upgrade log](update-log/4-7-7-security-upgrade-2026-12-03.md).

## Mastodon 4.7.6 / Ruby 4.0.10 checkpoint (Nov 19; historical)

- From local branch `upgrade-4.7.6`, official `v4.7.6` was merged into the customized source at commit `5bdc0290c0`; the only merge conflict was the Ruby version line in `Gemfile.lock`. The Ruby 4.0.10 version references and retained Nori source files were checked. Source branch remote push has not been confirmed.
- One Docker image build completed: `mustardkim/mastodon-mustard:v4.7.6-ruby4.0.10-5bdc0290c0`. The effective Compose override was backed up and its two Web/Sidekiq image references updated. A scoped `docker compose up -d --no-deps --no-build --pull never web sidekiq` replaced those containers.
- Final observed checks: both `healthy`; local `/health` OK; public HTTPS 200; Rails Mastodon `4.7.6`, Ruby `4.0.10`; `NoriSearch::ReadIndexes.enabled?` true; admin Elasticsearch index mismatch list `[]`. This was a scoped post-deployment check, not an exhaustive application regression audit. No new DB migration, reindex, or unrelated service restart was performed.
- See [full upgrade log](update-log/4-7-6-ruby-4-0-10-security-upgrade-2026-11-19.md).

## Nginx USN-9182-1 checkpoint (Nov 27)

- Ubuntu [USN-9182-1](https://ubuntu.com/security/notices/USN-9182-1), published Nov 20, identifies `1.24.0-2ubuntu7.21` as the fixed Nginx version for Ubuntu 24.04.
- Dpkg logs show both packages upgraded from `7.20` to `7.21` on Nov 22 at 06:18:50 and 06:18:53 (server log time; timezone and installation actor not independently verified).
- Nov 27: installed and candidate versions match; APT simulation reports zero upgrades, installs or removals; `nginx -t` passed, service active, running master executable SHA-256 equals installed binary, and public HTTPS `/health` returned 200.
- No package installation, restart, reload or configuration change during this review. Prior origin HTTP/2 decision retained; origin negotiation not retested. No further immediate action. See [verification log](update-log/nginx-usn-9182-1-post-update-verification-2026-11-27.md).

## Nginx security-patch checkpoint (Nov 19; historical)

- Ubuntu advisory [USN-9159-1](https://ubuntu.com/security/notices/USN-9159-1) identifies `1.24.0-2ubuntu7.20` as a fix for Ubuntu 24.04. Before official package availability, both origin HTTP/2 listen options were disabled; subsequent local-origin and public HTTPS probes returned 200.
- APT simulated and then installed **only** `nginx` and `nginx-common` (`1.24.0-2ubuntu7.19` → `1.24.0-2ubuntu7.20`). Final observed `nginx -t` passed, the service was `active`, the master executable was `/usr/sbin/nginx`, the origin negotiated HTTP/1.1 and the public endpoint negotiated HTTP/2, both with HTTP 200.
- This is an observed post-update checkpoint, not continuous proof of service health or an exhaustive audit. The temporary Nginx patch-watch automation was paused. See [full update log](update-log/nginx-usn-9159-1-security-patch-2026-11-19.md).

## First weekly remote-media cache cleanup (reviewed Nov 23)

- Scheduled timer triggered **Nov 21 at 19:00 UTC = Nov 22 at 04:00 JST**. Timer showed `ActiveState=active`; service returned `Result=success`, `ExecMainStatus=0`, main process finishing at 19:00:31 UTC.
- Script reported `Removed 0 media attachments (approx. 0 Bytes)` and `MEDIA CACHE CLEANUP COMPLETE`. Zero removals reflect **no eligible candidates under the configured policy**, not an error.
- Notifier emitted `Healthchecks success event: DELIVERED` (19:00:32 UTC). This is a **server-side reported delivery**, not independent confirmation from the Healthchecks web dashboard.
- Next timer execution displayed **Nov 28, 19:00 UTC = Nov 29, 04:00 JST**. No forced manual rerun, extra deletion, or server configuration change was undertaken.
- Detailed record: [Cloudflare R2 media cleanup and weekly automation](operations/cloudflare-r2-media-cleanup-and-weekly-automation-2026-11-15.md).

## Evidence: scheduled database backup and rotation

- **Nov 17 (04:00 JST):** New private-bucket archive `2026-11-16_19-00.tar.gz`, **3,504,909,927 bytes**, listed after cron. Log showed initial 501 response followed by successful retry; the local archive had been cleaned.
- **Nov 17:** After a successful automatic backup, restored the seven-day `rclone delete --min-age 7d` line in `backup.sh` following the upload command. A pre-change script copy was kept and `bash -n` passed; this step did not execute a manual deletion.
- **Nov 18 (04:00 JST):** New archive `2026-11-17_19-00.tar.gz`, **3,509,560,816 bytes**, listed after cron; initial 501 retried successfully. New private bucket listed **seven archives dated Nov 11–17**, with the earlier Nov 8–10 archives no longer present; consistent with active age-based retention.
- **Old media bucket at Nov 18:** All seven backup originals dated Nov 8–14 still listed and were temporarily preserved. **Nov 23:** Exact-file listing/dry-run identified those seven originals; an exact allowlist comparison passed, seven `deletefile` calls succeeded, and the subsequent direct-file listing was empty. This retires the earlier historical recovery points.
- File existence and names/sizes do **not** establish file hashes, database readability, or a full service restore. This status is a recorded checkpoint, not a guarantee of continued cron success after Nov 18.

## Nov 23 legacy backup retirement checkpoint

- The private `mustard-db-backups/backup/` prefix listed **seven archives dated Nov 16–22** (latest `2026-11-22_19-00.tar.gz`, 3,529,008,644 bytes) under the active seven-day rotation.
- The old media-bucket nested `backup/` prefix still listed **seven Nov 8–14 archives**. A dry run reported all seven as older than seven days.
- The operator used an exact seven-filename allowlist and verified it against the direct-file inventory; the diff check passed. Then all seven individual `rclone deletefile` calls succeeded, with a final direct-file listing showing **no files**. No live media or other legacy prefix was touched.
- These removed archives had **already aged out of the new private bucket**, so the older recovery dates have been **retired**, not merely deduplicated. The estimated removed archive size was **22.76 GiB**, not a separately measured billing reduction.
- Detailed evidence and scope: [R2 backup isolation and old-bucket archive retirement](operations/cloudflare-r2-backup-isolation-and-credential-rotation-2026-11-16.md).

## Preserved decisions and limitations

- Do **not** delete the remaining old-path media merely to reach zero residual objects. The 30,949 retained attachment objects align numerically with `no_copy=30,867` + `mismatch=82` from prior logs; identities were not exhaustively reconciled.
- Do **not** treat a few DB/R2 samples as a full integrity check. An unavailable remote header is a separate, limited cache finding.
- The old media-bucket nested `backup/` prefix's **seven historical DB archives were removed Nov 23** (approximately 22.76 GiB of listed objects). No claim is made about historical external access or deletion of any other copies of those files; the remaining DB archives in the separate private backup bucket are still unencrypted.
- Production DB archive encryption and complete application restoration remain **deferred**, not required to declare this R2 migration/rotation phase operationally complete.
- Do not conflate Elasticsearch encrypted snapshots with application DB backups. No unrelated production services, R2 objects, or existing historical logs were changed by the Nov 18 documentation update.

## Source records

- [NIST cryptographic transition impact assessment, Jan 1](operations/nist-cryptographic-transition-impact-assessment-2027-01-01.md)

- [Mastodon 4.7.10 security upgrade, Dec 21](update-log/4-7-10-security-upgrade-2026-12-21.md)

- [Weekly maintenance and security review, Dec 21](operations/weekly-maintenance-and-security-review-2026-12-21.md)

- [Mastodon 4.7.9 security upgrade, Dec 16](update-log/4-7-9-security-upgrade-2026-12-16.md)

- [Backup encryption and isolated restore-test design, Dec 13](operations/backup-encryption-restore-design-2026-12-13.md)

- [BUILD-001 Docker image build optimization, Dec 11](operations/docker-build-optimization-2026-12-11.md)

- [Mastodon 4.7.8 security upgrade, Dec 11](update-log/4-7-8-security-upgrade-2026-12-11.md)

- [SSH host-key dependency review, Dec 11](operations/ssh-host-key-dependency-review-2026-12-11.md)

- [Origin TLS certificate review, Dec 10](operations/origin-tls-certificate-review-2026-12-10.md)

- [Nginx and Cloudflare TLS protocol review, Dec 8](operations/nginx-tls-protocol-hardening-2026-12-08.md)

- [Backup protection review and permission hardening, Dec 7](operations/backup-permission-hardening-2026-12-07.md)

- [Ubuntu kernel update and controlled reboot, Dec 6](operations/ubuntu-kernel-155-controlled-reboot-2026-12-06.md)

- [Mastodon 4.7.7 security upgrade, Dec 3](update-log/4-7-7-security-upgrade-2026-12-03.md)
- [Nginx USN-9182-1 post-update verification, Nov 27](update-log/nginx-usn-9182-1-post-update-verification-2026-11-27.md)
- [Mastodon 4.7.6 / Ruby 4.0.10 security upgrade, Nov 19](update-log/4-7-6-ruby-4-0-10-security-upgrade-2026-11-19.md)
- [Nginx USN-9159-1 security update and verification, Nov 19](update-log/nginx-usn-9159-1-security-patch-2026-11-19.md)
- [R2 media cleanup and weekly maintenance, Oct 31–Nov 15](operations/cloudflare-r2-media-cleanup-and-weekly-automation-2026-11-15.md)
- [R2 backup isolation, scoped tokens, legacy object review, Nov 15–18](operations/cloudflare-r2-backup-isolation-and-credential-rotation-2026-11-16.md)

## How to maintain this page

Update only for a meaningful decision, observed execution, or next checkpoint. Keep detailed evidence in linked records. Differentiate **configured**, **manually observed**, **automatically executed**, and **still unknown**; do not publish live secrets, user-media paths, raw backups, or monitoring credentials.
