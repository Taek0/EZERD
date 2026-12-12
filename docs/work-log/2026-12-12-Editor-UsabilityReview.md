# EZERD 편집기 사용성 검토

[브라우저용 비교 목업](../../artifacts/ux-review-2026-12-12/EZERD.html) · [검토 계획](../planning/2026-12-12-Editor-UsabilityPerformancePlan.md) · [프론트엔드 성능](2026-12-12-Web-PerformanceReview.md) · [백엔드 성능](2026-12-12-Server-PerformanceReview.md)

**검색 결과를 바로 보여 주고, 선택한 항목과 전체 설계 사이를 쉽게 오갈 수 있게 하는 두 가지 개선을 먼저 권한다.** 기존 패널 구조를 유지한 채 검색할 때만 결과를 펼치고, 확대율 옆에 화면 맞춤을 추가하는 방식으로 각각 배포할 수 있다.

## 1분 비교

저장소의 `artifacts/ux-review-2026-12-12/EZERD.html`을 Chrome에서 바로 연다. 상단의 **현재 UI**와 **개선안**을 번갈아 선택한다. 전환하면 편집기의 검색어와 카메라가 초기화된다.

1. 1280×720에서 양쪽 모두 `customer_id`를 입력한다. 현재 UI는 ‘데이터 모델’을 펼치고 컬럼을 선택한다. 개선안에서는 컬럼과 관계가 구분되어 나타난다. Enter로 컬럼을 선택하면 행을 강조하고 속성을 연다.
2. 개선안에서 검색어를 지우고 ‘도메인 바로가기’의 주문을 누른다. `email`을 찾은 뒤 ‘전체에서 찾기’를 누른다. 검색어를 유지한 채 회원 도메인의 고객 테이블로 이동할 수 있다.
3. 현재 UI의 ‘중앙으로’와 개선안의 ‘화면 맞춤’을 비교한다. 작은 화면에서는 왼쪽 탐색 버튼으로 검색하고 결과를 선택한다. [390×844 화면](../../artifacts/ux-review-2026-12-12/mobile.png)에서 테이블과 하단 속성을 함께 볼 수 있다.
4. 개선안에서 컬럼 이름을 더블클릭하거나 속성의 연필을 누른다. 이름을 변경한 뒤 ‘실행 취소’로 복원한다. 왼쪽 위 화살표로 갤러리에 돌아가 검색 결과가 없을 때의 복귀 동작도 확인할 수 있다.

### 현재 UI에서 검색한 직후

![접힌 데이터 모델과 잘린 테이블](../../artifacts/ux-review-2026-12-12/current.png)

### 같은 창에서 개선안으로 검색한 직후

![컬럼과 외래 키 검색 결과, 전체 화면 맞춤](../../artifacts/ux-review-2026-12-12/proposed.png)

## 불편한 지점과 적용 순서

