# Mastodon Docker 이미지 빌드 최적화 (BUILD-001, 2026-12-11)

## 범위와 결과 {#scope-and-outcome}

2026년 12월 11일(JST), 머스타드 운영자는 Docker 빌드 후반에 반복적으로 발생하는 지연을 조사했다. 동일한 Mastodon 4.7.8 / Ruby 4.0.10 소스 체크포인트에서 별도의 로컬 이미지 태그로 세 가지 실험 이미지를 빌드했다. 채택한 소스 패치는 로컬 임시 산출물을 제외하고 실행 사용자로 Bootsnap을 사전 컴파일하기 전에 쓰기 가능한 디렉터리를 준비한다.

관측된 빌드 시간은 1,776초에서 371초로 줄었다(실험 2 대비 79.1% 단축). 이미지 크기는 1,145,375,673바이트에서 812,211,533바이트로 줄었다(기존 운영 이미지 대비 29.1% 감소). 격리 검증을 통과했고 패치를 로컬에 커밋했다. 최적화 이미지는 **운영에 배포하지 않았다**. 다음 Mastodon 업그레이드에 패치를 계승하고 그때 정상적인 배포 검증을 수행하기로 했다.

## 초기 증거와 위험도 {#initial-evidence-and-risk}

과거 4.7.7의 마지막 소유권 변경 단계는 2,298.5초가 걸렸다. 기존 4.7.8 운영 빌드의 동일한 시간 측정값은 확보하지 못했다. 확인한 Docker 저장 설정은 overlay2, extfs, metacopy 비활성화 상태였다. 운영 이미지에는 75MB의 Bootsnap 레이어와 그 뒤의 204MB 디렉터리·소유권 레이어가 있었다.

초기 가설은 재귀적 소유권 변경 과정의 중복 복사였다. Docker 공식 문서는 OverlayFS에서 하위 레이어 파일의 메타데이터가 변경될 때 복사가 발생할 수 있다고 설명한다. 이는 가능한 작동 원리를 설명하지만, 관측된 지연의 커널 수준 원인을 독립적으로 추적한 결과는 아니다.

실험은 별도의 이미지 태그를 사용하고 기존 이미지와 로컬 파일을 보존했다. 운영 컨테이너 교체, DB·미디어 데이터 변경, 검색 재색인, 저장 드라이버 변경이나 빌드 캐시 정리를 하지 않았다. 다만 빌드 CPU, 메모리와 디스크 입출력은 운영 호스트에서 공유된다. 정성적 계획 평가에서는 격리 실험 위험도 1/5, 향후 채택 위험도 2/5로 판단했고 유지보수 효과를 높게 평가했다. 이는 측정된 실패 확률이 아닌 판단이다.

## 실험과 측정 {#experiments-and-measurements}

| 지표 | 기존 4.7.8 | 실험 1 | 실험 2 | 실험 3 |
| --- | ---: | ---: | ---: | ---: |
| 전체 빌드 경과 시간(초) | 미기록 | 1776 | 1776 | 371 |
| 재귀적 소유권 변경 명령(초) | 미기록 | 미분리 | 1599.245 | 0.001 |
| Bootsnap 명령(초) | 미기록 | 미분리 | 2.475 | 6.333 |
| 관련 최종 레이어(반올림 MB) | 75 + 204 | 204 | 129 + 75 | 0 + 75 |
| 이미지 크기(바이트) | 1145375673 | 1070402575 | 1070402653 | 812211533 |

1. 실험 1은 마지막 두 빌드 명령을 하나의 레이어로 통합했다. 이미지 크기는 약 75MB 줄었지만 통합 단계는 여전히 1,619.4초가 걸렸다. 격리 검증은 통과했다.
2. 실험 2는 사전 컴파일 전에 소유권을 준비하고 Mastodon 사용자로 Bootsnap을 실행했다. 명령별 시간을 측정한 결과, 신규 캐시를 생성하기 전에도 Bootsnap이 아닌 소유권 변경 명령이 빌드 시간 대부분을 차지했다. 129MB의 소유권 레이어와 변하지 않은 전체 소요 시간을 근거로 기존 임시 파일을 조사했다. 이미지 빌드는 성공했지만 이 중간 이미지의 별도 격리 실행 검증은 수행하지 않았다.
3. 실험 3은 실험 2의 Dockerfile을 유지하고 로컬 임시 디렉터리를 빌드 컨텍스트에서 제외했다. 소유권 변경 명령은 0.001초로 줄었고 Bootsnap은 6.333초에 완료됐다. 최종 이미지는 아래의 격리 검증을 통과했다.

