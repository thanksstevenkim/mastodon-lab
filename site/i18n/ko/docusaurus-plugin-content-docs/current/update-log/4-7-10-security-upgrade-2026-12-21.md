# Mastodon 4.7.10 보안 업데이트 (2026-12-21)

## 범위 및 결과 {#scope-and-outcome}

2026년 12월 21일(JST) 머스타드를 Mastodon 4.7.9에서 4.7.10으로 업그레이드하면서 Ruby 4.0.10, Nori 검색 및 기존 Streaming 이미지를 유지했다. 운영자가 제공한 출력에서 배포와 제한된 범위의 운영 검증을 통과했다. 이는 전체 회귀 시험이나 보안 감사의 증거가 아니다. 앞선 호스트 유지보수는 [주간 유지보수 기록](../operations/weekly-maintenance-and-security-review-2026-12-21.md)에 정리한다.

## 소스 통합 {#source-integration}

- 깨끗한 브랜치 `upgrade-4.7.9`, 체크포인트 `d98a425234`에서 시작했다. 공식 [v4.7.10](https://github.com/mastodon/mastodon/releases/tag/v4.7.10), 커밋 `780d9f0af4b72c84fd0d17a62609887d1582cc4f`를 가져와 `upgrade-4.7.10`에서 충돌 없이 병합했으며 결과는 `05cc60ef78`이다.
- 이전 릴리스, 원본 태그 및 BUILD-001 체크포인트 `980eebf947`의 조상 관계 검증을 통과했다. 변경 사항은 파일 17개, 121줄 추가, 40줄 삭제였다. Dockerfile, Ruby 버전, 의존성 잠금 파일, Streaming 디렉터리와 마이그레이션 디렉터리의 변경은 발견되지 않았다. 공백 검사도 통과했다.
- 이후 소스 브랜치를 [GitHub](https://github.com/thanksstevenkim/mastodon-v2/tree/upgrade-4.7.10)에 푸시했다. 소스 브랜치의 PR 병합은 확인되지 않았다.

## 이미지 및 격리 검증 {#image-and-isolated-verification}

신규 로컬 이미지의 식별 정보를 확인했다.

~~~text
mustardkim/mastodon-mustard:v4.7.10-ruby4.0.10-05cc60ef78
sha256:ef96daebf43e0f8a36f985b8a4761b40fc60c982440c6e1cd10f4693df80c4eb
~~~

이미지 아키텍처 amd64, 크기 785,114,704바이트(이전 812,296,549바이트), UID/GID 991:991 및 Ruby 4.0.10을 확인했다. 최초 독립 버전 검사는 Rails가 초기화되지 않아 실패했다. 버전 소스에 4.7.10이 표시돼 있었으며 이후 실행 중인 Rails 애플리케이션에서 이를 확인했다. 기본 Bundler 검사는 잠금 파일에 쓰려고 해 실패했지만 네트워크를 차단하고 `BUNDLE_FROZEN=true` 및 `BUNDLE_WITHOUT=development:test`로 재검사한 결과 의존성이 충족됐다고 보고했다. 권한 완화는 필요하지 않았다.

선택한 gem 버전은 ssrf_filter 1.6.0, uri 1.1.2, crass 1.0.9 및 sanitize 7.0.4였다.

## 의존성 감사의 범위 {#dependency-audit-boundary}

최초 호스트 감사 명령은 rbenv에 프로젝트의 Ruby 버전이 설치되지 않아 실패했다. 이후 보안 권고 검토는 지적 사항이 없는 감사 결과가 아니었다. 지적 사항 7건(높음 3건, 보통 2건, 낮음 1건, 미상 1건)이 확인됐다. 기존 이미지와 후보 이미지 모두 영향을 받는 다섯 gem의 활성 번들 버전이 동일했다.

| Gem | 4.7.9 및 4.7.10 |
| --- | --- |
| action_text-trix | 2.1.19 |
| crass | 1.0.9 |
| jwt | 2.10.3 |
| omniauth | 2.4.2 |
| premailer | 1.29.0 |

해당 지적 사항은 이전 이미지에도 존재했고 원본 애플리케이션 패치의 효용은 유지됐기 때문에 의존성을 다시 결정하지 않고 패치 배포를 진행했다. 버전이 동일하다는 사실은 취약점이나 악용 가능성이 없음을 증명하지 않는다. 지적 사항은 미해결 상태로 취급하고 원본의 수정 사항을 추적한다. 이는 감사 통과나 지적 사항의 면제가 아니다.

## 배포 및 롤백 {#deployment-and-rollback}

새 마이그레이션 파일은 발견되지 않았다. 활성 Compose 파일은 기본 파일과 재정의 파일이었다. 초기 설정 백업은 디렉터리 권한 때문에 변경 전에 실패했다. 재시도에서는 범위를 한정해 sudo를 사용하고 백업이 원본과 일치함을 확인했다. 유효 설정에서 Web과 Sidekiq 이미지 참조만 변경했다. 두 컨테이너를 재생성했으며 DB, Elasticsearch, Redis 및 Streaming은 재생성하지 않았다. DB 마이그레이션, 검색 인덱스 재구축이나 롤백은 실행하지 않았다.

보존한 롤백 자원:

~~~text
mustardkim/mastodon-mustard:v4.7.9-ruby4.0.10-d98a425234
sha256:4e7fa686b5804459afa918631caad394c1492b9cecf87d432f507f1b5cc45505
/opt/mastodon/docker-compose.override.yml.pre-4.7.10.20261221T054847Z.bak
~~~

Streaming은 `mustardkim/mastodon-mustard:v4.7.3-streaming-node24.22.1`을 유지했다.

## 배포 후 검증 근거 {#post-deployment-evidence}

| 검사 | 관측 결과 |
| --- | --- |
| Compose 서비스 | 6/6 정상 |
| Web 및 Sidekiq 이미지 참조 | 예상한 4.7.10 태그 |
| Rails Mastodon / Ruby | 4.7.10 / 4.0.10 |
| Nori 읽기 라우팅 | true |
| Elasticsearch 인덱스 불일치 | [] |
| Sidekiq 큐 | 6개 모두 크기 0, 지연 0.0초 |
| Sidekiq 재시도 / 실패 보관 / 예약 | 34 / 847 / 41 |
| 외부 Mastodon 상태 검사 | HTTP 200, 0.082158초 |
| 외부 써브웨이봇 | HTTP 200, 0.297766초 |

웹사이트 모니터는 배포 중 05:49 UTC에 HTTP 502를 기록했고 05:50 UTC에는 HTTP 200 및 Healthchecks 성공 알림 전달을 보고했다. 이후 실패한 유닛 목록은 비어 있었다. 정확한 중단 시간은 측정하지 않았으며 운영자는 완료 공지를 게시했다고 보고했다.

## 공개 및 후속 작업 {#publication-and-follow-up}

터미널 출력에 따르면 소스 브랜치와 Docker Hub 이미지 푸시를 완료했다. 레지스트리는 로컬 이미지 ID와는 다른 다음 매니페스트 다이제스트를 보고했다.

~~~text
sha256:feb37db5ee2dcc9fc179ffd69f5c31c4e799b8e6484b47e1d79cd674443abc8f
~~~

4.7.9 롤백 자원과 승계한 BUILD-001 패치를 보존한다. 이번 업그레이드를 지적 사항이 없는 감사로 취급하지 않고 미해결 의존성 보안 권고를 별도로 추적한다. 전체 회귀 시험, 연합 통신/검색 기능 및 백업 복원은 시험하지 않았다. 제한된 상태 검사 결과상 추가 운영 환경 변경의 필요성은 나타나지 않았다.
