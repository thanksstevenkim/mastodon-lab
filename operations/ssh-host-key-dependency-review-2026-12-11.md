# SSH host-key dependency review (2026-12-11)

## Scope and outcome {#scope-and-outcome}

On 2026-12-11 (JST), the Mustard operator completed CRYPTO-002, a scoped SSH server host-key dependency review, using operator-provided server and client terminal output. The earlier CRYPTO-001 administrator authentication-key migration was a separate completed task. This review evaluated whether the administrator could authenticate the server without relying on an RSA host key.

The operator approved retaining the existing host keys and algorithm settings. No key was generated, removed or rotated; no SSH configuration, client trust store or service state was changed by this review.

## Server inventory {#server-inventory}

| Check | Observed result |
| --- | --- |
| OpenSSH server/client package | 1:9.6p1-3ubuntu13.20 |
| SSH socket and service | Active, running |
| Configuration syntax | `sshd -t` passed |
| Configured host keys | Ed25519, ECDSA (256-bit), RSA (3072-bit) |
| RSA host-key signature algorithms | SHA-2 variants permitted; legacy SHA-1 ssh-rsa absent from inspected allowlist |
| Key-exchange candidates | Classical algorithms and a hybrid candidate, `sntrup761x25519-sha512@openssh.com` |

The effective configuration and public-key metadata establish configured capabilities, not what all clients actually negotiate. Host-key fingerprints, access coordinates, key-file paths and private key material are intentionally omitted from this public record.

## Independent client connection {#independent-client-connection}

A separate macOS OpenSSH 10.5p1 client connection used the existing backup Ed25519 administrator authentication key. The client explicitly selected the Ed25519 server host-key algorithm, required strict host-key verification, disabled automatic host-key updates and excluded agent-provided identities. The server fingerprint matched the inspected public-key fingerprint and the existing trusted entry in `known_hosts`. Public-key authentication and a remote hostname assertion succeeded; the command returned exit status 0.

| Negotiated item | Observed result |
| --- | --- |
| Server host-key algorithm | `ssh-ed25519` |
| Administrator authentication | Ed25519 public key accepted |
| Key exchange | `ecdh-sha2-nistp256` |
| Cipher, both directions | `aes128-gcm@openssh.com` |
| Hostname assertion | `ED25519_HOSTKEY_CONNECTION=OK` |

This demonstrates one independent administrator access path that does not depend on RSA host-key authentication. It does not demonstrate the absence of RSA dependencies in other clients, default host-key selection, automation or recovery systems. The hybrid key-exchange candidate was not negotiated in this connection; the observed classical exchange is not evidence of post-quantum protection. No separate privilege escalation or simulated host-key removal was tested.

## Decision and follow-up {#decision-and-follow-up}

Retain Ed25519, ECDSA and RSA-3072 host keys, the existing host-key and key-exchange algorithm policies, and existing client trust entries. The verified alternative access path meets the scoped dependency-review objective; immediate RSA removal was not justified by the observed evidence. Retaining RSA for compatibility does not imply that a specific remaining client requires it, or that RSA is approved indefinitely.

Reassess on relevant security guidance changes, suspected key compromise, host-key renewal or a separately scoped SSH policy change. Before any future removal, establish affected client and automation dependencies, verify alternate trusted access and a recovery path, preserve restricted rollback material, and validate new independent sessions with strict host-key verification. Do not delete trusted entries merely to suppress host-key warnings. No SSH reload or restart is needed for the present decision.

The next scheduled cryptographic checkpoint is isolated backup encryption and restore-test design on Dec 13. Production backup encryption and restoration are separate work; no Mastodon update or unrelated deployment is claimed by this record.

## Related records {#related-records}

- [Cryptographic readiness audit](cryptographic-readiness-audit-2026-12-03.md)
- [Origin TLS certificate review](origin-tls-certificate-review-2026-12-10.md)
