# 한국어 Nori 검색: 개발 및 CI 검증 (2026-10-25)

## 결정 사항 및 범위 {#decision-and-scope}

- **일자:** 2026-10-25 (JST)
- **애플리케이션:** 머스타드 Mastodon 4.7.3 소스 포크
- **소스 저장소:** [thanksstevenkim/mastodon-v2](https://github.com/thanksstevenkim/mastodon-v2)
- **변경 사항:** Elasticsearch Nori 분석기를 이용한 선택적 한국어 형태소 검색 지원
- **소스 상태:** 2026-10-25에 [PR #11](https://github.com/thanksstevenkim/mastodon-v2/pull/11)을 `main`에 병합
- **운영 환경 상태:** **이번 작업에서는 배포하거나 활성화하지 않았습니다.** 기존 운영 검색 서비스와 인덱스를 교체하거나 재색인하지 않았습니다.

이 기록은 격리된 언어 분석 실험, 기능 플래그를 통한 Mastodon 통합, 성공한 CI 검증을 문서화합니다. **배포 전 개발 및 운영 기록**이며, 운영 환경 배포 보고서나 완성된 운영 절차서가 아닙니다.

## 문제와 도입 배경 {#problem-and-motivation}

기존 standard/content 분석기는 흔히 쓰이는 활용 표현에 대한 한국어 형태소 기반 어간 처리를 제공하지 않았습니다. 운영 환경의 분석기를 읽기 전용으로 확인한 결과, `마스토돈에서 한국어 검색을 개선하고 싶어요`와 같은 텍스트가 `마스토돈에서`, `검색을` 등의 어절에 가까운 형태로 분리된 채 남았습니다. 이 때문에 사용자가 `마스토돈`이나 `검색`을 검색할 때 해당 텍스트가 검색되지 않을 수 있습니다.

목표는 **기존 다국어 텍스트 필드를 대체하거나 따옴표로 묶은 구문 검색, 해시태그 검색 및 필터 검색의 의미를 변경하지 않으면서** 한국어 검색어의 재현율을 개선하는 것이었습니다.

## 격리된 Nori 실험 {#isolated-nori-experiment}

운영자는 `analysis-nori` 플러그인이 설치된 별도의 Elasticsearch **8.19.15** 실험용 이미지를 빌드했습니다. 외부 네트워크에 연결하지 않고 CPU와 메모리 사용량을 제한한 격리 컨테이너에서 실행했습니다. 이 실험을 위해 운영 중인 Elasticsearch를 수정하지 않았습니다.

비교에는 실제 사용자 콘텐츠의 대량 복사본이 아니라 합성 문서와 별도의 테스트 인덱스를 사용했습니다. 다음 설정을 시험했습니다.

- `decompound_mode: mixed`를 적용한 `nori_tokenizer`
- 토큰 필터 `nori_part_of_speech`, `nori_readingform`, `lowercase`
- `겨자별`과 `연합우주 연합 우주`를 등록한 소규모 프로젝트 전용 사용자 사전
- 기존 `text`, `text.stemmed` 필드에 더한 보조 필드 `text.korean`

실험용 표본에서 `마스토돈`, `검색`, `겨자별`을 일반 검색어로 검색했을 때 기존 필드만으로는 찾지 못하던 활용형이 포함된 문서를 찾을 수 있었습니다. 사용자 사전은 `겨자별`을 보존하고 `연합우주`의 전체 단어 및 구성 단어 분석을 지원했습니다.

검색 대상이 늘어난다고 관련성이 자동으로 높아지는 것은 아닙니다. 예를 들어 `한국`을 검색하면 `한국어`가 포함된 텍스트도 검색될 수 있습니다. 소규모 합성 영어·일본어·중국어 및 혼합 언어 표본에서는 시험한 쿼리의 회귀가 발견되지 않았지만, 포괄적인 다국어 평가나 검색 순위 평가를 수행한 것은 **아닙니다**.

따옴표로 묶은 구문 검색의 동작은 의도적으로 변경하지 않았습니다. 단어 사이 간격과 slop을 조절하는 실험에서는 구문 검색 조건을 완화하면 관계없는 단어가 사이에 들어간 경우도 일치할 수 있음을 확인했습니다. 병합된 패치에는 구문 검색의 변경을 포함하지 않았습니다.

## 구현 {#implementation}

[PR #11 — feat(search): add experimental Korean search with Nori](https://github.com/thanksstevenkim/mastodon-v2/pull/11)에서 다음 파일을 변경했습니다.

- `app/chewy/statuses_index.rb`
- `app/chewy/public_statuses_index.rb`
- `app/lib/search_query_transformer.rb`
- `spec/lib/search_query_transformer_spec.rb`
- `spec/search/korean_search_integration_spec.rb`
- `.github/workflows/test-ruby.yml`

두 Chewy 게시물 인덱스는 `ES_KOREAN_SEARCH_ENABLED=true`일 때 Nori 분석기와 토크나이저, `text.korean` 멀티필드를 조건부로 정의합니다. 일반 검색어 쿼리 변환기는 `most_fields`와 `operator: and`를 사용하는 기존 `multi_match` 필드 목록(`text`, `text.stemmed`)에 `text.korean`을 조건부로 추가합니다.

문자열 `true`를 명시적으로 설정하지 않으면 **기능 플래그는 기본적으로 비활성화**됩니다. 플래그가 비활성화되었거나 설정되지 않은 경우 쿼리 필드는 `text`, `text.stemmed`로 유지되고 새 분석기 및 매핑은 추가되지 않습니다. 해시태그, 제외 검색어, 따옴표 구문 및 필터 쿼리의 동작은 의도적으로 변경하지 않았습니다.

플래그는 인덱스 정의와 쿼리 생성 양쪽에 영향을 줍니다. 따라서 **기존 운영 인덱스를 대상으로 안전하게 활성화할 수 있는 런타임 스위치가 아닙니다.** 호환되는 플러그인이 설치되어 있어야 하며, 쿼리에서 `text.korean`을 사용하기 전에 활성 인덱스가 그에 맞는 매핑으로 구축되어 있어야 합니다. 통제된 색인 및 전환 절차가 필요합니다.

## CI 검증 {#ci-verification}

Ruby Testing에 독립적인 `Nori-enabled Elasticsearch integration testing` 작업을 추가했습니다. 이 작업은 `analysis-nori`가 설치된 임시 Elasticsearch 8.19.15 이미지를 빌드하고 격리된 Elasticsearch 인스턴스를 시작한 뒤 플러그인 설치 여부를 확인합니다. 이후 `ES_KOREAN_SEARCH_ENABLED=true` 상태에서 검색 테스트를 실행합니다.

통합 테스트는 `StatusesIndex`와 `PublicStatusesIndex` 양쪽을 대상으로 실제 Elasticsearch 매핑 생성, 사용자 사전의 토큰 분석, 한국어 기본형 검색어와 합성 활용형 게시물의 일치를 검사합니다. Nori 활성화 작업에서도 기존 표준 검색 테스트를 실행합니다.

- **병합 후 Nori 활성화 CI:** `23 examples, 0 failures`.
- **병합 후 Ruby Testing:** Nori, 지원되는 Elasticsearch/OpenSearch 구성별 일반 검색 통합 테스트, Ruby 버전 조합 테스트, 종단 간 테스트 및 빌드 작업을 포함한 내부 작업 **13개 중 13개** 통과.
- **병합 후 main CI:** 실행된 워크플로 **7개 중 7개** 통과. Ruby Testing, Ruby Linting, CodeQL, Check formatting, Check i18n, Historical data migration test, Chromatic.
- **RuboCop 검토:** 초기 통합 테스트는 두 인덱스 클래스를 함께 검사하므로 적용 범위와 이유를 명시한 `RSpec/DescribeClass` 예외 처리가 필요했습니다. 수정 후 린트 검사를 통과했습니다.
- **GitHub Actions 보안 검토:** CodeQL 자동 검토에 따라 Nori 작업의 권한을 `permissions: contents: read`로 제한했습니다. 이후 보안 및 린트 검사를 통과했습니다.

근거:

- [PR #11 및 검토 이력](https://github.com/thanksstevenkim/mastodon-v2/pull/11)
- [병합 후 Ruby Testing (Nori 작업 포함)](https://github.com/thanksstevenkim/mastodon-v2/actions/runs/40176522692)
- [병합 후 Ruby Linting](https://github.com/thanksstevenkim/mastodon-v2/actions/runs/40176522655)
- [병합 후 CodeQL](https://github.com/thanksstevenkim/mastodon-v2/actions/runs/40176522697)
- 병합 커밋: [`80e506dfae61ebba972f5084787b33d6eab1dd5d`](https://github.com/thanksstevenkim/mastodon-v2/commit/80e506dfae61ebba972f5084787b33d6eab1dd5d)

병합 후 운영자는 서버의 소스 체크아웃 `~/mastodon-v2`를 `main`으로 빨리 감기 갱신했습니다. `HEAD`, `origin/main`, `origin/HEAD` 모두 `80e506dfae`를 가리키는 것을 확인했습니다. 이는 **소스 체크아웃만 갱신**한 것이며 `/opt/mastodon`에서 실행 중인 Mastodon 컨테이너는 변경하지 않았습니다.

## 배포 범위 및 미해결 위험 {#deployment-boundary-and-open-risks}

PR 병합 및 CI 성공만으로 다음 사항이 **확립된 것은 아닙니다**.

1. Nori를 활성화한 **운영용 Elasticsearch 이미지**를 준비하여 실제 검색 컨테이너에 배포하지 않았습니다.
2. 기존 운영 게시물 및 공개 게시물 검색 인덱스를 새 한국어 매핑으로 재구축하지 않았습니다. 운영 환경에서 재색인을 수행하지 않았습니다.
3. 운영 전환, 롤백 리허설, 실제 트래픽 검증, 지연 시간 측정, 인덱스 크기에 미치는 영향 평가를 완료하지 않았습니다.
4. 합성 데이터 기반 회귀 테스트는 한국어 정밀도와 재현율 전반, 구문 검색 동작, 관련성 조정, 모든 비한국어 언어에서의 동등성을 입증하지 않습니다.
5. 기능 플래그 비활성화는 쿼리와 설정을 제어할 뿐입니다. 제자리 재구축 후 인덱스 매핑을 자동으로 복원하거나 Elasticsearch 컨테이너 이미지를 안전하게 롤백하지는 않습니다.

기존 인덱스를 대상으로 `ES_KOREAN_SEARCH_ENABLED=true`를 설정한 뒤 새 필드를 사용할 수 있다고 가정하지 마십시오. 대응하는 플러그인, 인덱스, 애플리케이션 설정, 복구 계획을 함께 검증하기 전까지 새 기능을 비활성화 상태로 유지합니다.

## 다음 작업 {#next-actions}

1. 운영 환경을 변경하기 **전에** 복구 가능한 Elasticsearch 스냅샷 및 백업을 확인하고 기존 인덱스 이름, 매핑, 문서 수, 디스크 용량을 기록합니다.
2. 실행 중인 이미지를 교체하지 않고 버전이 일치하는 운영용 후보 이미지 **8.19.15 + analysis-nori**를 빌드하고 검증합니다.
3. 기존 인덱스 보존, 일관성 검사, 전환 기준, 롤백 단계가 명시된 비파괴적 재색인 및 마이그레이션 전략을 설계합니다. 인덱스 크기, 부하, 권한, 계속 발생하는 쓰기를 고려합니다.
4. 운영 환경과 분리된 곳에서 매핑 검사, 표본 검색, 재시작 동작, 롤백을 포함한 변경 절차를 예행연습합니다.
5. 별도의 운영 배포 일정을 잡고 상태 검사, 사용자에게 보이는 검색 동작, 서비스 중단 또는 회귀 여부를 포함한 실제 결과를 기록합니다.

## 교훈 {#lessons-learned}

- 언어 분석기는 한국어 재현율을 높이는 동시에 검색 순위 및 정밀도의 절충을 수반할 수 있습니다. 기존 필드를 보존하고 두 가지를 함께 평가합니다.
- **기본 비활성화 기능 플래그**는 호환성을 보호하지만, 일치하는 인덱스 매핑과 통제된 재색인의 필요성을 없애지는 않습니다.
- 격리된 Elasticsearch 실험과 전용 CI 작업은 실제 검색 클러스터에 손대기 전에 유용한 안전장치입니다.
- **소스 병합 및 CI 통과**와 **운영 서비스 배포·색인·검증**을 구분합니다.
- GitHub Actions 인증정보는 작업 단위의 최소 권한만 부여해야 합니다. 보안 검토 역시 통합 준비 과정의 일부입니다.

이 공개 기록에는 인증정보, 환경 비밀정보, 운영 요청 로그 또는 비공개 사용자 콘텐츠가 포함되어 있지 않습니다.
