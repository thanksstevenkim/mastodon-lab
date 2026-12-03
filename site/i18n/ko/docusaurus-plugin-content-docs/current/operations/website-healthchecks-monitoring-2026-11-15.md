# 1분 주기 웹사이트 가용성 점검 및 Healthchecks 알림 (2026-11-15)

## 목적 및 결과 {#purpose-and-outcome}

2026-11-13, 운영 환경의 Nginx 시작 실패로 짧은 Cloudflare 521 장애가 발생했습니다. 기존 Sidekiq 일일 감사는 그날 앞서 성공적으로 실행되었으나 그 사이에 발생한 웹사이트 장애를 감지할 수 없었습니다. 이는 예약된 Sidekiq 및 큐 점검이지 **지속적인 공개 HTTP 가용성 모니터링이 아니기 때문**입니다. 당시 장애 중 Matrix 알림이 도착하지 않아 이러한 한계를 발견했습니다.

**2026-11-15**, 운영자는 독립된 1분 주기의 웹사이트 점검과 **이메일** 및 **Matrix** 알림 채널을 활성화한 전용 Healthchecks.io 점검을 추가했습니다.

**검증된 사항:** 수동 점검과 첫 systemd 타이머 실행에서 HTTP 200을 반환했고 두 실행 모두 Healthchecks 성공 이벤트 전송이 이루어졌습니다. **검증되지 않은 사항:** 이 운영 웹사이트 점검의 실제 실패 경로 알림 전송, 외부의 독립적인 웹사이트 접근 가능 여부, 장기간 중단 없는 모니터링입니다.

관련 기록:

- [2026-11-13 Nginx 시작 실패 및 Cloudflare 521 장애](../incidents/014-nginx-restart-dns-failure-after-glibc-update-2026-11-13.md)
- [Sidekiq 일일 감사 및 Healthchecks/Matrix 알림](sidekiq-delivery-retries-and-daily-audit-2026-10-26.md)
- [R2 캐시 정리 및 주간 모니터링](cloudflare-r2-media-cleanup-and-weekly-automation-2026-11-15.md)
- [Ubuntu 패키지 유지보수 및 통제된 재부팅](ubuntu-24-04-package-updates-and-reboot-2026-11-15.md)

## 구성 {#architecture}

| 구성 요소 | 역할 |
| --- | --- |
| `mustard-website-monitor.timer` | 1분마다 실행하도록 예약한 systemd 타이머, `Persistent=false` |
| `mustard-website-monitor.service` | `ubuntu` 계정으로 HTTP를 점검하는 `Type=oneshot` 유닛. 후속 알림 도구는 root로 실행 |
| `/usr/local/libexec/mustard-website-http-check` | 공개 주소 `https://mustard.blog/`의 HTTPS 응답 검사 |
| `/usr/local/libexec/mustard-website-healthchecks-notify` | 검증된 Sidekiq 방식 알림 도구의 별도 복사본. 자체 인증 정보 파일 사용 |
| `/etc/mustard-monitoring/website-healthchecks.url` | root 권한으로 보호되는 전용 Healthchecks Ping URL. 이 기록에 **포함하지 않음** |
| `Mustard Website Monitor` | 전용 Healthchecks.io 점검. 이메일 및 기존 Matrix 알림 대상 활성화 |

HTTP 점검은 `curl`을 사용하며 **연결 제한 시간 4초**, **전체 제한 시간 10초**, HTTPS 전용 프로토콜을 적용하고 정확히 **HTTP 200**을 요구합니다. 네트워크 오류와 200 이외의 HTTP 상태(521 포함)는 실패 종료 상태를 반환합니다. 알림 도구는 다음과 같이 연결됩니다.

```ini
[Service]
ExecStopPost=-+/usr/local/libexec/mustard-website-healthchecks-notify
```

알림 도구는 `SERVICE_RESULT=success`인 경우 일반 Healthchecks 핑을 보내고, 성공이 아닌 경우 `/fail` 핑을 보냅니다. systemd의 `-+` 접두사는 root 전용 비밀정보에 접근할 수 있도록 하면서도 알림 전송 실패가 점검의 주 종료 결과를 덮어쓰지 않도록 합니다.

Healthchecks 점검은 **1분 주기** 및 **2분 유예 시간**으로 구성했고 이메일과 Matrix 알림을 모두 활성화했습니다. 직접적인 `/fail` 핑은 실패 이벤트이며 **웹사이트 점검이 두 번 연속 실패할 때까지 기다리지 않습니다**. 호스트가 핑을 전혀 보낼 수 없는 경우 Healthchecks는 설정한 주기와 유예 시간이 지난 뒤 신호 누락에 대해 알림을 보낼 수 있습니다. 실제 시각은 서비스 측 처리 및 전송 지연의 영향을 받습니다.

이 구성은 의도적으로 다음과 분리되어 있습니다.

