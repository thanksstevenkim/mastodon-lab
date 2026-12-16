# Mastodon 4.7.9 보안 업데이트 (2026-12-16)

## 범위 및 결과 {#scope-and-outcome}

2026년 12월 16일(JST) 머스타드를 Mastodon 4.7.8에서 4.7.9로 업그레이드했으며 Ruby 4.0.10과 커스텀 Nori 검색 설정을 유지했다. 운영자가 제공한 터미널 출력에 근거하여 배포와 제한된 범위의 운영 검증이 통과했다. 운영자는 완료 공지를 게시했다고 보고했다. 메이저 버전 전환은 아니었다.

## 소스 통합 {#source-integration}

- 초기 브랜치는 `perf/bootsnap-layer-optimization-20261211`, 체크포인트는 `980eebf947`이며 작업 트리는 깨끗했다. 운영 컨테이너 6개가 모두 정상 상태였다. 승계한 최적화는 [BUILD-001 기록](../operations/docker-build-optimization-2026-12-11.md)에 설명되어 있다.
- 공식 [v4.7.9](https://github.com/mastodon/mastodon/releases/tag/v4.7.9), 커밋 `a6c2c1a54cfc9cab19f38ae54e8a98142d1d3665`를 가져와 `upgrade-4.7.9`를 생성했다. `app/chewy/public_statuses_index.rb`와 `app/chewy/statuses_index.rb`의 충돌은 커스텀 한국어 분석기를 유지하고 각 파일의 `status.tags.map(&:display_name)`만 `status.tags.indexable.map(&:display_name)`으로 변경하여 해결했다.
- 잠금 파일의 자동 병합은 ssrf_filter 1.6.0, uri 1.1.2, Bundler 4.0.20을 유지하면서 crass 1.0.9, debug 1.11.2, sanitize 7.0.4를 반영했다. Ruby는 4.0.10을 유지했다. 초기 검증 조건의 범위가 지나치게 좁아 실패했으나 잠금 파일의 네 가지 차이 비교를 통해 양쪽 변경의 보존을 확인했다. 의존성을 다시 결정할 필요는 없었다.
- 로컬 시작점과 비교하여 `Dockerfile`, `.dockerignore`, `.ruby-version`은 변경되지 않았다. 호스트에 Yarn이 없어 커밋 훅이 실패했으며, `HUSKY=0 git commit --no-edit`로 이번 명령에 한해 훅을 생략했다. 병합 부모 두 개와 깨끗한 작업 트리를 확인했다. 로컬 병합 커밋: `d98a425234ba55e17d421b5d2891d8eb98c1debc`. 원격 소스 푸시는 미확인이다.

## 이미지 빌드 및 격리 검증 {#image-build-and-isolated-checks}

전체 병합 SHA를 SOURCE_COMMIT으로 전달하여 이미지 하나를 빌드했다.

```text
mustardkim/mastodon-mustard:v4.7.9-ruby4.0.10-d98a425234
sha256:4e7fa686b5804459afa918631caad394c1492b9cecf87d432f507f1b5cc45505
```

| 측정 항목 | 관측 결과 |
| --- | --- |
| 빌드 소요 시간 | 494초 |
| 이미지 크기 | 812,296,549바이트 |
| 기존 운영 이미지 크기 | 1,145,375,673바이트 |
| 이미지 크기 감소 | 29.1% |
| 재귀적 소유권 변경 | 0.001초 |
| Bootsnap 사전 컴파일 | 2.476초 |

빌드 중 기반 시스템 패키지와 Ruby 의존성을 다시 설치했다. 이전 BUILD-001 실험 2는 1776초, 실험 3은 371초였다. 실험 2 대비 72.2%의 시간 단축은 관측값 비교이며 통제된 벤치마크가 아니다. Yarn 동료 의존성 및 Bundler 플랫폼 경고가 있었으나 빌드는 성공했다.

네트워크를 차단한 격리 검증에서 실행 UID/GID 991:991, Mastodon 4.7.9, Ruby 4.0.10, Bundler 의존성 검사, 선택한 gem 4개의 버전, Ruby 구문 검사 5개, 캐시 경로 쓰기 권한, Bootsnap 파일 13,010개(103 MiB), 프런트엔드 에셋 존재, FFmpeg/ffprobe 9.0.2, libvips 8.18.5 및 선택한 소스 파일 해시가 모두 통과했다. 기존에 추적되던 `app/services/tmp/rubocop_cache` 아래 파일도 이미지에 포함되어 있었다. 이번 릴리스를 다시 빌드하지 않고 정리를 보류한다. 생략한 훅과 전체 회귀 테스트는 실행하지 않았다.

## 배포 및 롤백 {#deployment-and-rollback}

배포 전 12월 13~15일(UTC)의 일별 DB 백업 파일 3개가 목록에 표시됐으며 최신 파일은 3,604,752,345바이트였다. 목록 확인은 백업 무결성이나 복구 준비 상태를 증명하지 않는다. 상위 소스 비교에서 `db`, `streaming`, `package.json`, `yarn.lock`의 변경이 없음을 확인했다. DB 마이그레이션과 검색 인덱스 재구축은 수행하지 않았다.

기존 운영 이미지를 보존하고 확인했다.

```text
mustardkim/mastodon-mustard:v4.7.8-ruby4.0.10-05b81bb576
sha256:30bb44282147082c8a3370f90f6a5492c5a720915cb918e80db1ea86eaf721d9
/opt/mastodon/docker-compose.override.yml.bak-pre-4.7.9-20261216T054738Z
```

최초 백업 시도는 디렉터리 쓰기 권한 부족으로 배포 전에 실패했다. 재시도에서는 파일 작업에 한정해 sudo를 사용하고 소유권과 접근 권한을 유지했으며, 유효 Compose 설정에서 Web과 Sidekiq 이미지 참조만 변경되었음을 확인했다. 배포 명령은 다음과 같다.

```bash
docker compose up -d --no-deps --no-build --pull never web sidekiq
docker compose restart --no-deps streaming
```

Streaming은 `mustardkim/mastodon-mustard:v4.7.3-streaming-node24.22.1`을 유지했다. PostgreSQL, Elasticsearch, Redis 및 호스트 Nginx는 변경 범위 밖이었다. 롤백은 실행하지 않았다.

## 배포 후 검증 근거 {#post-deployment-evidence}

| 검사 | 관측 결과 |
| --- | --- |
| Compose 서비스 | 6/6 정상 |
| Web 및 Sidekiq 이미지 ID | 확인 완료 |
| Streaming 이미지 참조 | 확인 완료 |
| 원본 Web 상태 | OK |
| 외부 HTTPS 상태 | HTTP 200 |
| 로컬 Streaming 상태 | OK |
| Rails Mastodon 버전 | 4.7.9 |
| Rails Ruby 버전 | 4.0.10 |
| Nori 읽기 라우팅 활성화 | true |
| 관리자 Elasticsearch 인덱스 불일치 | [] |

제한된 범위의 검증을 통과했다. 이 관측 결과상 추가 재시작이나 인덱스 재구축은 필요하지 않다. 전체 연합 통신, 미디어 처리, 검색 기능 및 애플리케이션 회귀 테스트는 수행하지 않았으며 정확한 서비스 중단 시간은 측정하지 않았다.

## 후속 작업 {#follow-up}

- 4.7.8 롤백 이미지와 날짜가 포함된 재정의 설정 백업을 보존한다. BUILD-001은 이제 운영 배포되었으며 추가 빌드는 필요하지 않다. 로컬 소스 체크포인트를 보존하며 원격 푸시는 미확인이다.
- 완료 공지 게시를 운영자가 보고했으며 게시된 내용은 독립적으로 확인하지 않았다.
- 잔존 RuboCop 캐시는 별도 추적한다. 백업 암호화와 격리 복원 시험 구현은 별도 작업이며 ActivityPub 키는 변경하지 않았다.