| 순서 | 관찰한 동작과 근거 | 제안과 제품 반영 시 확인할 점 |
| --- | --- | --- |
| 1 | [데이터 모델](../../apps/web/src/features/projects/NativeProjectView.tsx#L1608)과 [관계](../../apps/web/src/features/projects/NativeProjectView.tsx#L1689)는 기본으로 접혀 있다. [컬럼이 자동으로 펼쳐져도](../../apps/web/src/features/projects/NativeNavigatorTable.tsx#L59) 상위 섹션에 가린다. 초기 상태에서 검색 후 컬럼을 고르기까지 펼치기와 선택 두 번이 필요했다. | 검색 중에는 결과와 소속을 노출하고 Enter 또는 한 번의 클릭으로 이동한다. 검색을 지우면 사용자가 펼쳐 둔 트리를 복원한다. 한글 조합 중 Enter가 이동을 일으키지 않도록 한다. |
| 1 | [카메라 초기화](../../apps/web/src/features/projects/NativeERDCanvas.tsx#L703)와 [중앙으로](../../apps/web/src/features/projects/NativeERDCanvas.tsx#L2725)는 배율을 100%로 둔다. 1280×720에서 현재 UI의 캔버스는 약 714×536이었다. ‘중앙으로’ 직후 네 테이블 중 하나만 온전히 들어왔다. | ‘100%’와 ‘화면 맞춤’을 분리한다. 표시 중인 테이블, 관계 경로와 라벨의 경계, 하단 버튼 공간을 반영한다. 같은 창에서 개선안은 약 64%로 네 테이블과 세 관계를 모두 표시했다. 축소된 글자를 읽을 때는 검색으로 선택한 테이블을 확대한다. |
| 2 | [탐색 필터](../../apps/web/src/features/projects/NativeProjectView.tsx#L1586)와 [캔버스 필터](../../apps/web/src/features/projects/NativeDomainFilter.tsx)는 별도다. 도메인 맵에서 `email` 입력 시 [검색 로직](../../apps/web/src/features/projects/use-native-panel-derived.ts#L119)은 테이블과 컬럼도 찾지만 안내는 도메인·관계이고, 데이터 모델 숫자는 전체 도메인 수인 3이다. | 실제 검색 대상을 안내하고 일치 항목을 센다. 목업의 단일 도메인 선택은 목록과 캔버스에 같이 적용된다. 제품의 다중 도메인 선택과 미소속 표시를 유지하고, 목록만 좁히는 기능은 범위를 명시한다. 기존 필터 밖으로 이동할 때는 검색어를 보존하고 이전 범위 복귀를 제공한다. |
| 2 | 390×844에서 [기본으로 열린 탐색 패널](../../apps/web/src/features/projects/NativeProjectView.tsx#L436)이 240px를 차지해 캔버스 폭이 150px 남았다. 현재 UI의 배율 버튼도 일부 가렸다. | 좁은 화면은 캔버스를 우선하고 탐색은 필요할 때 연다. 목업은 980px 이하에서 패널을 접고 610px 이하에서는 선택 속성을 아래로 보낸다. 전체 보기와 한 테이블 읽기를 분리한다. 실제 기기의 가상 키보드, 가로 모드 및 터치 영역은 추가 검증한다. |
| 3 | [테이블 이름 클릭](../../apps/web/src/features/projects/NativeNavigatorTable.tsx#L94)은 선택과 펼침을 함께 바꾸고 [도메인 이름 클릭](../../apps/web/src/features/projects/NativeNavigatorDomain.tsx#L59)은 펼침만 바꾼다. 같은 행의 ↗가 별도 이동을 맡는다. | 이름은 선택, 화살표는 펼침으로 통일하고 도메인 이동은 명시적인 바로가기로 분리한다. 속성에는 소속, 현재 컬럼, 연결된 테이블 이동을 가까이 둔다. 실제 편집기의 인라인 입력과 고급 제약 편집을 유지한다. |
| 3 | [갤러리](../../apps/web/src/features/projects/ProjectGallery.tsx#L551)의 미일치 안내에는 직접 복귀 동작이 없다. [정렬 기본값](../../apps/web/src/features/projects/ProjectGallery.tsx#L122)은 생성순이다. | 검색·보관함을 함께 초기화하는 동작을 안내 옆에 둔다. 최근 수정순 기본값은 재방문 사용자 과제로 검증한 뒤 결정한다. |

## 범위와 구현

기준은 `809c782`이다. 코드 검토와 Chrome에서의 조작 검증을 진행했다. 사용자 인터뷰나 운영 로그 분석은 수행하지 않았다. 우선순위는 재현한 조작 비용과 화면 가림을 기준으로 정했다.

- [비교 화면](../../apps/web/ux-review/review.jsx)은 실제 `ProjectGallery`, `NativeProjectView`, `NativeProjectActions`와 공통 스타일을 사용한다. 계정 헤더를 비교 막대로 대체했고 로그인, 사용자별 이력·댓글, 원격 저장과 내보내기는 제외했다. 현재 UI는 조회 전용이다.
- [예시 문서](../../apps/web/ux-review/sample.js)는 모델 생성 함수와 `projectEntry`를 거친 PostgreSQL 설계다. 도메인 3개, 테이블 4개, 컬럼 20개, 관계 3개다. [개선안](../../apps/web/ux-review/proposal.jsx)은 실제 `nativeCanvasScene`, `NativeCanvasScene`, `nativeInspectorMatches`를 사용하며 탐색·카메라·속성 조작은 목업용이다. 이름 변경은 메모리에만 남고 새로고침하면 사라진다. 제품의 모든 명명 규칙을 검사하지 않는다.
- 제품 적용 시 기존 편집 도구, 협업과 저장 상태를 유지한다. [저장 상태](../../apps/web/src/features/projects/NativeProjectView.tsx#L1355)의 ‘저장 기준 확인됨’은 로컬 입력과 서버 반영의 차이를 파악하기 어렵다. 서버 확인 시점, 전송 대기, 오프라인 보관, 조치가 필요한 입력을 구분하고 복구 가능한 경우 해당 상태에서 [보관된 입력 복구](../../apps/web/src/features/projects/NativeCanvasToolbar.tsx#L318)를 열도록 제안한다. 실제 동기화 검증이 필요한 별도 제안이다.
- [프론트엔드 성능 검토](2026-12-12-Web-PerformanceReview.md)의 행 데이터 재사용과 [서버 성능 검토](2026-12-12-Server-PerformanceReview.md)의 충돌 검사·구독자 조회 개선을 독립적으로 검증한다. 목업의 소규모 데이터와 SVG 경계 측정 방식을 대형 ERD 성능의 근거로 사용하지 않는다. 실제 편집기의 화면 맞춤에는 장면에 계산된 노드와 관계 좌표를 재사용하는 편이 좋다.

## 재현과 확인

단일 HTML에는 스크립트와 CSS가 포함되며 시스템 글꼴을 사용한다. 다시 생성할 때는 의존성이 설치된 저장소 루트에서 아래 명령을 실행한다. 제품의 기본 진입점과 빌드 설정은 그대로다.

```powershell
pnpm build:shared
node apps/web/ux-review/build.mjs
```

- Chrome에서 파일을 직접 열었다. 1440×900, 1280×720, 1024×768, 820×820, 390×844, 360×780에서 개선안의 전체 보기 노드 4개와 관계 3개의 경계가 모두 캔버스와 하단 조작 영역 사이에 들어왔다. 페이지의 가로 넘침은 없었다.
- 비교 전환, 가이드, 갤러리 검색·보관함 복귀, `/` 검색, 방향키와 Enter, 물리·논리 전환, 범위 확장, 관계 이동, 드래그 이동, 확대·맞춤, 중복 이름 거절, 변경·실행 취소를 확인했다. 해당 경로에서 페이지 예외와 외부 네트워크 요청은 없었다.
- `pnpm format`과 `pnpm format:check`를 실행했다. 제품 파일에는 변경이 없다. 성능 기준선 테스트의 범위와 실험 환경은 별도 보고서에 기록했다.