- `mustard-sidekiq-audit.timer`: 매일 읽기 전용 큐 및 상태 감사를 수행하고 별도의 Healthchecks 점검에 보고합니다.
- `mustard-media-cache-cleanup.timer`: 주간 원격 첨부 미디어 캐시 정리를 수행하며 자체 Healthchecks 점검에 보고합니다.

웹사이트 모니터를 설치하기 위해 기존 타이머, 운영 컨테이너, Compose 파일, Nginx 설정 또는 미디어 객체를 변경하지 않았습니다.

## 설치 및 근거 {#installation-and-evidence}

운영자는 점검 실행 파일, 이전에 정상 동작한 Sidekiq 알림 도구에서 파생한 전용 알림 도구, 접근이 제한된 Ping URL 파일, systemd 유닛 두 개를 설치했습니다. `bash -n` 구문 검사와 `systemd-analyze verify` 유닛 검사에서 오류가 반환되지 않았습니다.

타이머를 활성화하기 전 첫 직접 점검 결과:

```text
WEBSITE_CHECK=OK HTTP=200
```

알림 도구의 모의 실행은 실제 실패 핑을 보내지 않고 예상한 성공 및 실패 분기 메시지를 반환했습니다.

```text
DRY-RUN: Would send success event
DRY-RUN: Would send failure event
```

운영자는 서비스를 한 번 수동으로 시작한 뒤 타이머를 활성화했습니다. journald에서 초기 실행과 첫 예약 실행을 확인했습니다(UTC).

```text
Nov 15 14:02:15 ... WEBSITE_CHECK=OK HTTP=200
Nov 15 14:02:15 ... Healthchecks success event: DELIVERED
Nov 15 14:02:15 ... Finished mustard-website-monitor.service ...
Nov 15 14:03:01 ... WEBSITE_CHECK=OK HTTP=200
Nov 15 14:03:01 ... Healthchecks success event: DELIVERED
Nov 15 14:03:01 ... Finished mustard-website-monitor.service ...
```

타이머의 첫 예약 이벤트는 2026-11-15 **14:03 UTC**(23:03 JST)였습니다. Mastodon을 중지하거나 521 오류를 강제로 발생시키거나 운영 환경에 `/fail` 이벤트를 전송할 필요가 없었습니다.

## 한계 및 운영 {#limitations-and-operations}

1. **서버 내부에서 실행하는 점검은 완전히 독립적인 외부 점검이 아닙니다.** 공개 호스트 이름을 사용하더라도 curl 요청은 모니터링 대상 서버에서 발생합니다. 외부에서만 발생하는 문제, 지역별 문제, 라우팅 및 CDN 문제 중 일부는 결과에 반영되지 않을 수 있습니다. 서버가 완전히 중단되면 Healthchecks는 핑 전송이 멈추고 유예 시간이 지난 뒤에만 이를 추론할 수 있습니다.
2. **요청 한 번의 실패로 명시적인 실패 핑이 전송됩니다.** 일시적인 네트워크 또는 CDN 문제로 잘못된 경보가 발생할 수 있습니다. 실제 경보가 지나치게 빈번해 도입할 근거가 생기기 전에는 상태를 저장하는 연속 실패 처리 방식을 추가하지 않습니다.
3. **성공 이벤트 전송과 Matrix 실패 알림 검증은 동일하지 않습니다.** 기존 Matrix 및 이메일 채널은 앞서 별도의 시험용 점검으로 테스트했습니다. 실제 웹사이트 점검의 실패 경로 및 복구 경로는 운영 환경을 대상으로 의도적인 시험을 수행하지 않았습니다.
4. **HTTP 200은 제한적인 신호입니다.** 인증된 세션, 연합 기능, Streaming, 미디어 조회 및 콘텐츠의 정확성을 검증하지 않습니다.
5. 터미널 로그, GitHub, 채팅 또는 공개 상태 메시지에 **전용 Ping URL을 노출하지 않습니다**.

향후 경보에 대한 최소한의 읽기 전용 조사:

```sh
systemctl list-timers --all 'mustard-*.timer' --no-pager
sudo journalctl -u mustard-website-monitor.service -n 40 --no-pager
systemctl show mustard-website-monitor.service -p Result -p ExecMainStatus
```

서버 저널에서 `DELIVERED`를 보고했으나 경고가 도착하지 않았다면 Healthchecks 이벤트 이력에서 신호 수신과 Matrix 및 이메일 알림 상태를 대조합니다. 알림을 검증하려고 운영 환경의 장애를 유발하지 **않습니다**.

## 최종 결정 {#final-decision}

기존 Sidekiq 및 R2 타이머는 변경하지 않고 웹사이트 모니터를 현재 주기로 활성화한 상태를 유지합니다. 광범위한 새 테스트보다 실제 관측된 장애를 토대로 알림 품질을 평가합니다. 새 유료 모니터링 제공자를 도입하지 않고도 여러 Nginx 및 521 장애에서 발견된 공백을 해소하면서, 서버 내부에서 실행하는 점검의 한계를 문서로 유지합니다.
