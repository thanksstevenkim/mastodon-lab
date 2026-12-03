# 런타임 및 의존성 보안 패치 운영 절차서

## 목적 {#purpose}

이미 배포된 Mastodon 릴리스에 런타임 또는 잠금 파일에 지정된 의존성의 보안 수정만 적용할 때, 이를 **원본 Mastodon 버전 업그레이드와 혼동하지 않도록** 하는 절차입니다. 애플리케이션 릴리스 업데이트나 마이그레이션에는 [전체 업그레이드 운영 절차서](upgrade.md)를 사용하고, [2026-10-22 운영 사례](../update-log/4-7-3-security-maintenance-2026-10-22.md)를 참고합니다.

> **적용 범위:** `web`, `sidekiq`, `streaming` 서비스가 분리된, 검증된 로컬 Docker Compose 설치 환경입니다. 실제 배포 환경에 맞게 경로, 이미지 태그, 의존성 이름 및 백업 요구사항을 조정합니다.

## 1. 변경 사항 조사 및 범위 제한 {#1-investigate-and-constrain-the-change}

- 현재 배포된 이미지 태그와 현재 `main` 소스 커밋을 기록합니다.
- 취약한 패키지, 영향받는 버전, 수정된 릴리스, 보안 권고를 확인하고 해당 패키지가 애플리케이션 이미지에 설치되는지 별도 서비스에 설치되는지 파악합니다.
- 원본 저장소의 호환성, 런타임 요구사항 및 적용되는 보안 안내를 확인합니다.
- 데이터베이스 마이그레이션이나 스키마 변경이 패치에 섞여 있지 않은지 확인합니다. 포함된 경우 작업을 중단하고 전체 업그레이드 운영 절차서를 사용합니다.
- 최근 데이터베이스 및 미디어 백업을 검증하고 시험을 거친 복구 경로를 유지합니다.
- 롤백 이미지의 레지스트리 복사본이 있는지 기록합니다. 호스트에만 존재하는 이미지는 호스트를 잃었을 때 보존되지 않습니다.

보안 패치의 범위를 관련 없는 의존성 업그레이드나 호스트 운영체제 마이그레이션으로 확대하지 않습니다.

## 2. Git에서 소스 변경 사항 격리 {#2-isolate-source-changes-in-git}

~~~bash
cd ~/mastodon-v2
git switch main
git pull --ff-only origin main
git status --short
git switch -c security/example-runtime-patch
~~~

필요한 버전 고정 설정을 갱신합니다. 특정 Ruby gem만 업데이트할 때는 잠금 파일을 갱신하려고 호스트 런타임을 변경하지 말고, 체크아웃한 잠금 파일에 대해 호환되는 Ruby 컨테이너를 사용합니다.

~~~bash
docker run --rm \
  --user "$(id -u):$(id -g)" \
  -e HOME=/tmp \
  -e BUNDLE_USER_HOME=/tmp/.bundle \
  -e BUNDLE_APP_CONFIG=/tmp/.bundle \
  -v "$PWD:/workspace" -w /workspace \
  ruby:4.0.7-trixie \
  bundle lock --update PACKAGE_NAME
~~~

`git diff --check`, `git diff --stat` 및 잠금 파일 전체의 변경 내역을 검토합니다. 변경된 모든 간접 의존성 gem과 변경 이유를 기록합니다. 위 Ruby 버전은 2026-10-22 당시의 예시이며 향후 릴리스에도 계속 적용하라는 권고가 아닙니다.

## 3. CI에서 선택한 런타임을 설치할 수 있도록 유지 {#3-keep-ci-able-to-install-the-selected-runtime}

GitHub Actions의 설정 단계에서 `Unknown version ... for ruby` 오류가 발생한다면, `ruby/setup-ruby`가 새 릴리스를 사전 빌드 버전 목록에 포함하지 않는 오래된 커밋으로 고정되어 있는지 확인합니다.

공유 복합 액션과 워크플로에서 직접 사용하는 액션 모두의 **정확한 액션 SHA**를 필요한 런타임을 지원하는 검증된 원본 커밋으로 갱신합니다. 설정 단계의 실패를 Rails 테스트 실패와 혼동하지 않습니다. 저장소의 버전 고정 정책을 고려하지 않은 채 신뢰하는 액션의 고정 설정을 제거하지 않습니다.

PR을 푸시한 뒤 관련 린트, 테스트, 취약점 감사 및 빌드 검사를 통과하도록 합니다. 건너뛴 워크플로는 **통과의 근거가 아닙니다**. Bundler Audit에서 실제 보안 권고가 발견되면 감사를 비활성화하지 말고 문제를 해결합니다.

호스트 Node 런타임을 제거한 후 로컬 Yarn이 없으면 Husky가 실행되지 않을 수 있습니다. 단일 커밋에 대한 훅 우회는 변경 내역을 검토한 후에만 수행하고 문서화해야 합니다. CI는 여전히 필수입니다.

## 4. 별도의 운영 이미지 빌드 {#4-build-a-separate-production-image}

변경 내역이 없는 상태에서 기록하고 검토한 소스 커밋을 바탕으로 빌드합니다. 이전 태그를 보존하면서 **새 버전 이미지 태그**를 사용합니다. 예시:

~~~bash
cd ~/mastodon-v2
git status --short --branch
git rev-parse HEAD
docker build --pull --progress=plain \
  --build-arg SOURCE_COMMIT="$(git rev-parse HEAD)" \
  -t mustardkim/mastodon-mustard:PATCHED_TAG \
  -f Dockerfile .
