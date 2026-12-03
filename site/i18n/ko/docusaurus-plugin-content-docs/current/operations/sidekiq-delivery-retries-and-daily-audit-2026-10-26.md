# 운영 환경 Sidekiq 전송 재시도, 일일 감사 및 외부 알림 (2026-10-26)

## 요약 및 상태 {#summary-and-status}

- **관측 일자:** 2026-10-26 (UTC/JST).
- **환경:** 운영 Mastodon 4.7.3, Docker Compose, Sidekiq 8.1.6, Redis.
- **범위:** 읽기 전용 큐·재시도 집합·실패 작업 보관 집합(Dead) 조사, systemd 일일 감사 및 Healthchecks.io 알림. 이메일과 Matrix/Element X 알림 채널을 시험했습니다.
- **결과:** 표본 체크포인트에서 일반 큐 6개에 대기 작업이나 관측 가능한 큐 지연이 없었습니다. 반복적인 연합 전송 재시도는 익명화한 소수의 대상에 집중되었습니다. 첫 일일 감사의 **예약 실행**은 단순 수동 실행이 아니라 **2026-10-26 01:30:29 UTC**에 성공했습니다.
- **주장하지 않는 사항:** 모든 연합 전송 성공, 원격 HTTP 오류의 근본 원인, 원격 서명 검증 성공, 알림 설치 후 첫 **예약** 외부 하트비트의 검증(다음 예정 시각 2026-10-27 01:30 UTC).

감사 구현은 Redis 초기화, 재시도 제거, 실패 작업 삭제, 강제 재시도, Sidekiq 재시작 또는 운영 Mastodon 레코드 변경을 **수행하지 않습니다**.

## 초기 상태 관측 {#initial-health-observations}

약 00:05 UTC에 Sidekiq 컨테이너는 `healthy` 상태였으며 Sidekiq 프로세스 1개, 대기 작업 0개, 표본에서 동작 중인 워커 0개, `default`, `ingress`, `mailers`, `pull`, `push`, `scheduler` 각각의 큐 크기 및 지연 시간은 0이었습니다. 저장된 카운터는 다음과 같습니다.

| 지표 | 관측값 |
| --- | ---: |
| 누적 처리 | 13,877,979 |
| 누적 실행 실패 | 1,320,791 |
| 재시도 집합 | 469 |
| 실패 작업 보관 집합(Dead) | 560 |
| 예약 작업 | 22 |

누적 실패 카운터는 반복 시도를 포함한 실패 실행 횟수를 계산합니다. 이는 현재의 고유한 실패 작업 수가 **아니며**, 작업 단위 실패율로 취급해서는 안 됩니다.

과거 일일 실행 실패 합계(UTC)에는 10월 20일 **1,473건**에 비해 10월 23일 **7,876건**, 10월 24일 **10,039건**이 포함되었습니다. 이러한 급증은 큐를 비우는 대신 추가 조사를 시작한 계기였습니다.

## 재시도 및 실패 작업 보관 집합 조사 {#retry-and-dead-set-investigation}

읽기 전용 클래스 및 오류 집계에서 재시도 집합의 대부분이 `ActivityPub::DeliveryWorker` 작업임을 확인했습니다. 관측된 재시도 오류에는 `Mastodon::UnexpectedResponseError`, `Stoplight::Error::RedLight`(회로 차단기), 드물게 발생하는 시간 초과가 포함되었습니다.

Sidekiq가 작업을 계속 처리했으므로 현재 재시도 수는 표본마다 달랐습니다. 00:38 UTC 스냅샷에서는 파싱한 서로 다른 대상 호스트 4곳에 **전송 재시도 439건**이 있었습니다(아래에서는 익명 순위로만 표시).

| 익명 대상 | 작업 수 | 기록된 마지막 오류 분포 |
| --- | ---: | --- |
| #1 | 392 | 회로 차단기 209건, HTTP 502 131건, HTTP 500 50건, HTTP 530 1건, 시간 초과 1건 |
| #2 | 39 | HTTP 401 (39건) |
| #3 | 7 | HTTP 401 (7건) |
| #4 | 1 | 시간 초과 (1건) |

