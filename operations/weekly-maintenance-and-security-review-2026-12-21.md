# Weekly maintenance and security review (2026-12-21)

## Scope and outcome {#scope-and-outcome}

On Dec 20–21, 2026 (JST), Mustard reviewed suspicious traffic reported by another federated-server operator, checked the Mastodon and Subway Random Bot services, and performed selective host package maintenance with a controlled reboot. The evidence below is operator-provided output, not continuous monitoring or a comprehensive security audit. The Mastodon application upgrade is recorded separately in the [4.7.10 update log](../update-log/4-7-10-security-upgrade-2026-12-21.md).

## Traffic review {#traffic-review}

An external warning mentioned attacks on ActivityPub servers through Cloudflare WARP+ addresses, with possible AI automation. Neither attribution nor AI use was established for Mustard. The sampled Chinese source addresses and IPv6 traffic were reviewed; country, ASN and request volume alone were not treated as proof of an attack. No broad country or WARP block was introduced during this review.

The origin Nginx access-log aggregation for the preceding 24 hours reported 101,644 requests. Selected status counts:

| Status | Requests |
| --- | ---: |
| 200 | 69,500 |
| 202 | 18,433 |
| 404 | 6,396 |
| 429 | 91 |
| 444 | 428 |
| 499 | 3,651 |
| 500 | 25 |
| 503 | 1 |

The 26 reported 5xx responses account for about 0.026% of the reported total. No Nginx service warnings were returned by the scoped journal query. These observations did not establish a sustained service disruption or link the traffic to the reported campaign. Origin log counts are not equivalent to Cloudflare edge request counts. Raw client IPs and private logs are omitted. Continue existing monitoring; do not infer that malicious activity is absent.

## Weekly health and backup checks {#weekly-health-and-backup-checks}

- All six Mastodon services were healthy with zero container restarts. All six Sidekiq queues had size and latency zero; retry 35, dead 847 and scheduled 29. Host available memory was 24 GiB of 31 GiB; filesystem usage was 9%. Mastodon 4.7.9 / Ruby 4.0.10, Nori enabled and index mismatches `[]`; public health HTTP 200.
- Subway Random Bot was running with Node.js 24.23.0 and public HTTPS HTTP 200. Its backup timer was active; seven daily runs dated Dec 14–20 UTC reported `BACKUP_OK` despite preceding copy errors `NotImplemented`. The last service result was success, exit status 0, and the reported latest archive size was 334,842 bytes. Remote backup recovery was not tested.
- The private Mastodon backup listing contained seven archives dated Dec 14–20 UTC, latest 3,620,796,850 bytes. Cron was active, 24 systemd timers were listed, and no failed units were reported. File listing and job success do not establish cryptographic integrity, decryption or successful restoration.

## Selective package maintenance {#selective-package-maintenance}

Ubuntu 24.04.5 LTS remained in use. A restart was already required for dbus and libc6. APT simulation selected 41 upgrades, no new packages or removals, with nine PostgreSQL/libpq packages deferred. The operator proceeded with the selective upgrade and reboot; the following package changes were selected in the simulation, with the Docker server version verified after reboot.

| Package | Before | Selected update |
| --- | --- | --- |
| Docker CE | 29.9.3 | 29.10.2 |
| Docker Compose plugin | 5.7.1 | 5.8.1 |
| containerd.io | 2.4.2 | 2.4.3 |
| Docker Buildx | 0.39.0 | 0.39.1 |
| systemd | 255.4-1ubuntu8.18 | 255.4-1ubuntu8.19 |

The host PostgreSQL 18 cluster was online, listening on IPv4 loopback; PostgreSQL 17 was down. The PostgreSQL metapackage candidate would move from 18 to 19. The nine PostgreSQL/libpq packages remained upgradable after maintenance. Containerized Mastodon PostgreSQL 14 was not upgraded. No distribution release upgrade or autoremove was performed.

## Recovery evidence {#recovery-evidence}

Docker, containerd and Nginx were enabled; restart policies were checked for all eight running containers before reboot. No package database audit errors were printed.

- The running kernel remained `6.8.0-155-generic`; the reboot-required flag cleared. Both RAID1 arrays reported `[UU]`.
- Six Mastodon containers recovered to healthy and both bots were running. Host PostgreSQL 18 remained online and 17 down.
- Docker initially reported activating, and the website monitor had a failed unit. By the stabilization check Docker was active/running, server version 29.10.2, and there were zero failed systemd units. The monitor logged five consecutive HTTP 200 checks at 05:15–05:19 UTC with Healthchecks success delivery reported. Public Mastodon and bot endpoints returned HTTP 200.
- The operator reported posting a maintenance notice. Exact interruption duration and independent notification receipt were not measured.

## Follow-up and limitations {#follow-up-and-limitations}

Retain the existing scheduled jobs and monitor the recurring backup copy error and deferred PostgreSQL/libpq updates separately. No backup restoration, full bot functional test or exhaustive federation test was performed. No incident attribution or assertion of complete security is made. No additional host restart or broad traffic block was indicated by these scoped observations.
