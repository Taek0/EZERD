import './generic-translations.js';
import { nativeSaveErrorMessage, nativeSaveRejectionMessage } from './native-save-error.js';
import { useNativePanelDerived } from './use-native-panel-derived.js';
import { shareNativeJson } from './native-ack-entry.js';
import {
  projectNativeLocalDraftNames,
  type NativeLocalDraftName,
} from './native-local-draft-names.js';
import { useNativeLocalEntries } from './use-native-local-entries.js';
import { projectNativeLocalColumns, type NativeLocalEntry } from './native-local-projection.js';
import { useInspectorResize } from './use-inspector-resize.js';
import { NativeNavigatorDomain } from './NativeNavigatorDomain.js';
import { useNavigatorResize } from './use-navigator-resize.js';
import {
  toolShortcutInputSelector,
  toolShortcutOverlaySelector,
} from '../canvas/canvas-tool-shortcuts.js';
import { NativeNavigatorTable } from './NativeNavigatorTable.js';
import './native-project-navigator.css';
import { NativeDesignDetails } from './NativeDesignDetails.js';
import {
  nativeTableCreationPreview,
  nativeTableCreationReflected,
  withNativeTableCreationPreviews,
  type NativeTableCreationPreview,
} from './native-table-creation-preview.js';
import { NativeLogicalModeProvider } from './NativeLogicalMode.js';
import './native-main-integration.css';
import { Dialog, Modal, ModalOverlay } from 'react-aria-components';
import { NativeDomainRelationEditor } from './NativeDomainRelationEditor.js';
import { NativeHistoryControls } from './NativeHistoryControls.js';
import { CommentPins, CommentsPanel, type CommentContext } from '../comments/CommentsPanel.js';
import { PinPanelResizer } from '../comments/PinPanelResizer.js';
import type { CSSProperties } from 'react';
import type { NativeDesignDocument } from '@ezerd/model';
import { Fragment, useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import type { ProjectEntry } from './project-entry.js';
import type { Thread, NativeSyncOperationResult, NativeEditorCommand } from '@ezerd/contracts';
import {
  getDatabaseProfile,
  nativeDefaultDisplay,
  nativeGenerationDisplay,
  moveNativeTableDomain,
  planNativeDeletion,
} from '@ezerd/model';
import { Button, IconButton, Input, Select, Textarea } from '../../components/ui/index.js';
import { registerTranslations, useI18n } from '../../shared/i18n/index.js';
import './native-project-view.css';
import { PanelSection, PanelList, PanelRow, PanelListDetail } from '../../shared/editor/panel.js';
import { NativePropertyEditor } from './NativePropertyEditor.js';
import { NativeStructureEditor } from './native-editor-structure.js';
import { NativeERDCanvas } from './NativeERDCanvas.js';
import { NativeDomainEditor } from './NativeDomainEditor.js';
import { useNativeDurableState, useNativeExportBlocked } from './native-export-state.js';
import type { NativeEditorDraftRef } from './native-editor-draft.js';
import {
  loadNativePending,
  recoverNativePending,
  cancelNativePending,
  type NativePendingSave,
  type NativeWebCommand,
  type NativeSaveExpected,
} from './native-save.js';
import { apiDiagnostic, message, request } from '../../shared/api/client.js';
import {
  enqueueNativeSave,
  flushNativeSaveIntent,
  nativeRejectedSaveIntents,
  nativeSaveIntents,
  lookupNativeSaveIntentResult,
} from './native-save-intents.js';
import { currentTransferUserId } from './project-transfer.js';
import { NativeDraftRecoveryPanel } from './NativeDraftRecoveryPanel.js';
import type { NativeDraftArchiveEntry } from './native-draft-archive.js';
import { nativeDraftRecoveryTarget } from './native-draft-recovery-target.js';
import { NativeAdvancedEditor } from './NativeAdvancedEditor.js';
import { nativeEditorPolicy } from './native-editor-policy.js';
import {
  clampInspectorWidth,
  inspectorBounds,
  inspectorLayoutWidth,
  readInspectorWidth,
  shouldStackInspector,
} from '../canvas/inspector-state.js';
import {
  nativeInspectorLocation,
  nativeInspectorSaveStatus,
  type NativeCanvasScope,
} from './native-inspector-state.js';
import { NativeTableRelationInspector } from './NativeTableRelationInspector.js';
import { NativeEnumDialog } from './NativeEnumDialog.js';

registerTranslations({
  '연결된 제약 또는 표현식을 확인한 뒤 컬럼을 삭제해 주세요.':
    'Review dependent constraints or expressions before deleting this column.',
  '적용되지 않은 저장 요청을 보관했습니다.': 'Unapplied save requests have been preserved.',
  '보관된 저장 요청': 'Preserved save request',
  '보관된 편집 {count}개': '{count} preserved edits',
  '원본 보기': 'View original data',
  '보관 요청 삭제': 'Remove preserved request',
  '◌ 저장 확인 중…': '◌ Confirming save…',
  '○ 오프라인': '○ Offline',
  '! 확인 필요': '! Action needed',
  '○ 미저장 입력': '○ Unsaved input',
  '✓ 서버 저장본 확인': '✓ Server snapshot confirmed',
  '입력 복구': 'Recover input',
  '복구 닫기': 'Close recovery',
  '○ 로컬 반영됨 · 자동저장 대기': '○ Applied locally · Waiting to autosave',
  '○ 로컬 반영됨 · 오프라인': '○ Applied locally · Offline',
  '◌ 로컬 반영됨 · 동기화 중…': '◌ Applied locally · Syncing…',
  '설계 조회': 'Design overview',
  '설계 탐색': 'Design explorer',
  '탐색 패널 숨기기': 'Hide explorer',
  '탐색 패널 열기': 'Show explorer',
  '컬럼 접기': 'Collapse columns',
  '컬럼 펼치기': 'Expand columns',
  '{name} 테이블로 이동': 'Go to table {name}',
  'NULL 허용': 'Allow NULL',
  '테이블·컬럼·관계 검색': 'Search tables, columns and relations',
  '도메인·테이블·컬럼·관계 검색': 'Search domains, tables, columns and relations',
  '전체에서 찾기': 'Search all domains',
  '검색 결과가 없습니다': 'No results found',
  속성: 'Properties',
  도메인: 'Domains',
  '소속 도메인': 'Domain membership',
  '프로젝트 정보': 'Project information',
  '속성 패널': 'Inspector',
  '속성 패널 너비': 'Inspector width',
  '조회 전용': 'Read only',
  '전체 도메인': 'All domains',
  '이름 없는 테이블': 'Untitled table',
  '테이블 검색': 'Search tables',
  '선택한 범위에 테이블이 없습니다.': 'There are no tables in this scope.',
  'DB 설정과 저장된 설계의 종류가 다릅니다.':
    'The project database and the saved design do not match.',
  '설계의 구조 또는 크기를 확인해 주세요.': 'Check the design structure or size.',
  '기존 타입 또는 기본값을 확인해 주세요.': 'Review the original type or default value.',
  '설정이나 연결 대상을 확인해 주세요.': 'Review the settings or referenced objects.',
  '물리 설계를 완성해 주세요.': 'Complete the physical design.',
  '지원하지 않는 설정입니다.': 'This setting is not supported.',
  '설계 확인 항목': 'Design issues',
  '확인이 필요한 설계 항목이 없습니다.': 'No design issues to review.',
  '다시 불러오기': 'Reload',
  물리: 'Physical',
  논리: 'Logical',
  타입: 'Type',
  기본값: 'Default',
  생성: 'Generation',
  키: 'Keys',
  '외래 키': 'Foreign keys',
  인덱스: 'Indexes',
  컬럼: 'Columns',
  테이블: 'Tables',
  설명: 'Description',
  이름: 'Name',
  'DB 옵션': 'Database options',
  미소속: 'Unassigned',
  '← 갤러리': '← Gallery',
  필수: 'Required',
  '의미 타입': 'Semantic type',
  '타입 없음': 'Untyped',
  '추가 속성': 'Custom properties',
  공통: 'Common',
  리뷰: 'Review',
  '목표 DB 버전': 'Target DB version',
  '편집 가능': 'Editable',
  '저장 확인 중…': 'Confirming save…',
  '미확인 또는 미적용 저장 요청이 있습니다.': 'A save request is unconfirmed or unapplied.',
  '저장 결과 확인': 'Check save result',
  '요청 초기화': 'Reset request',
  수정: 'Edit',
  '저장이 거부되었습니다. 입력을 보관한 뒤 최신 설계를 확인해 주세요.':
    'Save was rejected. Keep your input and check the latest design.',
});

/** Keep the acknowledged domain visible until the parent receives the saved document. */
export function NativeTableDomainSelect({
  document,
  tableId,
  editable,
  onSave,
}: {
  document: NativeDesignDocument;
  tableId: string;
  editable: boolean;
  onSave: (commands: NativeWebCommand[]) => Promise<boolean>;
}) {
  const { t } = useI18n();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const inFlight = useRef(false);
  const table = document.tables?.find((item) => item.id === tableId);
  async function change(value: string) {
    const targetDomainId = value || null;
    if (!editable || !table || inFlight.current || table.domainId === targetDomainId) return;
    inFlight.current = true;
    setSaving(true);
    setError('');
    try {
      moveNativeTableDomain(document, tableId, targetDomainId);
      await onSave([{ type: 'move_table_domain', tableId, targetDomainId }]);
    } catch (error) {
      setError(message(error));
    } finally {
      inFlight.current = false;
      setSaving(false);
    }
  }
  return (
    <div className="native-property-editor inspector-fields">
      <label>
        {t('소속 도메인')}
        <Select
          aria-label={t('소속 도메인')}
          value={table?.domainId ?? ''}
          disabled={!editable || !table || saving}
          onValueChange={change}
          renderOptionLeading={(id) => (
            <span
              className="native-domain-option-dot"
              aria-hidden="true"
              style={{
                backgroundColor:
                  document.domains.find((domain) => domain.id === id)?.color ?? '#8993a3',
              }}
            />
          )}
        >
          <option value="">{t('미소속')}</option>
          {document.domains.map((domain) => (
            <option key={domain.id} value={domain.id}>
              {domain.name || domain.id}
            </option>
          ))}
        </Select>
      </label>
      {error && <p role="alert">{error}</p>}
    </div>
  );
}

/** Native data and commands stay outside the v1 editor/runtime. */
const emptyTablePreviews: NativeTableCreationPreview[] = [];

export function NativeProjectView({
  entry,
  onLeave,
  onReload,
  onAcknowledged,
  busy = false,
  focusedReview,
  userId,
  canEdit = false,
  canComment = canEdit,
  projectActions,
  workspaceStatus,
  workspaceRole,
}: {
  entry: Extract<ProjectEntry, { kind: 'native' }>;
  onLeave: () => void;
  onReload: () => void;
  onAcknowledged?: (result: NativeSyncOperationResult) => boolean;
  busy?: boolean;
  focusedReview?: Thread;
  userId?: string;
  canEdit?: boolean;
  canComment?: boolean;
  projectActions?: (
    focus: (id: string) => void,
    png?: {
      run: () => Promise<void>;
      runPdf?: () => Promise<void>;
      runSvg?: () => Promise<void>;
      disabled: boolean;
      busy: boolean;
    },
  ) => ReactNode;
  workspaceStatus?: 'active' | 'archived';
  workspaceRole?: 'owner' | 'admin' | 'editor' | 'reviewer' | 'viewer';
}) {
  const { t } = useI18n();
  const { snapshot, document: acknowledgedDocument } = entry;
  const localEntries = useNativeLocalEntries(
    userId ?? '',
    snapshot.project.id,
    snapshot.sequence,
    snapshot.project.databaseRevision,
  );
  const previewIdentity = JSON.stringify([
    userId,
    snapshot.project.id,
    snapshot.project.databaseRevision,
  ]);
  const [tablePreviews, setTablePreviews] = useState<{
    identity: string;
    entries: NativeTableCreationPreview[];
  }>({ identity: previewIdentity, entries: [] });
  const previews =
    tablePreviews.identity === previewIdentity ? tablePreviews.entries : emptyTablePreviews;
  // Preserve document identity across unrelated renders while an ACK is delayed.
  const previewCache = useRef<{
    source: typeof acknowledgedDocument;
    raw: typeof snapshot.sourceDocument;
    previews: NativeTableCreationPreview[];
    localEntries: NativeLocalEntry[];
    localDraftNames: NativeLocalDraftName[];
    localDrafts: number;
    sequence: number;
    localPending: number;
    localBlocked: number;
    document: NativeDesignDocument | null;
    shared: NativeDesignDocument | null;
  } | null>(null);
  if (
    !previewCache.current ||
    previewCache.current.source !== acknowledgedDocument ||
    previewCache.current.raw !== snapshot.sourceDocument ||
    previewCache.current.previews !== previews ||
    previewCache.current.localEntries !== localEntries.entries ||
    previewCache.current.localDraftNames !== localEntries.drafts ||
    previewCache.current.sequence !== snapshot.sequence
  ) {
    const local = acknowledgedDocument
      ? projectNativeLocalColumns(
          withNativeTableCreationPreviews(acknowledgedDocument, previews),
          localEntries.entries,
          snapshot.sequence,
          snapshot.project.databaseRevision,
        )
      : null;
    const localDraft = local
      ? projectNativeLocalDraftNames(
          local.document,
          localEntries.drafts,
          snapshot.project.databaseRevision,
        )
      : null;
    previewCache.current = {
      source: acknowledgedDocument,
      raw: snapshot.sourceDocument,
      previews,
      localEntries: localEntries.entries,
      localDraftNames: localEntries.drafts,
      localDrafts: localDraft?.count ?? 0,
      sequence: snapshot.sequence,
      localPending: local?.pending ?? 0,
      localBlocked: local?.blocked ?? 0,
      // Pending -> accepted bridge -> canonical ACK can describe exactly the same
      // visible scene. Preserve it while still advancing the authoritative snapshot.
      document: shareNativeJson(
        previewCache.current?.document ?? null,
        localDraft?.document ?? null,
      ),
      shared: shareNativeJson(
        previewCache.current?.shared ?? null,
        snapshot.sourceDocument.schemaVersion === 2
          ? projectNativeLocalDraftNames(
              projectNativeLocalColumns(
                withNativeTableCreationPreviews(snapshot.sourceDocument, previews),
                localEntries.entries,
                snapshot.sequence,
                snapshot.project.databaseRevision,
              ).document,
              localEntries.drafts,
              snapshot.project.databaseRevision,
            ).document
          : null,
      ),
    };
  }
  const doc = previewCache.current.document;
  useEffect(() => {
    setTablePreviews((current) => {
      if (current.identity !== previewIdentity) return { identity: previewIdentity, entries: [] };
      const entries = current.entries.filter(
        (preview) =>
          !acknowledgedDocument || !nativeTableCreationReflected(acknowledgedDocument, preview),
      );
      return entries.length === current.entries.length ? current : { ...current, entries };
    });
  }, [previewIdentity, acknowledgedDocument]);
  const profile = getDatabaseProfile({
    kind: snapshot.project.databaseKind,
    profileId: snapshot.project.databaseProfileId,
  });
  const [domain, setDomain] = useState('*');
  // A database conversion is a new design context; ACKs and refreshes are not.
  const modeIdentity = JSON.stringify([
    userId,
    snapshot.project.id,
    snapshot.project.databaseKind,
    snapshot.project.databaseProfileId,
    snapshot.project.databaseRevision,
  ]);
  const defaultMode = snapshot.project.databaseKind === 'generic' ? 'logical' : 'physical';
  const [modeSelection, setModeSelection] = useState<{
    identity: string;
    mode: 'physical' | 'logical';
  }>({ identity: modeIdentity, mode: defaultMode });
  const mode = modeSelection.identity === modeIdentity ? modeSelection.mode : defaultMode;
  if (modeSelection.identity !== modeIdentity) {
    setModeSelection({ identity: modeIdentity, mode: defaultMode });
  }
  const setMode = useCallback(
    (next: 'physical' | 'logical') => setModeSelection({ identity: modeIdentity, mode: next }),
    [modeIdentity],
  );
  const logicalEnabled = mode === 'logical';
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<string | null>(doc?.tables?.[0]?.id ?? null);
  const [selectedDomain, setSelectedDomain] = useState<string | null>(null);
  const [selectedDomainRelation, setSelectedDomainRelation] = useState<string | null>(null);
  const [selectedTableRelation, setSelectedTableRelation] = useState<string | null>(null);
  const [domainRelationCreation, setDomainRelationCreation] = useState<string | null>(null);
  const [enumOpen, setEnumOpen] = useState(false);
  const [editingColumn, setEditingColumn] = useState<string | null>(null);
  const [editingConstraint, setEditingConstraint] = useState<string | null>(null);
  const [pending, setPending] = useState<NativePendingSave | null>(null);
  const [operationState, setOperationState] = useState({ saving: false, pendingBlocked: !!userId });
  const { saving, pendingBlocked } = operationState;
  const setSaving = (value: boolean) =>
    setOperationState((current) =>
      current.saving === value ? current : { ...current, saving: value },
    );
  const setPendingBlocked = (value: boolean) =>
    setOperationState((current) =>
      current.pendingBlocked === value ? current : { ...current, pendingBlocked: value },
    );
  const [saveError, setSaveError] = useState('');
  const [rejectedIntents, setRejectedIntents] = useState<
    ReturnType<typeof nativeRejectedSaveIntents>
  >([]);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [issuesOpen, setIssuesOpen] = useState(false);
  const [draftRecoveryOpen, setDraftRecoveryOpen] = useState(false);
  const [recoveryEpoch, setRecoveryEpoch] = useState(0);
  const [recoveredInput, setRecoveredInput] = useState<{
    entry: NativeDraftArchiveEntry;
    generation: number;
  } | null>(null);
  const [inspectorOpen, setInspectorOpen] = useState(() => {
    try {
      return localStorage.getItem('ezerd.inspector') !== 'hidden';
    } catch {
      return true;
    }
  });
  const [navigatorOpen, setNavigatorOpen] = useState(true);
  const [expandedNavigatorTables, setExpandedNavigatorTables] = useState<Record<string, boolean>>(
    {},
  );
  const navigatorSearch = useRef<HTMLInputElement>(null);
  const navigatorToggle = useRef<HTMLButtonElement>(null);
  const [tableFocus, setTableFocus] = useState<{ id: string; done: () => void } | null>(null);
  const [modelOpen, setModelOpen] = useState(false);
  const [relationsOpen, setRelationsOpen] = useState(false);
  const searching = !!search.trim();
  const preserveSearch = useRef(false);
  useEffect(() => {
    function shortcut(event: KeyboardEvent) {
      if (
        event.key !== '/' ||
        event.repeat ||
        event.defaultPrevented ||
        event.ctrlKey ||
        event.altKey ||
        event.metaKey ||
        event.isComposing ||
        event.keyCode === 229 ||
        (event.target instanceof Element && event.target.closest(toolShortcutInputSelector)) ||
        document.querySelector(toolShortcutOverlaySelector)
      )
        return;
      event.preventDefault();
      setNavigatorOpen(true);
      requestAnimationFrame(() => navigatorSearch.current?.select());
    }
    window.addEventListener('keydown', shortcut);
    return () => window.removeEventListener('keydown', shortcut);
  }, []);
  const navigatorResize = useNavigatorResize();
  const [inspectorTab, setInspectorTab] = useState<'properties' | 'domains'>('properties');
  const [inspectorWidth, setInspectorWidth] = useState(() => {
    try {
      return readInspectorWidth(localStorage.getItem('ezerd.inspectorWidth'));
    } catch {
      return 320;
    }
  });
  const workspaceRef = useRef<HTMLDivElement>(null);
  const [workspaceWidth, setWorkspaceWidth] = useState(inspectorLayoutWidth(1100));
  const [resizingInspector, setResizingInspector] = useState(false);
  const [canvasScope, setCanvasScope] = useState<NativeCanvasScope | null>(null);
  const [relationArranging, setRelationArranging] = useState(false);
  const [requestedView, setRequestedView] = useState<{ id: string; nonce: number } | null>(null);
  const [toolbarHost, setToolbarHost] = useState<HTMLDivElement | null>(null);
  const [pathHost, setPathHost] = useState<HTMLDivElement | null>(null);
  const [noteSelectionHost, setNoteSelectionHost] = useState<HTMLDivElement | null>(null);
  const [domainSelectionHost, setDomainSelectionHost] = useState<HTMLDivElement | null>(null);
  const [offline, setOffline] = useState(
    () => typeof navigator !== 'undefined' && navigator.onLine === false,
  );
  useEffect(() => {
    const element = workspaceRef.current;
    if (!element || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(([entry]) => {
      if (entry) setWorkspaceWidth(inspectorLayoutWidth(entry.contentRect.width));
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, [!!doc]);
  useEffect(() => {
    try {
      localStorage.setItem('ezerd.inspector', inspectorOpen ? 'visible' : 'hidden');
    } catch {
      /* Optional preference. */
    }
  }, [inspectorOpen]);
  useEffect(() => {
    try {
      localStorage.setItem('ezerd.inspectorWidth', String(inspectorWidth));
    } catch {
      /* Optional preference. */
    }
  }, [inspectorWidth]);
  useEffect(() => {
    const update = () => setOffline(navigator.onLine === false);
    window.addEventListener('online', update);
    window.addEventListener('offline', update);
    return () => {
      window.removeEventListener('online', update);
      window.removeEventListener('offline', update);
    };
  }, []);
  const panelWidth = clampInspectorWidth(inspectorWidth, workspaceWidth),
    panelBounds = inspectorBounds(workspaceWidth),
    stackedInspector = shouldStackInspector(workspaceWidth);
  const draggingColumn = useRef<string | null>(null);
  const [columnDrag, setColumnDrag] = useState<string | null>(null);
  const [columnDrop, setColumnDrop] = useState<string | null>(null);
  const [canvasView, setCanvasView] = useState('__tables__');
  const [commentsOpen, setCommentsOpen] = useState(false);
  const [commentsWidth, setCommentsWidth] = useState(320);
  const [commentsResizing, setCommentsResizing] = useState(false);
  const [threads, setThreads] = useState<Thread[]>([]);
  const [members, setMembers] = useState<{ id: string; color?: string }[]>([]);
  const [pinMode, setPinMode] = useState(false);
  const [reviewContext, setReviewContext] = useState<CommentContext>({
    viewId: '__tables__',
    selectedObjectId: null,
    position: { x: 0, y: 0 },
  });
  const [reviewDocument, setReviewDocument] = useState<NativeDesignDocument | null>(doc);
  const [reviewFocus, setReviewFocus] = useState<(Thread & { nonce: number }) | null>(null);
  const [draftPin, setDraftPin] = useState<(CommentContext & { nonce: number }) | null>(null);
  function focusThread(thread: Thread) {
    setReviewFocus({ ...thread, nonce: Date.now() });
    setDraftPin(null);
    setPinMode(false);
    setCommentsOpen(true);
  }
  const [routeInspectorHost, setRouteInspectorHost] = useState<HTMLDivElement | null>(null);
  const [canvasSettingsHost, setCanvasSettingsHost] = useState<HTMLDivElement | null>(null);
  const [createRequest, setCreateRequest] = useState<{
    action: NonNullable<Parameters<typeof NativeStructureEditor>[0]['initialSelection']>['action'];
    target?: string;
    nonce: number;
    values?: Record<string, string>;
  } | null>(null);
  const [domainCreation, setDomainCreation] = useState(0);
  const inspectorResize = useInspectorResize(
    workspaceRef,
    panelWidth,
    workspaceWidth,
    setInspectorWidth,
    setResizingInspector,
  );
  function toolbarCreate(kind: 'table' | 'domain' | 'enum' | 'column') {
    leaveRecoveredSelection();
    setInspectorOpen(true);
    if (kind === 'enum') {
      setEnumOpen(true);
      return;
    }
    if (kind === 'domain') {
      setSelectedDomain(null);
      setDomainCreation((value) => value + 1);
      setInspectorTab('domains');
    } else {
      setCreateRequest((value) => ({ action: kind, nonce: (value?.nonce ?? 0) + 1 }));
      setInspectorTab('properties');
    }
  }
  function requestStructure(
    action: 'patch' | 'delete' | 'foreignKey' | 'column' | 'key' | 'enum',
    target: string,
    tableId?: string,
  ) {
    if (action === 'delete' && deleteColumnTarget(target)) return;
    if (action === 'patch') {
      try {
        const [collection, id] = JSON.parse(target) as [string, string];
        if (collection === 'tableRelations') {
          requestAction('tableRelation', id);
          return;
        }
      } catch {
        /* A malformed target remains subject to the form's object lookup. */
      }
    }
    leaveRecoveredSelection();
    setInspectorOpen(true);
    setInspectorTab('properties');
    setSelectedDomain(null);
    setDomain('*');
    setSearch('');
    if (tableId) setSelected(tableId);
    setCreateRequest((previous) => ({ action, target, nonce: (previous?.nonce ?? 0) + 1 }));
  }
  function requestAction(action: string, target: string, values?: Record<string, string>) {
    if (action === 'delete' && deleteColumnTarget(target)) return;
    if (action === 'enums') {
      setInspectorOpen(true);
      setInspectorTab('properties');
      setEnumOpen(true);
      return;
    }
    if (action === 'domainRelation') {
      if (!target && values?.sourceDomainId) {
        requestAction('createDomainRelation', values.sourceDomainId);
        return;
      }
      leaveRecoveredSelection();
      setInspectorOpen(true);
      setSelectedDomain(null);
      setSelected(null);
      setSelectedTableRelation(null);
      setSelectedDomainRelation(target);
      setDomainRelationCreation(null);
      setInspectorTab('domains');
      return;
    }
    if (action === 'tableRelation') {
      leaveRecoveredSelection();
      setInspectorOpen(true);
      setInspectorTab('properties');
      setSelectedTableRelation(target);
      setSelectedDomainRelation(null);
      setSelected(null);
      setSelectedDomain(null);
      setCreateRequest(null);
      return;
    }
    if (action === 'createDomainRelation') {
      if (canvasView !== 'overview') return;
      leaveRecoveredSelection();
      setInspectorOpen(true);
      setInspectorTab('domains');
      setSelectedDomainRelation(null);
      setDomainRelationCreation(target);
      return;
    }
    if (action === 'domain') {
      toolbarCreate('domain');
      return;
    }
    if (
      ![
        'table',
        'column',
        'key',
        'index',
        'check',
        'enum',
        'foreignKey',
        'patch',
        'delete',
      ].includes(action)
    )
      return;
    leaveRecoveredSelection();
    setInspectorOpen(true);
    setInspectorTab('properties');
    setSelectedDomain(null);
    if (values?.tableId) setSelected(values.tableId);
    setDomain('*');
    setSearch('');
    setCreateRequest((previous) => ({
      action: action as NonNullable<typeof createRequest>['action'],
      target,
      ...(values ? { values } : {}),
      nonce: (previous?.nonce ?? 0) + 1,
    }));
  }
  function deleteColumnTarget(target: string): boolean {
    let parts: unknown;
    try {
      parts = JSON.parse(target);
    } catch {
      return false;
    }
    if (!Array.isArray(parts) || parts[0] !== 'columns' || typeof parts[1] !== 'string')
      return false;
    if (!editable || !userId || !doc) return true;
    const id = parts[1];
    if (!doc.columns?.some((column) => column.id === id)) return true;
    try {
      const plan = planNativeDeletion(doc, [{ collection: 'columns', id }], {
        cascadeGeneratedColumns: false,
      });
      if (plan.blockers.length) {
        setSaveError(t('연결된 제약 또는 표현식을 확인한 뒤 컬럼을 삭제해 주세요.'));
        return true;
      }
      void save(
        [
          {
            type: 'delete_objects',
            targets: [{ collection: 'columns', id }],
            cascadeGeneratedColumns: false,
          },
        ],
        {
          version: snapshot.project.version,
          sequence: snapshot.sequence,
          databaseRevision: snapshot.project.databaseRevision,
        },
      ).then((accepted) => {
        if (accepted && currentEditor())
          setEditingColumn((current) => (current === id ? null : current));
      });
    } catch (error) {
      setSaveError(nativeSaveErrorMessage(error));
    }
    return true;
  }
  const durableState = useNativeDurableState(userId ?? '', snapshot.project.id);
  const dirty = useNativeExportBlocked(userId ?? '', snapshot.project.id);
  const recoveryBusy = saving || busy || !!pending || pendingBlocked;
  const editorBusy = false;
  const activeEditor = useRef('');
  const activeGeneration = useRef(0);
  const mounted = useRef(true);
  const savingRef = useRef(false);
  const editorIdentity = JSON.stringify([userId, snapshot.project.id]);
  if (activeEditor.current !== editorIdentity) activeGeneration.current++;
  activeEditor.current = editorIdentity;
  const generation = activeGeneration.current;
  const currentEditor = () =>
    mounted.current &&
    activeEditor.current === editorIdentity &&
    activeGeneration.current === generation;
  const editable = !!userId && canEdit && snapshot.project.status === 'active' && !!doc;
  const activePermission = useRef(editable);
  activePermission.current = editable;
  const activeDocument = useRef(doc);
  activeDocument.current = doc;
  const recoveryActorCurrent = useCallback(
    (actor: string) => actor === userId && currentEditor() && currentTransferUserId() === actor,
    [userId, editorIdentity, generation],
  );
  function canRecoverDraft(input: NativeDraftArchiveEntry) {
    if (!recoveryActorCurrent(input.userId) || input.projectId !== snapshot.project.id)
      return false;
    const target = nativeDraftRecoveryTarget(activeDocument.current, input);
    return !!target && activePermission.current;
  }
  function openRecoveredDraft(input: NativeDraftArchiveEntry) {
    if (!canRecoverDraft(input)) throw Error('native.draft-recovery-unavailable');
    const target = nativeDraftRecoveryTarget(activeDocument.current, input)!;
    setRecoveredInput({ entry: input, generation });
    if (target.kind === 'canvas' && target.selection.domainRelation?.action === 'create') {
      setRequestedView((previous) => ({ id: 'overview', nonce: (previous?.nonce ?? 0) + 1 }));
    }
    setRecoveryEpoch((value) => value + 1);
    setDomain('*');
    setSearch('');
    const tableId = 'tableId' in target ? target.tableId : undefined;
    const table = activeDocument.current?.tables?.find((item) => item.id === tableId);
    const column =
      'columnId' in target
        ? activeDocument.current?.columns?.find((item) => item.id === target.columnId)
        : undefined;
    const recoveringLogical = table?.scope === 'logical' || column?.scope === 'logical';
    setMode(recoveringLogical ? 'logical' : 'physical');
    setSelected(tableId ?? null);
    setEditingColumn('columnId' in target ? (target.columnId ?? null) : null);
    setSelectedDomain(target.kind === 'domain' ? (target.domainId ?? null) : null);
    setInspectorOpen(true);
    setInspectorTab(target.kind === 'domain' ? 'domains' : 'properties');
    setCreateRequest(null);
    setDomainCreation(0);
  }
  function leaveRecoveredSelection() {
    if (!recoveredInput) return;
    setRecoveredInput(null);
    setRecoveryEpoch((value) => value + 1);
  }
  const recovered =
    recoveredInput?.generation === generation &&
    recoveredInput.entry.userId === userId &&
    recoveredInput.entry.projectId === snapshot.project.id
      ? nativeDraftRecoveryTarget(doc, recoveredInput.entry)
      : null;
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);
  async function loadPending() {
    if (!userId) return;
    setPendingBlocked(true);
    try {
      const loaded = await loadNativePending(userId, snapshot.project.id);
      if (!currentEditor()) return;
      setPending(loaded);
      setPendingBlocked(false);
      setSaveError('');
    } catch (error) {
      if (currentEditor()) setSaveError(nativeSaveErrorMessage(error));
    }
  }
  useEffect(() => {
    let active = true;
    setPending(null);
    setPendingBlocked(!!userId);
    setSaveError('');
    setEditingColumn(null);
    setSelectedDomain(null);
    setRecoveredInput(null);
    setDraftRecoveryOpen(false);
    setSaving(false);
    savingRef.current = false;
    if (!userId) return;
    void loadNativePending(userId, snapshot.project.id)
      .then((loaded) => {
        if (!active || !currentEditor()) return;
        setPending(loaded);
        setPendingBlocked(false);
      })
      .catch((error) => {
        if (active && currentEditor()) setSaveError(nativeSaveErrorMessage(error));
      });
    return () => {
      active = false;
    };
  }, [userId, snapshot.project.id]);
  const saveWaiters = useRef(
    new Map<
      string,
      { pending: NativePendingSave; callbacks: Array<(accepted: boolean) => void> }
    >(),
  );
  const latestSnapshot = useRef(snapshot);
  latestSnapshot.current = snapshot;
  useEffect(
    () => () => {
      for (const { callbacks } of saveWaiters.current.values())
        for (const resolve of callbacks) resolve(false);
      saveWaiters.current.clear();
    },
    [userId, snapshot.project.id],
  );
  async function flushSaves() {
    if (!userId || !editable || savingRef.current || !currentEditor()) return;
    if (!pendingBlocked && !pending && durableState === 'empty' && !saveWaiters.current.size) {
      try {
        if (!nativeSaveIntents(userId, snapshot.project.id).length) return;
      } catch (error) {
        setSaveError(nativeSaveErrorMessage(error));
        return;
      }
    }
    savingRef.current = true;
    setSaving(true);
    try {
      refreshRejectedIntents();
      for (let count = 0; count < 128 && currentEditor() && activePermission.current; count++) {
        const baseline = latestSnapshot.current;
        let confirmedLocally = false;
        const result = await flushNativeSaveIntent(
          userId,
          baseline,
          localStorage,
          request,
          () =>
            currentEditor() &&
            activePermission.current &&
            latestSnapshot.current.project.databaseRevision === baseline.project.databaseRevision,
          (ack) => {
            if (currentEditor()) confirmedLocally = onAcknowledged?.(ack) ?? false;
          },
        );
        if (!result) {
          const remaining = new Set(
            nativeSaveIntents(userId, snapshot.project.id).map(
              (item) => item.pending.request.operationId,
            ),
          );
          for (const [operationId, waiter] of saveWaiters.current) {
            if (remaining.has(operationId)) continue;
            let confirmedOtherTab = false;
            const accepted = await lookupNativeSaveIntentResult(waiter.pending, request, (ack) => {
              if (currentEditor()) confirmedOtherTab = onAcknowledged?.(ack) ?? false;
            });
            if (!currentEditor()) return;
            if (accepted === null) continue;
            for (const resolve of waiter.callbacks) resolve(accepted);
            saveWaiters.current.delete(operationId);
            if (!confirmedOtherTab) onReload();
          }
          break;
        }
        for (const resolve of saveWaiters.current.get(result.operationId)?.callbacks ?? [])
          resolve(result.accepted);
        saveWaiters.current.delete(result.operationId);
        if (currentEditor()) {
          setPending(null);
          if (!result.accepted) refreshRejectedIntents();
          setPendingBlocked(false);
          setSaveError(result.accepted ? '' : nativeSaveRejectionMessage(result.rejection));
          if (!confirmedLocally) onReload();
        }
        // The accepted request has already completed its durable cleanup. Do not
        // keep its saving indicator open for another empty drain/read cycle.
        // New/cross-tab intents use the existing save scheduling/polling path;
        // every actual send continues to take the transactional durable claim.
        if (!saveWaiters.current.size && !nativeSaveIntents(userId, snapshot.project.id).length)
          break;
      }
    } catch (error) {
      if (currentEditor()) {
        setSaveError(nativeSaveErrorMessage(error));
        try {
          setPending(await loadNativePending(userId, snapshot.project.id));
        } catch {
          setPendingBlocked(true);
        }
      }
    } finally {
      if (currentEditor()) {
        savingRef.current = false;
        setSaving(false);
      }
    }
  }
  function refreshRejectedIntents() {
    if (!userId) return;
    const next = nativeRejectedSaveIntents(userId, snapshot.project.id);
    setRejectedIntents((current) =>
      current.length === next.length &&
      current.every((item, index) => item.key === next[index]?.key)
        ? current
        : next,
    );
  }
  const flushLatest = useRef(flushSaves);
  flushLatest.current = flushSaves;
  const flushTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  function scheduleFlush() {
    if (flushTimer.current !== undefined) return;
    flushTimer.current = setTimeout(() => {
      flushTimer.current = undefined;
      void flushLatest.current();
    }, 0);
  }
  useEffect(() => {
    scheduleFlush();
    const timer = setInterval(scheduleFlush, 4000);
    const wake = scheduleFlush;
    window.addEventListener('online', wake);
    return () => {
      clearInterval(timer);
      if (flushTimer.current !== undefined) clearTimeout(flushTimer.current);
      flushTimer.current = undefined;
      window.removeEventListener('online', wake);
    };
  }, [userId, snapshot.project.id, editable, snapshot.project.databaseRevision]);
  function saveArrangement(commands: NativeEditorCommand[], expected: NativeSaveExpected) {
    if (!editable || !userId || !currentEditor()) throw Error('native.permission-denied');
    const operationId = enqueueNativeSave(userId, snapshot, commands, expected);
    const intent = nativeSaveIntents(userId, snapshot.project.id).find(
      (item) => item.pending.request.operationId === operationId,
    );
    if (!intent) throw Error('native.pending-changed');
    setSaveError('');
    const completion = new Promise<boolean>((resolve) => {
      const current = saveWaiters.current.get(operationId);
      saveWaiters.current.set(operationId, {
        pending: intent.pending,
        callbacks: [...(current?.callbacks ?? []), resolve],
      });
    });
    scheduleFlush();
    return { operationId, completion, pending: intent.pending };
  }
  async function save(
    commands: NativeWebCommand[],
    expected?: NativeSaveExpected,
    editorDraft?: NativeEditorDraftRef,
  ): Promise<boolean> {
    if (!editable || !userId || !currentEditor()) return false;
    try {
      const operationId = enqueueNativeSave(userId, snapshot, commands, expected, editorDraft);
      setSaveError('');
      const intent = nativeSaveIntents(userId, snapshot.project.id).find(
        (item) => item.pending.request.operationId === operationId,
      );
      if (!intent) throw Error('native.pending-changed');
      const preview = activeDocument.current
        ? nativeTableCreationPreview(
            activeDocument.current,
            intent.pending.request.commands,
            operationId,
          )
        : null;
      if (preview) {
        setTablePreviews((current) => ({
          identity: previewIdentity,
          entries: [
            ...(current.identity === previewIdentity
              ? current.entries.filter((item) => item.operationId !== operationId)
              : []),
            preview,
          ],
        }));
        setSelected(preview.table.id);
        setSelectedTableRelation(null);
        setSelectedDomain(null);
        setEditingColumn(null);
        setCreateRequest(null);
        setInspectorOpen(true);
        setInspectorTab('properties');
        setSearch('');
        setDomain('*');
      }
      const completion = new Promise<boolean>((resolve) => {
        const current = saveWaiters.current.get(operationId);
        saveWaiters.current.set(operationId, {
          pending: intent.pending,
          callbacks: [...(current?.callbacks ?? []), resolve],
        });
      });
      scheduleFlush();
      const accepted = await completion;
      if (!accepted && preview && currentEditor()) {
        setTablePreviews((current) => ({
          ...current,
          entries: current.entries.filter((item) => item.operationId !== operationId),
        }));
        setSelected((current) => (current === preview.table.id ? null : current));
      }
      return accepted;
    } catch (error) {
      if (currentEditor()) setSaveError(nativeSaveErrorMessage(error));
      return false;
    }
  }
  async function recover() {
    if (!pending || pending.userId !== userId || savingRef.current) return;
    savingRef.current = true;
    setSaving(true);
    setSaveError('');
    try {
      const result = await recoverNativePending(pending, snapshot, localStorage, request, editable);
      if (!currentEditor()) return;
      if (result.status === 'accepted') {
        setPending(null);
        onReload();
      } else
        setSaveError(
          nativeSaveRejectionMessage(
            apiDiagnostic({ code: result.reasonCode ?? result.reason, issues: result.issues }),
          ),
        );
    } catch (error) {
      if (currentEditor()) setSaveError(nativeSaveErrorMessage(error));
    } finally {
      if (currentEditor()) {
        savingRef.current = false;
        setSaving(false);
      }
    }
  }
  async function discardPending() {
    if (!userId || !pending || savingRef.current) return;
    savingRef.current = true;
    setSaving(true);
    try {
      const result = await cancelNativePending(pending);
      const remaining = await loadNativePending(userId, snapshot.project.id);
      if (currentEditor()) {
        setPending(remaining);
        setPendingBlocked(false);
        setSaveError('');
        if (result.status === 'accepted') onReload();
      }
    } catch (error) {
      if (currentEditor()) {
        setSaveError(nativeSaveErrorMessage(error));
        setPendingBlocked(true);
      }
    } finally {
      if (currentEditor()) {
        savingRef.current = false;
        setSaving(false);
      }
    }
  }
  const tablePanel = useRef<HTMLElement>(null);
  useEffect(() => {
    const panel = tablePanel.current;
    if (!panel || !inspectorOpen || !editingColumn) return;
    const detail = panel.ownerDocument.getElementById('native-column-' + editingColumn);
    const row = detail?.previousElementSibling;
    if (!detail || !row || !panel.contains(detail)) return;
    const section = row.closest('details');
    if (section) section.open = true;
    // Wait for the old row to collapse before measuring. Never steal focus from a canvas input.
    let active = true;
    const reveal = () => {
      if (!active || !row.isConnected) return;
      const viewport = panel.getBoundingClientRect(),
        anchor = row.getBoundingClientRect();
      if (anchor.top < viewport.top || detail.getBoundingClientRect().bottom > viewport.bottom)
        panel.scrollTop += anchor.top - viewport.top - 8;
    };
    const animations = Array.from(
      row.parentElement?.querySelectorAll('.panel-list-detail') ?? [],
    ).flatMap((item) => item.getAnimations?.() ?? []);
    if (animations.length)
      void Promise.allSettled(animations.map((item) => item.finished)).then(reveal);
    else reveal();
    return () => {
      active = false;
    };
  }, [editingColumn, selected, inspectorOpen]);
  const {
    outline,
    selectedTable,
    selectedTableDomain,
    selectedTableKeys,
    selectedTableRelations,
    selectedRelation,
    selectedRows,
    tablesById,
    tableName,
    columnName,
    navigatorColumns,
    tables,
    matches,
    filteredDomainRelations,
    filteredTableRelations,
    tablesByDomain,
  } = useNativePanelDerived({
    doc,
    mode,
    canvasScope,
    canvasView,
    selected,
    selectedTableRelation,
    logicalEnabled,
    search,
    domain,
    untitledTable: t('이름 없는 테이블'),
  });
  const selectedCanvasNode = canvasScope?.selectedNode ?? null;
  const selectedNote = (reviewDocument ?? doc)?.notes.find(
    (note) => note.id === canvasScope?.selectedObjectId,
  );
  const currentViewName = doc
    ? nativeInspectorLocation(
        doc,
        canvasView,
        canvasScope?.filter ?? null,
        t('전체 테이블'),
        t('도메인 맵'),
        t('미지정'),
        t('선택 없음'),
      )
    : t('전체 테이블');
  function openDomain(id: string) {
    if (relationArranging) return;
    leaveRecoveredSelection();
    setSearch('');
    setDomain('*');
    setSelectedDomain(null);
    setSelectedDomainRelation(null);
    setSelectedTableRelation(null);
    setSelected(null);
    setRequestedView((previous) => ({ id, nonce: (previous?.nonce ?? 0) + 1 }));
  }
  function receiveCanvasScope(scope: NativeCanvasScope) {
    setCanvasScope(scope);
    setCanvasView(scope.viewId);
    if (scope.viewId !== 'overview') setDomainRelationCreation(null);
    // Scope refreshes during saves/layout are not new picks; retain an explicitly opened relation.
    if (
      canvasScope &&
      scope.selectedObjectId === canvasScope.selectedObjectId &&
      scope.viewId === canvasScope.viewId &&
      (!scope.selectedObjectId ||
        scope.visibleObjectIds.includes(scope.selectedObjectId) ||
        doc?.tableRelations?.some((relation) => relation.id === scope.selectedObjectId) ||
        doc?.domainRelations.some((relation) => relation.id === scope.selectedObjectId))
    )
      return;
    const id =
      scope.selectedObjectId &&
      (scope.visibleObjectIds.includes(scope.selectedObjectId) ||
        doc?.tableRelations?.some((relation) => relation.id === scope.selectedObjectId) ||
        doc?.domainRelations.some((relation) => relation.id === scope.selectedObjectId))
        ? scope.selectedObjectId
        : null;
    if (id && (reviewDocument ?? doc)?.notes.some((note) => note.id === id)) {
      setSelected(null);
      setSelectedDomain(null);
      setSelectedTableRelation(null);
      setSelectedDomainRelation(null);
      setEditingColumn(null);
      setInspectorTab('properties');
      setInspectorOpen(true);
      return;
    }
    if (id && doc?.tableRelations?.some((relation) => relation.id === id)) {
      setSelectedTableRelation(id);
      setSelected(null);
      setSelectedDomain(null);
      setInspectorTab('properties');
      setInspectorOpen(true);
      return;
    }
    if (id && doc?.domainRelations.some((relation) => relation.id === id)) {
      setSelectedDomainRelation(id);
      setSelectedDomain(null);
      setSelected(null);
      setInspectorTab('domains');
      setInspectorOpen(true);
      return;
    }
    if (id && doc?.domains.some((domain) => domain.id === id)) {
      setSelectedDomain(id);
      setSelected(null);
      setSelectedTableRelation(null);
      setSelectedDomainRelation(null);
      return;
    }
    if (id && doc?.tables?.some((table) => table.id === id)) {
      setSelected(id);
      setSelectedDomain(null);
      setSelectedTableRelation(null);
      setSelectedDomainRelation(null);
      return;
    }
    if (!id) {
      setSelected(null);
      setSelectedDomain(null);
      setSelectedTableRelation(null);
      setSelectedDomainRelation(null);
      setEditingColumn(null);
    }
  }
  const saveStatus = nativeInspectorSaveStatus({
    offline,
    saving,
    initializing: pendingBlocked || busy,
    pending: !!pending,
    durable: userId ? durableState : 'empty',
    dirty,
    error:
      !!saveError ||
      !doc ||
      localEntries.error ||
      previewCache.current.localBlocked > 0 ||
      ((previewCache.current.localPending > 0 || previewCache.current.localDrafts > 0) &&
        !editable),
  });
  function selectFromNavigator(tableId: string, columnId?: string) {
    if (relationArranging) return;
    leaveRecoveredSelection();
    setTableFocus({ id: tableId, done: () => setTableFocus(null) });
    setSelected(tableId);
    setSelectedDomain(null);
    setSelectedTableRelation(null);
    setSelectedDomainRelation(null);
    setEditingColumn(columnId ?? null);
    setEditingConstraint(null);
    setCreateRequest(null);
    setInspectorTab('properties');
    setInspectorOpen(true);
  }
  function selectSearchResult() {
    if (!searching || relationArranging) return;
    for (const table of tables) {
      if (matches(table.physical.name, table.logical.name)) return selectFromNavigator(table.id);
      const column = navigatorColumns
        .get(table.id)
        ?.find((item) => matches(item.physicalName, item.logicalName));
      if (column) return selectFromNavigator(table.id, column.id);
    }
    const relation =
      canvasView === 'overview' ? filteredDomainRelations[0] : filteredTableRelations[0];
    if (relation)
      return requestAction(
        canvasView === 'overview' ? 'domainRelation' : 'tableRelation',
        relation.id,
      );
    if (tables[0]) selectFromNavigator(tables[0].id);
  }
  const modelCount =
    canvasView === 'overview'
      ? (doc?.domains.filter(
          (item) =>
            (domain === '*' || domain === item.id) &&
            (matches(item.name) || tablesByDomain.has(item.id)),
        ).length ?? 0) + Number(tablesByDomain.has(null))
      : tables.length;
  const relationCount =
    canvasView === 'overview' ? filteredDomainRelations.length : filteredTableRelations.length;
  const navigatorControl = (
    <IconButton
      ref={navigatorToggle}
      aria-label={t(navigatorOpen ? '탐색 패널 숨기기' : '탐색 패널 열기')}
      tooltip={t(navigatorOpen ? '탐색 패널 숨기기' : '탐색 패널 열기')}
      aria-pressed={navigatorOpen}
      aria-expanded={navigatorOpen}
      aria-controls="native-project-navigator"
      onClick={() => setNavigatorOpen((value) => !value)}
    >
      <svg width="18" height="18" viewBox="0 0 20 20" fill="none" aria-hidden="true">
        <rect x="2" y="3" width="16" height="14" rx="3" stroke="currentColor" />
        <path d="M8 3v14" stroke="currentColor" />
      </svg>
    </IconButton>
  );
  const panelToggle = (
    <div className="toolbar-group panel-toggles" role="group" aria-label={t('협업과 속성 패널')}>
      {userId && (
        <IconButton
          aria-label={t(commentsOpen ? '핀 패널 숨기기' : '핀 패널 열기')}
          tooltip={t(commentsOpen ? '핀 패널 숨기기' : '핀 패널 열기')}
          aria-pressed={commentsOpen}
          aria-expanded={commentsOpen}
          onClick={() => {
            setCommentsOpen((value) => !value);
            setPinMode(false);
            setDraftPin(null);
          }}
        >
          <svg width="18" height="18" viewBox="0 0 20 20" fill="none" aria-hidden="true">
            <rect x="3" y="4" width="14" height="9" rx="2.5" />
            <path d="M7 13v3.2L10.6 13" />
          </svg>
        </IconButton>
      )}
    </div>
  );
  function focusIssue(id: string | null) {
    if (!doc || !id) return;
    leaveRecoveredSelection();
    setInspectorOpen(true);
    setInspectorTab(doc.domains.some((item) => item.id === id) ? 'domains' : 'properties');
    if (doc.domains.some((item) => item.id === id)) {
      setSelectedDomain(id);
      return;
    }
    const owner =
      doc.tables?.find((table) => table.id === id)?.id ??
      doc.columns?.find((column) => column.id === id)?.tableId ??
      doc.keys?.find((key) => key.id === id)?.tableId ??
      doc.indexes?.find((index) => index.id === id)?.tableId ??
      doc.checks?.find((check) => check.id === id)?.tableId ??
      doc.tableRelations?.find((relation) => relation.id === id)?.sourceTableId;
    if (owner) {
      setSelectedDomain(null);
      setSelected(owner);
      setDomain('*');
      setSearch('');
    }
  }
  function reorderColumns(sourceId: string, targetId: string) {
    if (!editable || editorBusy || !selectedTable || sourceId === targetId) return;
    const ids = (doc?.columns ?? [])
      .filter((column) => column.tableId === selectedTable.id)
      .map((column) => column.id);
    const from = ids.indexOf(sourceId),
      to = ids.indexOf(targetId);
    if (from < 0 || to < 0) return;
    ids.splice(to, 0, ids.splice(from, 1)[0]!);
    void save([{ type: 'reorder_columns', tableId: selectedTable.id, columnIds: ids }], {
      version: snapshot.project.version,
      sequence: snapshot.sequence,
      databaseRevision: snapshot.project.databaseRevision,
    });
  }
  useEffect(() => {
    if (focusedReview) {
      focusIssue(focusedReview.objectId);
      focusThread(focusedReview);
    }
  }, [focusedReview?.id]);
  return (
    <NativeLogicalModeProvider
      enabled={logicalEnabled}
      onEnabledChange={(enabled) => {
        if (relationArranging) return;
        setMode(enabled ? 'logical' : 'physical');
      }}
    >
      <main id="main" className="editor native-project-view">
        {enumOpen && doc && (
          <NativeEnumDialog
            document={doc}
            {...(editable
              ? { context: { userId: userId!, snapshot, busy: editorBusy, onSave: save } }
              : {})}
            onClose={() => setEnumOpen(false)}
          />
        )}
        <div className="editor-heading">
          <div className="project-title" role="group" aria-label={t('프로젝트 이동')}>
            <Button className="gallery-return" onClick={onLeave}>
              {t('← 갤러리')}
            </Button>
            <span className="navigation-divider" aria-hidden="true" />
            <h1 title={snapshot.project.name}>{snapshot.project.name}</h1>
            <div className="editor-path-host" ref={setPathHost} />
            <div className="native-project-context" aria-label={t('프로젝트 정보')}>
              <span>
                {snapshot.project.databaseKind === 'postgresql'
                  ? 'PostgreSQL'
                  : snapshot.project.databaseKind === 'mysql'
                    ? 'MySQL'
                    : snapshot.project.databaseKind === 'generic'
                      ? t('선택안함')
                      : 'SQLite'}
              </span>
              <span>
                {snapshot.project.databaseKind === 'generic' ? (
                  t('구조 설계 · DDL 내보내기 불가')
                ) : (
                  <>
                    {t('목표 DB 버전')}: {profile.targetVersion}
                  </>
                )}
              </span>
              <span>{t(editable ? '편집 가능' : '조회 전용')}</span>
            </div>
          </div>
          <div className="editor-toolbar-host" ref={setToolbarHost} />
          <div className="save-controls" role="group" aria-label={t('변경 기록과 동기화')}>
            <span
              className={`save-state${saveStatus === 'attention' ? ' failed' : ''}`}
              role="status"
            >
              {t(
                (previewCache.current.localPending > 0 || previewCache.current.localDrafts > 0) &&
                  saveStatus !== 'attention'
                  ? offline
                    ? '○ 로컬 반영됨 · 오프라인'
                    : previewCache.current.localPending > 0
                      ? '◌ 로컬 반영됨 · 동기화 중…'
                      : '○ 로컬 반영됨 · 자동저장 대기'
                  : saveStatus === 'saving'
                    ? '◌ 저장 확인 중…'
                    : saveStatus === 'offline'
                      ? '○ 오프라인'
                      : saveStatus === 'attention'
                        ? '! 확인 필요'
                        : saveStatus === 'draft'
                          ? '○ 미저장 입력'
                          : '✓ 서버 저장본 확인',
              )}
            </span>
            {userId &&
              (draftRecoveryOpen ||
                pending ||
                rejectedIntents.length > 0 ||
                saveStatus === 'attention' ||
                (dirty &&
                  (saveStatus === 'offline' || saveStatus === 'draft') &&
                  !previewCache.current.localPending &&
                  !previewCache.current.localDrafts)) && (
                <Button
                  aria-expanded={draftRecoveryOpen}
                  onClick={() => setDraftRecoveryOpen((value) => !value)}
                >
                  {t(draftRecoveryOpen ? '복구 닫기' : '입력 복구')}
                </Button>
              )}
            {userId && (
              <NativeHistoryControls
                key={`history-controls:${userId}:${snapshot.project.id}`}
                userId={userId}
                snapshot={snapshot}
                disabled={!editable || editorBusy}
                onReload={onReload}
                onHistory={() => setHistoryOpen(true)}
                historyOpen={historyOpen}
                onCloseHistory={() => setHistoryOpen(false)}
              />
            )}
          </div>
        </div>
        {workspaceStatus === 'archived' && (
          <div className="notice" role="status">
            {t('이 워크스페이스는 보관되어 있습니다. 소유자가 복원하면 다시 편집할 수 있습니다.')}
          </div>
        )}
        {workspaceStatus !== 'archived' &&
          (workspaceRole === 'viewer' || (!canEdit && canComment)) && (
            <div className="notice" role="status">
              {t('뷰어 권한입니다. 설계를 조회하고 핀과 댓글을 남길 수 있습니다.')}
            </div>
          )}
        {snapshot.project.status === 'archived' && (
          <div className="notice" role="status">
            {t('보관한 프로젝트입니다. 갤러리에서 복원하면 편집할 수 있습니다.')}
          </div>
        )}
        <ModalOverlay
          isOpen={issuesOpen}
          onOpenChange={setIssuesOpen}
          isDismissable
          className="native-issues-overlay"
        >
          <Modal className="native-issues-modal">
            <Dialog aria-label={t('설계 확인 항목')} className="native-issues-dialog">
              <div className="native-issues-header">
                <h2>{t('설계 확인 항목')}</h2>
                <IconButton aria-label={t('닫기')} onClick={() => setIssuesOpen(false)}>
                  ×
                </IconButton>
              </div>
              {snapshot.native.status === 'available' && snapshot.native.issues.length > 0 ? (
                <ul>
                  {snapshot.native.issues.map((issue, index) => (
                    <li key={`${issue.code}-${index}`}>
                      <button
                        type="button"
                        onClick={() => {
                          setIssuesOpen(false);
                          focusIssue(issue.objectId);
                        }}
                      >
                        {issue.objectId && doc?.tables?.some((table) => table.id === issue.objectId)
                          ? `${tableName(issue.objectId)}: `
                          : ''}
                        {t(
                          issue.code.startsWith('legacy.')
                            ? '기존 타입 또는 기본값을 확인해 주세요.'
                            : issue.category === 'incomplete'
                              ? '물리 설계를 완성해 주세요.'
                              : issue.category === 'unsupported'
                                ? '지원하지 않는 설정입니다.'
                                : '설정이나 연결 대상을 확인해 주세요.',
                        )}
                      </button>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="panel-note">{t('확인이 필요한 설계 항목이 없습니다.')}</p>
              )}
            </Dialog>
          </Modal>
        </ModalOverlay>
        {draftRecoveryOpen && userId && (
          <NativeDraftRecoveryPanel
            key={`draft-recovery:${userId}:${snapshot.project.id}:${generation}`}
            userId={userId}
            projectId={snapshot.project.id}
            currentExpected={{
              version: snapshot.project.version,
              sequence: snapshot.sequence,
              databaseRevision: snapshot.project.databaseRevision,
            }}
            isActorCurrent={recoveryActorCurrent}
            isObjectAvailable={(input) =>
              !!nativeDraftRecoveryTarget(activeDocument.current, input)
            }
            canRecover={canRecoverDraft}
            onClose={() => setDraftRecoveryOpen(false)}
            onRecovered={openRecoveredDraft}
          />
        )}
        {saveError && (
          <p className="notice error" role="alert">
            {saveError}
          </p>
        )}
        {draftRecoveryOpen && userId && (pendingBlocked || durableState === 'unknown') && (
          <Button disabled={saving} onClick={() => void loadPending()}>
            {t('저장 결과 확인')}
          </Button>
        )}
        {draftRecoveryOpen && pending && (
          <div className="notice native-pending" role="status">
            <p>{t('미확인 또는 미적용 저장 요청이 있습니다.')}</p>
            <Button onClick={() => void recover()} disabled={saving}>
              {t(saving ? '저장 확인 중…' : '저장 결과 확인')}
            </Button>
            <Button disabled={saving} onClick={() => void discardPending()}>
              {t('요청 취소 확정')}
            </Button>
          </div>
        )}
        {draftRecoveryOpen && rejectedIntents.length > 0 && (
          <section className="notice native-pending native-rejected-recovery">
            <p>{t('적용되지 않은 저장 요청을 보관했습니다.')}</p>
            {rejectedIntents.map(({ key, pending: rejected }) => (
              <details key={key}>
                <summary>
                  {t('보관된 편집 {count}개', { count: rejected.request.commands.length })}
                </summary>
                <details>
                  <summary>{t('원본 보기')}</summary>
                  <Textarea
                    readOnly
                    aria-label={t('보관된 저장 요청')}
                    value={JSON.stringify(rejected.request.commands, null, 2)}
                  />
                </details>
                <Button
                  onClick={() => {
                    try {
                      localStorage.removeItem(key);
                      setRejectedIntents((items) => items.filter((item) => item.key !== key));
                    } catch (error) {
                      setSaveError(nativeSaveErrorMessage(error));
                    }
                  }}
                >
                  {t('보관 요청 삭제')}
                </Button>
              </details>
            ))}
          </section>
        )}
        {!doc ? (
          <p className="notice error" role="alert">
            {t(
              snapshot.native.status === 'unavailable' &&
                snapshot.native.code === 'database.context-changed'
                ? 'DB 설정과 저장된 설계의 종류가 다릅니다.'
                : '설계의 구조 또는 크기를 확인해 주세요.',
            )}
          </p>
        ) : (
          <>
            <div
              ref={navigatorResize.ref}
              className="review-workspace native-review-workspace"
              data-navigator-open={navigatorOpen}
              data-resizing-navigator={navigatorResize.resizing}
              style={{ '--native-navigator-width': `${navigatorResize.width}px` } as CSSProperties}
            >
              <div
                className="native-project-navigator-shell"
                inert={!navigatorOpen}
                aria-hidden={!navigatorOpen}
              >
                <aside
                  className="native-project-navigator"
                  id="native-project-navigator"
                  aria-label={t('설계 탐색')}
                >
                  <div className="native-navigator-heading">
                    <strong>{t('설계 탐색')}</strong>
                    <IconButton
                      variant="ghost"
                      aria-label={t('탐색 패널 숨기기')}
                      onClick={() => {
                        setNavigatorOpen(false);
                        navigatorToggle.current?.focus();
                      }}
                    >
                      ×
                    </IconButton>
                  </div>
                  <aside
                    className="native-table-nav native-inspector-panel"
                    role="region"
                    id={`${snapshot.project.id}-tables`}
                    aria-label={t('테이블')}
                  >
                    <label>
                      {t('현재 화면 검색')}
                      <Input
                        ref={navigatorSearch}
                        type="search"
                        aria-keyshortcuts="/"
                        aria-label={t('현재 화면 검색')}
                        placeholder={t(
                          canvasView === 'overview'
                            ? '도메인·테이블·컬럼·관계 검색'
                            : '테이블·컬럼·관계 검색',
                        )}
                        value={search}
                        onChange={(event) => setSearch(event.target.value)}
                        onKeyDown={(event) => {
                          if (event.nativeEvent.isComposing || event.keyCode === 229) return;
                          if (event.key === 'Enter' && searching) {
                            event.preventDefault();
                            selectSearchResult();
                          }
                          if (event.key === 'Escape' && searching) {
                            event.preventDefault();
                            setSearch('');
                          }
                        }}
                      />
                    </label>
                    <Select
                      aria-label={t('전체 도메인')}
                      value={domain}
                      onValueChange={setDomain}
                      renderOptionLeading={(id) => {
                        const item = doc.domains.find((candidate) => candidate.id === id);
                        return item ? (
                          <span
                            className="native-domain-option-dot"
                            style={{ backgroundColor: item.color ?? '#8993a3' }}
                            aria-hidden="true"
                          />
                        ) : null;
                      }}
                    >
                      <option value="*">{t('전체 도메인')}</option>
                      <option value="">{t('미소속')}</option>
                      {doc.domains.map((item) => (
                        <option key={item.id} value={item.id}>
                          {item.name}
                        </option>
                      ))}
                    </Select>
                    {searching && (domain !== '*' || canvasScope?.filter) && (
                      <Button
                        disabled={relationArranging}
                        onClick={() => {
                          setDomain('*');
                          if (canvasScope?.filter) {
                            preserveSearch.current = true;
                            setRequestedView((previous) => ({
                              id: '__tables__',
                              nonce: (previous?.nonce ?? 0) + 1,
                            }));
                          }
                          navigatorSearch.current?.focus();
                        }}
                      >
                        {t('전체에서 찾기')}
                      </Button>
                    )}
                    <PanelSection
                      title={t('데이터 모델')}
                      defaultOpen={false}
                      open={searching || modelOpen}
                      onOpenChange={(value) => {
                        if (!searching) setModelOpen(value);
                      }}
                      count={modelCount}
                    >
                      <PanelList
                        empty={t(
                          searching
                            ? '검색 결과가 없습니다'
                            : canvasView === 'overview'
                              ? '표시할 도메인이 없습니다.'
                              : '선택한 범위에 테이블이 없습니다.',
                        )}
                      >
                        {[
                          ...doc.domains.map((item) => ({
                            id: item.id as string | null,
                            name: item.name,
                            color: item.color ?? '#8993a3',
                          })),
                          { id: null, name: t('미소속'), color: '#8993a3' },
                        ]
                          .filter(
                            (group) =>
                              (domain === '*' ||
                                (domain === '' ? group.id === null : group.id === domain)) &&
                              (tablesByDomain.has(group.id) ||
                                (group.id !== null &&
                                  (canvasView === 'overview' || canvasView === '__tables__') &&
                                  (!search.trim() || matches(group.name)))),
                          )
                          .map((group) => {
                            const members = tablesByDomain.get(group.id) ?? [];
                            return (
                              <NativeNavigatorDomain
                                key={group.id ?? '__unassigned__'}
                                name={group.name}
                                color={group.color}
                                count={members.length}
                                active={group.id !== null && selectedDomain === group.id}
                                revealKey={`${search}:${selectedTable?.id ?? ''}:${editingColumn ?? ''}`}
                                reveal={!!search.trim()}
                                onOpen={group.id === null ? undefined : () => openDomain(group.id!)}
                                openDisabled={relationArranging}
                              >
                                {members.map((table) => (
                                  <NativeNavigatorTable
                                    key={table.id}
                                    name={tableName(table.id)}
                                    active={selectedTable?.id === table.id}
                                    expanded={expandedNavigatorTables[table.id] ?? false}
                                    onExpandedChange={(expanded) =>
                                      setExpandedNavigatorTables((previous) => ({
                                        ...previous,
                                        [table.id]: expanded,
                                      }))
                                    }
                                    accent={table.color ?? group.color}
                                    columns={navigatorColumns.get(table.id) ?? []}
                                    selectedColumn={editingColumn}
                                    search={search}
                                    badge={
                                      canvasView !== '__tables__' &&
                                      canvasView !== 'overview' &&
                                      table.domainId !== canvasView
                                        ? t('참조')
                                        : undefined
                                    }
                                    onSelect={() => selectFromNavigator(table.id)}
                                    onSelectColumn={(id) => selectFromNavigator(table.id, id)}
                                  />
                                ))}
                                {!members.length && (
                                  <li className="panel-note">
                                    {t('선택한 범위에 테이블이 없습니다.')}
                                  </li>
                                )}
                              </NativeNavigatorDomain>
                            );
                          })}
                      </PanelList>
                    </PanelSection>
                    <PanelSection
                      title={t(canvasView === 'overview' ? '도메인 관계' : '테이블 관계')}
                      count={relationCount}
                      open={searching ? relationCount > 0 : relationsOpen}
                      onOpenChange={(value) => {
                        if (!searching) setRelationsOpen(value);
                      }}
                      defaultOpen={false}
                    >
                      <PanelList empty={t('표시할 관계가 없습니다.')}>
                        {canvasView === 'overview'
                          ? filteredDomainRelations.map((relation) => (
                              <PanelRow
                                key={relation.id}
                                title={relation.name}
                                meta={`${doc.domains.find((item) => item.id === relation.sourceDomainId)?.name ?? '?'} ${relation.direction === 'both' ? '↔' : '→'} ${doc.domains.find((item) => item.id === relation.targetDomainId)?.name ?? '?'}`}
                                onSelect={() => requestAction('domainRelation', relation.id)}
                              />
                            ))
                          : filteredTableRelations.map((relation) => (
                              <PanelRow
                                key={relation.id}
                                title={`${tableName(relation.targetTableId)} (PK) → ${tableName(relation.sourceTableId)} (FK)`}
                                meta={
                                  relation.physical?.name ||
                                  (logicalEnabled ? relation.logical.name : '')
                                }
                                badge={relation.physical ? 'FK' : undefined}
                                onSelect={() =>
                                  requestStructure(
                                    'patch',
                                    JSON.stringify(['tableRelations', relation.id]),
                                    relation.sourceTableId,
                                  )
                                }
                              />
                            ))}
                      </PanelList>
                    </PanelSection>
                  </aside>
                  <div
                    {...navigatorResize.separator}
                    className="native-navigator-resize"
                    aria-label={t('탐색 패널 너비')}
                    aria-controls="native-project-navigator"
                  />
                </aside>
              </div>
              <div
                className={`native-editor-workspace${inspectorOpen ? '' : ' inspector-closed'}${stackedInspector ? ' inspector-stacked' : ''}`}
                ref={workspaceRef}
                data-resizing={resizingInspector}
                style={
                  {
                    '--native-inspector-width': `${panelWidth}px`,
                    gridTemplateColumns: stackedInspector
                      ? 'minmax(0,1fr)'
                      : inspectorOpen
                        ? 'minmax(0,1fr) 6px var(--native-inspector-width)'
                        : 'minmax(0,1fr) 0px 0px',
                  } as CSSProperties
                }
              >
                <NativeERDCanvas
                  tableFocus={tableFocus}
                  key={`${userId ?? ''}:${snapshot.project.id}:recovery:${recoveryEpoch}`}
                  document={doc}
                  {...((previews.length ||
                    localEntries.entries.length ||
                    localEntries.drafts.length) &&
                  previewCache.current.shared
                    ? { optimisticSourceDocument: previewCache.current.shared }
                    : {})}
                  snapshot={snapshot}
                  {...(userId ? { userId } : {})}
                  editable={editable}
                  busy={editorBusy}
                  recoveryBusy={recoveryBusy}
                  onSave={save}
                  onArrangeSave={saveArrangement}
                  onRelationArrangeBusyChange={setRelationArranging}
                  onReload={onReload}
                  {...{
                    onCanvasScopeChange: receiveCanvasScope,
                    toolbarHost,
                    pathHost,
                    panelToggle,
                    navigatorControl,
                    selectionHost: selectedNote ? noteSelectionHost : domainSelectionHost,
                    ...(editingColumn ? { selectedColumnId: editingColumn } : {}),
                    ...(requestedView ? { requestedView } : {}),
                  }}
                  {...(projectActions
                    ? {
                        renderExportActions: (png: {
                          run: () => Promise<void>;
                          runPdf?: () => Promise<void>;
                          runSvg?: () => Promise<void>;
                          disabled: boolean;
                          busy: boolean;
                        }) => projectActions(focusIssue, png),
                      }
                    : {})}
                  pinMode={pinMode}
                  reviewFocus={reviewFocus}
                  onReviewContext={(context, source) => {
                    setReviewContext(context);
                    setReviewDocument(source);
                  }}
                  onCreatePin={(context) => {
                    if (!canComment || !userId || snapshot.project.status !== 'active') return;
                    setReviewContext(context);
                    setDraftPin({ ...context, nonce: Date.now() });
                    setReviewFocus(null);
                    setPinMode(false);
                    setCommentsOpen(true);
                  }}
                  pins={
                    userId && reviewDocument ? (
                      <CommentPins
                        threads={threads}
                        document={reviewDocument}
                        viewId={reviewContext.viewId}
                        {...(reviewContext.visibleObjectIds
                          ? { visibleObjectIds: reviewContext.visibleObjectIds }
                          : {})}
                        memberColors={Object.fromEntries(
                          members.map((member) => [member.id, member.color ?? '#4169e1']),
                        )}
                        onOpen={focusThread}
                      />
                    ) : undefined
                  }

                  mode={mode}
                  inspectorHost={canvasSettingsHost}
                  routeInspectorHost={routeInspectorHost}
                  routeInspectorActive={inspectorOpen && inspectorTab === 'properties'}
                  inspectorOpen={inspectorOpen}
                  onToggleInspector={() => setInspectorOpen((value) => !value)}
                  onOpenIssues={() => setIssuesOpen(true)}
                  recoveryOpen={draftRecoveryOpen}
                  {...(userId
                    ? { onOpenRecovery: () => setDraftRecoveryOpen((value) => !value) }
                    : {})}
                  onCreate={toolbarCreate}
                  {...{ onRequestStructure: requestStructure, onRequestAction: requestAction }}
                  onModeChange={setMode}
                  onViewChange={(id) => {
                    setCanvasView(id);
                    setDomainRelationCreation(null);
                    setSelected(null);
                    setSelectedDomain(null);
                    setEditingColumn(null);
                    setEditingConstraint(null);
                    setCreateRequest(null);
                    if (!preserveSearch.current) setSearch('');
                    preserveSearch.current = false;
                    setDomain('*');
                    setInspectorTab(id === 'overview' ? 'domains' : 'properties');
                  }}
                  {...(selectedTable ? { selectedTableId: selectedTable.id } : {})}
                  {...(selectedDomain ? { selectedDomainId: selectedDomain } : {})}
                  {...(recovered?.kind === 'canvas'
                    ? { recoverySelection: recovered.selection }
                    : {})}
                  onSelectDomain={(id) => {
                    leaveRecoveredSelection();
                    setSelectedDomain(id);
                    setInspectorOpen(true);
                    setInspectorTab('domains');
                    setDomainCreation(0);
                    setSelectedDomainRelation(null);
                  }}
                  onSelect={(tableId, columnId) => {
                    leaveRecoveredSelection();
                    setSelectedDomain(null);
                    setSelected(tableId);
                    setCreateRequest(null);
                    setEditingConstraint(null);
                    setInspectorOpen(true);
                    setInspectorTab('properties');
                    setEditingColumn(columnId ?? null);
                    setDomain('*');
                    setSearch('');
                  }}
                />
                <div
                  className="native-inspector-resize"
                  role="separator"
                  aria-label={t('속성 패널 너비')}
                  aria-orientation="vertical"
                  aria-valuenow={Math.round(panelWidth)}
                  aria-valuemin={panelBounds.min}
                  aria-valuemax={panelBounds.max}
                  tabIndex={inspectorOpen && !stackedInspector ? 0 : -1}
                  hidden={!inspectorOpen || stackedInspector}
                  {...inspectorResize}
                />
                <aside
                  className="native-editor-inspector inspector-shell inspector"
                  aria-label={t('속성 패널')}
                  id="native-canvas-inspector"
                  inert={!inspectorOpen}
                  aria-hidden={!inspectorOpen}
                >
                  <div className="inspector-topbar">
                    <div className="inspector-place">
                      <span>
                        {canvasView === 'overview' || canvasView === '__tables__'
                          ? 'VIEW'
                          : 'DOMAIN'}
                      </span>
                      <strong title={currentViewName}>{currentViewName}</strong>
                    </div>
                    {(selectedTable ||
                      selectedDomain ||
                      selectedNote ||
                      selectedRelation ||
                      selectedDomainRelation) && (
                      <div className="inspector-selection">
                        <span className="selection-kind">
                          {t(
                            selectedNote
                              ? '메모'
                              : selectedRelation || selectedDomainRelation
                                ? '관계'
                                : selectedDomain
                                  ? '도메인'
                                  : '테이블',
                          )}
                        </span>
                        {selectedTable &&
                          !selectedNote &&
                          !selectedRelation &&
                          !selectedDomainRelation &&
                          !selectedDomain && (
                            <span
                              className="selection-domain-dot"
                              role="img"
                              aria-label={`${t('소속 도메인')}: ${selectedTableDomain?.name ?? t('미소속')}`}
                              title={`${t('소속 도메인')}: ${selectedTableDomain?.name ?? t('미소속')}`}
                              style={{ backgroundColor: selectedTableDomain?.color ?? '#8993a3' }}
                            />
                          )}
                        <strong>
                          {selectedNote
                            ? selectedNote.text.slice(0, 80) || t('메모')
                            : selectedRelation
                              ? (logicalEnabled && selectedRelation.logical.name) ||
                                selectedRelation.physical?.name ||
                                t('관계')
                              : selectedDomainRelation
                                ? doc.domainRelations.find(
                                    (relation) => relation.id === selectedDomainRelation,
                                  )?.name
                                : selectedDomain
                                  ? doc.domains.find((item) => item.id === selectedDomain)?.name
                                  : tableName(selectedTable!.id)}
                        </strong>
                        <IconButton
                          aria-label={t('선택 해제')}
                          onClick={() => {
                            leaveRecoveredSelection();
                            setSelected(null);
                            setSelectedDomain(null);
                            setEditingColumn(null);
                            setSelectedDomainRelation(null);
                            setSelectedTableRelation(null);
                          }}
                        >
                          ×
                        </IconButton>
                      </div>
                    )}
                  </div>
                  <div className="native-canvas-settings-host" ref={setCanvasSettingsHost} />
                  <div
                    className="native-inspector-panel"
                    role="tabpanel"
                    id={`${snapshot.project.id}-domains`}
                    aria-label={t('도메인')}
                    hidden={inspectorTab !== 'domains'}
                  >
                    {!selectedDomain && (
                      <>
                        <div className="panel-empty">
                          <strong>{t('도메인 맵')}</strong>
                          <p>
                            {t(
                              '카드를 선택하면 이름·설명·색상과 연결된 관계를 여기에서 편집합니다.',
                            )}
                          </p>
                        </div>
                        <div className="panel-summary">
                          <span>
                            {t('도메인')} {doc.domains.length}
                          </span>
                          <span>
                            {t('관계')} {doc.domainRelations.length}
                          </span>
                        </div>
                      </>
                    )}
                    <NativeDomainEditor
                      key={`domains:${userId ?? ''}:${snapshot.project.id}:recovery:${recoveryEpoch}:create:${domainCreation}`}
                      document={doc}
                      snapshot={snapshot}
                      {...(userId ? { userId } : {})}
                      editable={editable}
                      busy={editorBusy}
                      onSave={save}
                      {...(selectedDomain ? { selectedDomainId: selectedDomain } : {})}
                      {...(selectedTable ? { selectedTableId: selectedTable.id } : {})}
                      {...(recovered?.kind === 'domain'
                        ? { initialAction: recovered.action }
                        : domainCreation
                          ? { initialAction: 'create' as const }
                          : {})}
                      onSelectDomain={(id) => {
                        leaveRecoveredSelection();
                        setSelectedDomain(id);
                        setInspectorOpen(true);
                        setInspectorTab('domains');
                        setDomainCreation(0);
                      }}
                    />
                    {(canvasView === 'overview' || selectedDomainRelation) && (
                      <NativeDomainRelationEditor
                        allowCreate={canvasView === 'overview'}
                        key={`domain-relation:${selectedDomainRelation ?? ''}:create:${domainRelationCreation ?? ''}`}
                        document={doc}
                        editable={editable}
                        {...(selectedDomainRelation ? { selectedId: selectedDomainRelation } : {})}
                        {...(domainRelationCreation
                          ? {
                              initialAction: 'create' as const,
                              sourceDomainId: domainRelationCreation,
                            }
                          : {})}
                        {...(userId
                          ? { context: { userId, snapshot, busy: editorBusy, onSave: save } }
                          : {})}
                      />
                    )}
                    <div
                      ref={setDomainSelectionHost}
                      className="native-selection-host"
                      data-node-id={selectedCanvasNode?.id}
                    />
                    {selectedDomain && (
                      <>
                        <div className="actions">
                          <Button
                            disabled={relationArranging}
                            onClick={() => openDomain(selectedDomain)}
                          >
                            {t('도메인 열기')}
                          </Button>
                          {canvasView === 'overview' && (
                            <Button
                              disabled={!editable || editorBusy}
                              onClick={() => requestAction('createDomainRelation', selectedDomain)}
                            >
                              {t('+ 도메인 관계')}
                            </Button>
                          )}
                        </div>
                        <PanelSection
                          title={t('연결된 도메인 관계')}
                          count={
                            doc.domainRelations.filter(
                              (relation) =>
                                relation.sourceDomainId === selectedDomain ||
                                relation.targetDomainId === selectedDomain,
                            ).length
                          }
                          defaultOpen
                        >
                          <PanelList empty={t('표시할 관계가 없습니다.')}>
                            {doc.domainRelations
                              .filter(
                                (relation) =>
                                  relation.sourceDomainId === selectedDomain ||
                                  relation.targetDomainId === selectedDomain,
                              )
                              .map((relation) => (
                                <PanelRow
                                  key={relation.id}
                                  title={relation.name}
                                  meta={`${doc.domains.find((item) => item.id === relation.sourceDomainId)?.name ?? '?'} ${relation.direction === 'both' ? '↔' : '→'} ${doc.domains.find((item) => item.id === relation.targetDomainId)?.name ?? '?'}`}
                                  active={selectedDomainRelation === relation.id}
                                  onSelect={() => requestAction('domainRelation', relation.id)}
                                />
                              ))}
                          </PanelList>
                        </PanelSection>
                      </>
                    )}
                  </div>
                  <div className="native-project-content" aria-label={t('설계 조회')}>
                    <section
                      className="native-table-detail native-inspector-panel"
                      ref={tablePanel}
                      role="tabpanel"
                      id={`${snapshot.project.id}-properties`}
                      aria-label={t('속성')}
                      hidden={inspectorTab !== 'properties'}
                      aria-live="polite"
                    >
                      {selectedNote && (
                        <div
                          ref={setNoteSelectionHost}
                          className="native-selection-host"
                          data-node-id={selectedCanvasNode?.id}
                          data-selection-kind="note"
                          data-object-id={selectedNote.id}
                        />
                      )}
                      <div ref={setRouteInspectorHost} className="native-route-inspector-host" />
                      {selectedRelation && (
                        <NativeTableRelationInspector
                          document={doc}
                          relation={selectedRelation}
                          {...(editable
                            ? {
                                context: {
                                  userId: userId!,
                                  snapshot,
                                  busy: editorBusy,
                                  onSave: save,
                                },
                                onDelete: () =>
                                  requestStructure(
                                    'delete',
                                    JSON.stringify(['tableRelations', selectedRelation.id]),
                                    selectedRelation.sourceTableId,
                                  ),
                              }
                            : {})}
                        />
                      )}
                      {editable && recovered?.kind === 'advanced' && selectedTable && (
                        <NativeAdvancedEditor
                          key={`advanced-recovery:${recoveryEpoch}`}
                          context={{ userId: userId!, snapshot, busy: editorBusy, onSave: save }}
                          document={doc}
                          table={selectedTable}
                          initialSelection={recovered.selection}
                        />
                      )}
                      {editable &&
                        recovered?.kind !== 'advanced' &&
                        (createRequest || recovered?.kind === 'structure') && (
                          <div
                            className="native-contextual-editor"
                            key={`structure:${createRequest?.nonce ?? 0}:${recoveryEpoch}`}
                          >
                            <NativeStructureEditor
                              focused
                              {...(createRequest?.values
                                ? { initialValues: createRequest.values }
                                : {})}
                              key={`${userId}:${snapshot.project.id}:recovery:${recoveryEpoch}:create:${createRequest?.nonce ?? 0}`}
                              context={{
                                userId: userId!,
                                snapshot,
                                busy: editorBusy,
                                onSave: save,
                              }}
                              document={doc}
                              {...(recovered?.kind === 'structure'
                                ? {
                                    initialSelection: recovered.selection,
                                    ...(recovered.tableId &&
                                    doc.tables?.find((table) => table.id === recovered.tableId)
                                      ? {
                                          table: doc.tables.find(
                                            (table) => table.id === recovered.tableId,
                                          )!,
                                        }
                                      : {}),
                                  }
                                : createRequest
                                  ? {
                                      initialSelection: {
                                        action: createRequest.action,
                                        target: createRequest.target ?? '',
                                      },
                                      ...(selectedTable ? { table: selectedTable } : {}),
                                    }
                                  : selectedTable
                                    ? { table: selectedTable }
                                    : {})}
                            />
                            <Button
                              onClick={() => {
                                leaveRecoveredSelection();
                                setCreateRequest(null);
                              }}
                            >
                              {t('편집 닫기')}
                            </Button>
                          </div>
                        )}
                      {focusedReview && (
                        <section aria-label={t('리뷰')}>
                          <h3>{t('리뷰')}</h3>
                          {focusedReview.messages.map((item) => (
                            <p key={item.id}>{item.body}</p>
                          ))}
                        </section>
                      )}
                      {!selectedTable && !createRequest && !selectedNote && !selectedRelation && (
                        <>
                          <div className="panel-empty">
                            <strong>{currentViewName}</strong>
                            <p>
                              {t('테이블을 선택하면 이름·컬럼·연결된 관계를 여기에서 편집합니다.')}
                            </p>
                          </div>
                          <div className="panel-summary">
                            <span>
                              {t('테이블')} {outline.tables.length}
                            </span>
                            <span>
                              {t('관계')} {outline.relations.length}
                            </span>
                            <span>ENUM {(doc.enums ?? []).length}</span>
                          </div>
                          {editable && (
                            <NativeStructureEditor
                              focused
                              defaultOpen={false}
                              key={`new-table:${userId}:${snapshot.project.id}:${recoveryEpoch}`}
                              context={{
                                userId: userId!,
                                snapshot,
                                busy: editorBusy,
                                onSave: save,
                              }}
                              document={doc}
                              initialSelection={{ action: 'table', target: '' }}
                            />
                          )}
                        </>
                      )}
                      {selectedTable && (
                        <>
                          <PanelSection title={t('기본 정보')} defaultOpen>
                            <NativeTableDomainSelect
                              key={`${userId}:${snapshot.project.id}:${selectedTable.id}`}
                              document={doc}
                              tableId={selectedTable.id}
                              editable={editable}
                              onSave={(commands) =>
                                save(commands, {
                                  version: snapshot.project.version,
                                  sequence: snapshot.sequence,
                                  databaseRevision: snapshot.project.databaseRevision,
                                })
                              }
                            />
                            {editable ? (
                              <>
                                <NativePropertyEditor
                                  key={`${userId}:${snapshot.project.id}:${selectedTable.id}:table:${snapshot.project.databaseRevision}:recovery:${recoveryEpoch}`}
                                  table={selectedTable}
                                  mode={mode}
                                  userId={userId!}
                                  snapshot={snapshot}
                                  busy={editorBusy}
                                  onSave={save}
                                />
                              </>
                            ) : (
                              <>
                                <strong>{tableName(selectedTable.id)}</strong>
                                <PanelSection
                                  key={selectedTable.id}
                                  title={t('설명')}
                                  defaultOpen={false}
                                >
                                  <p>
                                    {mode === 'physical'
                                      ? selectedTable.physical.comment
                                      : selectedTable.logical.definition}
                                  </p>
                                </PanelSection>
                              </>
                            )}
                          </PanelSection>
                          <PanelSection
                            title={t('컬럼')}
                            className="native-inspector-columns"
                            count={selectedRows.length}
                            defaultOpen
                          >
                            <PanelList empty={t('컬럼이 없습니다.')}>
                              {selectedRows.map(({ column, type, keys }) => (
                                <Fragment key={column.id}>
                                  <PanelRow
                                    className={
                                      columnDrop === column.id
                                        ? 'table-column-drop'
                                        : columnDrag === column.id
                                          ? 'table-column-dragging'
                                          : ''
                                    }
                                    drag={{
                                      draggable: editable && !editorBusy,
                                      onDragStart: (event) => {
                                        draggingColumn.current = column.id;
                                        setColumnDrag(column.id);
                                        event.dataTransfer.effectAllowed = 'move';
                                        event.dataTransfer.setData('text/plain', column.id);
                                      },
                                      onDragOver: (event) => {
                                        if (editable && !editorBusy && draggingColumn.current) {
                                          event.preventDefault();
                                          event.dataTransfer.dropEffect = 'move';
                                          setColumnDrop(column.id);
                                        }
                                      },
                                      onDrop: (event) => {
                                        event.preventDefault();
                                        if (draggingColumn.current)
                                          reorderColumns(draggingColumn.current, column.id);
                                        draggingColumn.current = null;
                                        setColumnDrag(null);
                                        setColumnDrop(null);
                                      },
                                      onDragEnd: () => {
                                        draggingColumn.current = null;
                                        setColumnDrag(null);
                                        setColumnDrop(null);
                                      },
                                      onDragLeave: () => setColumnDrop(null),
                                    }}
                                    action={
                                      <button
                                        type="button"
                                        className="column-drag-handle"
                                        aria-label={t('컬럼 순서 변경')}
                                        title={t('드래그하거나 위/아래 방향키로 순서 변경')}
                                        disabled={!editable || editorBusy}
                                        onKeyDown={(event) => {
                                          const step =
                                            event.key === 'ArrowUp'
                                              ? -1
                                              : event.key === 'ArrowDown'
                                                ? 1
                                                : 0;
                                          if (!step) return;
                                          event.preventDefault();
                                          const peers = (doc.columns ?? []).filter(
                                            (item) => item.tableId === selectedTable.id,
                                          );
                                          const target =
                                            peers[
                                              peers.findIndex((item) => item.id === column.id) +
                                                step
                                            ];
                                          if (target) reorderColumns(column.id, target.id);
                                        }}
                                      >
                                        ⠿
                                      </button>
                                    }
                                    title={
                                      <span title={columnName(column.id)}>
                                        {columnName(column.id)}
                                      </span>
                                    }
                                    meta={<span title={type}>{type || '—'}</span>}
                                    badge={keys || undefined}
                                    active={editingColumn === column.id}
                                    expanded={editingColumn === column.id}
                                    controls={`native-column-${column.id}`}
                                    onSelect={() => {
                                      leaveRecoveredSelection();
                                      setEditingColumn(
                                        editingColumn === column.id ? null : column.id,
                                      );
                                    }}
                                  />
                                  <PanelListDetail
                                    open={editingColumn === column.id}
                                    id={`native-column-${column.id}`}
                                  >
                                    {editable ? (
                                      <>
                                        <NativePropertyEditor
                                          key={`${column.id}:${recoveryEpoch}`}
                                          table={selectedTable}
                                          column={column}
                                          mode={mode}
                                          userId={userId!}
                                          snapshot={snapshot}
                                          busy={editorBusy}
                                          onSave={save}
                                        />
                                        <div className="actions native-column-actions">
                                          <Button
                                            variant="danger"
                                            disabled={editorBusy}
                                            onClick={() =>
                                              requestStructure(
                                                'delete',
                                                JSON.stringify(['columns', column.id]),
                                                selectedTable.id,
                                              )
                                            }
                                          >
                                            {t('컬럼 삭제')}
                                          </Button>
                                        </div>
                                      </>
                                    ) : (
                                      <dl className="native-column-summary">
                                        {mode === 'physical' ? (
                                          <>
                                            <dt>NULL</dt>
                                            <dd>
                                              {column.physical.nullable
                                                ? t('NULL 허용')
                                                : 'NOT NULL'}
                                            </dd>
                                            <dt>{t('기본값')}</dt>
                                            <dd>
                                              {nativeDefaultDisplay(
                                                column.physical.defaultValue,
                                                doc,
                                              ) || '—'}
                                            </dd>
                                            <dt>{t('생성')}</dt>
                                            <dd>
                                              {nativeGenerationDisplay(
                                                column.physical.generation,
                                                doc,
                                              ) || '—'}
                                            </dd>
                                          </>
                                        ) : (
                                          <>
                                            <dt>{t('필수')}</dt>
                                            <dd>{column.logical.required ? '✓' : '—'}</dd>
                                          </>
                                        )}
                                        <dt>{t('설명')}</dt>
                                        <dd>
                                          {(mode === 'physical'
                                            ? column.physical.comment
                                            : column.logical.definition) || '—'}
                                        </dd>
                                      </dl>
                                    )}
                                  </PanelListDetail>
                                </Fragment>
                              ))}
                            </PanelList>
                            {editable && (
                              <Button
                                disabled={editorBusy}
                                onClick={() =>
                                  setCreateRequest((previous) => ({
                                    action: 'column',
                                    nonce: (previous?.nonce ?? 0) + 1,
                                  }))
                                }
                              >
                                {t('컬럼 추가')} ›
                              </Button>
                            )}
                          </PanelSection>
                          <PanelSection
                            title={t('키 · PK / UNIQUE')}
                            count={selectedTableKeys.length}
                          >
                            <PanelList empty={t('키가 없습니다.')}>
                              {selectedTableKeys.map((key) => (
                                <Fragment key={key.id}>
                                  <PanelRow
                                    title={key.name || (key.kind === 'primary' ? 'PK' : 'UNIQUE')}
                                    meta={`${key.columnIds.map(columnName).join(', ')}${key.deferrable ? ` · DEFERRABLE ${key.deferrable.initially}` : ''}${key.nullsNotDistinct ? ' · NULLS NOT DISTINCT' : ''}`}
                                    badge={key.kind === 'primary' ? 'PK' : 'UNIQUE'}
                                    active={editingConstraint === key.id}
                                    expanded={editingConstraint === key.id}
                                    controls={`native-key-${key.id}`}
                                    onSelect={() =>
                                      setEditingConstraint(
                                        editingConstraint === key.id ? null : key.id,
                                      )
                                    }
                                  />
                                  <PanelListDetail
                                    id={`native-key-${key.id}`}
                                    open={editingConstraint === key.id}
                                  >
                                    {editable && (
                                      <>
                                        <NativeStructureEditor
                                          focused
                                          context={{
                                            userId: userId!,
                                            snapshot,
                                            busy: editorBusy,
                                            onSave: save,
                                          }}
                                          document={doc}
                                          table={selectedTable}
                                          initialSelection={{
                                            action: 'patch',
                                            target: JSON.stringify(['keys', key.id]),
                                          }}
                                        />
                                        <Button
                                          variant="danger"
                                          disabled={editorBusy}
                                          onClick={() =>
                                            requestStructure(
                                              'delete',
                                              JSON.stringify(['keys', key.id]),
                                              selectedTable.id,
                                            )
                                          }
                                        >
                                          {t('키 삭제')}
                                        </Button>
                                      </>
                                    )}
                                  </PanelListDetail>
                                </Fragment>
                              ))}
                            </PanelList>
                            {editable && (
                              <Button
                                disabled={
                                  editorBusy ||
                                  !(doc.columns ?? []).some(
                                    (item) =>
                                      item.tableId === selectedTable.id && item.scope !== 'logical',
                                  )
                                }
                                onClick={() => requestStructure('key', '', selectedTable.id)}
                              >
                                {t('+ 키 추가')}
                              </Button>
                            )}
                          </PanelSection>
                          <PanelSection
                            title={t('테이블 관계')}
                            count={selectedTableRelations.length}
                          >
                            <PanelList empty={t('표시할 관계가 없습니다.')}>
                              {selectedTableRelations.map((relation) => {
                                const source = relation.sourceTableId === selectedTable.id;
                                const otherId = source
                                  ? relation.targetTableId
                                  : relation.sourceTableId;
                                const otherColumn = source
                                  ? relation.physical?.targetColumnIds[0]
                                  : relation.physical?.sourceColumnIds[0];
                                const jumpLabel = t('{name} 테이블로 이동', {
                                  name: tableName(otherId),
                                });
                                const otherScope = tablesById.get(otherId)?.scope;
                                return (
                                  <Fragment key={relation.id}>
                                    <PanelRow
                                      title={`${tableName(relation.targetTableId)} (PK) → ${tableName(relation.sourceTableId)} (FK)`}
                                      meta={
                                        logicalEnabled
                                          ? `${relation.logical.name}${relation.physical ? ` · ${relation.physical.name}` : ''}`
                                          : (relation.physical?.name ?? '')
                                      }
                                      badge={relation.physical ? 'FK' : undefined}
                                      active={editingConstraint === relation.id}
                                      expanded={editingConstraint === relation.id}
                                      controls={`native-related-${relation.id}`}
                                      action={
                                        otherId !== selectedTable.id &&
                                        (otherScope === 'both' || otherScope === mode) ? (
                                          <IconButton
                                            variant="ghost"
                                            aria-label={jumpLabel}
                                            tooltip={jumpLabel}
                                            disabled={relationArranging}
                                            onClick={() =>
                                              selectFromNavigator(otherId, otherColumn)
                                            }
                                          >
                                            ↗
                                          </IconButton>
                                        ) : undefined
                                      }
                                      onSelect={() =>
                                        setEditingConstraint(
                                          editingConstraint === relation.id ? null : relation.id,
                                        )
                                      }
                                    />
                                    <PanelListDetail
                                      id={`native-related-${relation.id}`}
                                      open={editingConstraint === relation.id}
                                    >
                                      <NativeTableRelationInspector
                                        document={doc}
                                        relation={relation}
                                        {...(editable
                                          ? {
                                              context: {
                                                userId: userId!,
                                                snapshot,
                                                busy: editorBusy,
                                                onSave: save,
                                              },
                                              onDelete: () =>
                                                requestStructure(
                                                  'delete',
                                                  JSON.stringify(['tableRelations', relation.id]),
                                                  selectedTable.id,
                                                ),
                                            }
                                          : {})}
                                      />
                                    </PanelListDetail>
                                  </Fragment>
                                );
                              })}
                            </PanelList>
                            {editable && (
                              <Button
                                disabled={editorBusy}
                                onClick={() => requestStructure('foreignKey', '', selectedTable.id)}
                              >
                                {t('+ 테이블 관계 추가')}
                              </Button>
                            )}
                          </PanelSection>
                          {editable && recovered?.kind !== 'advanced' && (
                            <NativeAdvancedEditor
                              key={`advanced:${userId}:${snapshot.project.id}:${selectedTable.id}`}
                              context={{
                                userId: userId!,
                                snapshot,
                                busy: editorBusy,
                                onSave: save,
                              }}
                              document={doc}
                              table={selectedTable}
                            />
                          )}
                          <NativeDesignDetails document={doc} table={selectedTable} mode={mode} />
                        </>
                      )}
                      {editable && selectedTable && (
                        <Button
                          variant="danger"
                          disabled={editorBusy}
                          className="danger"
                          onClick={() =>
                            setCreateRequest((previous) => ({
                              action: 'delete',
                              target: JSON.stringify(['tables', selectedTable.id]),
                              nonce: (previous?.nonce ?? 0) + 1,
                            }))
                          }
                        >
                          {t('테이블 삭제')}
                        </Button>
                      )}
                    </section>
                  </div>
                </aside>
              </div>
              {userId && reviewDocument && (
                <div
                  data-open={commentsOpen}
                  data-resizing={commentsResizing}
                  aria-hidden={!commentsOpen}
                  inert={!commentsOpen}
                  className="comments-container"
                  style={{ '--comments-panel-width': `${commentsWidth}px` } as CSSProperties}
                >
                  {commentsOpen && (
                    <PinPanelResizer
                      width={commentsWidth}
                      onWidthChange={setCommentsWidth}
                      onResizingChange={setCommentsResizing}
                    />
                  )}
                  <CommentsPanel
                    key={`${userId}:${snapshot.project.id}`}
                    readOnly={!canComment || snapshot.project.status !== 'active'}
                    workspaceId={snapshot.project.workspaceId}
                    projectId={snapshot.project.id}
                    userId={userId}
                    document={reviewDocument}
                    context={reviewContext}
                    activeThreadId={reviewFocus?.id ?? null}
                    onThreads={setThreads}
                    onMembers={setMembers}
                    onNavigate={focusThread}
                    onClose={() => {
                      setCommentsOpen(false);
                      setDraftPin(null);
                      setPinMode(false);
                    }}
                    onCancelPinDraft={() => setDraftPin(null)}
                    {...(draftPin ? { draftTarget: draftPin } : {})}
                  />
                </div>
              )}
            </div>
          </>
        )}
      </main>
    </NativeLogicalModeProvider>
  );
}