순위는 **해당 스냅샷 안에서만** 의미가 있습니다. 이 공개 문서에는 대상 이름, 수신함 URL, 계정 ID 또는 활동 페이로드를 기록하지 않았습니다. 이 결과는 원격 엔드포인트에서 반복적인 실패가 발생했음을 시사하지만, 로컬 발신자, 원격 애플리케이션, 프록시, 네트워크 또는 서명 구현 중 무엇이 HTTP 응답의 원인인지 입증하지는 않습니다.

00:45 UTC에는 현재 전송 재시도 **432건**이 **서로 다른 로컬 발신 계정 3개**와 관련되어 있었으며, 432건 중 **427건**이 하나의 계정에서 발생했습니다. 가장 많은 재시도가 집중된 대상에는 세 발신 계정 모두의 전송이 포함되었습니다. HTTP 401을 반환한 두 대상은 해당 스냅샷에서 가장 활동량이 많은 발신 계정에만 나타났습니다. 이후 스냅샷에서 계정을 검사한 결과 각 발신 계정은 존재했고 로컬 계정이었으며 정지되거나 영구적으로 이용 불가능한 상태가 아니었고, 폐기되지 않고 만료되지 않은 키 쌍 하나가 있었습니다. 세 레코드 모두 기존 개인 키 필드는 비어 있었습니다. 키 쌍의 존재만으로 외부 발신 HTTP 서명 성공 또는 원격 서버의 수락을 검증할 수는 **없습니다**.

`ActivityPub::DeliveryWorker`가 보고한 실제 적용 Sidekiq 옵션은 `queue: "push"`, `retry: 16`, `dead: false`였습니다. 현재 재시도 중 상당수가 소진 한계에 근접했으므로 재시도 집합에서 사라진 것을 전송 성공으로 해석할 수 없습니다. 작업은 성공할 수도 있고, 애플리케이션 로직에 따라 전송하지 않고 종료할 수도 있으며, 재시도 횟수를 소진하고도 Dead 집합에 들어가지 않을 수 있습니다.

Dead 작업 560건은 이러한 전송 재시도 집중 현상과 별개였습니다. 과거 오류에는 미디어 다운로드 시간 초과 및 S3 호환 멀티파트 업로드 오류가 포함되었습니다. 관측된 `Aws::S3::MultipartUploadError` Dead 항목 **124개**의 마지막 실패 날짜는 8월부터 **2026-10-19**까지 분포했습니다. 이 항목들이 존재한다고 해서 당시 Cloudflare R2 복구 작업이 10월 23~24일 재시도 급증을 일으켰다고 입증할 수 없습니다. 마지막 실패 날짜는 최초 실패 날짜와 반드시 일치하지 않습니다.

### 타임스탬프 분석 정정 {#timestamp-analysis-correction}

`failed_at`을 처음 그룹화하려던 시도에서는 밀리초 단위 타임스탬프를 초 단위로 잘못 해석하여 58xxx년이라는 불가능한 날짜가 나왔습니다. 이는 **분석 스크립트의 오류**이며 Sidekiq 시계의 결함이 아닙니다. 수정한 쿼리에서는 Sidekiq 작업의 `failed_at` 및 `retried_at` API 메서드를 사용했습니다. 정정한 스냅샷의 전송 작업 **446건**의 최초 실패 날짜는 UTC 기준 10월 23일(**162건**), 10월 24일(**201건**), 10월 25일(**83건**)이었습니다. 이 집계는 해당 날짜의 모든 실패가 아니라 **당시 재시도 집합에 남아 있던 작업**을 나타냅니다.

## 일일 감사 설치 및 검증 {#daily-audit-installation-and-verification}

운영자는 다음 root 소유 파일을 설치했으며 수동 검증을 통과할 때까지 타이머를 **비활성화** 상태로 유지했습니다.

- `/usr/local/libexec/mustard-sidekiq-audit`: 오류 발생 시 즉시 중단하는 읽기 전용 Bash 감사. Docker 접근 권한이 있는 비root 배포 계정으로 실행합니다(Docker 접근 권한은 호스트 수준 권한을 부여할 수 있습니다).
- `mustard-sidekiq-audit.service`: `Type=oneshot` systemd 유닛, 저널 출력, 시작 제한 시간 5분.
- `mustard-sidekiq-audit.timer`: `OnCalendar=*-*-* 01:30:00 UTC`, `AccuracySec=1min`, `Persistent=true`.

