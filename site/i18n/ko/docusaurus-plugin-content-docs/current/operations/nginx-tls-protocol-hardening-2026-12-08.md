# Nginx 및 Cloudflare TLS 프로토콜 점검 (2026-12-08)

## 범위와 결과 {#scope-and-outcome}

2026-12-08(일본 시간), 머스타드 운영자는 예정된 CRYPTO-004 TLS 프로토콜 점검을 완료하고 Cloudflare 최소 TLS 버전을 1.0에서 1.2로 상향했습니다. 근거는 운영자가 제공한 터미널 출력과 선택된 Cloudflare 설정의 화면 캡처입니다. Nginx 설정 수정, 재적용, 재시작, 컨테이너 재생성 또는 인증서 변경은 수행하지 않았습니다. 이 기록은 범위를 제한한 보안 강화 기록이며, 보안 사고의 증거나 전체 TLS 감사 결과가 아닙니다.

## 원본 설정 및 협상 {#origin-configuration-and-negotiation}

Nginx는 활성 상태였으며 버전은 `1.24.0`(Ubuntu), OpenSSL은 `3.0.13`이었습니다. `nginx -t`를 통과했고 포트 443에서 IPv4 및 IPv6 수신 소켓을 확인했습니다. 전역 설정에는 `ssl_protocols TLSv1 TLSv1.1 TLSv1.2 TLSv1.3;`가 있었으며 Mastodon 가상 호스트에는 `ssl_protocols TLSv1.2 TLSv1.3;`가 명시돼 있었습니다. 기본 HTTPS 수신 소켓은 Mastodon 설정 파일에 선언돼 있었고, 조사한 출력에서 두 봇 가상 호스트에는 명시적 프로토콜 지시어가 없었습니다.

IPv4 루프백 수신 소켓으로 OpenSSL을 직접 연결해 Cloudflare를 우회했습니다. 기본 연결(SNI 없음) 및 SNI 이름 mustard.blog, pick.mustard.blog, signup.mustard.blog에서 TLS 1.0과 1.1은 프로토콜 버전 경고 70으로 거부됐고, TLS 1.2와 1.3은 성공적으로 협상됐습니다. 기대한 결과 16건을 모두 관측했습니다. 구형 클라이언트 시험에서는 시험용 클라이언트에만 `ALL:@SECLEVEL=0`을 적용했습니다.

| 프로토콜 | 관측된 원본 암호 스위트 |
| --- | --- |
| TLS 1.2 | ECDHE-RSA-AES256-GCM-SHA384 |
| TLS 1.3 | TLS_AES_256_GCM_SHA384 |

성공한 시험에서 원본은 Cloudflare Origin CA 인증서, RSA-PSS 핸드셰이크 서명 및 X25519 임시 키를 사용했습니다. 로컬 신뢰 저장소는 원본 인증서 체인을 검증하지 못했습니다. 이 시험으로 확인된 것은 프로토콜 협상이며 인증서 신뢰 또는 호스트명 검증이 아닙니다. IPv6 협상 및 실제 Cloudflare와 원본 사이의 연결은 캡처하지 않았습니다.

## 공개 에지 점검 결과 및 변경 {#public-edge-findings-and-change}

변경 전 공개 이름 4개(mustard.blog, pick.mustard.blog, signup.mustard.blog, bucket.mustard.blog)는 모두 TLS 1.0부터 1.3까지 허용했고, 공개 인증서 및 호스트명 검증도 성공했습니다. 의도한 정책에 부합한 결과는 16건 중 8건뿐이었습니다. 구형 연결은 ECDHE-ECDSA-AES128-SHA, TLS 1.2는 ECDHE-ECDSA-CHACHA20-POLY1305, TLS 1.3은 TLS_AES_256_GCM_SHA384로 협상됐습니다.

