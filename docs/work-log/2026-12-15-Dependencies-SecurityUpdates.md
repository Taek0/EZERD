# 의존성 보안 업데이트 결과

[계획](../planning/2026-12-15-Dependencies-SecurityUpdates.md) · [설치 및 잠금 버전](DEPENDENCY_VERSIONS.md) · [GitHub Dependabot](https://github.com/Taek0/EZERD/security/dependabot)

2026-12-15 기준 `9bc2bd2`의 열린 Dependabot 경고 67건을 GitHub API로 받아 각 경고의 파일·패키지·취약 범위·최초 수정 버전을 비교했다. 심각 2건, 높음 29건, 보통 30건, 낮음 6건이며 동일 공지의 매니페스트·잠금 파일 중복을 합치면 패키지 18개의 공지 50개다.

| 검증 | 변경 전 | 변경 후 로컬 |
| --- | ---: | ---: |
| GitHub의 67개 경고 조건에 해당하는 파일과 버전 | 67 | 0 |
| `pnpm audit` 전체 공지 | 57 | 0 |
| `pnpm audit --prod` 운영 공지 | 38 | 0 |

GitHub의 각 범위를 npm semver로 대조해 이전 파일에서는 적어도 하나의 버전이 해당했고 새 파일에서는 모든 버전이 범위 밖이며 최초 수정 버전 이상임을 확인했다. 전체 감사에서 추가로 발견된 공지 7개도 포함했다. GitHub의 실제 열린 경고 수는 기본 브랜치 반영 후 재확인이 필요하다. 경고를 닫거나 감사에서 제외하지 않았다.

## 업데이트 내역

| 범위 | 기존 → 적용 버전 |
| --- | --- |
| API·협업 | `@modelcontextprotocol/sdk` 1.30.0 → 1.32.2, `ws` 8.18.3 → 8.23.2, `zod` 4.6.5 → 4.6.7 |
| HTTP 처리 | `multer` 2.2.0 → 2.5.0, `body-parser` 2.3.0 → 2.4.0, [proxy-addr](https://github.com/advisories/GHSA-jqcg-44mw-7w3h) 2.0.7 → 2.0.8, `qs` 6.16.0 → 6.17.2 |
| MCP 종속성 | `hono` 4.13.8 → 4.13.26, `@hono/node-server` 2.1.1 → 2.1.11, `ip-address` 10.7.1 → 10.7.7, `fast-uri` 3.1.8 → 3.1.9, [cross-spawn](https://github.com/advisories/GHSA-ghv9-86vm-4v8m) 7.0.6 → 7.1.2 |
| 웹 | `dompurify` 3.4.17 → 3.5.1, `vite` 8.3.0 → 8.4.2 |
| 개발·테스트 | `@vitest/mocker` 5.0.0 → 5.1.2, `undici` 8.11.2 → 8.14.1, `source-map-js` 1.2.1 → 1.3.0, [shell-quote](https://github.com/advisories/GHSA-pqg4-j6r4-53mv) 1.9.0 → 1.12.0 |
| DB 도구 | [esbuild](https://github.com/advisories/GHSA-67mh-4wv8-2f99) 0.18.20 → 0.25.12 |

하위 패키지를 고정하는 상위 의존성도 함께 올렸다. NestJS 세 패키지는 12.6.3, concurrently는 10.1.0, Vitest는 5.1.2로 맞췄다. `pnpm-workspace.yaml`에서 이전 Zod 릴리스 대기 예외를 제거했다. Vite는 예외 없이 웹과 테스트에 같은 버전을 설치했다.

Drizzle Kit가 사용하는 `@esbuild-kit/core-utils@3.3.2` 경로에만 기존 Drizzle Kit의 esbuild 0.25.12를 지정했다. 다른 경로의 0.28.2는 유지했다. 구형 어댑터 두 개의 지원 종료 경고는 남아 있다. 상위 DB 도구가 해당 어댑터를 제거하면 이 버전 지정도 정리한다.

## 확인 방법

Node 24.18.1, pnpm 11.24.0에서 `pnpm install --frozen-lockfile`로 설치하고 전체·운영 감사를 다시 실행했다. `pnpm docs:versions`와 `pnpm docs:ui-licenses`로 버전 목록과 웹 라이선스 고지를 갱신했다. `pnpm format`과 `pnpm check`가 통과했다. 기본 테스트 3,199개 통과, 500개 건너뜀이다. 웹 빌드의 기존 청크 크기 경고는 남았다.

## PostgreSQL 통합 검사

빌드 후 [격리 실행기](../../apps/server/scripts/test-regression.mjs)로 임시 DB를 생성해 Drizzle 설정, 마이그레이션 및 API·MCP·WebSocket을 검사했다. 비교를 위해 `9bc2bd2`의 소스와 기존 잠금 파일을 별도 디렉터리에서 설치·빌드해 같은 실행기를 사용했다. 두 실행 모두 마이그레이션에 성공했고 테스트 전용 DB를 정리했다.

| 실행 범위 | 통과 | 실패 | 건너뜀 |
| --- | ---: | ---: | ---: |
| 변경 전 Native·API 27개 파일 | 374 | 108 | 3 |
| 변경 후 Native·API 27개 파일 | 375 | 107 | 3 |
| 변경 후 워크스페이스 3개 파일 별도 실행 | 16 | 0 | 0 |

회귀 검사 전체는 실패 상태다. 변경 후 실패한 107개 테스트의 파일·테스트 이름이 모두 변경 전 실패 목록에 포함된다. 예를 들어 [MCP 통합 검사](../../apps/server/test/mcp.integration.test.ts#L458)는 도구 50개를 기대하지만 [현재 단위 검사](../../apps/server/test/mcp-server.test.ts#L105)는 51개를 검증한다. [저장 문서 비교](../../apps/server/test/native-postgres-bounded-literal.integration.test.ts#L227)는 [빈 속성을 생략하는 저장 형식](2026-10-26-Document-CompactCustomProperties.md)과 읽기 시 복원된 값을 직접 비교한다. 이번 작업에서 관련 테스트 기대값이나 제품 동작은 변경하지 않았다. 첫 그룹 실패로 실행기가 중단되어 나머지 세 파일은 동일한 `test-workspaces.mjs`로 따로 실행했다.