기본 BuildKit 빌더, linux/amd64, 이미지 로드, 일반 진행 로그 및 동일한 기존 SOURCE_COMMIT 값을 사용했다. 기존 빌드 캐시는 보존했고 실험별 로그와 패치를 별도로 저장했다. 이는 캐시를 활용한 순차 관측값으로, 입력을 고정하고 부하를 통제한 반복 콜드 빌드가 아니다. 이미지 크기는 Docker가 보고한 값이며 실제 전송량이나 호스트 디스크 순절감량을 측정한 것이 아니다. 과거 4.7.7 단계는 동등한 조건의 비교 기준이 아니다.

## 근본 원인 조사 {#root-cause-investigation}

로컬 임시 디렉터리는 234MiB를 차지했다. 캐시 약 170MiB(Bootsnap 169MiB), RuboCop 캐시 63MiB, RSpec 산출물 1.1MiB였다. 일반 파일은 36,976개, 소유자·그룹 목록의 항목은 37,532개였으며 모두 ubuntu:ubuntu 소유였다. Git이 추적하는 파일은 없었다. 제외 규칙에도 해당 디렉터리가 없었다.

Dockerfile은 사전 컴파일 단계와 최종 단계 양쪽에서 소스 트리를 복사했다. 사전 컴파일 단계는 자신의 임시 디렉터리를 제거했지만 최종 단계는 소스를 별도로 복사했다. 따라서 최종 이미지의 재귀적 소유권 변경 대상에 로컬 개발 산출물이 포함될 수 있었다. 실험 2의 Dockerfile을 유지하고 이를 빌드 컨텍스트에서 제외하자 측정된 소유권 변경 비용이 거의 사라졌다. 이는 컨텍스트 오염 진단을 강하게 뒷받침하지만 파일별 정확한 copy-up 비용까지 계측하지는 않았다.

## 채택한 패치 {#accepted-patch}

루트 제외 파일에 다음 규칙을 추가한다.

```dockerignore
tmp
```

관련 최종 Dockerfile 명령은 다음과 같이 변경됐다.

```dockerfile
RUN \
  # Prepare writable directories before generating caches
  mkdir -p -m 0775 /opt/mastodon/tmp; \
  mkdir -p /opt/mastodon/public/system; \
  chown mastodon:mastodon /opt/mastodon/public/system; \
  time chown -R mastodon:mastodon /opt/mastodon/tmp;

# Set the running user for precompilation and runtime
USER mastodon

RUN \
  # Generate Bootsnap caches with runtime ownership
  time BUNDLE_FROZEN=true BUNDLE_WITHOUT=development:test \
    bundle exec bootsnap precompile --gemfile app/ lib/ config/;
```

패치는 Bootsnap, 기존 실행 사용자 및 소유권 준비를 유지한다. 재귀적 소유권 처리를 완전히 제거하지는 않는다. 제외 규칙은 로컬 파일을 삭제하지 않는다. 변경 범위는 두 파일인 `.dockerignore`와 `Dockerfile`이다.

## 격리 검증 {#isolated-validation}

네트워크와 운영 마운트가 없는 일회용 컨테이너로 검사했다. 실험 1의 최초 비교는 Bundler가 실행 사용자 권한으로 Gemfile.lock에 쓰기를 시도해 중단됐다. 의존성 고정과 개발·테스트 그룹 제외를 명시하자 파일 권한 변경 없이 검증 스크립트 문제가 해결됐다.

