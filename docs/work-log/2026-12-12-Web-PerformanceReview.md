# 프론트엔드 성능 검토

[검토 계획](../planning/2026-12-12-Editor-UsabilityPerformancePlan.md) · 기준 커밋 `809c782` · Windows, Node 24.18.1, Vite 8.3.0, React 19.3.0

**먼저 편집 가능한 대형 ERD에서 셀을 그릴 때 반복하는 배열 검색을 줄인다.** 다음으로 갤러리 진입 시 편집기 코드를 분리한다. 복구 패널은 저장된 원문을 그대로 유지하면서 읽기와 화면 표시부터 개선한다. 모두 검토용 실험이며 제품 코드, 실제 프로젝트, 저장소 데이터는 변경하지 않았다.

| 순서 | 사용자에게 영향을 줄 수 있는 상황 | 확인한 근거 | 다음 확인 기준 |
| --- | --- | --- | --- |
| 1 | 수백 개 테이블이 있는 전체 ERD를 처음 열거나 문서 변경으로 모든 행을 다시 그릴 때 | 200개 테이블의 행 HTML 생성 중앙값이 임시 색인 적용 시 236.56 → 164.24ms | 실제 브라우저의 문서 수신 후 첫 조작 가능 시점과 이름 입력 후 다음 화면 표시까지의 시간 |
| 2 | 처음 입장하거나 갤러리만 이용할 때 | 편집기 지연 로딩 실험에서 초기 JS gzip 합계 33.8% 감소 | 캐시가 비어 있을 때 갤러리 진입과 첫 프로젝트 열기 모두 측정 |
| 3 | 여러 차례 수정한 뒤 보관된 입력을 찾아볼 때 | 한 필드의 변경 500회가 저장 확인 전 원문 500개를 만듦. 패널은 전체 목록을 두 차례 읽고 모든 카드를 생성 | 원문 500개에서 최초 표시 카드 수, 전체 읽기 횟수, 특정 원문 복구 정확성 |

아래 시간은 합성 데이터와 로컬 프로세스에서 얻은 값이다. 실제 브라우저의 프레임, 통신, 디스크 저장 시간 및 사용자 체감 개선율은 측정하지 않았다.

## 1. 편집 셀마다 반복하는 문서 검색

[NativeCanvasTableRows.tsx 141·191·263행](../../apps/web/src/features/projects/NativeCanvasTableRows.tsx)은 편집 가능하고 설명이 보이는 물리 모델에서 한 컬럼에 이름·타입·설명 셀을 만든다. [NativeCanvasInlineCell.tsx 58행](../../apps/web/src/features/projects/NativeCanvasInlineCell.tsx)에서 각각 [findNativeInlineInput](../../apps/web/src/features/projects/native-inline-edit.ts)을 호출한다. 이 함수는 테이블과 컬럼을 문서 배열의 처음부터 찾는다. 2,000개 컬럼의 세 셀을 모두 표시하면 컬럼 ID만 6,003,000번 비교한다. 3 × 2,000 × 2,001 ÷ 2로 계산했다.

이미 [카드 측정 함수](../../packages/model/src/native-table-canvas.ts)가 테이블별 컬럼을 묶고 [장면](../../apps/web/src/features/projects/NativeCanvasScene.tsx)은 해당 행에 측정 결과를 전달한다. 셀 표시도 그 결과의 `table`과 `row.column`을 재사용하거나 문서의 `tables`, `columns` 배열이 바뀔 때만 ID 색인을 만들 수 있다. 실험은 두 번째 방식을 검토했다. 읽기 전용 행과 React가 재사용한 행에서는 이 비용이 발생하지 않는다. 팬이나 모든 키 입력마다 전체 행이 다시 그려진다고 가정하지 않았다.

| 테이블 × 컬럼 수 | 편집 셀 수 | 조회만, 현행 → 색인 (ms) | 실제 행 HTML 생성, 현행 → 색인 (ms) |
| --- | ---: | ---: | ---: |
| 25 × 10 | 750 | 1.03 → 0.08 | 미측정 |
| 100 × 10 | 3,000 | 7.37 → 0.31 | 88.29 → 85.51 |
| 200 × 10 | 6,000 | 27.79 → 0.51 | 236.56 → 164.24 |
| 400 × 10 | 12,000 | 153.94 → 1.57 | 620.49 → 369.31 |

