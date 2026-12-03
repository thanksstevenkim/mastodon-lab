# Repository instructions / 저장소 작업 지침

Read [CONTRIBUTING.md](CONTRIBUTING.md) before writing or editing operational records. Read [CURRENT_STATUS.md](CURRENT_STATUS.md) before resuming operations work; it is a recorded checkpoint, not live production state.

- Every new or updated public record under incidents, runbooks, operations or update-log MUST have an English source and complete Korean counterpart in the same PR. Preserve code, logs, numerical evidence, links, IDs, anchors and uncertainty. Register the Korean navigation label.
- Do not bulk-translate unchanged legacy records. A changed legacy source requires a translation; never add new exceptions.
- After reviewing both texts, run the explicit pair-recording command in CONTRIBUTING.md, validate the registry, run relevant tests, and wait for required CI before merging or publishing. Do not claim completion without evidence.
- CURRENT_STATUS.md is an internal handoff, not a paired public record. Keep real server changes separate from documentation work; never publish secrets or raw private data.

운영 문서를 작성·수정하기 전에 [기여 지침](CONTRIBUTING.md)을 읽습니다. 기존 운영 작업을 이어갈 때는 [현재 작업 현황](CURRENT_STATUS.md)을 확인하되 실시간 상태로 간주하지 않습니다.

- 장애 기록·운영 절차서·운영 기록·업데이트 기록의 신규 및 갱신 문서는 반드시 영어 원문과 전체 한국어 번역본을 동일 PR에 반영합니다. 명령어·로그·수치 근거·링크·ID·앵커·불확실성을 보존하고 한국어 탐색 제목을 등록합니다.
- 변경 없는 기존 미번역 문서를 일괄 번역하지 않습니다. 기존 원문을 변경하면 번역하며 예외를 새로 추가하지 않습니다.
- 두 본문을 검토한 후 기여 지침의 문서 쌍 등록 명령을 실행하고 지문 목록과 관련 검사를 확인합니다. 필수 CI 통과 전 병합·공개하지 않으며 근거 없이 완료를 주장하지 않습니다.
- CURRENT_STATUS.md는 내부 인계 문서입니다. 실제 서버 변경과 문서 작업을 구분하며 비밀정보나 원본 개인정보를 공개하지 않습니다.