운영자는 Cloudflare Minimum TLS Version 설정이 1.0(기본값)이었다고 보고했으며 SSL/TLS → Edge Certificates에서 1.2를 선택했습니다. 화면 캡처에는 1.2가 선택된 상태가 표시됐습니다. 다른 설정 변경은 보고되지 않았습니다. 이 변경은 [RFC 8996](https://www.rfc-editor.org/rfc/rfc8996) 및 [RFC 9325](https://www.rfc-editor.org/rfc/rfc9325)에 부합합니다.

변경 후 공개 시험에는 명시적인 프로토콜 버전, SNI, 호스트명 검증 및 엄격한 인증서 검증을 적용했습니다. 각 구형 프로토콜은 기대한 프로토콜 버전 거부 응답을 반환했고, 각 최신 프로토콜은 인증서 검증 OK 상태로 성공적으로 협상됐습니다.

| 공개 이름 | TLS 1.0 | TLS 1.1 | TLS 1.2 | TLS 1.3 |
| --- | --- | --- | --- | --- |
| mustard.blog | 차단 | 차단 | 허용 | 허용 |
| pick.mustard.blog | 차단 | 차단 | 허용 | 허용 |
| signup.mustard.blog | 차단 | 차단 | 허용 | 허용 |
| bucket.mustard.blog | 차단 | 차단 | 허용 | 허용 |

변경 후 스크립트는 `PASSED=16` 및 `FAILED=0`을 보고했습니다. 이는 시험 위치에서 관측된 동작을 입증하며 모든 에지 위치를 포괄적으로 검증한 것은 아닙니다.

## 서비스 점검 {#service-checks}

| 점검 | 관측 결과 |
| --- | --- |
| Nginx 서비스 | active |
| Mastodon 공개 헬스체크 | HTTP 200, OK |
| Mastodon 인스턴스 API | HTTP 200 |
| 써브웨이 봇 WebFinger | HTTP 200, 기대한 계정 subject |
| 가입봇 로컬 헬스체크 | HTTP 200, status ok, pending 0 |
| 가입 웹훅 GET | HTTP 405, 기대한 메서드 거부 |

최초 가입 서비스 루트 경로 시험은 HTTP 404를 반환해 스크립트가 중단됐습니다. 루트 경로는 기존 정상 기준이 확립된 헬스체크 경로가 아니었습니다. 이후 위의 대상별 점검을 통과했습니다. 실제 가입 제출, 웹훅 POST, 연합 송수신 시험 또는 R2 객체 전송은 수행하지 않았습니다.

## 결정 및 후속 작업 {#decision-and-follow-up}

범위를 제한한 운영 점검과 에지 보안 강화는 완료됐습니다. 관측한 원본 협상에서 구형 프로토콜이 거부됐으므로 운영자는 현재 Nginx 설정을 유지하기로 명시적으로 결정했습니다. 광범위한 전역 지시어는 설정 일관성 문제로 남아 있으나 관측된 원본 노출은 아닙니다. HTTPS 가상 호스트를 추가하거나 기본 HTTPS 서버를 변경하기 전에 재검토합니다. 즉각적인 Nginx 재적용 또는 재시작은 계획하지 않습니다.

에지 최소 버전 변경으로 TLS 1.0 또는 1.1만 지원하는 클라이언트가 배제될 수 있으며 이용 비율은 측정하지 않았습니다. 중대한 호환성 장애로 롤백이 필요한 경우 기존 에지 설정은 1.0이었지만, 복원하면 구형 프로토콜이 다시 허용되므로 명시적인 위험 판단이 필요합니다. 롤백은 수행하지 않았습니다. 이번 점검은 모든 암호 스위트, 인증서 수명 주기, 애플리케이션 기능 또는 연합 호환성을 인증하지 않습니다. 별도의 DB 백업 암호화 및 격리 복원 시험 설계는 12월 13일 일정으로 유지합니다.

## 관련 기록 {#related-records}

- [Nginx 보안 패치 검증](../update-log/nginx-usn-9182-1-post-update-verification-2026-11-27.md)
- [백업 보호 및 파일 권한 강화](backup-permission-hardening-2026-12-07.md)
