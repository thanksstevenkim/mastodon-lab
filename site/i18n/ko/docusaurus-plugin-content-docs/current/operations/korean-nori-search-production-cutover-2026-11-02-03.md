# 한국어 Nori 검색: 운영 전환 및 관리자 점검 수정 (2026-11-02~03)

## 결과 및 범위 {#outcome-and-scope}

- **서비스:** 머스타드, Mastodon 4.7.4, Docker Compose, Nori가 설치된 Elasticsearch 8.19.15.
- **전환 기간:** 2026-11-02~03 (JST). 2026-10-25~26에 시작한 단계적 작업에 이어 진행했습니다.
- **결과:** **완료.** 운영 Web 프로세스가 Nori 게시물 검색 인덱스를 사용했고 HTTP 200을 반환했으며 Elasticsearch 시스템 점검을 통과했습니다. 관리자는 이전부터 지속되던 대시보드 경고가 사라졌음을 확인했습니다.
- **배포 범위:** Web 서비스에 한정한 읽기 경로 전환과 이후의 관리자 점검 수정. 이 최종 배포 과정에서 새로운 인덱스 재구축, 삭제, 기존 데이터 채우기, Sidekiq 또는 Elasticsearch 재시작은 필요하지 않았습니다.
- **근거의 한계:** 읽기 경로, 설정, 표본 검색 동작, 인덱스 정의 및 관리자 점검을 검증했습니다. 포괄적인 검색 품질 또는 성능 벤치마크는 아닙니다.

이 문서는 앞서 작성한 [Nori 기능 개발 및 CI 검증](korean-nori-search-development-and-ci-validation-2026-10-25.md)과 [초기 운영 환경 단계적 도입 기록](production-maintenance-sidekiq-pghero-r2-nori-2026-10-25-26.md)에 이어지는 운영 전환 완료 기록입니다. 해당 문서들은 **이전의 미완료 상태**를 정확하게 설명하며 당시의 운영 기록으로 보존합니다.

## 시작 상태 및 안전장치 {#starting-point-and-safeguards}

이전 단계에서는 `analysis-nori`가 설치된 Elasticsearch 8.19.15 이미지를 배포하고, 별도의 물리 인덱스 `statuses_nori_v1`, `public_statuses_nori_v1`을 생성했습니다. Sidekiq의 섀도 동기화를 활성화하고 기존 데이터 채우기와 대상별 복구 작업을 완료했습니다. 기록된 접근 제어(ACL) 표본 검사는 각 Nori 인덱스에서 문서 50개씩 총 100개를 검사했으며 접근 권한 불일치가 관측되지 않았습니다. 이는 표본 기반 검증이지 인덱스 전체의 동등성을 입증한 것은 아닙니다.

롤백을 위해 기존 `statuses`, `public_statuses` 인덱스를 보존했습니다. 별도의 Elasticsearch 스냅샷 및 보관, 격리 환경 복구 작업은 이미 [Nori 도입 전 복구 보고서](elasticsearch-pre-nori-snapshot-r2-archive-and-disaster-recovery-2026-10-25.md)에 기록되어 있었습니다. 해당 복구 시험은 Elasticsearch 검색 데이터에 대한 것으로, Mastodon 서비스 전체를 복구한 것은 아닙니다.