감사는 Docker 컨테이너의 `running/healthy` 상태를 검사하고 Sidekiq API를 통해 누적 카운터, Retry/Dead/Scheduled 크기, 프로세스 및 동작 중인 워커 수, 각 큐의 크기 및 지연 시간, 최근 3일의 UTC 기준 일일 처리 및 실패 합계를 읽습니다.

**STEP 10A–10B:** 호스트 식별 정보, Docker, Compose, systemd/NTP 및 경로와 유닛의 충돌 여부를 확인했습니다. `bash -n`, `systemd-analyze calendar`, `systemd-analyze verify`를 통과했습니다. 파일을 설치했으며 타이머는 의도적으로 `disabled/inactive` 상태로 유지했습니다.

**STEP 10C(수동):** `systemctl start mustard-sidekiq-audit.service`가 성공했습니다. `Result=success`, `ExecMainStatus=0`, 감사 완료 표식과 저널 출력을 확인했습니다. oneshot 서비스는 정상적으로 `inactive/dead` 상태로 돌아갔으며 타이머는 비활성화 상태로 유지했습니다.

**STEP 10D(활성화):** `systemctl enable --now`로 타이머를 활성화하고 시작했습니다. 상태는 `enabled`, `active (waiting)`, `Persistent=yes`였으며 예상한 서비스와 캘린더 이벤트를 대상으로 했습니다.

**STEP 10E(첫 예약 실행):** journald에는 **2026-10-26T01:30:29Z**에 타이머로 시작된 감사와 성공적인 서비스 완료가 기록되었습니다. 다음 실행 예정 시각은 **2026-10-27 01:30 UTC**였습니다. 예약 감사에서 다음을 보고했습니다.

| 지표 | 예약 실행 표본 |
| --- | ---: |
| 컨테이너 | running/healthy |
| 프로세스 / 동작 중인 워커 | 1 / 0 |
| 대기 작업 | 0 |
| 재시도 | 416 |
| Dead | 560 |
| 예약 작업 | 20 |
| 누적 처리 | 13,881,239 |
| 누적 실행 실패 | 1,320,869 |
| 큐 크기 / 관측 지연 시간 | 6개 큐 모두 0 / 0.0초 |

이전 수동 표본에서는 재시도 **430건**이 있었습니다. 이후의 **416건**은 감소한 스냅샷이지 원격 전송 14건의 성공을 입증하는 것이 **아닙니다**.

## 운영 및 복구 {#operation-and-recovery}

작업 상태를 변경하지 않고 타이머와 최근 감사를 조사합니다.

```bash
systemctl status mustard-sidekiq-audit.timer --no-pager
systemctl list-timers --all mustard-sidekiq-audit.timer --no-pager
sudo journalctl -u mustard-sidekiq-audit.service -b -n 100 --no-pager
systemctl show mustard-sidekiq-audit.service -p Result -p ExecMainStatus
```

감사가 실패하면 작업을 변경하기 전에 저널 오류, Docker/Compose 접근 권한, 애플리케이션 상태 및 Redis 연결을 조사합니다. 감사 실패 자체가 사용자에게 나타난 Mastodon 서비스 중단의 증거는 아닙니다. **모니터링만** 일시 중단하려면 운영자는 `sudo systemctl disable --now mustard-sidekiq-audit.timer`를 사용할 수 있습니다. 이는 Sidekiq 서비스를 중지하지 **않습니다**. 재활성화는 별도의 의도적인 결정입니다.

일일 감사는 이제 **journald 기록과 Healthchecks.io 하트비트**를 생성합니다. 별도의 root 소유 `ExecStopPost` 알림 도구는 감사 성공 시 성공 이벤트를, systemd가 감사 실패를 보고하면 `/fail` 이벤트를 전송합니다. 예약 하트비트가 누락된 경우에도 외부 알림이 발생할 수 있습니다. 이메일과 Matrix/Element X 전송은 운영 감사의 강제 실패가 아니라 격리된 시험용 점검을 통해 검증했습니다. 여전히 **큐 지연 시간이나 재시도 수의 임계값 알림은 구성되어 있지 않으며**, 이 하트비트는 일반 HTTPS 가용성 모니터가 아닙니다. 저널 보존은 호스트의 기존 journald 정책을 따릅니다.

