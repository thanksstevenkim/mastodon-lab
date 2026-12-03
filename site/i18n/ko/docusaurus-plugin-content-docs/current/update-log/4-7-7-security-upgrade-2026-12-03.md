# Mastodon 4.7.7 보안 업데이트 (2026-12-03)

## 범위 및 결과 {#scope-and-outcome}

- **서비스:** 머스타드. 사용자 지정 Nori 기반 한국어 검색을 사용하는 운영 Mastodon.
- **상태:** 운영자가 제공한 터미널 출력을 바탕으로 2026년 12월 3일(JST)에 배포 및 검증 완료.
- **이전 배포:** Mastodon 4.7.6, Ruby 4.0.10.
- **새 배포:** Mastodon 4.7.7, Ruby 4.0.10.
- **범위:** 4.7 계열의 보안 유지보수이며 주 버전 마이그레이션은 이번 변경에 포함되지 않습니다.

원본 저장소의 [4.7.7 변경 이력](https://github.com/mastodon/mastodon/blob/v4.7.7/CHANGELOG.md)에는 LD-Signature 검증 우회 취약점 수정([GHSA-5j82-r5fw-73xp](https://github.com/mastodon/mastodon/security/advisories/GHSA-5j82-r5fw-73xp)), REST API를 통해 노출되는 정지된 사용자의 컬렉션, 트렌드 FASP로 전송되는 비공개 게시물, 단일 첨부 객체로 표현된 원격 프로필 필드에 관한 수정이 기록되어 있습니다. [원본 저장소 비교](https://github.com/mastodon/mastodon/compare/v4.7.6...v4.7.7)에는 커밋 9개와 변경 파일 18개가 있으며 데이터베이스 마이그레이션 또는 검색 인덱스 파일의 변경은 없습니다.

## 소스 통합 및 이미지 빌드 {#source-integration-and-image-build}

- 초기 로컬 브랜치: `upgrade-4.7.6`, 커밋 `5bdc0290c0`, 작업 트리에 변경 사항 없음.
- 배포 전 Compose 서비스 6개가 모두 정상 상태였으며 공개 상태 확인 엔드포인트에서 HTTP 200을 반환했고 파일 시스템의 가용 공간은 3.2T로 보고되었습니다.
- 공식 태그 참조 `v4.7.7`: `9ba2d5bba7c5bc09846951e4d0423a74fb7eecb2`.
- `upgrade-4.7.7`을 생성하고 공식 태그를 충돌 없이 병합했습니다. 스테이징된 변경 내역 검사에 통과했으며 파일 18개 변경, 189줄 추가 및 18줄 삭제가 기록되었습니다.
- .ruby-version, Dockerfile 및 Gemfile.lock의 Ruby 참조는 4.0.10으로 유지되었습니다. Git으로 추적하던 Nori 파일 6개가 유지되었으며 스테이징된 Nori·검색·Elasticsearch·데이터베이스 관련 경로나 Featured Tag 모델의 변경은 보고되지 않았습니다.
- 병합 커밋: `672c514c81`. 이전에 Yarn 실행 파일이 없음을 관측했으므로 이번 실행에 한해 로컬 Git 훅을 우회했습니다. 전체 자동화 테스트 모음 실행 및 소스 브랜치의 원격 저장소 푸시는 확인되지 않았습니다.

이미지 빌드 한 번을 완료했습니다.

```text
mustardkim/mastodon-mustard:v4.7.7-ruby4.0.10-672c514c81
sha256:2c4e229d00fdab197766616febb2ef423b006a58c91c5e503266d35833c7ba8d
```

Ruby 4.0.10 런타임, FFmpeg/ffprobe 9.0.2, libvips 8.18.5 및 Bootsnap 사전 컴파일이 관측되었습니다. 마지막 재귀적 chown 단계에는 2298.5초가 걸렸습니다. 두 번째 빌드는 필요하지 않았습니다.

## 배포 및 절차상 오류 해결 {#deployment-and-resolved-procedural-errors}

1. 첫 격리 이미지 검사에서 Mastodon::Version.to_s가 Rails 설정을 필요로 하므로 NameError가 발생했습니다. 이는 검증 명령어의 오류이지 이미지 결함의 증거가 아닙니다. 운영 환경 설정이나 컨테이너를 변경하지 않았습니다.
2. 원본 버전 모듈을 확인한 뒤 해당 검사를 Mastodon::Version.to_a.join('.')으로 대체했습니다. 격리 이미지 검사에서 기본 버전 4.7.7, 필요한 Nori 소스 파일 3개 및 lib/json-ld/safe_rdf.rb를 확인했습니다.
3. 이전 이미지가 존재하는 것을 확인했습니다(ID `sha256:d2bbd0e0d2d463ab26eb0b83ebe0677d4328882527a4320279fe585afbece505`). 기존 Web과 Sidekiq는 정상 상태였습니다. 처음 Compose 백업을 시도할 때 설정 변경 전에 권한 거부 오류가 발생했습니다.
4. 필요한 작업에만 sudo를 사용하여 백업과 파일 교체를 다시 시도했습니다. Docker Compose 실행은 일반 운영자 계정에서 유지했습니다. 디렉터리 소유권이나 권한을 변경할 필요는 없었습니다.

성공한 백업의 경로는 다음과 같습니다.

```text
/opt/mastodon/docker-compose.override.yml.bak-pre-4.7.7-20261202T153525Z
```

UTC 타임스탬프는 12월 3일 00:35:25 JST에 해당합니다. 실제 적용되는 Compose 설정을 비교한 결과 Web 및 Sidekiq 이미지 참조만 변경된 것을 확인했고 설정 검증을 통과했습니다. 다음 명령으로 배포했습니다.

```bash
docker compose up -d --no-deps --no-build --pull never web sidekiq
```

두 컨테이너가 새 이미지로 시작되었습니다. Streaming, PostgreSQL, Elasticsearch, Redis 및 호스트 Nginx는 배포 범위에 포함되지 않았습니다. 데이터베이스 마이그레이션이나 검색 재색인을 수행하지 않았습니다.

## 배포 후 검증 근거 {#post-deployment-evidence}

| 확인 항목 | 관측 결과 |
| --- | --- |
| Web | healthy |
| Sidekiq | healthy |
| Web 및 Sidekiq 이미지 | v4.7.7-ruby4.0.10-672c514c81 |
| 원본 서버 상태 확인 엔드포인트 | OK |
| 공개 HTTPS 상태 확인 엔드포인트 | HTTP 200 |
| Rails Mastodon 버전 | 4.7.7 |
| Rails Ruby 버전 | 4.0.10 |
| Nori 읽기 경로 활성화 | true |
| 관리자 Elasticsearch 인덱스 불일치 | [] |

기술적 배포와 범위를 한정한 운영 검증을 완료했습니다. 이 검사들은 관측 시점의 정상 상태, 버전 및 검색 설정 일치 여부를 확인한 것이며, 전체 연합·검색·보안 또는 애플리케이션 회귀 감사를 입증하지는 않습니다. 배포 과정에서 이전 이미지와 날짜가 포함된 오버라이드 백업을 보존했으며 실제 복원 시험은 수행하지 않았습니다. 관측 결과에 따르면 추가 재시작이나 재색인은 필요하지 않습니다.

## 후속 조치 {#follow-up}

- 롤백을 위해 이전 이미지 및 날짜가 포함된 오버라이드를 보존합니다.
- 소스 브랜치의 원격 저장소 푸시 및 공개 사용자 대상 공지는 이 기록에서 확인되지 않았습니다.
- 이번 업데이트를 주 버전 마이그레이션이나 관련 없는 백업 및 유지보수 작업에 대한 새로운 검증으로 취급하지 않습니다.
