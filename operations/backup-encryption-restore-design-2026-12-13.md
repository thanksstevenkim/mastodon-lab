# Backup encryption and isolated restore-test design (2026-12-13)

## Scope and outcome {#scope}

CRYPTO-006/007 design completed by operator decision on Dec 13 (JST). The existing backup protection and permissions checkpoint remains valid as historical evidence. The design covers Mastodon database archives; the Subway random bot is a candidate for the same approach, subject to separate verification of its actual backup format, scheduler and restore requirements.

A read-only host check found GPG and OpenSSL installed, age and its key generator absent, TAR/GZIP, SHA-256 and PostgreSQL restore tools available, and the SQLite CLI absent. The checked paths shared one filesystem with approximately 3.2 TiB available and 9% utilization. This is not a measured restore-space requirement or a current backup integrity check.

No package installation, key generation, encryption test, download, restore, production configuration change, restart or deletion was performed.

## Selected encryption and key policy {#key-policy}

- Adopt age public-key file encryption for compressed backup archives before upload. Verify supported package version and provenance at implementation time. Keep the existing Rclone transfer and seven-day retention policy.
- Generate two dedicated, independent key pairs on a trusted non-production device. Store only the two public recipients on the production server; keep the private identities independently protected outside production and remote backup storage. Use a secure primary vault and an offline recovery medium. Do not reuse SSH keys or commit private identities. Specific custody details are not public.
- Encrypt each archive to both recipients. Either private identity can decrypt independently; this is redundancy, not two-factor decryption. Reuse the recipients across daily runs; age generates a fresh file key internally. Compromise of either identity can expose archives encrypted to it.
- Rotate on suspected compromise or a relevant policy change, preserving older identities until all required recovery points encrypted to them expire. Test retrieval and independent decryption of both identities before cutover.
- Encryption protects archive confidentiality against storage-side exposure; it cannot protect source data on a compromised production host or prevent deletion by a compromised storage credential. Authentication of ciphertext does not by itself establish backup origin or database consistency.

## Isolated validation plan {#validation}

| Stage | Planned test | Acceptance criteria |
| --- | --- | --- |
| A | Encrypt a synthetic archive | Encryption succeeds; no plaintext upload |
| B | Decrypt with the primary identity alone | Original SHA-256 matches |
| C | Decrypt with the recovery identity alone | Original SHA-256 matches |
| D | Wrong identity and modified/truncated ciphertext | Decryption fails; partial output is discarded |
| E | Upload/download in a separately scoped test location | Ciphertext SHA-256 matches |
| F | Decrypt and restore a representative actual backup outside production | Restore succeeds without errors; expected database objects and representative data checks pass |

Use a trusted isolated environment with independent containers and volumes, compatible database tools and sufficient space for archives, dumps and restored data. Keep private identities outside production. Treat actual backup data as sensitive: restrict access, do not mount live production volumes, block external network access during restore, and prevent federation, mail and background jobs from executing. PostgreSQL restore method must match the actual dump format; verify the bot's format and consistency requirements separately before testing it. Record test results and safely remove temporary copies, volumes and test objects. A database restore alone is not a complete application recovery test.

## Cutover and failure handling {#cutover}

Keep the existing job unchanged during testing. Before cutover, verify the script's failure paths, restrictive temporary-file permissions, recipient configuration, available space, alerting and rollback. Never fall back to plaintext upload on encryption failure. Publish a new encrypted recovery point only after successful encryption and transfer; failed runs must not trigger retention deletion. Verify transfer and preserve valid recovery points before any expiry operation.

After successful isolated tests and separate approval, switch the automated job to encrypted archives. Preserve existing plaintext recovery points during the transition; let them expire under the existing seven-day policy only as adequate verified replacement recovery points become available. Pause expiry if failures jeopardize recoverability. Verify the first scheduled encrypted backup and retention behavior; maintain a documented rollback path without forced deletion or silent plaintext fallback. A return to plaintext uploads requires an explicit operator decision.

## Remaining work {#remaining}

Design approved; implementation and all validation stages remain pending. No change to production backup policy is authorized by this record. Package selection, key custody setup, isolated tests, script implementation, production cutover and post-cutover verification require separate execution and evidence. The next scheduled CRYPTO review is ActivityPub cryptographic-transition tracking on Dec 16.

## Related records {#related}

- [Backup protection review and permission hardening](backup-permission-hardening-2026-12-07.md)
- [Cryptographic readiness audit](cryptographic-readiness-audit-2026-12-03.md)