## 외부 하트비트 및 알림 도입(STEP 14A–14E) {#external-heartbeat-and-notification-rollout-step-14a14e}

기존 읽기 전용 감사 로직과 systemd 타이머 일정을 유지했습니다. 외부 모니터링은 별도로 추가했습니다.

| 구성 요소 | 검증된 상태 |
| --- | --- |
| 운영 점검 | `Mustard Sidekiq Daily Audit`, 캘린더 `*-*-* 01:30:00 UTC`, UTC 시간대, 유예 시간 10분 |
| 일일 실행 | `mustard-sidekiq-audit.timer` 활성화 및 동작 중, `Persistent=true` |
| 인증 정보 파일 | `/etc/mustard-monitoring/sidekiq-healthchecks.url`, `root:root` / `0600`, 상위 디렉터리 접근 제한 |
| 알림 도구 | `/usr/local/libexec/mustard-sidekiq-healthchecks-notify`, root 소유, 실행 가능 |
| 서비스 드롭인 | `/etc/systemd/system/mustard-sidekiq-audit.service.d/10-healthchecks.conf` |
| 외부 채널 | 이메일 연동 및 Matrix 연동, iPhone Element X 푸시 포함 |

드롭인은 감사 **이후** 알림 도구를 실행합니다.

```ini
[Service]
ExecStopPost=-+/usr/local/libexec/mustard-sidekiq-healthchecks-notify
```

`+` 접두사는 읽기 전용 Sidekiq 감사가 `ubuntu`로 실행되더라도 알림 도구가 root로 실행되어 root 전용 URL 파일을 읽을 수 있게 합니다. `-` 접두사는 알림 전송 실패가 감사 서비스 결과를 덮어쓰지 않도록 합니다. 스크립트는 systemd가 제공한 `SERVICE_RESULT`를 평가합니다. `success`이면 일반 하트비트를 전송하고, 성공이 아닌 값이면 Healthchecks `/fail` 신호를 보냅니다. 두 분기는 오프라인 `--dry-run` 테스트를 통과했으며, **실제 운영 환경의 실패 분기를 유발하지는 않았습니다**.

스크립트는 비밀 Ping URL을 curl 명령 인자에 넣지 않고 표준 입력을 통해 curl 설정을 전달합니다. HTTPS 전용 전송과 제한 시간을 사용하며 비밀정보가 아닌 전송 상태만 journald에 기록합니다. 파일 경로와 권한 모드는 문서화했으나 **Ping URL, UUID, Matrix 토큰, 방 ID, 이메일 주소 또는 원본 인증 정보는 포함하지 않습니다**.

### 검증 근거 {#validation-evidence}

- systemd, 스크립트 구문, DNS, HTTPS 접근 가능 여부에 대한 사전 점검에 통과했습니다. Healthchecks 시험용 `/log` 요청은 운영 점검 상태를 변경하지 않고 `OK`를 반환했습니다.
- 알림 도구 설치 후 수동으로 시작한 **운영 감사**가 성공했습니다. journald에는 `=== SIDEKIQ AUDIT COMPLETED ===`와 `Healthchecks success event: DELIVERED`가 기록되었으며 systemd는 `Result=success`, `ExecMainStatus=0`을 보고했습니다.
- 별도의 일회용 Healthchecks 시험 점검에서 초기 일반 핑, `/fail` 핑, 복구 핑을 차례대로 수신했습니다. 해당 점검의 **실패 및 복구 이메일 알림**을 수신했습니다.
- Matrix 연동은 별도의 점검으로 시험했습니다. 비공개 운영 방에 실패 및 복구 메시지가 도착했으며 **둘 다 iPhone Element X 푸시를 발생시켰습니다**. 운영 점검에는 시험용 `/fail` 이벤트를 보내지 않았습니다.
- 이러한 전송 테스트 이후 운영 점검은 **Email ON 및 Matrix ON**으로 설정했습니다. 임시 시험 점검은 운영 모니터링의 의존 요소가 아니었습니다.
- 최종 읽기 전용 감사에서 알림 도구의 존재, 비밀정보 파일의 `600 root:root` 권한, systemd 드롭인 설정, 감사 완료 표식, journald의 성공 Healthchecks 이벤트, 활성 타이머 및 다음 예약 실행 시각 **2026-10-27 01:30:00 UTC**(**10:30 JST**)를 확인했습니다.

