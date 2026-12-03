# Contributing / 기여 지침

## Public operational records — English

New or updated public Markdown records in `incidents/`, `runbooks/`, `operations/`, and `update-log/` must include the complete English source and Korean translation in the same pull request. English is the authoritative source. Korean is a full, faithful translation, not a summary. A translation-only correction is allowed when the English source is unchanged.

- Keep the Korean document at `site/i18n/ko/docusaurus-plugin-content-docs/current/<source-relative-path>` and register its Korean navigation title in `site/i18n/ko/docusaurus-plugin-content-docs/current.json`. Use `sidebar.updates.doc.update-log/…` for update logs and the category name for the other three.
- Preserve code and output fences verbatim, inline technical identifiers, numbers, link destinations, document IDs and section anchors. Use explicit English-source anchor IDs in translated headings. Preserve chronology, uncertainty, scope, safety limits and evidence; never publish secrets.
- When an English source changes, update the Korean body in the same PR. Do not use a whitespace-only change as evidence of semantic synchronization. Review translations and numbers manually; structural checks do not certify translation quality.
- The adoption snapshot `64f232b8abccfc1cc17b8c8ee8ef8aa3bafe825b` contains 41 records without a Korean locale file. Only those exact unchanged source contents are grandfathered. Even a small source edit triggers translation; when translated or deleted, retire the exception. Do not add or restore exceptions. The 19 existing translation pairs are accepted unchanged at adoption; any edit activates structural checks.
- After reviewing both texts, record their Git blob fingerprints for the explicitly selected paths:

```sh
node site/scripts/check-bilingual-docs.mjs --record operations/example.md
node site/scripts/check-bilingual-docs.mjs
node --test site/scripts/check-bilingual-docs.test.mjs
```

For deletions, remove both source and translation (if present), retire their registry entry using the same command, and remove obsolete navigation entries. Renames are additions/deletions: preserve routes/IDs where required and review redirects. Do not edit fingerprints or legacy hashes merely to silence a failure.

The registry is `site/bilingual-docs.json`. The guard checks inventory, exact reviewed fingerprints, Korean navigation labels and conventional Markdown structural parity for new/changed pairs. The PR and push checks additionally reject English-only changes and new legacy exceptions. Full repository history is required because the adoption commit is pinned. The guard is not a full Markdown/MDX parser or semantic translator; unusual syntax, figures, numbers, and evidence must be reviewed. Both locale builds and existing browser checks remain necessary. Do not merge or publish until the required checks pass.

Scope is public operational records only. `CURRENT_STATUS.md` is an internal handoff and is not subject to paired-document enforcement. Root policy files and site implementation files are outside the automated record scope. Existing safety, data protection and change-management requirements remain in force. Distinguish authored, checked, merged, and published.

## 공개 운영 기록 — 한국어

`incidents/`, `runbooks/`, `operations/`, `update-log/`의 신규 또는 갱신 공개 Markdown 문서는 같은 PR에서 영어 원문과 한국어 번역본을 모두 작성합니다. 영어를 기준 원문으로 유지하며, 한국어는 요약이 아닌 충실한 전체 번역입니다. 영어 원문을 변경하지 않는 번역 정정은 허용합니다.

- 한국어 문서는 `site/i18n/ko/docusaurus-plugin-content-docs/current/<원문 상대 경로>`에 두고 `site/i18n/ko/docusaurus-plugin-content-docs/current.json`에 한국어 탐색 제목을 등록합니다. 업데이트 기록의 키는 `sidebar.updates.doc.update-log/…`이며 다른 세 분류는 분류 이름을 사용합니다.
- 명령어·출력 코드 블록을 그대로 보존하고 인라인 기술 식별자, 수치, 링크 대상, 문서 ID 및 절 앵커를 유지합니다. 번역 제목에는 영어 원문에 대응하는 명시적 앵커 ID를 사용합니다. 시간순 기록, 불확실성, 범위, 안전상의 한계와 근거를 유지하며 비밀정보를 공개하지 않습니다.
- 영어 원문을 수정할 때는 같은 PR에서 한국어 본문도 갱신합니다. 공백만 변경하여 의미가 동기화되었다고 간주하지 않습니다. 번역과 수치는 직접 검토하며 구조 검사가 번역 품질을 인증하는 것은 아닙니다.
- 도입 시점 커밋 `64f232b8abccfc1cc17b8c8ee8ef8aa3bafe825b`에는 한국어 로케일 파일이 없는 문서 41개가 있습니다. 이 원문의 정확한 내용이 그대로인 경우에만 기존 예외를 인정합니다. 작은 수정이라도 원문을 변경하면 번역이 필요하며 번역하거나 삭제하면 예외를 폐기합니다. 예외를 추가하거나 복원하지 않습니다. 기존 번역 쌍 19개는 도입 당시 상태 그대로 수용하되 어느 한쪽이라도 수정하면 구조 검사를 적용합니다.
- 두 본문을 검토한 뒤 위 명령으로 명시적으로 선택한 문서 쌍의 Git 객체 지문을 기록합니다. 문서와 지문 목록을 같은 PR에 포함합니다.

삭제할 때는 원문과 번역본(존재하는 경우)을 함께 삭제하고 같은 명령으로 등록 항목을 제거하며 불필요해진 탐색 제목을 삭제합니다. 이름 변경은 추가와 삭제로 처리하며 필요한 경로·ID를 보존하고 리디렉션을 검토합니다. 검사를 통과하기 위해 지문이나 기존 예외 해시를 임의로 수정하지 않습니다.

등록 목록은 `site/bilingual-docs.json`입니다. 검사는 문서 목록, 검토된 정확한 지문, 한국어 탐색 제목 및 신규·변경 문서 쌍의 일반적인 Markdown 구조 일치 여부를 검사합니다. PR과 푸시 검사에서는 영어 단독 변경과 새 예외도 거부합니다. 도입 커밋을 고정하므로 전체 저장소 이력이 필요합니다. 이 검사는 완전한 Markdown/MDX 파서나 의미 번역기가 아닙니다. 특수 문법·그림·수치·근거는 직접 검토해야 합니다. 두 언어 빌드와 기존 브라우저 검사도 필요하며 필수 검사 통과 전 병합·공개하지 않습니다.

적용 범위는 공개 운영 기록입니다. 내부 인계용 `CURRENT_STATUS.md`와 루트 정책 문서 및 사이트 구현 파일은 자동 이중 언어 검사 범위에 포함하지 않습니다. 기존의 안전·데이터 보호·변경 관리 원칙을 유지하고 작성, 검증, 병합, 정식 배포를 구분합니다.
