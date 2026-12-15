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
