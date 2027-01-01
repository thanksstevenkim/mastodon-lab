# NIST cryptographic transition impact assessment (2027-01-01)

## Scope and outcome {#scope}

On 2027-01-01 (JST), the operator completed a scoped read-only impact assessment in response to NIST's revised guidance dated 2026-12-30. It builds on the December CRYPTO reviews instead of repeating the cryptographic inventory. Evidence consists of operator-provided terminal output, Cloudflare dashboard screenshots, existing operational records and the official sources below.

The assessment did not establish a cryptographic compromise or a requirement to make an emergency change. NIST guidance is a reference for planning, not a determination of Mustard's legal compliance. No keys, configuration, packages, certificates, backup policy, services, database records or deployments were changed. Connection probes did not establish full service health or a complete security audit. Access coordinates, fingerprints, private keys and raw authentication output are omitted.

## Revised guidance {#guidance}

NIST's updated [overview](https://csrc.nist.gov/projects/crypto-transitions) and [algorithm-specific timelines](https://csrc.nist.gov/projects/crypto-transitions/timelines) supersede the previous transition guidance. Approved elliptic-curve schemes using curves smaller than 384 bits, including P-256 and Ed25519 for the relevant uses, are deprecated now; new protection with those schemes is disallowed from 2028-01-01, with legacy processing exceptions. Other quantum-vulnerable public-key schemes such as RSA with at least 2048-bit modulus and P-384-class schemes become deprecated from 2029-01-01 and are planned to be generally disallowed for new protection from 2033-01-01. The detailed tables distinguish signing, verification, key establishment and key recomputation and permit certain approved hybrid constructions. X25519 is not explicitly listed in the reviewed timeline; do not assign it a precise NIST phase-out date solely by analogy. AES and public-key operations are separate concerns.

## SSH and GitHub {#ssh}

- The macOS client reported OpenSSH 10.6p1 / LibreSSL 3.3.6. A normal server handshake selected ECDH P-256, Ed25519 host authentication and AES-128-GCM. Administrator authentication failed, so this probe did not verify the remote hostname or a working login.
- A separate probe explicitly offered the previously recorded hybrid key exchange `sntrup761x25519-sha512@openssh.com`; negotiation succeeded with the Ed25519 host key. User authentication was intentionally disabled. This establishes hybrid key-exchange compatibility for the sampled client and server, not post-quantum host/user signatures, an authenticated session or NIST approval of the particular hybrid construction.
- Effective client KEX order placed P-256 first, unlike the built-in defaults that prefer ML-KEM-768 + X25519. The exact source of the configuration override was not determined. A client-side preference review is the next candidate; preserve the existing configuration and validate a fresh trusted administrator session with the intended key before adopting any change. Do not remove existing access paths.
- A GitHub SSH session negotiated ECDH P-256 and Ed25519 host authentication, accepted an Ed25519 user key and returned successful authentication. GitHub hybrid capability, other clients, CI credentials and deployment paths were not exhaustively checked. No repository write test or credential change was performed.

See [OpenSSH post-quantum guidance](https://www.openssh.org/pq.html). Prior CRYPTO-001/002 outcomes remain historical evidence; the current probes do not invalidate the previously verified access path or prove that it remains available.

## TLS and federation {#tls-federation}

- Host Nginx reported 1.24.0 with OpenSSL 3.0.13; the OpenSSL CLI/library reported 3.0.13. [OpenSSL documentation](https://docs.openssl.org/3.5/man3/SSL_CTX_set1_curves/) identifies 3.5 as introducing the hybrid TLS group X25519MLKEM768. The assessed host version is a migration constraint; distribution backports or additional providers and actual origin negotiation were not tested.
- Cloudflare dashboard screenshots showed automatic SSL/TLS running Full (strict), automatic key exchange off, and neither the post-quantum-only nor FIPS compliance option selected. [Cloudflare guidance](https://developers.cloudflare.com/ssl/post-quantum-cryptography/pqc-to-origin/) describes automatic selection and warns that forcing hybrid-only negotiation against an incompatible origin can cause HTTP 525. Preserve the current mode and existing RSA origin certificate decision; assess vendor-supported origin TLS upgrades and compatibility before enabling a new policy. No edge-to-origin negotiated group or public-client quantum resistance was established by these screenshots.
- The running Mastodon web container reported Ruby 4.0.10 and OpenSSL 3.5.10 for both build and runtime library. That is a useful cryptographic foundation, not proof of application support or actual post-quantum federation.
- The upstream [federation compatibility matrix](https://github.com/mastodon/mastodon/blob/main/FEDERATION.md) distinguishes Mastodon 4.7's inbound Ed25519 HTTP Message Signature support from Mastodon 5.0's additional inbound ML-DSA-44 verification. Both still document outbound RSA signatures (RFC 9421 as fallback). Object Integrity Proofs and HTTP request authentication are distinct. Track upstream signing/key migration and interoperability; no manual actor-key replacement, database inspection or early major upgrade is justified solely by this assessment.

## Backup encryption design {#backup}

The host check found age not installed; the locally cached Ubuntu 24.04 package candidate was 1.1.1-1ubuntu0.24.04.3. This predates age's built-in hybrid public-key support (v1.3.0). [age upstream guidance](https://age-encryption.org/pq-warning) describes v1.4.0's post-quantum default and a method for verifying the intended recipient/file type. Retain the Dec 13 CRYPTO-006/007 design and propose age 1.4.0 or later with two independent ML-KEM-768 + X25519 hybrid recipients (both independently capable of decryption), subject to explicit implementation approval and verification of trusted package/artifact provenance. Do not substitute a legacy recipient for recovery.

The existing private-identity custody, isolated encryption/decryption/integrity/restore tests, failure handling, validation of both independent identities and separate production cutover approval remain mandatory. Prior plaintext recovery points are preserved under the existing policy until verified replacements are available. No key was generated, package installed, backup encryption applied or restore tested during this assessment.

## Candidate follow-ups and boundaries {#follow-up}

| Priority | Candidate | Boundary |
| --- | --- | --- |
| High | SSH client preference review | Validate normal authenticated access and recovery options before changing any policy |
| High | CRYPTO-006/007 hybrid backup implementation planning | Verify release provenance, test both recovery identities in isolation, then seek separate cutover approval |
| Medium | CRYPTO-003/004 origin TLS transition | Prefer supported packages and staged compatibility checks; do not force hybrid-only mode on the present evidence |
| Track upstream | CRYPTO-005 federation signing and SSH/GitHub authentication | Reassess when compatible signing/key migration support matures |

This closes the first impact assessment, not the remediation workstreams. Follow-up candidates are not scheduled or authorized changes. No additional production changes are indicated solely by the scoped evidence.

## Related records {#related}

- [Cryptographic readiness audit](cryptographic-readiness-audit-2026-12-03.md)
- [SSH host-key dependency review](ssh-host-key-dependency-review-2026-12-11.md)
- [Nginx and Cloudflare TLS protocol review](nginx-tls-protocol-hardening-2026-12-08.md)
- [Origin TLS certificate review](origin-tls-certificate-review-2026-12-10.md)
- [Backup encryption and isolated restore-test design](backup-encryption-restore-design-2026-12-13.md)
