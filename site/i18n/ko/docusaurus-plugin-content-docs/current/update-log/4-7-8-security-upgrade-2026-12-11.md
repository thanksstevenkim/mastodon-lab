# Mastodon 4.7.8 보안 업데이트 (2026-12-11)

## 범위와 결과 {#scope-and-outcome}

2026년 12월 11일(JST), 머스타드를 Mastodon 4.7.7에서 4.7.8로 업데이트하고 Ruby 4.0.10과 사용자 정의 Nori 기반 한국어 검색을 유지했다. 운영자가 제공한 터미널 출력에 근거하여 배포와 범위가 한정된 운영 검증을 완료했다. 운영자는 완료 공지를 게시했다고 보고했다. 이번 작업은 4.7 계열의 유지보수 업데이트이며 메이저 버전 전환이 아니다.

[공식 릴리스](https://github.com/mastodon/mastodon/releases/tag/v4.7.8)는 12월 10일 UTC(12월 11일 JST)에 공개됐다. 운영자가 조회한 릴리스 정보에는 오픈 리디렉션 수정([GHSA-38fc-4fgh-83hr](https://github.com/mastodon/mastodon/security/advisories/GHSA-38fc-4fgh-83hr)), 정상적으로 기능하지 않는 사용자의 인용 정책 변경 및 인용 철회 제한, FEP-8b32 객체 무결성 증명 전달, 내장 VCDI 2.0 JSON-LD 컨텍스트 및 의존성 업데이트가 포함된다. 확보한 [업스트림 비교](https://github.com/mastodon/mastodon/compare/v4.7.7...v4.7.8)에는 Redis 자격 증명 파싱 수정도 포함됐다.

## 소스 통합과 이미지 빌드 {#source-integration-and-image-build}

- 배포 전 Compose 서비스 6개가 모두 healthy 상태였으며 공개 헬스 체크는 HTTP 200을 반환했다. 파일시스템 여유 공간은 3.2T였다.
- 초기 로컬 브랜치는 `upgrade-4.7.7`, 커밋은 `672c514c81`이었고 작업 트리는 깨끗했다. 공식 태그 `v4.7.8`은 `5abde8da5a790f6009a13b9399f38fc4839d25e9`를 가리켰다.
- `upgrade-4.7.8`을 생성하고 충돌 없이 병합했다. 스테이징된 차이 검사를 통과했다. 업스트림 커밋 14개, 변경 파일 26개, 추가 270줄 및 삭제 181줄이었다.
- Ruby 버전 참조는 4.0.10으로 유지됐고 추적 중인 Nori 파일 6개도 유지됐다. 스테이징된 Nori, Featured Tag, 검색 인덱스 또는 DB 마이그레이션 경로의 변경은 보고되지 않았다.
- 로컬 소스 체크포인트는 `05b81bb576`이다. 안내한 커밋 명령은 해당 실행에서 로컬 Git 훅을 우회하도록 구성됐다. 전체 자동 테스트와 소스 브랜치 원격 푸시는 확인되지 않았다.

신규 이미지 하나를 빌드하고 검증했다.

```text
mustardkim/mastodon-mustard:v4.7.8-ruby4.0.10-05b81bb576
sha256:30bb44282147082c8a3370f90f6a5492c5a720915cb918e80db1ea86eaf721d9
```

네트워크를 차단한 격리 이미지 검사에서 기본 Mastodon 4.7.8, Ruby 4.0.10, Nori 소스 파일 3개, `lib/json-ld/safe_rdf.rb`, `config/initializers/json_ld_vcdi2.rb`, FFmpeg/ffprobe 9.0.2 및 libvips 8.18.5를 확인했다. 이미지 크기는 기존 1,120,350,955바이트에서 1,145,375,673바이트로 증가했다. 파일 존재 확인은 기능 회귀 시험이 아니다.

업스트림 4.7.3부터 4.7.8까지 조사한 Streaming 관련 경로에서는 메인 Dockerfile만 변경됐다. 기존 사용자 정의 Streaming 이미지를 재빌드 없이 유지하고 재시작했다. 이 조사가 모든 런타임 의존성의 동일성을 입증하지는 않는다.

## 배포 및 롤백 준비 {#deployment-and-rollback-preparation}

배포 전 UTC 기준 12월 3~9일의 일별 DB 백업 아카이브 7개를 확인했다. 아카이브 존재 여부는 무결성이나 복원 준비 상태를 입증하지 않는다. 신규 DB 마이그레이션이나 검색 재인덱싱은 수행하지 않았다.

기존 Web/Sidekiq 이미지가 보존되어 있음을 확인했다.

```text
mustardkim/mastodon-mustard:v4.7.7-ruby4.0.10-672c514c81
sha256:2c4e229d00fdab197766616febb2ef423b006a58c91c5e503266d35833c7ba8d
```

수정 전 Compose override를 복사하고 비교했다.

```text
/opt/mastodon/docker-compose.override.yml.bak-pre-4.7.8-20261210T174037Z
```

백업 시각은 12월 11일 02:40:37 JST다. 유효 Compose 서비스 설정 비교 결과 Web과 Sidekiq 이미지 참조만 변경됐음을 확인했다. 다음 명령으로 배포했다.

```bash
docker compose up -d --no-deps --no-build --pull never web sidekiq
docker compose restart --no-deps streaming
```

Web과 Sidekiq는 신규 이미지로 시작했고 Streaming은 `mustardkim/mastodon-mustard:v4.7.3-streaming-node24.22.1`에서 재시작했다. PostgreSQL, Elasticsearch, Redis 및 호스트 Nginx는 변경 범위에 포함되지 않았다. 실제 롤백은 수행하지 않았다.

## 배포 후 증거 {#post-deployment-evidence}

| 점검 항목 | 관찰 결과 |
| --- | --- |
| PostgreSQL, Elasticsearch, Redis, Web, Sidekiq, Streaming | 6/6 healthy |
| Web 및 Sidekiq 이미지 | v4.7.8-ruby4.0.10-05b81bb576 |
| 원본 Web 헬스 체크 | OK |
| 공개 HTTPS 헬스 체크 | HTTP 200 |
| 로컬 Streaming 헬스 체크 | OK |
| Rails Mastodon 버전 | 4.7.8 |
| Rails Ruby 버전 | 4.0.10 |
| Nori 읽기 라우팅 활성화 | true |
| 관리자 Elasticsearch 인덱스 불일치 목록 | [] |

범위가 한정된 기술 검증을 완료했다. 관찰 결과에 비추어 추가 재시작이나 재인덱싱은 필요하지 않다. 전체 연합 통신, 미디어 처리, 검색 동작 및 애플리케이션 회귀 시험은 수행하지 않았다. 정확한 서비스 중단 시간은 측정하지 않았다.

## 후속 조치 {#follow-up}

- 기존 이미지와 날짜가 포함된 Compose override를 롤백용으로 보존한다.
- 운영자는 이용자 대상 완료 공지를 게시했다고 보고했다. 게시된 내용은 독립적으로 확인하지 않았다. 소스 브랜치 원격 푸시는 여전히 확인되지 않았다.
- BUILD-001은 별도로 제안된 빌드 성능 개선 작업이다. [이전 4.7.7 기록](4-7-7-security-upgrade-2026-12-03.md)에서 마지막 재귀적 소유권 변경 단계의 소요 시간은 2298.5초였다. 운영자는 이번에도 빌드 후반부의 반복적인 지연을 보고했으나 이번 빌드의 단계별 시간은 제공되지 않았다. Dockerfile을 변경하기 전에 실제 병목을 조사하고 동등한 빌드를 비교한다. 원인이 동일하거나 성능 향상이 측정됐다고 가정하지 않는다. 이번 업데이트에서는 최적화 또는 벤치마크를 수행하지 않았다.
- 12월 13일 백업 암호화 및 격리 복원 시험 설계 체크포인트는 별개로 유지한다.