**재현 방법**

1. `@ezerd/model`의 `defaultDatabaseContext('postgresql')`, `createEmptyNativeDocument`, `createNativeTable`, `createNativeColumn`으로 관계 없는 문서를 만든다. 테이블 ID는 `t0000`부터, 컬럼 ID는 `c00000`부터 순차 증가시킨다. 물리명은 ID와 같고 설명은 `desc`다.
2. 각 컬럼에 `mode='physical'`과 `field='name'`, `'format'`, `'comment'`를 차례로 적용해 `findNativeInlineInput`의 결과를 수집한다. 비교군은 매 실행에서 테이블과 컬럼을 ID별 `Map`으로 생성한 뒤 `get`으로 찾고 소유 테이블을 대조한다. 양쪽의 반환값 일치를 확인했다. 4회 예열 후 실행 순서를 번갈아 11회 측정한 중앙값이다.
3. 두 번째 실험은 프로덕션 React의 `renderToStaticMarkup`에 실제 `NativeCanvasTableRows`를 테이블 수만큼 전달한다. `createNativeTableCanvasMetrics` 결과와 [테스트용 편집 문맥](../../apps/web/src/features/projects/native-canvas-decoration-test-fixtures.ts)을 준비한 뒤, 조회 함수의 두 배열 탐색만 메모리에서 전환했다. 색인 생성 시간은 포함했다. 3회 예열 후 9회 교차 측정한 중앙값이며 호출 횟수와 생성된 HTML의 완전 일치를 검사했다. 이는 행 렌더링 비교용이고 앱의 실제 구동 방식은 클라이언트 렌더링이다.

**회귀 확인** 화면 표시용 색인을 저장 검증에 그대로 쓰지 않는다. 포커스 진입과 저장 시에는 최신 문서에서 삭제·소속 변경·권한·저장 기준을 다시 확인한다. 물리·논리 전환, 설명 숨김, 같은 이름의 다른 컬럼, 한글 조합 중 원격 변경, 선택하지 않은 행의 재렌더 횟수를 검사한다. 100개 테이블에서는 행 렌더링 차이가 작아 실제 사용 규모별 검증이 필요하다.

## 2. 갤러리에서 편집기 로딩 미루기

[App.tsx 52·1081행](../../apps/web/src/app/App.tsx)에서 `NativeProjectView`를 정적으로 불러오며, 실제 표시는 프로젝트가 열린 뒤에 시작한다. Vite 빌드에서 이 한 곳만 `React.lazy`와 `Suspense`로 분리했다. 최초 진입에 필요한 정적 의존 파일까지 합계에 포함했다.

| JS 범위 | 원본 크기 (바이트) | 파일별 gzip 합계 (바이트) |
| --- | ---: | ---: |
| 현행 진입 파일 | 1,538,323 | 449,616 |
| 실험 진입 파일과 런타임 | 1,004,966 | 297,827 |
| 프로젝트를 열 때 추가되는 편집기 | 537,537 | 154,721 |
| 실험에서 첫 편집기까지 누적 | 1,542,503 | 452,548 |

초기 진입의 gzip 환산량은 151,789바이트 줄지만 편집기까지 누적하면 현행보다 2,932바이트 늘어난다. 따라서 사용자가 프로젝트를 열 때 문서 요청과 모듈 다운로드를 함께 시작해야 한다. 초기 화면 번역, 편집기 CSS 적용, 로딩 중 프로젝트 전환, 로딩 실패 시 재시도나 갤러리 복귀도 확인한다.

