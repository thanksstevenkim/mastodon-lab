# Ubuntu kernel 6.8.0-155 update and controlled reboot (2026-12-06)

## Scope and outcome

On 2026-12-06 (JST), the Mustard operator completed a scoped Ubuntu 24.04 kernel update and one planned reboot, following a read-only maintenance review prompted by the restart-required notice observed on Dec 4. The running kernel changed from `6.8.0-149-generic` to `6.8.0-155-generic`. Application images and configuration were retained. The operator reported posting both advance and completion notices. Evidence is operator-provided terminal output; this record is not continuous monitoring.

## Preflight

- The restart-required flag was dated Nov 26, 15:50 JST, and listed the 151 kernel and linux-base. The 149 kernel was running, 151 installed, and 155 available in the locally cached APT index.
- Six Mastodon containers were healthy, public health returned HTTP 200, and no systemd units were failed. SSH socket, Nginx, Docker and container restart policies were checked. Both bots were running with the unless-stopped policy; Mastodon containers used always. Five stopped experiment containers used no restart policy.
- Both RAID1 arrays reported [UU]. Boot filesystem had 698 MiB free. GRUB retained both 149 and 151 entries. The private R2 backup listing contained seven daily archives dated Nov 29–Dec 5 UTC; latest file was 3,573,846,769 bytes. Presence and size do not establish restore integrity.
- APT simulation showed 5 upgrades, 7 new installations, 0 removals and 36 packages not upgraded. No active APT daily jobs or package-manager locks were observed; dpkg audit reported no issues and DKMS was not installed. SoL access had been tested in an earlier maintenance task; a fresh console login during this operation was not separately recorded.

## Installation and reboot

The operator installed only the selected kernel package set using:

~~~bash
sudo env NEEDRESTART_MODE=l apt-get --no-remove install \
  linux-generic=6.8.0-155.155 \
  linux-image-generic=6.8.0-155.155
~~~

Actual APT counts matched the simulation. The 149 and 151 kernels were retained. No autoremove or general upgrade was performed. Service restarts reported by needrestart were deferred; this mode alone does not guarantee that maintainer scripts cannot restart services.

The installation generated the 155 initramfs and GRUB configuration. The new boot files existed, initramfs was readable, GRUB syntax validation passed, and the default entry selected 155. The older kernel entries and serial console options remained. Boot filesystem had 592 MiB free and public health returned HTTP 200 before reboot.

One planned reboot was performed. SSH returned and the running kernel was confirmed as `6.8.0-155-generic`. The restart-required flag was absent afterward.

## Recovery observations

All times below are JST on Dec 6. The approximate boot time is derived from uptime; exact outage duration was not measured.

| Time | Observed result |
| --- | --- |
| Around 14:02 | New kernel booted |
| 14:03–14:06 | Website monitor observed HTTP 502 on four scheduled checks and logged failure notifications as DELIVERED |
| 14:06:47 | Sidekiq health check succeeded |
| 14:06:49 | Web health check succeeded |
| 14:07:00–01 | Website monitor returned HTTP 200 and logged success notification as DELIVERED |
| 14:07:45 | Docker active; all six Mastodon containers healthy |
| Around 14:09 | Final application and timer checks completed; zero failed systemd units |

The initial Docker activating state, Web/Sidekiq unhealthy states and failed website monitor resolved without manual container or service restarts. The two bot containers were running after reboot, each with restart count 0. This establishes container startup, not end-to-end bot functionality. Notification delivery is reported by the server logs, not independently verified at the provider.

## Final verification and limits

| Check | Observed result |
| --- | --- |
| Kernel | 6.8.0-155-generic |
| RAID1 | Both [UU] |
| SSH, Nginx, Docker, cron | Active (cron enabled) |
| Mastodon Compose | All six healthy |
| Mastodon / Ruby | 4.7.7 / 4.0.10 |
| Nori routing / mismatched indexes | true / [] |
| Internal and public health | HTTP 200 |
| Failed systemd units | 0 |
| Website monitor | Recovered on its next successful scheduled check |

The timer list contained scheduled website monitoring, bot backup, Sidekiq audit and weekly remote-media cleanup. Next bot backup: Dec 7 05:30; Sidekiq audit: Dec 7 10:30; remote-media cleanup: Dec 13 04:00 (JST). Cron was active and enabled; individual cron entries and post-reboot DB backup or Elasticsearch snapshot execution were not verified. The next media cleanup was scheduled, but this listing does not establish the prior run's outcome.

Technical maintenance and scoped recovery verification are complete. No further restart, reindex, backup rerun or change to container restart policies is indicated by these observations. Keep the existing rollback kernels. Full backup restore integrity, actual search results, federation and bot functional tests were outside scope. No precise outage duration or individual kernel vulnerability exposure is asserted.

## Related records

- [Previous controlled reboot](ubuntu-24-04-package-updates-and-reboot-2026-11-15.md)
- [Website monitoring](website-healthchecks-monitoring-2026-11-15.md)
- [Mastodon 4.7.7 upgrade](../update-log/4-7-7-security-upgrade-2026-12-03.md)