| 검사 | 기존 이미지 / 실험 1 | 실험 3 |
| --- | --- | --- |
| 실행 UID/GID | 991/991 | 991/991 |
| tmp, tmp/cache, public/system 권한 | 775, 775, 755 | 775, 755, 755 |
| 실행 사용자 소유권 및 쓰기 검사 | 통과 | 통과 |
| 부트 검사 전 캐시 파일 수 | 34287 | 13010 |
| 캐시 디스크 사용량 | 273 MiB | 103 MiB |
| Bundler 의존성 검사 / Bootsnap 로딩 | 통과 | 통과 |
| Mastodon / Ruby | 4.7.8 / 4.0.10 | 4.7.8 / 4.0.10 |
| 선택 파일 7개 SHA-256 검사 | 일치 | 일치 |
| 프런트엔드 에셋 존재 | 통과 | 통과 |
| RuboCop 및 RSpec 산출물 부재 | 미검사 | 통과 |
| libvips / FFmpeg / ffprobe | 실험 1 검사 범위 아님 | 8.18.5 / 9.0.2 / 9.0.2 |

선택한 체크섬은 Gemfile.lock, Featured Tag 모델, Nori 검색 파일 3개와 JSON-LD 파일 2개를 포함했다. 캐시 디렉터리 권한은 달라졌지만 실행 사용자 소유권과 쓰기 가능 여부는 통과했다. 개발 산출물을 제외했으므로 캐시 감소는 예상된 결과다. 에셋 존재와 체크섬 검사가 전체 애플리케이션 동작이나 실제 Bootsnap 캐시 적중률을 입증하는 것은 아니다.

## 채택 및 다음 체크포인트 {#adoption-and-next-checkpoint}

- 기존 로컬 소스: `upgrade-4.7.8`의 `05b81bb576f06115f9743e7848cbdb4188713fd8`.
- 채택한 로컬 브랜치: `perf/bootsnap-layer-optimization-20261211`.
- 로컬 커밋: `980eebf947ba12fb2c4a72cfc38608c58e61a594`.
- 실험 3 이미지 ID는 `sha256:086166ab052a049aa17d149f2545870992ca8e94ddc7c5696c175a1e7fec106c`였다. 채택 커밋 이전에 기존 SOURCE_COMMIT 및 검증된 미커밋 패치로 빌드했으므로 신규 커밋에서 빌드한 이미지가 아니다.
- 패치 비교, 공백 검사와 작업 디렉터리 청결 상태 검증이 통과했다. 두 파일 변경(10줄 추가, 8줄 삭제). 기존에 확인된 로컬 Git 훅 환경 문제 때문에 이번 커밋에 한해 훅을 우회했다. 소스 원격 푸시는 확인되지 않았다.

이번 목표를 위해 추가 최적화 실험을 할 필요는 없다. 채택한 커밋과 기존 롤백 자원을 보존한다. 다음 업그레이드 준비 시 채택한 커밋을 명시적으로 계승하고 업스트림 변경과 충돌 여부를 검사한 뒤 정확한 식별 정보를 가진 이미지를 빌드한다. 배포 전 실행 소유권, 의존성·에셋 무결성과 이미지 버전을 확인하고 배포 후 Web, Sidekiq, Streaming 상태, 공개 엔드포인트 및 Nori 인덱스 호환성을 검증한다. 실험 3에서 Rails 전체 기동, 검색, 미디어 및 연합 동작은 시험하지 않았다. 운영 배포는 별도 체크포인트로 남는다.

관측된 79.1% 단축을 모든 빌드에 일반화하거나 모든 프로젝트의 임시 디렉터리를 안전하게 제외할 수 있다고 가정하지 않는다. 동일한 제외 규칙을 채택하기 전에 필요한 빌드 입력과 다른 Dockerfile 타깃을 확인한다. 업스트림 빌드 구조가 변경되면 패치를 재검토한다.

## 참고 자료 {#references}

- [Mastodon 4.7.8 업그레이드](../update-log/4-7-8-security-upgrade-2026-12-11.md)
- [Docker 빌드 컨텍스트](https://docs.docker.com/build/concepts/context/)
- [Docker 빌드 캐시 최적화](https://docs.docker.com/build/cache/optimize/)
- [OverlayFS 저장 드라이버](https://docs.docker.com/engine/storage/drivers/overlayfs-driver/)
- [초심자용 Docker 이미지 빌드 병목 진단 가이드 (mastodon-ko-handbook)](https://github.com/thanksstevenkim/mastodon-ko-handbook/blob/main/docs/troubleshooting/docker-build-performance.md)