**근거의 한계:** 이메일 및 Matrix 전송은 시험용 점검을 대상으로 종단 간 검증을 수행했습니다. 운영 감사에서 Healthchecks까지의 **성공** 경로는 운영 서비스의 수동 시작으로 시험했습니다. 도입 이후 운영 환경의 **예약 하트비트**, 실제 운영 감사 실패의 알림 경로, 실제 장애 중 하트비트를 보내지 못한 상황은 이 기록 작성 시점에 시험하지 않았습니다. 다음 예약 실행이 발생한 후 그 결과를 확인해야 합니다.

### 안전한 검증 및 대응 {#safe-verification-and-response}

읽기 전용 검사:

```bash
systemctl is-enabled mustard-sidekiq-audit.timer
systemctl is-active mustard-sidekiq-audit.timer
systemctl list-timers --all mustard-sidekiq-audit.timer
systemctl show mustard-sidekiq-audit.service -p Result -p ExecMainStatus -p DropInPaths
sudo journalctl -u mustard-sidekiq-audit.service -n 100 --no-pager
sudo stat -c '%a %U:%G' /etc/mustard-monitoring/sidekiq-healthchecks.url
```

이메일 또는 Matrix 경고가 도착하면 외부 점검 이력과 systemd 저널을 확인한 뒤 감사가 **실패했는지**, **실행되지 않았는지**, **실행되었으나 보고하지 못했는지**(네트워크 또는 알림 실패) 판단합니다. 이 경우들을 구분합니다. Sidekiq Retry/Dead 자동 제거, Redis 초기화, 서비스 재시작 또는 운영 점검에 의도적으로 실패 신호를 보내는 행동은 피합니다. Healthchecks 핑 성공은 모니터링 실행 및 보고의 성공을 입증하지만, 원격 ActivityPub 전송을 보장하는 것은 **아닙니다**.

## 결론 및 후속 조치 {#conclusions-and-follow-up}

1. Retry/Dead 집합을 주기적으로 비우기보다 큐 지연 시간과 서비스 상태 관측을 우선합니다.
2. 원격 5xx·시간 초과·회로 차단기 응답과 지속적인 401 응답을 구분합니다. 직접적인 근거 없이 모든 실패를 서명 또는 저장소 문제로 돌리지 않습니다.
3. 전송 재시도 소진(`retry: 16`, `dead: false`) 동작을 고려합니다. 재시도 수 감소는 전송 성공 지표가 아닙니다.
4. 모니터링 스크립트의 읽기 전용 특성을 유지하며 컨테이너 자동 재시작, 모든 작업 재시도, 큐 삭제 또는 Redis 초기화를 하지 않습니다.
5. 시험한 외부 하트비트 및 알림 채널 두 개를 유지하고, journald를 주기적으로 검토하며 알림 설치 이후 다음 예약 외부 하트비트를 검증합니다. 별도의 시험 점검에서 수행한 알림 테스트와 실제 운영 실패 경로 시험을 혼동하지 않습니다.
6. 필요할 때만 개인정보를 보호하는 진단 방법으로 HTTP 401 대상을 재평가하며, 로컬 서명 생성과 원격 수락을 구분합니다.

관련 기록: [계정 삭제 후 발생한 이전 pull 큐 적체](../incidents/012-sidekiq-pull-queue-backlog-after-account-deletion.md). 해당 장애에는 대규모의 일시적인 `pull` 적체가 있었으나, 이번 조사는 **일반 큐가 비어 있는 상태**에서 주로 `push` 전송 재시도를 대상으로 했습니다. 두 사례를 혼동해서는 안 됩니다.

이 기록에서는 원본 요청 및 응답 본문, 구체적인 원격 대상, 발신 계정 식별자, 개인 키, 토큰 및 비밀정보를 제외했습니다.
