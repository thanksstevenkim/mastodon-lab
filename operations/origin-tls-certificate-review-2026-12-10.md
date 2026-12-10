# Origin TLS certificate review (2026-12-10)

## Scope and outcome {#scope-and-outcome}

On 2026-12-10 (JST), the Mustard operator completed the scheduled CRYPTO-003 origin TLS certificate review. Evidence consists of operator-provided Nginx/OpenSSL output, Cloudflare dashboard screenshots and the operator's report of DNS proxy status. The operator chose to retain the existing RSA-2048 origin certificate and defer ECC migration. No production configuration, certificate, key, DNS setting or service was changed. This is a scoped review, not a complete TLS or security audit.

## Certificate and proxy configuration {#certificate-and-proxy-configuration}

Nginx configuration inspection identified one unique certificate file referenced by four HTTPS server blocks: the default HTTPS server, mustard.blog, pick.mustard.blog and signup.mustard.blog. The bucket hostname was not identified as a separate consumer of that certificate in the inspected configuration.

| Item | Observed result |
| --- | --- |
| Issuer | Cloudflare Origin CA |
| Leaf public key | RSA-2048 |
| Certificate signature | SHA-256 with RSA |
| Hostname coverage | Apex and first-level wildcard |
| Validity | 2023–2038; not expired at review |
| Cloudflare encryption mode | Full (strict), automatic management enabled |
| Cloudflare origin certificate listing | One entry, hostname coverage and expiry date consistent with server output |
| DNS proxy | All records proxied, operator reported |

Cloudflare Full (strict) validates the origin certificate under the conditions described in its [official documentation](https://developers.cloudflare.com/ssl/origin-configuration/ssl-modes/full-strict/). No per-host override or Authenticated Origin Pulls status was verified. Certificate paths, serial numbers, fingerprints and private key material are omitted from this public record.

## Direct origin trust verification {#direct-origin-trust-verification}

The server downloaded the official Cloudflare RSA Origin CA root and used OpenSSL to connect directly to the IPv4 loopback HTTPS listener, with SNI, hostname verification and verification-error rejection enabled. All three named hosts returned successful verification.

| Host | TLS protocol | Certificate and hostname verification |
| --- | --- | --- |
| mustard.blog | TLS 1.3 | OK |
| pick.mustard.blog | TLS 1.3 | OK |
| signup.mustard.blog | TLS 1.3 | OK |

All three connections negotiated the cipher suite `TLS_AES_256_GCM_SHA384`, RSA-PSS handshake signatures with SHA-256, and X25519 ephemeral key exchange. The leaf certificate's signature algorithm, handshake authentication signature, ephemeral key exchange and symmetric encryption are distinct. The RSA certificate does not imply RSA key transport; the observed ephemeral key exchange supports forward secrecy.

These probes validated the named IPv4 loopback connections, not actual Cloudflare-to-origin negotiation, IPv6, every TLS client profile, or full application functionality. The prior Dec 8 protocol and service checks were not repeated.

## Decision and follow-up {#decision-and-follow-up}

Cloudflare supports RSA and ECC Origin CA certificates, as described in its [HTTPS configuration guidance](https://developers.cloudflare.com/use-cases/solutions/encrypt-all-keep-site-secure/). ECC migration could improve classical authentication strength with an appropriate curve and reduce key size, but it is not a post-quantum transition. No candidate certificate was issued or tested. The current observations do not identify an urgent certificate replacement requirement; this is an operational risk decision, not an unconditional endorsement of RSA-2048 through the certificate's expiry.

The operator approved retaining the certificate and Full (strict) mode, with no Nginx reload, restart, container recreation or revocation. Reassess on relevant security guidance changes, suspected key compromise, certificate renewal or HTTPS configuration restructuring. Any future migration requires its own compatibility checks, trust-chain and hostname verification, preserved rollback material and targeted service validation before retiring the old certificate. Authenticated Origin Pulls remains a separate, unverified control.

## Related records {#related-records}

- [Cryptographic readiness audit](cryptographic-readiness-audit-2026-12-03.md)
- [Nginx and Cloudflare TLS protocol review](nginx-tls-protocol-hardening-2026-12-08.md)
