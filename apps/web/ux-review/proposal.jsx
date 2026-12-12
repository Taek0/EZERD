import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { nativeColumnTypeDisplay } from '@ezerd/model';
import { NativeCanvasScene } from '../src/features/projects/NativeCanvasScene';
import { nativeCanvasScene } from '../src/features/projects/native-canvas-scene';
import { nativeInspectorMatches } from '../src/features/projects/native-inspector-state';
import { all, project } from './sample';

const paths = {
  search: 'M17 17l5 5 M19 11a8 8 0 1 1-16 0 8 8 0 0 1 16 0',
  fit: 'M3 9V4h6 M15 4h6v5 M21 15v5h-6 M9 20H3v-5',
  table: 'M3 4h18v16H3z M3 10h18 M3 15h18 M10 10v10',
  nav: 'M3 4h18v16H3z M10 4v16',
  props: 'M3 4h18v16H3z M14 4v16',
  undo: 'M9 5l-6 6 6 6 M3 11h11q7 0 7 8',
  arrow: 'M5 12h14 M12 5l7 7-7 7',
  back: 'M19 12H5 M12 5l-7 7 7 7',
  cross: 'M6 6l12 12 M18 6L6 18',
  edit: 'M4 16L16 4l4 4L8 20H4z M14 6l4 4',
};
function Icon({ name }) {
  return (
    <svg
      width="17"
      height="17"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={paths[name]} />
    </svg>
  );
}
function Tool({ icon, label, ...props }) {
  return (
    <button className="ux-btn" title={label} aria-label={label} {...props}>
      <Icon name={icon} />
    </button>
  );
}
const noop = () => {};
function Board({
  doc,
  view,
  mode,
  selected,
  choose,
  scope,
  focus,
  setFocus,
  relation,
  follow,
  edit,
}) {
  const drawn = useMemo(() => nativeCanvasScene(doc, view, mode), [doc, view, mode]);
  const surface = useRef(null);
  const drag = useRef(null);
  const gesture = useRef(null);
  const actions = useRef({ begin: noop, preserve: noop, savePlacement: noop, zoom: 1 });
  const [camera, setCamera] = useState({ x: 0, y: 0, z: 1 });
  const { x, y, z } = camera;
  function fit(target) {
    const rect = surface.current.getBoundingClientRect();
    const nodes = drawn.nodes.filter((n) => !target || n.objectId === target);
    if (!nodes.length) return;
    // A route and its label can extend well beyond both end tables.
    if (!target)
      for (const group of surface.current.querySelectorAll('[data-relation-id]')) {
        nodes.push(group.getBBox());
      }
    const left = Math.min(...nodes.map((n) => n.x)),
      top = Math.min(...nodes.map((n) => n.y));
    const width = Math.max(...nodes.map((n) => n.x + n.width)) - left;
    const height = Math.max(...nodes.map((n) => n.y + n.height)) - top;
    const zoom = Math.max(
      0.1,
      Math.min(target ? 1.12 : 1, (rect.width - 44) / width, (rect.height - 100) / height),
    );
    setCamera({
      x: (rect.width - width * zoom) / 2 - left * zoom,
      y: (rect.height - 54 - height * zoom) / 2 - top * zoom,
      z: zoom,
    });
  }
  useLayoutEffect(() => {
    const observer = new ResizeObserver(() => fit(focus?.id));
    observer.observe(surface.current);
    fit(focus?.id);
    return () => observer.disconnect();
  }, [drawn, focus]);
  function zoom(next) {
    const rect = surface.current.getBoundingClientRect();
    const cx = rect.width / 2,
      cy = (rect.height - 54) / 2;
    const scale = Math.max(0.15, Math.min(2, next));
    setCamera({ x: cx - ((cx - x) * scale) / z, y: cy - ((cy - y) * scale) / z, z: scale });
  }
  function stop() {
    drag.current = null;
  }
  return (
    <section
      className="ux-board"
      aria-label="설계 캔버스"
      ref={surface}
      style={{
        backgroundSize: 24 * z + 'px ' + 24 * z + 'px',
        backgroundPosition: x + 'px ' + y + 'px',
      }}
      onPointerDown={(e) => {
        if (e.target !== e.currentTarget || e.button !== 0) return;
        drag.current = { dx: e.clientX - x, dy: e.clientY - y };
        e.currentTarget.setPointerCapture(e.pointerId);
      }}
      onPointerMove={(e) => {
        if (drag.current)
          setCamera({ x: e.clientX - drag.current.dx, y: e.clientY - drag.current.dy, z });
      }}
      onPointerUp={stop}
      onPointerCancel={stop}
      onLostPointerCapture={stop}
    >
      <div
        className="native-erd-world canvas-world"
        style={{ transform: 'translate(' + x + 'px,' + y + 'px) scale(' + z + ')' }}
      >
        <NativeCanvasScene
          base={doc}
          sharedSource={doc}
          drawn={drawn}
          mode={mode}
          effectiveView={view}
          selectedTableId={selected.table}
          selectedColumnId={selected.column}
          selectedNode={null}
          selectedRelationId={relation}
          onSelectRelation={follow}
          onSelect={choose}
          onOpenDomain={scope}
          onSelectDomain={scope}
          actions={actions}
          gesture={gesture}
          setSelectedNode={noop}
          setSelectedDomainRelation={noop}
          onEdit={({ tableId, columnId, field }) =>
            field === 'name' ? edit(tableId, columnId) : choose(tableId, columnId)
          }
        />
      </div>
      <div className="ux-camera">
        <button aria-label="축소" onClick={() => zoom(z / 1.2)}>
          −
        </button>
        <button title="100%로 보기" onClick={() => zoom(1)}>
          {Math.round(z * 100)}%
        </button>
        <button aria-label="확대" onClick={() => zoom(z * 1.2)}>
          ＋
        </button>
        <button
          onClick={() => {
            setFocus(null);
            fit();
          }}
        >
          <Icon name="fit" />
          화면 맞춤
        </button>
      </div>
    </section>
  );
}