~~~

구체적인 필요가 없는 한 `--no-cache`를 사용하지 않습니다. 배포의 일환으로 기존 롤백 이미지 레이어를 정리하지 않습니다. 최종 이미지 ID 또는 다이제스트와 레지스트리에 푸시했는지 여부를 기록합니다.

운영 환경 전환 전에 네트워크를 차단한 상태에서 이미지를 검사합니다.

~~~bash
docker run --rm --network none \
  -e BUNDLE_FROZEN=true \
  --entrypoint /bin/bash \
  mustardkim/mastodon-mustard:PATCHED_TAG \
  -lc 'set -e; ruby -v; bundle -v; bundle check'
~~~

패치한 gem과 애플리케이션 프레임워크 라이브러리의 정확한 버전도 확인합니다. 비루트 사용자로 동작하는 Mastodon 이미지에서 `Gemfile.lock`을 루트 사용자가 소유하는 경우 `BUNDLE_FROZEN=true`가 유용합니다. 무해한 쓰기 오류를 우회하기 위해 잠금 파일을 모든 사용자가 쓸 수 있도록 변경하거나 서비스를 루트 사용자로 실행하지 않습니다.

## 5. Compose 설정 백업 및 검증 {#5-back-up-and-validate-compose-configuration}

~~~bash
cd /opt/mastodon
sudo cp -a docker-compose.yml \
  "docker-compose.yml.bak.patch.$(date +%Y%m%d-%H%M%S)"
~~~

의도한 서비스의 이미지 필드만 변경합니다. 공유 YAML 앵커에 유의합니다. Streaming 이미지가 Web/Sidekiq와 같은 런타임을 사용한다고 가정하지 않습니다.

~~~bash
docker compose config -q
docker compose config --format json | python3 -c '
import json, sys
services = json.load(sys.stdin)["services"]
for name in ("web", "sidekiq", "streaming", "budae"):
    if name in services:
        print("{}: {}".format(name, services[name].get("image", "unset")))
'
~~~

관련 없는 서비스가 이전과 다른 이미지 태그를 참조한다면 배포하기 전에 중단합니다.

## 6. 서비스를 하나씩 배포 {#6-roll-out-one-service-at-a-time}

먼저 **Web만** 재생성합니다.

~~~bash
docker compose up -d --no-deps --no-build --pull never web
docker compose ps web
docker compose logs --tail=40 web
curl -I --max-time 10 https://YOUR_INSTANCE_HOST/
~~~

실행 중인 Ruby 및 gem 버전, `healthy` 상태, 실제 HTTP 결과와 로그를 확인합니다. Web이 실패한다면 배포를 중단하고 Sidekiq를 변경하기 전에 이전 Web 이미지 태그를 복원합니다.

Web이 검사를 통과하면 Sidekiq가 정상적으로 종료할 수 있도록 유예 시간을 부여한 뒤 재생성합니다.

~~~bash
docker compose stop -t 60 sidekiq
docker compose up -d --no-deps --no-build --pull never sidekiq
~~~

시간 제한은 유예 시간이며, 진행 중인 모든 작업이 완료된다는 보장은 아닙니다.

## 7. 컨테이너 상태를 넘어 서비스 정상 동작 확인 {#7-confirm-health-beyond-the-container-state}

~~~bash
docker compose ps web sidekiq streaming budae
docker inspect mastodon-web-1 mastodon-sidekiq-1 \
  --format '{{.Name}} RestartCount={{.RestartCount}}'
docker compose logs --tail=60 sidekiq
~~~

Web과 Sidekiq가 초기화 후 정상 상태인지, 재시작 횟수가 증가하지 않는지, 작업 처리 완료가 기록되는지 확인합니다. HTTPS 및 대표 애플리케이션 엔드포인트를 점검하고, 가능한 경우 관련 연합 기능, Streaming 및 미디어 동작도 확인합니다.

**관측한 검사**, **수행하지 않은 검사**, 모니터링이 필요한 검사를 구분하여 기록합니다. Sidekiq 작업에 `done`이 표시되면 로컬 작업 완료를 입증할 뿐, 반드시 원격 전송 성공이나 애플리케이션의 올바른 동작을 입증하는 것은 아닙니다.

## 8. 롤백 및 문서화 {#8-rollback-and-documentation}

호환되지 않는 스키마 마이그레이션이 없는 런타임 변경의 경우:

1. 원래 이미지 태그와 Compose 백업을 보존합니다.
2. 영향을 받은 서비스의 이전 이미지 태그를 복원합니다.
3. 서비스를 재생성하기 전에 `docker compose config -q`로 검증합니다.
4. 영향을 받은 Web/Sidekiq 서비스를 `--no-deps --no-build --pull never`로 재생성한 후 검사를 반복합니다.
5. 장애와 결과를 기록합니다. 마이그레이션을 포함한 릴리스의 경우 대신 [업그레이드 롤백 지침](upgrade.md#rollback)을 참고합니다.

`update-log/`에 날짜가 포함된 기록을 작성합니다. 소스 커밋 및 PR, 정확한 이미지 태그, 백업 참조, 건너뛴 검사까지 포함한 CI 상태, 배포 순서, 범위가 한정된 검증 결과, 측정한 경우 서비스 중단 시간, 남은 위험을 기록합니다.

운영 환경 전용 비밀정보, 원본 사용자 데이터, 현재 적용 중인 침해 지표(IOC) 및 차단 목록의 값, 실제 보안 제어 임계값을 공개하지 않습니다.
