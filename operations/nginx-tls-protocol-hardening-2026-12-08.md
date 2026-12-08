# Nginx and Cloudflare TLS protocol review (2026-12-08)

## Scope and outcome

On 2026-12-08 (JST), the Mustard operator completed the scheduled CRYPTO-004 TLS protocol review and raised the Cloudflare minimum TLS version from 1.0 to 1.2. The evidence consists of operator-provided terminal output and a screenshot of the selected Cloudflare setting. No Nginx configuration edit, reload, restart, container recreation or certificate change was performed. This is a scoped security hardening record, not evidence of a security incident or a complete TLS audit.

## Origin configuration and negotiation

Nginx was active, version `1.24.0` (Ubuntu), with OpenSSL `3.0.13`; `nginx -t` passed and IPv4 and IPv6 listeners were present on port 443. The global configuration listed `ssl_protocols TLSv1 TLSv1.1 TLSv1.2 TLSv1.3;`, while the Mastodon virtual host explicitly listed `ssl_protocols TLSv1.2 TLSv1.3;`. The default HTTPS listener was declared in the Mastodon configuration file; the two bot virtual hosts had no explicit protocol directive in the inspected output.

Direct OpenSSL connections to the IPv4 loopback listener bypassed Cloudflare. For the default (no SNI) connection and SNI names mustard.blog, pick.mustard.blog and signup.mustard.blog, TLS 1.0 and 1.1 were rejected with protocol version alert 70; TLS 1.2 and 1.3 negotiated successfully. All 16 expected outcomes were observed. Legacy client probes used `ALL:@SECLEVEL=0` only on the test client.

| Protocol | Observed origin cipher suite |
| --- | --- |
| TLS 1.2 | ECDHE-RSA-AES256-GCM-SHA384 |
| TLS 1.3 | TLS_AES_256_GCM_SHA384 |

The origin used a Cloudflare Origin CA certificate, RSA-PSS handshake signatures and X25519 ephemeral keys in the successful probes. The local trust store did not validate the origin certificate chain; the test established protocol negotiation, not certificate trust or hostname validation. IPv6 negotiation and the actual Cloudflare-to-origin connection were not captured.

## Public edge findings and change

Before the change, all four public names (mustard.blog, pick.mustard.blog, signup.mustard.blog and bucket.mustard.blog) accepted TLS 1.0 through 1.3, with successful public certificate and hostname verification. Only 8 of 16 outcomes matched the intended policy. Legacy connections negotiated ECDHE-ECDSA-AES128-SHA; TLS 1.2 negotiated ECDHE-ECDSA-CHACHA20-POLY1305 and TLS 1.3 negotiated TLS_AES_256_GCM_SHA384.

The operator reported that the Cloudflare Minimum TLS Version setting was 1.0 (default) and selected 1.2 in SSL/TLS → Edge Certificates. A screenshot showed 1.2 selected. No other settings were reported changed. The change is consistent with [RFC 8996](https://www.rfc-editor.org/rfc/rfc8996) and [RFC 9325](https://www.rfc-editor.org/rfc/rfc9325).

Post-change public probes used explicit protocol versions, SNI, hostname verification and strict certificate verification. Each legacy protocol returned the expected protocol-version rejection; each modern protocol negotiated successfully with certificate verification OK.

| Public name | TLS 1.0 | TLS 1.1 | TLS 1.2 | TLS 1.3 |
| --- | --- | --- | --- | --- |
| mustard.blog | Blocked | Blocked | Allowed | Allowed |
| pick.mustard.blog | Blocked | Blocked | Allowed | Allowed |
| signup.mustard.blog | Blocked | Blocked | Allowed | Allowed |
| bucket.mustard.blog | Blocked | Blocked | Allowed | Allowed |

The post-change script reported `PASSED=16` and `FAILED=0`. This establishes the observed behavior from the test location, not exhaustive edge-location coverage.

## Service checks

| Check | Observed result |
| --- | --- |
| Nginx service | active |
| Mastodon public health | HTTP 200, OK |
| Mastodon instance API | HTTP 200 |
| Subway bot WebFinger | HTTP 200, expected account subject |
| Signup bot local health | HTTP 200, status ok, pending 0 |
| Signup webhook GET | HTTP 405, expected method rejection |

The initial signup root-path probe returned HTTP 404 and stopped the script; the root path was not an established health endpoint. The subsequent targeted checks above passed. No signup submission, webhook POST, federation send/receive test or R2 object transfer was performed.

## Decision and follow-up

The scoped operational review and edge hardening are complete. The operator explicitly chose to retain the current Nginx configuration because legacy protocols were rejected in the observed origin negotiations. The broad global directive remains a configuration-consistency issue, not an observed origin exposure; revisit it before adding HTTPS virtual hosts or changing the default HTTPS server. No immediate Nginx reload or restart is planned.

The edge minimum version change can exclude clients that only support TLS 1.0 or 1.1; their usage share was not measured. If a material compatibility incident requires rollback, the previous edge setting was 1.0, but reverting would reopen the legacy protocols and requires an explicit risk decision. No rollback was performed. This review does not certify all cipher suites, certificate lifecycles, application functions or federation compatibility. The separate DB archive encryption and isolated restore-test design remains scheduled for Dec 13.

## Related records

- [Nginx security patch verification](../update-log/nginx-usn-9182-1-post-update-verification-2026-11-27.md)
- [Backup protection and permission hardening](backup-permission-hardening-2026-12-07.md)