function Rename({ target, mode, others, cancel, apply }) {
  const modal = useRef(null);
  const [name, setName] = useState(target[mode].name);
  const clean = name.trim();
  const conflict = others.some(
    (o) => o.id !== target.id && o[mode].name.toLowerCase() === clean.toLowerCase(),
  );
  useEffect(() => {
    modal.current.showModal();
    modal.current.querySelector('input').select();
  }, []);
  return (
    <dialog
      ref={modal}
      className="ux-dialog ux-rename"
      aria-labelledby="rename-title"
      onCancel={cancel}
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (clean && !conflict) apply(clean);
        }}
      >
        <h2 id="rename-title">{target.tableId ? '컬럼' : '테이블'} 이름 변경</h2>
        <label>
          {mode === 'physical' ? '물리명' : '논리명'}
          <input value={name} onChange={(e) => setName(e.target.value)} maxLength={28} />
        </label>
        <p role="status">
          {conflict
            ? '이미 사용 중인 이름입니다.'
            : !clean
              ? '이름을 입력하세요.'
              : '이 목업에서만 변경됩니다.'}
        </p>
        <div className="ux-row">
          <button type="button" className="ux-btn" onClick={cancel}>
            취소
          </button>
          <button
            className="ux-btn ux-primary"
            disabled={!clean || conflict || clean === target[mode].name}
          >
            적용
          </button>
        </div>
      </form>
    </dialog>
  );
}