읽기 경로 변경 소스는 [mastodon-v2 PR #16](https://github.com/thanksstevenkim/mastodon-v2/pull/16)으로 병합했습니다. 병합 커밋은 [`ea1e5106a8`](https://github.com/thanksstevenkim/mastodon-v2/commit/ea1e5106a8fdf73aa197b9f488eb9090949dd8da)입니다. 명시적인 전환 조건은 다음 세 플래그가 모두 `true`인 경우입니다.

- `ES_KOREAN_SEARCH_ENABLED`
- `ES_NORI_READ_ENABLED`
- `ES_NORI_READ_CUTOVER_ENABLED`

전환 시 마지막 플래그를 Web에 제공했습니다. 단계적 도입에 사용 중이던 Sidekiq 쓰기 프로세스와 Elasticsearch 서비스는 변경하지 않았습니다.

## 첫 Web 배포, 롤백 및 RAID I/O 대기 {#first-web-rollout-rollback-and-raid-io-wait}

Nori 읽기 경로를 적용한 이미지로 Web만 교체하는 첫 시도에서 컨테이너가 시작되었으나 Puma가 애플리케이션 사전 로딩 상태에 머물렀습니다. Web은 `unhealthy` 상태가 되었고 로컬 HTTP 상태 확인 요청에 성공하지 못했습니다. 이전 Web 이미지로 되돌렸지만 **서비스가 즉시 복구되지는 않았습니다.** 이전 이미지에서도 동일한 시작 지연이 발생했습니다.

읽기 전용 조사에서 Puma 마스터 프로세스가 인터럽트 불가능한 디스크 I/O 대기(`D` 상태)에 있었으며 커널 스택에 overlayfs/ext4를 통한 파일 읽기 작업이 포함된 것을 확인했습니다. 동시에 `/dev/md3`에서는 RAID1 일관성 **검사**가 진행 중이었습니다(재구축 아님). 두 구성원이 모두 존재했고(`[UU]`) 장애 장치는 보고되지 않았습니다.

운영자는 진행 중인 RAID 검사의 `sync_action`을 `idle`로 설정하여 검사를 중단했습니다. 이후 Puma가 시작 과정을 재개했고 이전 Web 이미지는 HTTP 200과 함께 `healthy` 상태가 되었습니다. 이러한 일련의 관측은 저장 장치 I/O 경합이 시작 지연에 기여했을 가능성을 시사하지만, **RAID 검사가 유일한 근본 원인이었음을 확정적으로 입증하지는 않습니다.** 검사는 중단했을 뿐 영구 비활성화하지 않았습니다. 일정 재조정이나 튜닝은 별도의 운영 유지보수 작업입니다.

첫 시도의 실패를 근거로 Nori 인덱스를 재구축하거나 이미 완료한 기존 데이터 채우기를 반복할 필요는 없었습니다. 복구 범위는 Web 이미지와 Compose 오버라이드로 한정했으며 이전 이미지와 날짜가 포함된 오버라이드 백업을 보존했습니다.

## Nori 읽기 경로 전환 성공 {#successful-nori-read-cutover}

Web 서비스가 복구되고 RAID 검사가 유휴 상태가 된 후 운영자는 이미 빌드한 다음 이미지를 재사용했습니다.

`mustardkim/mastodon-mustard:v4.7.4-ruby4.0.9-nori-read-7a718e3607`

Compose를 통한 Web 컨테이너 단독 재생성을 완료했습니다. 초기화 후 컨테이너는 `healthy`였으며 로컬 상태 확인 엔드포인트는 HTTP 200을 반환했습니다. Rails 런타임 점검 결과는 다음과 같습니다.

```text
Nori read enabled: true
Search indices: public_statuses_nori_v1, statuses_nori_v1
=== NORI ROUTING VERIFIED ===
```

검색 화면에서도 한국어 검색어에 대한 결과가 반환되었습니다. 이는 사용자가 검색 결과를 받을 수 있는 경로를 확인한 것이지, 재현율·정밀도·검색 순위·지연 시간의 개선을 측정한 것은 아닙니다. 읽기 경로 구현은 기존 접근 권한 설계를 보존했습니다. 표본 ACL 점검은 접근 권한 동등성 전체에 대한 증명이 아닙니다.

## 관리자 경고: 원인과 수정 {#administrator-warning-cause-and-correction}

읽기 경로 전환에 성공한 후에도 관리자 대시보드는 검색 인덱스 설정에 대한 경고를 계속 표시했습니다. 기존의 `Admin::SystemCheck::ElasticsearchCheck`는 Web 검색이 이미 Nori 인덱스로 연결되고 있었음에도 기존 `StatusesIndex`, `PublicStatusesIndex` 정의를 기존 물리 인덱스와 비교했습니다.

운영 환경의 읽기 전용 검사에서는 매핑과 Chewy 명세 양쪽에서 `statuses`, `public_statuses`가 불일치하는 것으로 보고되었습니다. 그러나 활성 Nori 정의와 직접 비교했을 때 두 Nori 인덱스의 **매핑은 일치**했습니다.

| 활성 물리 인덱스 | 매핑 비교 | 실제 인덱스 설정 비교 |
| --- | --- | --- |
| `statuses_nori_v1` | `true` | `PASS` |
| `public_statuses_nori_v1` | `true` | `PASS` |

두 Nori 인덱스 클래스에서 `specification.changed?`는 여전히 `true`를 반환했습니다. Chewy 8.4.1을 조사한 결과 이 메서드는 현재 정의를 저장된 Chewy 명세 스냅샷과 비교하며, **실행 중인 Elasticsearch 인덱스와 직접 비교하는 것이 아님**을 확인했습니다. 따라서 이 결과만으로 Nori 인덱스의 손상이나 오류를 입증할 수 없었습니다.

[mastodon-v2 PR #17](https://github.com/thanksstevenkim/mastodon-v2/pull/17)에서 관리자 점검을 다음과 같이 변경했습니다.

1. 읽기 전환이 활성화된 경우 실제 사용 중인 Nori 물리 인덱스를 선택합니다.
2. 오래된 명세 스냅샷을 인덱스 오류로 취급하는 대신, 실제 매핑과 실행 중인 Elasticsearch 설정(분석 설정 포함)을 예상 정의와 비교합니다.
3. Nori를 사용하지 않는 기존 모드 및 다른 인덱스 클래스에는 이전 점검 방식을 유지합니다.

PR의 첫 린트 검사에서 테스트 코드의 RuboCop `Style/MultipleComparison` 위반으로 실패했습니다. `Array#include?`를 사용하도록 테스트 코드만 소폭 수정하여 해결했습니다. 이후 Ruby 린트, Ruby 테스트, CodeQL, 형식 검사, 다국어 검사 및 과거 데이터 마이그레이션 워크플로가 통과했습니다. PR #17은 커밋 [`301486bae647`](https://github.com/thanksstevenkim/mastodon-v2/commit/301486bae64781ebed576618020e8fdb281e03e6)로 병합했습니다.

최종 Web 이미지를 성공적으로 빌드하고 로드했습니다.

- **이미지:** `mustardkim/mastodon-mustard:v4.7.4-ruby4.0.9-nori-admin-301486bae6`
- **이미지 ID:** `sha256:fedf8a07ed373ede5c9c7b5ce5bbe75f657fb43f2378f63d0dc4dc81915f2365`

기존 Compose 오버라이드의 Web 이미지 태그만 변경했습니다. 날짜가 포함된 업데이트 전 오버라이드 백업을 보존했습니다. 새 Web 컨테이너는 성공적으로 초기화되었습니다.

## 최종 운영 검증 근거 {#final-production-evidence}

최종 읽기 전용 Rails 및 시스템 점검 출력은 다음과 같습니다.

```text
Web: healthy
HTTP 200
Nori enabled: true
Mapping mismatches: []
Specification mismatches: []
Elasticsearch system check: PASS
=== FINAL CHECK COMPLETE ===
```

이후 운영자가 Mastodon 관리자 대시보드를 새로고침하여 **경고가 사라졌음을 확인**했습니다. 이는 PR 병합이나 CI 검증에 그치는 것이 아니라 운영 전환과 관리자 경고 조치를 완료한 결과입니다.

## 남은 범위와 교훈 {#remaining-boundaries-and-lessons}

- **롤백 자산 보존:** 별도의 보존 정책 결정이 있기 전까지 기존 물리 인덱스, 이전 Web 이미지 참조 및 날짜가 포함된 Compose 오버라이드 백업을 유지합니다. 단순히 관리자 경고를 없애기 위해 `tootctl search deploy`를 실행하지 않습니다. 이 명령은 아무런 영향 없이 대시보드를 새로고침하는 작업이 아닙니다.
- **검색 품질:** 한국어 검색 관련성, 다국어 회귀, 운영 환경 지연 시간 또는 전체 접근 권한 동등성을 포괄적으로 평가한 벤치마크 결과를 주장하지 않습니다. 실제 사용자에게 보이는 검색 문제가 발생하는 경우에만 다시 검토합니다.
- **RAID 유지보수:** Web 복구 과정에서 정기 일관성 검사를 중단했습니다. 이후 실행 일정과 I/O 속도 제한을 적절한 유지보수 시간에 별도로 조사합니다. 관측된 지연은 I/O 대기 장애의 근거이지 RAID 구성원 장애의 증거가 아닙니다.
- **원격 미디어:** 별개의 R2 원격 미디어 재수집 과정은 완료 표식과 종료 코드 0에 도달했으나 기록된 사용자 지정 이모지 실패 5,512건은 별도의 후속 조치로 남았습니다. Nori 인덱스의 실패가 아닙니다.
- **작업 범위 관리:** 대시보드에 이전에 잘못된 인덱스 경고가 표시되었다는 이유만으로 완료된 기존 데이터 채우기, 스냅샷 복구 예행연습 또는 광범위한 소스 감사를 반복하지 않습니다. 실제 인덱스에 대한 유의미한 검사를 보존하면서 활성 검색 경로를 반영하도록 진단을 수정합니다.

이 공개 기록에는 인증정보, 요청 페이로드, 개인 계정 식별자, 비공개 인덱스 문서 또는 백업 복호화 세부 정보가 포함되어 있지 않습니다.
