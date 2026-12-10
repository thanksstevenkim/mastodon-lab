# 원본 TLS 인증서 검토 (2026-12-10)

## 범위와 결과 {#scope-and-outcome}

2026-12-10(JST), 머스타드 운영자는 예정된 CRYPTO-003 원본 TLS 인증서 검토를 완료했다. 근거는 운영자가 제공한 Nginx/OpenSSL 출력, Cloudflare 대시보드 화면 캡처 및 DNS 프록시 상태에 대한 운영자 보고다. 운영자는 기존 RSA-2048 원본 인증서를 유지하고 ECC 전환을 보류하기로 결정했다. 운영 환경의 구성, 인증서, 키, DNS 설정 또는 서비스를 변경하지 않았다. 이는 범위가 한정된 검토이며 전체 TLS 또는 보안 감사가 아니다.

## 인증서 및 프록시 구성 {#certificate-and-proxy-configuration}

Nginx 구성 조사에서 네 개의 HTTPS 서버 블록(기본 HTTPS 서버, mustard.blog, pick.mustard.blog 및 signup.mustard.blog)이 동일한 인증서 파일 한 개를 참조하는 것으로 확인됐다. 조사한 구성에서 버킷 호스트 이름이 해당 인증서를 별도로 사용하는 것으로 확인되지는 않았다.

| 항목 | 관찰 결과 |
| --- | --- |
| 발급기관 | Cloudflare Origin CA |
| 최종 인증서 공개키 | RSA-2048 |
| 인증서 서명 | SHA-256 with RSA |
| 호스트 이름 범위 | 최상위 도메인 및 1단계 와일드카드 |
| 유효기간 | 2023–2038년; 검토 시점에 만료되지 않음 |
| Cloudflare 암호화 모드 | Full (strict), 자동 관리 활성화 |
| Cloudflare 원본 인증서 목록 | 1개 항목, 호스트 이름 범위와 만료일이 서버 출력과 일치 |
| DNS 프록시 | 모든 레코드에 프록시 적용, 운영자 보고 |

Cloudflare Full (strict)는 [공식 문서](https://developers.cloudflare.com/ssl/origin-configuration/ssl-modes/full-strict/)에 설명된 조건에 따라 원본 인증서를 검증한다. 호스트별 예외 설정이나 Authenticated Origin Pulls 상태는 확인하지 않았다. 인증서 경로, 일련번호, 지문 및 개인키 자료는 이 공개 기록에서 생략한다.

## 원본 신뢰 체인 직접 검증 {#direct-origin-trust-verification}

서버에서 공식 Cloudflare RSA Origin CA 루트 인증서를 내려받고 OpenSSL로 IPv4 루프백 HTTPS 리스너에 직접 접속했다. SNI, 호스트 이름 검증 및 검증 오류 시 연결 거부를 활성화했으며 세 호스트 모두 검증에 성공했다.

| 호스트 | TLS 프로토콜 | 인증서 및 호스트 이름 검증 |
| --- | --- | --- |
| mustard.blog | TLS 1.3 | OK |
| pick.mustard.blog | TLS 1.3 | OK |
| signup.mustard.blog | TLS 1.3 | OK |

세 연결 모두 암호 스위트 `TLS_AES_256_GCM_SHA384`, SHA-256을 이용한 RSA-PSS 핸드셰이크 서명, X25519 임시 키 교환을 협상했다. 최종 인증서의 서명 알고리즘, 핸드셰이크 인증 서명, 임시 키 교환 및 대칭키 암호화는 서로 구분된다. RSA 인증서가 RSA 키 전송을 의미하는 것은 아니며, 관찰된 임시 키 교환은 순방향 비밀성을 지원한다.

이번 점검은 지정된 IPv4 루프백 연결을 검증한 것으로, 실제 Cloudflare와 원본 서버 사이의 협상, IPv6, 모든 TLS 클라이언트 유형 또는 전체 애플리케이션 기능을 검증한 것은 아니다. 이전 12월 8일 프로토콜 및 서비스 점검은 반복하지 않았다.

## 결정과 후속 조치 {#decision-and-follow-up}

Cloudflare는 [HTTPS 구성 안내](https://developers.cloudflare.com/use-cases/solutions/encrypt-all-keep-site-secure/)에 설명된 대로 RSA와 ECC Origin CA 인증서를 지원한다. 적절한 곡선을 사용한 ECC 전환은 고전적 인증 강도를 개선하고 키 크기를 줄일 수 있지만 양자내성 전환은 아니다. 후보 인증서는 발급하거나 시험하지 않았다. 이번 관찰에서 긴급하게 인증서를 교체해야 할 필요성은 확인되지 않았다. 이는 운영 위험에 대한 결정이며 인증서 만료일까지 RSA-2048을 무조건 권장한다는 의미가 아니다.

운영자는 인증서와 Full (strict) 모드를 유지하기로 승인했으며 Nginx 설정 재적용, 재시작, 컨테이너 재생성 또는 인증서 폐기는 하지 않았다. 관련 보안 권고 변경, 키 유출 의심, 인증서 갱신 또는 HTTPS 구성 개편 시 재검토한다. 향후 전환 시 별도의 호환성 점검, 신뢰 체인 및 호스트 이름 검증, 복구용 자료 보존과 대상 서비스 검증을 마친 뒤 기존 인증서를 폐기해야 한다. Authenticated Origin Pulls는 별도의 미확인 보호 수단으로 남는다.

## 관련 기록 {#related-records}

- [암호화 대응 준비도 감사](cryptographic-readiness-audit-2026-12-03.md)
- [Nginx 및 Cloudflare TLS 프로토콜 점검](nginx-tls-protocol-hardening-2026-12-08.md)