export function Proposal({ history, setHistory, leave }) {
  const doc = history.at(-1);
  const [mode, setMode] = useState('physical');
  const [view, setView] = useState(all);
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState({ table: 'orders' });
  const [focus, setFocus] = useState(null);
  const [relation, setRelation] = useState(null);
  const [editing, setEditing] = useState(false);
  const [notice, setNotice] = useState('');
  const [cursor, setCursor] = useState(0);
  const input = useRef(null);
  const pendingFocus = useRef(false);
  const results = useRef(null);
  const narrow = () => window.matchMedia('(max-width: 980px)').matches;
  const [left, setLeft] = useState(() => !narrow());
  const [right, setRight] = useState(() => !narrow());
  const table = doc.tables.find((t) => t.id === selected.table);
  const columns = doc.columns.filter((c) => c.tableId === table?.id);
  const column = columns.find((c) => c.id === selected.column);
  const domain = doc.domains.find((d) => d.id === view);
  const owner = doc.domains.find((d) => d.id === table?.domainId);
  const related = doc.tableRelations.filter((r) =>
    [r.sourceTableId, r.targetTableId].includes(table?.id),
  );
  const visible = doc.tables.filter((t) => !domain || t.domainId === view);
  const searching = !!query.trim();
  const options = visible.flatMap((t) => {
    const rows = [];
    if (nativeInspectorMatches(query, t.physical.name, t.logical.name)) rows.push({ t, item: t });
    if (searching)
      for (const c of doc.columns.filter((c) => c.tableId === t.id))
        if (nativeInspectorMatches(query, c.physical.name, c.logical.name))
          rows.push({ t, item: c });
    return rows;
  });
  if (searching)
    for (const r of doc.tableRelations) {
      const t = visible.find((t) => t.id === r.sourceTableId);
      const target = visible.find((t) => t.id === r.targetTableId);
      if (t && target && nativeInspectorMatches(query, r.physical.name, r.logical.name))
        options.push({ t, item: r, target });
    }
  const active = Math.min(cursor, Math.max(0, options.length - 1));
  function openSearch() {
    setLeft(true);
    if (narrow()) setRight(false);
    if (input.current) input.current.select();
    else pendingFocus.current = true;
  }
  useLayoutEffect(() => {
    if (left && pendingFocus.current) {
      input.current.select();
      pendingFocus.current = false;
    }
  }, [left]);
  useEffect(() => {
    const mq = window.matchMedia('(max-width: 980px)');
    const resize = () => {
      setLeft(!mq.matches);
      setRight(!mq.matches);
    };
    function keys(e) {
      if (document.querySelector('dialog[open]') || e.isComposing) return;
      if (e.key === '/' && !e.target.closest('input,textarea,select')) {
        e.preventDefault();
        openSearch();
      }
      if (e.key === 'Escape' && mq.matches) {
        setLeft(false);
        setRight(false);
      }
    }
    window.addEventListener('keydown', keys);
    mq.addEventListener('change', resize);
    return () => {
      window.removeEventListener('keydown', keys);
      mq.removeEventListener('change', resize);
    };
  }, []);
  useEffect(() => {
    if (searching)
      results.current?.querySelector('[data-cursor="true"]')?.scrollIntoView({ block: 'nearest' });
  }, [cursor, query]);
  function search(s) {
    setQuery(s);
    setCursor(0);
  }
  function scope(id, keep = false) {
    setView(id);
    setFocus(null);
    setSelected({});
    setRelation(null);
    setRight(false);
    if (!keep) search('');
    if (narrow() && !keep) setLeft(false);
  }
  function choose(id, columnId, center = false) {
    setSelected({ table: id, column: columnId });
    setRelation(null);
    setRight(true);
    if (narrow()) setLeft(false);
    if (center || narrow()) setFocus({ id });
    else if (focus && focus.id !== id) setFocus(null);
  }
  function pick({ t, item, target }) {
    if (view === 'overview') setView(all);
    if (target) {
      choose(t.id, item.physical.sourceColumnIds[0], true);
      setRelation(item.id);
      return;
    }
    choose(t.id, item.tableId ? item.id : undefined, true);
  }
  function follow(id) {
    const r = doc.tableRelations.find((r) => r.id === id);
    if (!r) {
      setRelation(null);
      return;
    }
    const toSource = selected.table === r.targetTableId;
    const dest = toSource ? r.sourceTableId : r.targetTableId;
    if (!visible.some((t) => t.id === dest)) setView(all);
    choose(dest, (toSource ? r.physical.sourceColumnIds : r.physical.targetColumnIds)[0], true);
    setRelation(id);
  }
  function edit(id, col) {
    choose(id, col);
    setEditing(true);
  }
  function apply(name) {
    const target = column ?? table;
    const key = column ? 'columns' : 'tables';
    const updated = doc[key].map((o) =>
      o.id === target.id ? { ...o, [mode]: { ...o[mode], name } } : o,
    );
    setHistory([...history, { ...doc, [key]: updated }]);
    setEditing(false);
    setNotice(target[mode].name + ' → ' + name);
  }
  function undo() {
    setHistory(history.slice(0, -1));
    setNotice('이름 변경을 취소했습니다.');
  }
  const label = mode === 'physical' ? '물리명' : '논리명';
  return (
    <main className="ux-proposal">
      <div className="ux-tools">
        <Tool icon="back" label="갤러리" onClick={leave} />
        <strong>{project.name}</strong>
        <span className="ux-db">PostgreSQL</span>
        <span className="ux-spacer" />
        <div className="ux-switch" aria-label="설계 모드" role="group">
          {['physical', 'logical'].map((m) => (
            <button key={m} aria-pressed={mode === m} onClick={() => setMode(m)}>
              {m === 'physical' ? '물리' : '논리'}
            </button>
          ))}
        </div>
        <button
          className="ux-btn ux-undo"
          disabled={history.length === 1}
          onClick={undo}
          aria-label="실행 취소"
        >
          <Icon name="undo" />
          <span>실행 취소</span>
        </button>
      </div>
      <div className="ux-path">
        <Tool
          icon="nav"
          label="설계 탐색"
          aria-expanded={left}
          onClick={() => {
            if (!left) openSearch();
            else setLeft(false);
          }}
        />
        <button aria-pressed={view === 'overview'} onClick={() => scope('overview')}>
          도메인 맵
        </button>
        <button aria-pressed={view === all} onClick={() => scope(all)}>
          전체 테이블
        </button>
        {domain && (
          <button className="ux-filter" onClick={() => scope(all)} title="도메인 범위 해제">
            {domain.name}
            <Icon name="cross" />
          </button>
        )}
        <span className="ux-spacer" />
        <span className="ux-count">
          {view === 'overview'
            ? '도메인 ' + doc.domains.length + '개'
            : '테이블 ' +
              visible.length +
              '개 · 관계 ' +
              doc.tableRelations.filter((r) =>
                [r.sourceTableId, r.targetTableId].every((id) => visible.some((t) => t.id === id)),
              ).length +
              '개'}
        </span>
        <Tool
          icon="props"
          label="속성 패널"
          aria-expanded={right}
          onClick={() => {
            setRight(!right);
            if (narrow()) setLeft(false);
          }}
        />
      </div>
      <div className="ux-body" data-detail={right}>
        {left && (
          <aside className="ux-pane ux-left" aria-label="설계 탐색">
            <div className="ux-row">
              <h2>설계 탐색</h2>
              <Tool icon="cross" label="탐색 닫기" onClick={() => setLeft(false)} />
            </div>
            <div className="ux-search">
              <Icon name="search" />
              <input
                ref={input}
                role="combobox"
                aria-autocomplete="list"
                aria-expanded={searching && !!options.length}
                aria-controls="ux-matches"
                aria-activedescendant={
                  searching && options.length ? 'ux-option-' + active : undefined
                }
                aria-label="테이블·컬럼·관계 검색"
                aria-keyshortcuts="/"
                placeholder="테이블·컬럼·관계 검색"
                value={query}
                onChange={(e) => search(e.target.value)}
                onKeyDown={(e) => {
                  if (e.nativeEvent.isComposing) return;
                  if (e.key === 'Escape' && query) {
                    e.stopPropagation();
                    search('');
                  }
                  if (!options.length || !searching) return;
                  if (['ArrowDown', 'ArrowUp'].includes(e.key)) {
                    e.preventDefault();
                    setCursor(
                      (active + (e.key === 'ArrowDown' ? 1 : -1) + options.length) % options.length,
                    );
                  }
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    pick(options[active]);
                  }
                }}
              />
              {query ? (
                <Tool
                  icon="cross"
                  label="검색어 지우기"
                  onClick={() => {
                    search('');
                    openSearch();
                  }}
                />
              ) : (
                <kbd>/</kbd>
              )}
            </div>
            <select
              className="ux-select"
              aria-label="표시할 도메인"
              value={domain?.id ?? all}
              onChange={(e) => scope(e.target.value, true)}
            >
              <option value={all}>전체 도메인</option>
              {doc.domains.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name} 도메인
                </option>
              ))}
            </select>
            <div className="ux-row ux-heading">
              <b role="status">
                {searching ? '검색 결과 ' + options.length + '개' : '데이터 모델'}
              </b>
              <small>{searching ? '↑ ↓ 이동 · Enter 선택' : visible.length + '개'}</small>
            </div>
            <div ref={results} className="ux-results">
              {!options.length && <p>이 범위에 일치하는 이름이 없습니다.</p>}
              <div id="ux-matches" role={searching ? 'listbox' : 'group'} aria-label="데이터 모델">
                {options.map(({ t, item, target }, i) => {
                  const group = doc.domains.find((d) => d.id === t.domainId);
                  const col = !!item.tableId;
                  return (
                    <button
                      key={item.id}
                      role={searching ? 'option' : undefined}
                      id={'ux-option-' + i}
                      aria-selected={searching ? i === active : undefined}
                      className="ux-result"
                      data-cursor={searching && i === active}
                      aria-current={
                        target
                          ? item.id === relation
                          : col
                            ? item.id === column?.id
                            : t.id === table?.id && !searching
                      }
                      onClick={() => {
                        setCursor(i);
                        pick({ t, item, target });
                      }}
                    >
                      <span style={{ color: group.color }}>
                        {col ? '#' : <Icon name={target ? 'arrow' : 'table'} />}
                      </span>
                      <span>
                        <b>{item[mode].name}</b>
                        <small>
                          {target
                            ? t[mode].name + ' → ' + target[mode].name
                            : (col ? t[mode].name + ' · ' : '') +
                              item[mode === 'physical' ? 'logical' : 'physical'].name}
                        </small>
                      </span>
                      <small>{target ? '관계' : group.name}</small>
                    </button>
                  );
                })}
              </div>
              {searching && domain && (
                <button
                  className="ux-btn"
                  onClick={() => {
                    scope(all, true);
                    openSearch();
                  }}
                >
                  전체에서 찾기
                </button>
              )}
            </div>
            {!searching && (
              <>
                <h3>도메인 바로가기</h3>
                {doc.domains.map((d) => (
                  <button
                    key={d.id}
                    className="ux-domain"
                    aria-current={d.id === view}
                    onClick={() => scope(d.id)}
                  >
                    <i style={{ background: d.color }} />
                    {d.name}
                    <span className="ux-spacer" />
                    <small>{doc.tables.filter((t) => t.domainId === d.id).length}</small>
                    <Icon name="arrow" />
                  </button>
                ))}
              </>
            )}
          </aside>
        )}
        <Board
          {...{ doc, mode, view, selected, scope, choose, focus, setFocus, relation, follow, edit }}
        />
        {right && (
          <aside className="ux-pane ux-right" aria-label="속성 패널">
            <div className="ux-row">
              <h2>{column ? '컬럼 속성' : table ? '테이블 속성' : '속성'}</h2>
              <Tool icon="cross" label="속성 닫기" onClick={() => setRight(false)} />
            </div>
            {!table ? (
              <p>탐색에서 테이블이나 컬럼을 선택하세요.</p>
            ) : (
              <>
                <div className="ux-owner">
                  <i style={{ background: owner.color }} />
                  {owner.name}
                  {column && ' / ' + table[mode].name}
                </div>
                <div className="ux-row ux-title">
                  <strong>{(column ?? table)[mode].name}</strong>
                  <Tool icon="edit" label={label + ' 변경'} onClick={() => setEditing(true)} />
                </div>
                <small>
                  {(column ?? table)[mode === 'physical' ? 'logical' : 'physical'].name}
                </small>
                {column && (
                  <div className="ux-row ux-type">
                    <span>{nativeColumnTypeDisplay(column.physical.type, [])}</span>
                    <span>{column.physical.nullable ? 'NULL 허용' : 'NOT NULL'}</span>
                  </div>
                )}
                <h3>
                  컬럼 <small>{columns.length}</small>
                </h3>
                {columns.map((c) => (
                  <button
                    className="ux-field"
                    key={c.id}
                    aria-current={c.id === column?.id}
                    onClick={() => choose(table.id, c.id, true)}
                  >
                    <span>{c[mode].name}</span>
                    <small>
                      {mode === 'physical'
                        ? nativeColumnTypeDisplay(c.physical.type, [])
                        : c.logical.semanticType}
                    </small>
                  </button>
                ))}
                <h3>
                  연결된 테이블 <small>{related.length}</small>
                </h3>
                {related.map((r) => {
                  const other = doc.tables.find(
                    (t) =>
                      t.id === (r.sourceTableId === table.id ? r.targetTableId : r.sourceTableId),
                  );
                  const source = doc.columns.find((c) => c.id === r.physical.sourceColumnIds[0]);
                  return (
                    <button key={r.id} className="ux-result" onClick={() => follow(r.id)}>
                      <Icon name="table" />
                      <span>
                        <b>{other[mode].name}</b>
                        <small>{source[mode].name} · FK</small>
                      </span>
                      <Icon name="arrow" />
                    </button>
                  );
                })}
              </>
            )}
          </aside>
        )}
      </div>
      <div className="ux-status" role="status">
        <span>{notice || '빈 곳을 끌어 이동 · 이름을 더블클릭해 편집'}</span>
        <b>목업 · 서버 저장 안 함</b>
      </div>
      {editing && (
        <Rename
          target={column ?? table}
          mode={mode}
          others={column ? columns : doc.tables}
          cancel={() => setEditing(false)}
          apply={apply}
        />
      )}
    </main>
  );
}
