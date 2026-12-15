# DB 통합 검사 수정 결과

[계획](../planning/2026-12-15-Database-IntegrationRegression.md) · [실패 기준](2026-12-15-Dependencies-SecurityUpdates.md)

## 저장 JSON과 조회 응답 비교 101건

이전 검사에서는 [빈 속성 생략](2026-10-26-Document-CompactCustomProperties.md) 이후에도 DB 원본과 API 응답이 같은 JSON이라고 가정했다. 테이블·컬럼의 빈 `customProperties`는 저장할 때 생략하고 읽을 때 복원한다. 저장본에는 [저장 형식](../../packages/model/src/stored-document.ts)을 적용한 기대값을 사용하고 REST·MCP·승인 응답은 복원된 문서로 비교한다. DB 내 원본의 무변경·재생 검사는 그대로 유지했다.

| 범위 | 이전 실패 수 |
| --- | ---: |
| PostgreSQL 기본값과 DDL 실행 | 62 |
| 문서 업그레이드, 배치, 논리 객체, 속성, 도메인 편집 | 15 |
| 이전 파일 형식 가져오기와 재내보내기 | 13 |
| DB 종류 전환 | 6 |
| 제약 조건 갱신 | 3 |
| WebSocket을 통한 전환 및 재조회 | 2 |

가져오기 감사 기록은 업로드한 원문, DB 전환 감사 기록은 변경 직전 DB의 실제 원본과 비교한다. 필드 생략과 복원, 비어 있지 않은 속성과 공백 보존도 명시적으로 검증한다. 첫 집중 검사에서 변환 감사 원본 관련 후속 실패 2건을 찾아 수정했다. 저장 관련 6개 파일에서 별도 MCP 조회 사례 1건을 제외한 171건이 통과했다.

## MCP 조회 계약 6건

- 도구 목록 4건은 [명령 가이드](../../apps/server/src/mcp/mcp-command-guide.ts)가 추가되기 전의 50개를 기대했다. 기존 단위 검사와 같은 51개를 확인하고 두 사용자의 도구 목록, 가이드의 읽기 전용 속성, DB별 테이블 배치 예시까지 검증한다.
- 문서 조회 1건은 `get_project`가 실패한다고 가정했다. [두 조회 도구](../../apps/server/src/mcp/mcp-server.ts#L269)가 회원에게 동일한 REST 스냅샷을 제공하는지, 비회원에게는 두 경로 모두 문서를 노출하지 않는지 확인한다.
- 관계 조회 1건은 도메인 필터 ID를 별도 배치 ID로 사용했다. [공용 테이블 좌표](../../apps/server/src/shared/table-canvas-view.ts)를 쓰도록 테스트 데이터를 고치고 도메인에서 관계, 대응 테이블과 좌표, 저장 승인 순서를 검증한다. 기존 문서에 남은 별도 배치 데이터는 수정하지 않는다.

MCP와 버전별 문서 통합 검사 2개 파일 49건이 모두 통과했다. 저장 속성 검증을 추가한 WebSocket과 PostgreSQL 기본값 검사도 66건이 통과했다.

## 전체 통합 실행과 최종 확인

[회귀 실행기](../../apps/server/scripts/test-regression.mjs)에서 기존에 건너뛰던 3건도 실행했다. 이력 페이지 조회 1건의 전용 환경 변수를 Native/API 그룹에 설정하고 워크스페이스 순서 업그레이드 2건을 워크스페이스 그룹에 배치했다. 두 파일은 별도 임시 DB를 만들고 종료 시 정리한다.

| 검사 | 결과 |
| --- | --- |
| `pnpm test:regression` 빌드·마이그레이션 | 성공 |
| Native/API·MCP·WebSocket | 26개 파일, 483건 통과 |
| 워크스페이스 | 4개 파일, 18건 통과 |
| DB 통합 전체 | 30개 파일, **501건 통과, 0건 실패, 0건 건너뜀** |
| `pnpm exec vitest run --maxWorkers=4` | 기본 검사 3,199건 통과, 기본 실행 조건상 500건 건너뜀 |
| `pnpm format`, `pnpm format:check`, `pnpm -r typecheck` | 성공 |

테스트 파일과 실행기, 문서만 변경했다. 제품 코드나 기존 DB의 데이터를 변경하지 않았다. 기존 Vite 청크 크기 경고와 Windows에서 임시 DB 마이그레이션 실행 시 Node의 DEP0190 경고는 남아 있다.
