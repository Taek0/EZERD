import { useRef, useState, useLayoutEffect } from 'react';
import { createRoot } from 'react-dom/client';
import { createPortal } from 'react-dom';
import { ConfirmProvider } from '../src/components/ui/ConfirmProvider';
import { NativeProjectView } from '../src/features/projects/NativeProjectView';
import { ProjectGallery } from '../src/features/projects/ProjectGallery';
import { NativeProjectActions } from '../src/features/projects/NativeProjectActions';
import '../src/shared/i18n/app-translations';
import '../src/components/ui/tailwind.css';
import '../src/styles/tokens.css';
import '../src/components/ui/ui.css';
import '../src/styles/styles.css';
import '../src/styles/inspector.css';
import '../src/styles/editor-feedback.css';
import '../src/styles/canvas-viewport.css';
import '../src/styles/editor-topbar.css';
import '../src/styles/navigation-controls.css';
import '../src/styles/responsive-shell.css';
import '../src/styles/product-design.css';
import { entry, project, sample } from './sample';
import { Proposal } from './proposal';
import './review.css';

function Gallery({ improved, open }) {
  const [status, setStatus] = useState('active');
  const [search, setSearch] = useState('');
  const found = status === 'active' && project.name.includes(search.trim());
  const [host, setHost] = useState(null);
  const root = useRef(null);
  useLayoutEffect(() => setHost(root.current.querySelector('.erd-empty')), [found, status, search]);
  return (
    <div ref={root} className="app-shell ux-gallery">
      <ProjectGallery
        workspaceId={project.workspaceId}
        projects={found ? [project] : []}
        status={status}
        search={search}
        onSearch={setSearch}
        onStatus={setStatus}
        canEdit={false}
        canDelete={false}
        busy={false}
        loading={false}
        onOpen={open}
      />
      {improved &&
        !found &&
        host &&
        createPortal(
          <button
            className="ux-btn ux-reset"
            onClick={() => {
              setSearch('');
              setStatus('active');
            }}
          >
            전체 프로젝트로 돌아가기
          </button>,
          host,
        )}
    </div>
  );
}

function Review() {
  const [improved, setImproved] = useState(true);
  const [gallery, setGallery] = useState(false);
  const guide = useRef(null);
  const exportInfo = useRef(null);
  const explainExport = async () => exportInfo.current.showModal();
  const [history, setHistory] = useState([sample]);
  const [revision, setRevision] = useState(0);
  return (
    <div className="ux-review">
      <div className="ux-bar">
        <b>
          EZERD<span>.</span>
        </b>
        <span className="ux-context">사용성 검토</span>
        <div className="ux-switch" role="group" aria-label="화면 비교">
          <button aria-pressed={!improved} onClick={() => setImproved(false)}>
            현재 UI
          </button>
          <button aria-pressed={improved} onClick={() => setImproved(true)}>
            개선안
          </button>
        </div>
        <span className="ux-spacer" />
        <span className="ux-context">
          {improved ? '예시 데이터 · 서버 저장 안 함' : '실제 컴포넌트 · 조회 전용'}
        </span>
        <button className="ux-guide" onClick={() => guide.current.showModal()}>
          비교 가이드
        </button>
      </div>
      {gallery ? (
        <Gallery improved={improved} open={() => setGallery(false)} />
      ) : improved ? (
        <Proposal history={history} setHistory={setHistory} leave={() => setGallery(true)} />
      ) : (
        <div className="app-shell editor-shell ux-current">
          <NativeProjectView
            key={revision}
            entry={entry}
            onLeave={() => setGallery(true)}
            onReload={() => setRevision(revision + 1)}
            projectActions={() => (
              <NativeProjectActions
                userId=""
                projectId={project.id}
                png={{
                  run: explainExport,
                  runPdf: explainExport,
                  runSvg: explainExport,
                  disabled: false,
                  busy: false,
                }}
                onExportProject={explainExport}
                onExportDDL={explainExport}
              />
            )}
          />
        </div>
      )}
      <dialog className="ux-dialog" ref={exportInfo} aria-label="내보내기 안내">
        <form method="dialog">
          <button className="ux-btn">닫기</button>
        </form>
        <p>
          이 목업은 탐색과 이름 편집을 비교하기 위한 예시입니다. 파일 내보내기는 지원하지 않습니다.
        </p>
      </dialog>
      <dialog className="ux-dialog" ref={guide} aria-labelledby="ux-guide-title">
        <form method="dialog">
          <button className="ux-btn" aria-label="닫기">
            ×
          </button>
        </form>
        <h2 id="ux-guide-title">두 화면에서 같은 작업을 해 보세요</h2>
        <p>
          상단에서 현재 UI와 개선안을 바꿀 수 있습니다. 전환하면 보기 위치와 검색어가 초기화됩니다.
        </p>
        <ol>
          <li>
            <b>컬럼 찾기</b>
            <p>
              설계 탐색에서 <code>customer_id</code>를 검색하세요. 결과를 보려면 몇 번 눌러야
              하나요? 개선안에서는 Enter로 바로 이동합니다.
            </p>
          </li>
          <li>
            <b>화면 범위 확인</b>
            <p>
              주문 도메인만 열고 <code>email</code>을 검색하세요. 개선안의 ‘전체에서 찾기’로 범위를
              넓힌 뒤 고객 테이블로 이동해 보세요.
            </p>
          </li>
          <li>
            <b>전체 구조 보기</b>
            <p>
              창 크기를 줄여 현재 UI의 ‘중앙으로’와 개선안의 ‘화면 맞춤’을 비교하세요. 개선안에서는
              빈 곳을 끌어 이동할 수 있습니다.
            </p>
          </li>
          <li>
            <b>이름 변경</b>
            <p>
              개선안에서 컬럼을 선택하고 속성에서 이름을 바꿔 보세요. 적용 후 ‘실행 취소’로 원래
              이름을 복원할 수 있습니다.
            </p>
          </li>
        </ol>
        <small>
          현재 UI는 조회 전용 예시입니다. 개선안은 탐색과 이름 편집에 한정한 목업입니다. 변경은
          개선안에만 남고 새로고침하면 사라집니다.
        </small>
      </dialog>
    </div>
  );
}
createRoot(document.getElementById('root')).render(
  <ConfirmProvider>
    <Review />
  </ConfirmProvider>,
);
