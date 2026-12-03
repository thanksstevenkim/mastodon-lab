# Mastodon Operations Lab

**English** | [한국어](README.ko.md)

This repository collects operational knowledge gained from maintaining a production, self-hosted Mastodon server since November 2022. It focuses on real incidents, troubleshooting, recurring maintenance, and version upgrades rather than providing a general-purpose deployment guide.

The repository demonstrates practical experience in:

- Linux server administration
- Docker-based application deployment
- Incident investigation and troubleshooting
- Backup, recovery, and infrastructure maintenance
- Moderation policy and service operations
- Technical documentation and continuous improvement

**Current work:** [Current Operations Status](CURRENT_STATUS.md) — a dated handoff of recorded decisions, pending checks, and next actions (not live monitoring).

**Documentation policy:** New and updated public operational records must include a complete English/Korean pair in the same PR. See [contributing guidelines](CONTRIBUTING.md) and the [Korean site](https://thanksstevenkim.github.io/mastodon-lab/ko/). Unchanged legacy records remain available.

## Repository Guide

| Area                       | Description                                                                     |
| -------------------------- | ------------------------------------------------------------------------------- |
| [Incidents](incidents/)    | Production incidents, root-cause analysis, resolutions, and prevention measures |
| [Runbooks](runbooks/)      | Repeatable operational procedures and troubleshooting guides                    |
| [Update logs](update-log/) | Version-specific upgrade records, validation results, and lessons learned       |
| [Operations](operations/)  | Moderation policies, governance decisions, and operational case studies         |

Some runbooks are still being developed. Documents marked **Draft** are placeholders and should not be treated as production-ready procedures.

### Featured Documentation

- [2026-11-19 Mastodon 4.7.6 and Ruby 4.0.10 security upgrade](update-log/4-7-6-ruby-4-0-10-security-upgrade-2026-11-19.md)
- [2026-11-19 Nginx USN-9159-1 security update and verification](update-log/nginx-usn-9159-1-security-patch-2026-11-19.md)
- [2026-11-15 one-minute website availability check and Healthchecks alerts](operations/website-healthchecks-monitoring-2026-11-15.md)
- [2026-11-15 Ubuntu 24.04 package maintenance and controlled reboot](operations/ubuntu-24-04-package-updates-and-reboot-2026-11-15.md)
- [2026-11-15 Cloudflare R2 legacy media cleanup and weekly automation](operations/cloudflare-r2-media-cleanup-and-weekly-automation-2026-11-15.md)
- [2026-11-13 Mastodon 4.7.5 security upgrade](update-log/4-7-5-security-upgrade-2026-11-13.md)
- [2026-11-02–03 Nori search production cutover and administrator health-check fix](operations/korean-nori-search-production-cutover-2026-11-02-03.md)
- [2026-10-25–26 production maintenance: Sidekiq, PgHero, R2 media recovery and Nori rollout](operations/production-maintenance-sidekiq-pghero-r2-nori-2026-10-25-26.md)
- [2026-10-26 Sidekiq delivery retry investigation and daily audit timer](operations/sidekiq-delivery-retries-and-daily-audit-2026-10-26.md)
- [Mastodon upgrade runbook](runbooks/upgrade.md)
- [Runtime and dependency security patch runbook](runbooks/runtime-dependency-security-patches.md)
- [2026-10-22 Mastodon 4.7.3 security maintenance](update-log/4-7-3-security-maintenance-2026-10-22.md)
- [2026-10-25 Korean Nori search development and CI validation](operations/korean-nori-search-development-and-ci-validation-2026-10-25.md)
- [2026-10-25 Elasticsearch pre-Nori snapshot, R2 archive, and verified disaster recovery](operations/elasticsearch-pre-nori-snapshot-r2-archive-and-disaster-recovery-2026-10-25.md)
- [2026-10-24 Ruby 4.0.9 official-base and gem security patch rollout](update-log/4-7-3-ruby-4-0-9-official-base-and-gem-security-2026-10-24.md)
- [2026-10-23 Ruby 4.0.9 manual-base security patch and rollout](update-log/4-7-3-ruby-4-0-9-security-maintenance-2026-10-23.md)
- [2026-10-23 Budae-jjigae retirement](operations/budae-jjigae-retirement-2026-10-23.md)
- [2026-10-30 operator reflection: fairness and limits of moderation](operations/moderation-fairness-and-limits-2026-10-30.md)
- [Spam and moderation runbook](runbooks/spam-and-moderation.md)
- [Mastodon signup review bot](runbooks/mastodon-signup-review-bot.md)
- [2026-11-13: Nginx 521 after unattended glibc upgrade (SUP-0014)](incidents/014-nginx-restart-dns-failure-after-glibc-update-2026-11-13.md)
- [Cloudflare 521 after an upgrade](incidents/001-cloudflare-521-after-upgrade.md)
- [Incomplete database migration](incidents/007-database-migration-incomplete-after-upgrade.md)
- [GitHub Actions failures caused by fork drift](incidents/009-github-actions-failures-from-fork-drift.md)
- [Automated registration abuse using BoomProtocolProbe](incidents/010-automated-registration-abuse-boomprotocolprobe.md)
- [OAuth application name blocklist](runbooks/oauth-application-name-blocklist.md)
- [OAuth application fingerprint blocklist](runbooks/oauth-application-fingerprint-blocklist.md)
- [Pre-registration hCaptcha for web signup](runbooks/pre-registration-hcaptcha.md)

## Production Environment

- Self-hosted public Mastodon instance
- In operation since November 2022
- Peak monthly active users: 165
- 4-core/8-thread CPU, 32 GB RAM, and 4 TB SATA HDD

## Technology Stack

- Ubuntu Server
- Docker Compose
- PostgreSQL
- Redis
- Nginx
- Cloudflare
- Git

## Scope and Safety

The commands and configuration in this repository describe one production environment and may require adaptation elsewhere. Before using a runbook, review the applicable Mastodon release notes, replace example versions and paths, verify backups, and test the procedure in a non-production environment where possible.

Secrets, credentials, personal data, and environment-specific configuration values are intentionally excluded.

Live security-control parameters are also intentionally excluded where publishing
them would make active defenses easier to tune around. This includes exact
production rate-limit thresholds, active IOC/blocklist values, raw access logs,
and reproduction payloads that depend on current production-only indicators.

## What This Repository Represents

Operating a production service involves more than deploying software. This repository records the investigation, documentation, and process improvements used to make an independently operated service more reliable over time.