**재현 방법** `apps/web`를 루트로 [기존 Vite 설정](../../apps/web/vite.config.ts)을 사용해 `build({ build: { write: false } })`를 실행한다. 두 번째 빌드는 `enforce: 'pre'` 변환에서 위 정적 import를 `lazy(() => import('../features/projects/NativeProjectView.js').then(m => ({ default: m.NativeProjectView })))`로 바꾸고 해당 JSX만 `Suspense`로 감싼다. 두 결과의 `isEntry`와 `imports`를 재귀 추적하고 중복을 제외해 `Buffer.byteLength(code)`와 `gzipSync(code).length`를 합산한다. CSS·폰트·별도 내보내기 모듈은 제외했다. gzip은 비교용이며 실제 서버 압축 여부와 다운로드 시간은 검증하지 않았다.

## 3. 초안 복구 목록의 중복 읽기와 전체 렌더링

[셀의 change와 persist](../../apps/web/src/features/projects/NativeCanvasInlineCell.tsx)는 변경마다 [storeNativeEditorDraft](../../apps/web/src/features/projects/native-editor-draft.ts)를 호출한다. [자동 저장 대기 시간](../../apps/web/src/features/projects/use-native-autosave.ts)과 별개로 [로컬 보관소](../../apps/web/src/features/projects/native-draft-archive.ts)는 원문과 최신 원문을 가리키는 키를 동기적으로 쓴다. [복구 패널](../../apps/web/src/features/projects/NativeDraftRecoveryPanel.tsx)은 처음 열릴 때 `useState(read)`와 효과의 `refresh()`에서 목록을 각각 읽고, 모든 원문을 카드로 만든다. [부모 컴포넌트](../../apps/web/src/features/projects/NativeProjectView.tsx)의 `recoveryActorCurrent`도 매 렌더마다 새 함수가 되어 패널이 열려 있는 동안 구독 재등록과 재조회가 발생할 수 있다.

| 한 필드 변경 횟수 | 저장 키 수 | setItem 호출 수 | 키와 값의 문자열 길이 합계 |
| ---: | ---: | ---: | ---: |
| 100 | 101 | 200 | 94,836 |
| 500 | 501 | 1,000 | 572,636 |
| 1,000 | 1,001 | 2,000 | 1,394,886 |

**재현 방법** 각 행마다 새 `Map`을 감싼 `getItem`, `setItem`, `removeItem`을 전달한다. [테스트 사용자와 프로젝트 ID](../../apps/web/src/features/projects/native-canvas-decoration-test-fixtures.ts), 키 `canvas:inline:["t","c","physical","comment"]`, `expected`의 버전 7·순서 10·DB 리비전 3, 빈 `before.value`를 고정한다. 매번 새 UUID 리비전과 `values.value = 'a'.repeat(i)`로 `i=1`부터 순서대로 `storeNativeEditorDraft`를 호출한다. 마지막에 `records`의 원문 수를 확인했다. 서버 응답·삭제 없이 변경을 누적한 실험이며 문자열 길이는 브라우저의 실제 점유 바이트가 아니다.

**권장 변경** 먼저 사용자·프로젝트·편집 세대가 같을 때 권한 확인 콜백의 참조를 유지하고, 구독 전후 변경을 놓치지 않도록 변경 버전을 비교해 중복 조회를 줄인다. 최초 목록에는 편집 대상별 최신 항목을 보여 주고 이전 원문은 펼쳐서 확인하게 한다. 카드 일부만 표시해도 `records()`가 모든 원문을 해석하므로 읽기 횟수와 렌더링 비용을 따로 측정한다. 다른 탭의 원문, 오프라인 입력, 저장 응답 대기 중인 리비전은 유지한다. 계정 변경, 저장 공간 부족, 원문 다운로드·복구·명시적 폐기를 회귀 검사한다.

## 확인한 테스트

기준 코드에서 `pnpm exec vitest run --no-cache`로 `apps/web/src/features/projects/`의 `NativeCanvasInlineCell`, `NativeCanvasTableRows`, `NativeCanvasScene`, `NativeDraftRecoveryPanel`, `NativeProjectDraftRecovery`, `native-draft-archive` 테스트 파일 6개를 실행해 129개가 통과했다. 임시 실험은 별도 프로세스 메모리에서 수행했다. 제품 반영 후에는 실제 브라우저에서 같은 문서로 각 시나리오를 반복하고 중앙값과 상위 95백분위 지연을 비교한다.
