# Mastodon 4.7.6 및 Ruby 4.0.10 보안 업데이트 (2026-11-19)

## 범위 및 결과 {#scope-and-outcome}

- **서비스:** 머스타드. 사용자 지정 Nori 기반 한국어 검색을 사용하는 Docker Compose 기반 운영 Mastodon.
- **이전 배포:** Mastodon 4.7.5, Ruby 4.0.9.
- **새 배포:** **Mastodon 4.7.6, Ruby 4.0.10**.
- **상태:** 운영자가 제공한 실행 결과를 바탕으로 **2026년 11월 19일(JST)에 배포 및 검증 완료**.
- **목적:** Ruby 런타임 보안 릴리스와 Mastodon 4.7.6의 의존성 및 보안 업데이트를 단일 이미지 빌드와 애플리케이션 배포로 적용합니다.

Mastodon 4.7.6은 Ruby 버전, Dockerfile의 Ruby 기반 이미지 및 Puma, Rails, Sanitize, Msgpack, Omniauth를 포함한 gem 의존성을 갱신했습니다. 원본 저장소의 4.7.5와 4.7.6 비교에서는 새로운 데이터베이스 마이그레이션 파일이 확인되지 않았습니다.

## 소스 통합 및 이미지 빌드 {#source-integration-and-image-build}

기존 4.7.5 업그레이드 커밋 `1842ee0195`를 보존했습니다. 운영자는 공식 `v4.7.6` 태그를 가져와 로컬 `upgrade-4.7.6` 브랜치를 생성했습니다. `Gemfile.lock`의 충돌 한 건을 `ruby 4.0.10`으로 선택하여 해결했으며, 나머지 변경 사항은 자동으로 병합되었습니다.

- **로컬 병합 커밋:** `5bdc0290c0` — `Merge tag 'v4.7.6' into upgrade-4.7.6`
- **병합 후 Git 작업 트리:** 변경 사항 없음
- **Ruby 버전 지정:** `.ruby-version`, `Dockerfile`, `Gemfile.lock` 모두 4.0.10으로 일치
- **사용자 지정 검색:** Git으로 추적하던 Nori 파일 6개가 유지되었으며 이전 병합 커밋과 새 병합 커밋 사이의 변경 내역에 Nori 및 검색 관련 경로가 나타나지 않음

로컬 Husky 훅이 `yarn`을 찾지 못하여 처음에는 커밋에 실패했습니다. 잠금 파일의 충돌을 해결하고 `git diff --cached --check`를 수행한 뒤, 운영자는 **해당 실행 한 번에 한하여** Git 훅을 비활성화하여 병합 커밋을 완료했습니다. 이는 로컬 프런트엔드 린트나 자동화 테스트 모음 실행에 성공했다는 보고가 아닙니다. 소스 브랜치의 원격 저장소 푸시는 이 기록에서 **확인되지 않았습니다**.

운영자는 다음 이미지를 빌드하여 로드했습니다.

```text
mustardkim/mastodon-mustard:v4.7.6-ruby4.0.10-5bdc0290c0
sha256:d2bbd0e0d2d463ab26eb0b83ebe0677d4328882527a4320279fe585afbece505
```

Bootsnap 사전 컴파일, FFmpeg 및 libvips 검사를 포함한 Docker 빌드가 성공했습니다. 네트워크를 차단한 이미지 검사에서 `ruby 4.0.10`, `MASTODON=4.7.6`, `NORI_FILES=OK`를 반환했습니다.

Dockerfile의 마지막 재귀적 `chown` 단계에는 2445.7초가 걸렸으며, 이전에 관측한 느린 빌드 단계와 일치했습니다. 빌드 최적화나 불필요한 두 번째 빌드는 수행하지 않았습니다.

## 통제된 운영 환경 배포 {#controlled-production-deployment}

처음에는 실제 적용되는 Compose 설정에서 `web`과 `sidekiq` 모두 4.7.5 이미지를 참조했습니다. 운영자는 해당 참조 두 개를 교체하기 전에 오버라이드를 백업했습니다.

```text
/opt/mastodon/docker-compose.override.yml.bak-pre-4.7.6-20261119T133416Z
```

운영자는 `docker-compose.override.yml`에서 두 서비스의 이미지 참조만 변경했습니다. `docker compose config --quiet`가 성공했고, 실제 적용되는 이미지 설정에서 두 서비스 모두 새 태그를 참조하는 것이 확인되었습니다.

이후 범위를 한정한 배포를 수행했습니다.

```bash
docker compose up -d --no-deps --no-build --pull never web sidekiq
```

두 컨테이너가 새 이미지로 재생성되어 시작되었습니다. 시작 직후의 관측에서 상태는 `starting`이었으며, 이후 별도로 수행한 상태 검사에서 둘 다 `healthy`임을 확인했습니다. 이번 배포에서 데이터베이스 마이그레이션, 검색 재색인, 호스트 Nginx 변경 또는 별도의 Ruby 패키지 업데이트를 수행하지 않았습니다. 다른 인프라 서비스는 요청된 배포 범위에 포함되지 않았습니다.

## 배포 후 검증 근거 {#post-deployment-evidence}

| 확인 항목 | 관측 결과 |
| --- | --- |
| Web 컨테이너 | `healthy` |
| Sidekiq 컨테이너 | `healthy` |
| Web 및 Sidekiq 이미지 | `v4.7.6-ruby4.0.10-5bdc0290c0` |
| 로컬 `http://127.0.0.1:3000/health` | OK |
| 공개 `https://mustard.blog/` | HTTP 200 |
| Rails `Mastodon::Version.to_s` | `4.7.6` |
| Rails `RUBY_VERSION` | `4.0.10` |
| `NoriSearch::ReadIndexes.enabled?` | `true` |
| 관리자 Elasticsearch `mismatched_indexes` | `[]` |

**결론:** 버전 및 Ruby 보안 업데이트와 운영 배포 점검을 완료했습니다. 상태 검사는 관측 시점의 상태를 보여 주며 전체 기능, 연합, 보안 또는 복구 감사를 입증하지는 않습니다. 특히 Nori 파일의 존재, 읽기 경로의 활성화 및 인덱스 설정 일치만으로 검색 기능의 완전한 종단 간 회귀 테스트가 이루어졌다고 할 수 없습니다.

## 보존 및 후속 조치 {#preservation-and-follow-up}

- 롤백을 위해 이전 4.7.5 이미지와 날짜가 포함된 Compose 오버라이드 백업을 보존합니다. 이번 작업에서 이를 의도적으로 제거하지 않았습니다. 배포 후 롤백 자산의 가용성을 별도로 재확인하지는 않았습니다.
- 이번 업그레이드를 마무리하기 위해 Nori 재색인, 광범위한 자동화 테스트, 재부팅 또는 관련 없는 R2 유지보수를 반복할 필요는 없습니다.
- 이전 Nginx USN-9159-1 패치와 11월 23일 R2 정리 모니터링 체크포인트는 별개의 작업입니다.
- 이 기록은 **기술적 배포의 완료**를 기록합니다. 새 사용자 대상 공지는 별도로 작성했으며, 이 기록에서 게시 여부를 확정하지는 않습니다.
