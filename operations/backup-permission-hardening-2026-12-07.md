# Backup protection review and permission hardening (2026-12-07)

## Scope and outcome

On 2026-12-07 (JST), the Mustard operator completed the scheduled backup protection and permissions review (CRYPTO-006/007), a scoped local permission change, and verification of the first subsequent scheduled database backup. Evidence is operator-provided terminal output. No service restart, container recreation, manual backup, credential rotation or backup-policy change was performed. A separate service announcement was considered unnecessary because this was internal hardening with no planned user-facing change; no data exposure or security incident was established by this review.

## Read-only findings

- The backup script passed its shell syntax check and contained `set -euo pipefail` and `umask 077`. The scheduled job ran as the Ubuntu operator without sudo.
- Static inspection found PostgreSQL dump, TAR/GZIP packaging, Rclone upload to the existing dedicated backup destination and seven-day retention. No age, GPG or OpenSSL encryption command was detected; both configured Rclone remotes used the S3 backend. The earlier decision that DB archives lack client-side encryption remains applicable. Elasticsearch snapshot protection is a separate workstream. Storage-side protection is not equivalent to archive encryption.
- At 00:23:53 JST, the existing private backup destination was listable: seven daily archives dated Nov 29–Dec 5 UTC, totaling 24,941,567,831 bytes (23.229 GiB). This was a listing and size check, not archive integrity validation or a fresh audit of Cloudflare token scopes or public access settings.
- Four Mastodon environment files had mode 644 in a traversable directory. Their contents could potentially be read by other local accounts, absent other restrictions. The backup script and Rclone configuration directory had mode 775. The Rclone configuration file and another historical environment file already had mode 600 and were left unchanged.

## Permission changes

Before changing permissions, the operator confirmed the Ubuntu primary group had no other enumerated account members, no additional POSIX ACLs were found on the inspected targets, and the resolved Compose configuration had no matching environment-file bind mounts. Compose configuration validation succeeded before the change.

| Target | Before | After |
| --- | --- | --- |
| Backup script | 775, ubuntu:ubuntu | 700, ubuntu:ubuntu |
| Rclone configuration directory | 775, ubuntu:ubuntu | 700, ubuntu:ubuntu |
| Three active Mastodon environment files and one historical Nori environment file | 644, root:root | 640, root:ubuntu |

The operator used `chmod` and `chgrp` on these six explicitly selected targets. The change preserved operator read access for the four environment files and restricted other ordinary local access. A rollback handler was included in the change command; it was not invoked. The post-change permission assertions, script syntax and access checks, Rclone remote enumeration and `docker compose config --quiet` all passed. No privileged-access isolation is claimed; accounts with administrative or Docker privileges remain outside this protection boundary.

## Scheduled backup verification

On Dec 7 at 09:44:05 JST, the operator verified the first scheduled backup after the change. Cron recorded invocation at Dec 6 19:00:01 UTC (Dec 7 04:00:01 JST). The new archive was present at the backup destination with the following observations.

| Check | Observed result |
| --- | --- |
| New archive | `2026-12-06_19-00.tar.gz` |
| Object modification time (UTC) | 2026-12-06 19:12:29 |
| New archive size | 3,576,980,523 bytes |
| Previous archive size | 3,573,846,769 bytes |
| Retained archives | 7 (Nov 30–Dec 6 UTC) |
| Previous oldest archive (Nov 29 UTC) | No longer listed |

The scheduled invocation, new nonempty object and observed rotation support successful backup delivery and retention after the permission change. Cron invocation alone is not proof of a successful process exit, and the object timestamp is not a measured job completion time. Neither the archive contents nor a full restoration was tested.

## Remaining work

The scoped review and permission hardening are operationally complete. No further server change or manual backup rerun is indicated by the observed results. Archive-level encryption, cryptographic integrity and full application restore remain unverified; the separate encryption and isolated restore-test design remains scheduled for Dec 13. No change to the seven-day retention policy or existing recovery points is authorized by this record.

## Related records

- [Database backup isolation and credential rotation](cloudflare-r2-backup-isolation-and-credential-rotation-2026-11-16.md)
- [Previous kernel update and controlled reboot](ubuntu-kernel-155-controlled-reboot-2026-12-06.md)
