# Cryptographic Readiness Audit (2026-12-03)

## Purpose and outcome

A read-only cryptographic inventory was conducted on the production environment to establish a baseline for future algorithm transitions. This was precautionary maintenance, not a response to a confirmed cryptographic compromise.

**Outcome:** Five technical inspection areas completed using operator-provided terminal output. Seven internal follow-up candidates were identified; remediation is separate work. No production configuration, key, database record, or backup object was changed. No service restart was performed.

This public record intentionally omits current environment-specific weaknesses, key counts and fingerprints, certificate details, backup object locations and access-control parameters. It is not a comprehensive security audit or evidence of the absence of compromise.

## Inspection method and findings

| Area | Method | Public outcome and boundary |
| --- | --- | --- |
| SSH | Inspect effective daemon configuration, host public-key metadata and administrator authorized-key types | Inventory recorded; configured algorithms do not establish what every client negotiates. Alternative access must be verified before changes. |
| Public TLS | Inspect presented certificate and TLS handshake; request public health endpoint | Sample TLS 1.3 handshake succeeded, certificate verification passed and HTTP health returned 200. Other client profiles and hybrid key exchange remain outside that observation. |
| Origin TLS | Inspect Nginx directives and listeners; sample local SNI handshake and certificate | TLS 1.3 connection established. Origin trust validation requires the appropriate trust anchor and knowledge of proxy verification settings; local handshake success is not proof of proxy-to-origin verification. |
| Federation | Aggregate local actor public-key types in a read-only database transaction | Stored and usable key inventory recorded without printing actor identities or private keys. Storage inventory does not establish the signing algorithm used for every outbound delivery. |
| Backups | Inspect script markers, scheduler/service state, remote type and a bounded object-header sample | Existing backup object observed. Encryption coverage, script access controls, and restore testing are separate questions; header inspection is not an integrity or restore test. |

The federation inspection used public-key metadata only, with a read-only PostgreSQL transaction and a bounded statement timeout. The backup check read only a small object prefix rather than downloading a full archive. Raw production output is intentionally not included.

## Verification lesson: distinguish a command from a substring

An initial keyword search for an encryption tool could also match a retention option containing the same letters. A positive marker is therefore not evidence that a backup was encrypted. The follow-up examined a small object header and compared the result with existing operational records.

A gzip header establishes the outer container format only; it does not determine whether all inner files are encrypted. Storage-provider encryption, client-side encryption, archive integrity and successful restoration must be evaluated independently.

## Follow-up approach

- Validate alternative administrator access in a separate session before reducing any authentication dependency; maintain a documented rollback path.
- Treat edge and origin TLS as different trust boundaries. Verify effective protocol behavior, certificate trust and service compatibility before changes.
- Track upstream Mastodon support for interoperable federation signing and key migration. Do not manually replace actor keys or change database records to force a transition.
- Review backup protection and recovery-key custody before introducing encryption. Test restoration from an isolated sample before declaring a new backup procedure operational.
- Separate algorithm inventory, evidence of practical exploitation, and actual remediation. A longer key or a different classical algorithm is not automatically a post-quantum solution.

Detailed findings and task ordering belong in restricted operational records. Each remediation needs its own change scope, validation criteria and rollback procedure. No emergency key rotation or major-version upgrade was authorized by this audit.

## Follow-up checkpoint: administrator SSH authentication (2026-12-04) {#administrator-ssh-authentication-checkpoint}

**CRYPTO-001: scoped technical work completed.** The administrator's active RSA authentication dependency was removed after migrating routine clients to independently generated Ed25519 keys. The original audit above remains a historical read-only baseline.

- Reviewed existing authorized keys, observed authentication history and relevant default-branch GitHub Actions workflows before making changes. Workflow inspection did not establish the absence of every external or indirect dependency.
- Registered and tested replacement keys while retaining existing access; confirmed a separate emergency access path and preserved a restricted pre-change copy of the authorized-key file.
- Removed only the targeted administrator RSA public key. Operator-provided terminal output confirmed the expected remaining key inventory, restrictive permissions and an active SSH service. Fresh connections using the intended replacement and backup keys were observed in authentication logs after removal. Administrator privileges were verified before removal, not independently reverified for every post-change session.
- Verified the operator's separate GitHub SSH authentication and remote repository read access before the change. No GitHub credential changes or write test were required.

The change was confined to administrator user authentication; no SSH daemon restart or host-key change was performed. It is not a server-wide ban on RSA, a post-quantum migration, or a comprehensive security validation. Other cryptographic follow-ups remain separate work. Recovery details, key inventories and fingerprints are intentionally omitted.

## Related records

- [Mastodon 4.7.7 security upgrade](../update-log/4-7-7-security-upgrade-2026-12-03.md)
- [Runtime and dependency security patch runbook](../runbooks/runtime-dependency-security-patches.md)
