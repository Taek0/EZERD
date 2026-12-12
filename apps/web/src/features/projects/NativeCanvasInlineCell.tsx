import './generic-translations.js';
import { useCommittedEvent } from '../../shared/hooks/use-committed-event.js';
import type { HTMLAttributes } from 'react';
import { useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import type { NativeDesignDocument, NativeTable, NativeColumn } from '@ezerd/model';
import { Button, Input, Tooltip } from '../../components/ui/index.js';
import { SearchType } from '../../components/ui/SearchType.js';
import { message } from '../../shared/api/client.js';
import { registerTranslations, useI18n } from '../../shared/i18n/index.js';
import type { NativeEditorContext } from './native-editor-form.js';
import {
  discardNativeEditorDraft,
  loadNativeEditorDraft,
  storeNativeEditorDraft,
  type NativeEditorDraft,
} from './native-editor-draft.js';
import { nativeDurableId } from './native-durable-queue.js';
import { useNativeExportBlocker } from './native-export-state.js';
import { useNativeAutosave } from './use-native-autosave.js';
import { nativeFormatInitial } from './native-editor-format.js';
import { nativeTypeCurrentLabel } from './native-editor-policy.js';
import {
  findNativeInlineInput,
  nativeInlineDisplayInput,
  nativeInlineCommand,
  nativeInlineInput,
  nativeInlineKey,
  nativeInlineTypeCommand,
  nativeInlineTypeOptions,
  type NativeInlineTarget,
} from './native-inline-edit.js';

registerTranslations({
  '고급 형식 편집': 'Edit advanced format',
  '입력을 보관했습니다. 다시 포커스하여 수정하세요.': 'Input preserved. Focus again to edit.',
  '타입 옵션을 고급 형식 편집기에서 확인하세요.':
    'Review type options in the advanced format editor.',
  '저장 기준이 변경되었습니다. 보관된 입력을 최신 내용과 비교해 주세요.':
    'The save baseline changed. Compare preserved input with the latest values.',
});

export interface NativeCanvasInlineCellProps {
  document: NativeDesignDocument;
  measured?: { table: NativeTable; column?: NativeColumn };
  target: NativeInlineTarget;
  /** Omit context, or pass disabled, for a text-only read-only cell. */
  context?: NativeEditorContext | undefined;
  onSelect?: ((target: NativeInlineTarget) => void) | undefined;
  onAdvancedFormat?: ((target: NativeInlineTarget, focusTarget?: HTMLElement) => void) | undefined;
  disabled?: boolean | undefined;
  label?: string | undefined;
  display?: string | undefined;
  title?: boolean | undefined;
  className?: string | undefined;
}

/** The key isolates hook state and pending callbacks across actor/project/field changes. */
export function NativeCanvasInlineCell(props: NativeCanvasInlineCellProps) {
  const { document, target, context } = props;
  const input = props.measured
    ? nativeInlineDisplayInput(target, props.measured.table, props.measured.column)
    : findNativeInlineInput(document, target);
  if (!input) return null;
  const { column } = input;
  const display =
    props.display ??
    (target.field === 'format' && column ? nativeTypeCurrentLabel(column, document) : input.value);
  if (!context || props.disabled)
    return (
      <span className={props.className} title={display}>
        {display || '—'}
      </span>
    );
  return (
    <EditableNativeCanvasInlineCell
      {...props}
      context={context}
      input={input}
      display={display}
      key={JSON.stringify([context.userId, context.snapshot.project.id, nativeInlineKey(target)])}
    />
  );
}

function EditableNativeCanvasInlineCell({
  document,
  target,
  context,
  input,
  onSelect,
  onAdvancedFormat,
  label,
  display,
  title = false,
  className,
}: NativeCanvasInlineCellProps & {
  context: NativeEditorContext;
  display: string;
  input: ReturnType<typeof nativeInlineInput>;
}) {
  const { t } = useI18n();
  const key = nativeInlineKey(target);
  const typeCell = target.mode === 'physical' && target.field === 'format' && !!input.column;

  const root = useRef<HTMLSpanElement>(null);
  const latest = useRef({ context, document, target, onAdvancedFormat });
  useLayoutEffect(() => {
    latest.current = { context, document, target, onAdvancedFormat };
  });
  const active = useRef(true);
  useLayoutEffect(() => {
    active.current = true;
    return () => {
      active.current = false;
    };
  }, []);
  const [editing, setEditing] = useState(false);
  const typeOptions = useMemo(
    () =>
      editing && typeCell ? nativeInlineTypeOptions(document, target) : emptyInlineTypeOptions,
    [editing, typeCell, document, key],
  );
  const emptyLabel = t('미입력');
  const [draft, setDraft] = useState<NativeEditorDraft | null>(null);
  const current = useRef<NativeEditorDraft | null>(null);
  const original = useRef<NativeEditorDraft | null>(null);
  const composing = useRef(false);
  const deferredBlur = useRef(false);
  const restoring = useRef(false);
  const returningFromAdvanced = useRef(false);
  // A submitted revision stays durable until ACK, but must not lock the next edit.
  const pending = useRef(new Set<string>());
  const finishing = useRef(false);
  const [error, setError] = useState('');
  const [storageError, setStorageError] = useState('');
  const [submitted, setSubmitted] = useState<{
    revision: string;
    value: string;
    display: string;
    type?: NonNullable<typeof input.column>['physical']['type'];
    sequence: number;
    accepted: boolean;
  } | null>(null);
  const autosave = useNativeAutosave({
    blocked: !editing || typeCell || context.busy || !!storageError,
    // The shared hook drains explicit edits after cleanup. Keep the captured cell
    // context alive for that save, without reviving or focusing its UI.
    save: () => commit(false, true, true),
  });
  useLayoutEffect(() => {
    if (
      submitted &&
      (input.value === submitted.value ||
        (submitted.accepted && context.snapshot.sequence > submitted.sequence))
    )
      setSubmitted(null);
  }, [input.value, context.snapshot.sequence, submitted]);
  const dirty =
    !!draft &&
    Object.keys(draft.values).some((field) => draft.values[field] !== draft.before[field]);
  useNativeExportBlocker(
    context.userId,
    context.snapshot.project.id,
    dirty,
    !!storageError,
    `editor:${key}`,
  );
  const fieldLabel =
    label ??
    t(
      target.field === 'name'
        ? '이름'
        : target.field === 'comment'
          ? '설명'
          : target.field === 'required'
            ? '필수'
            : typeCell
              ? '타입'
              : '의미 타입',
    );

  function fresh(): NativeEditorDraft {
    const {
      context: latestContext,
      document: latestDocument,
      target: latestTarget,
    } = latest.current;
    const snapshot = latestContext.snapshot;
    const value = submitted?.value ?? nativeInlineInput(latestDocument, latestTarget).value;
    return {
      userId: latestContext.userId,
      projectId: snapshot.project.id,
      key,
      revision: nativeDurableId(),
      expected: {
        version: snapshot.project.version,
        sequence: snapshot.sequence,
        databaseRevision: snapshot.project.databaseRevision,
      },
      before: { value },
      values: { value },
    };
  }
  function persist(next: NativeEditorDraft) {
    current.current = next;
    if (active.current) setDraft(next);
    try {
      storeNativeEditorDraft(next);
      if (active.current) setStorageError('');
    } catch (failure) {
      if (active.current) setStorageError(message(failure));
    }
  }
  function begin() {
    if (!active.current || restoring.current || latest.current.context.busy) return;
    try {
      const { context: ctx } = latest.current;
      const recovered = loadNativeEditorDraft(ctx.userId, ctx.snapshot.project.id, key);
      original.current = recovered;
      current.current =
        recovered && pending.current.has(recovered.revision)
          ? {
              ...recovered,
              revision: nativeDurableId(),
              before: { value: recovered.values.value ?? '' },
            }
          : (recovered ?? fresh());
      setDraft(current.current);
      finishing.current = false;
      deferredBlur.current = false;
      setError('');
      setEditing(true);
      onSelect?.(target);
    } catch (failure) {
      setStorageError(message(failure));
    }
  }
  function restoreFocus() {
    restoring.current = true;
    root.current?.focus();
    restoring.current = false;
  }
  useLayoutEffect(() => {
    if (editing || !restoring.current) return;
    restoreFocus();
  });
  function finish(returnFocus: boolean) {
    finishing.current = true;
    restoring.current = returnFocus;
    setEditing(false);
  }
  function change(value: string, query?: string) {
    const before = current.current;
    if (!active.current || !before) return;
    persist({
      ...before,
      revision: nativeDurableId(),
      values: { value, ...(query === undefined ? {} : { query }) },
    });
    if (!typeCell) autosave.markChanged();
  }
  function cancel() {
    if (!active.current) return;
    if (current.current && pending.current.has(current.current.revision)) {
      finish(true);
      return;
    }
    try {
      const before = original.current;
      if (before)
        persist({
          ...before,
          revision: pending.current.has(before.revision) ? before.revision : nativeDurableId(),
        });
      else if (current.current) {
        const ref = current.current;
        discardNativeEditorDraft(ref.userId, ref.projectId, ref);
        current.current = null;
        setDraft(null);
        setStorageError('');
      }
      setError('');
      finish(true);
    } catch (failure) {
      setStorageError(message(failure));
    }
  }
  function advanced() {
    const {
      context: ctx,
      document: doc,
      target: selected,
      onAdvancedFormat: open,
    } = latest.current;
    if (!active.current || !open) return;
    try {
      const { table, column } = nativeInlineInput(doc, selected);
      const chosen = current.current;
      const formatKey = `format:${column ? 'column' : 'table'}:${column?.id ?? table.id}`;
      // Hand off the selected type without replacing an existing advanced draft or its baseline.
      if (
        column &&
        chosen &&
        chosen.values.value !== chosen.before.value &&
        !loadNativeEditorDraft(ctx.userId, ctx.snapshot.project.id, formatKey)
      ) {
        const initial = nativeFormatInitial(table, column);
        storeNativeEditorDraft({
          ...chosen,
          key: formatKey,
          revision: nativeDurableId(),
          before: initial,
          values: {
            ...initial,
            ...(doc.database.kind === 'generic' && chosen.values.value?.startsWith('custom:')
              ? { typeChoice: 'custom', customName: chosen.values.value.slice(7) }
              : { typeChoice: chosen.values.value ?? '' }),
          },
        });
      }
      finish(false);
      returningFromAdvanced.current = true;
      open(selected, root.current ?? undefined);
    } catch (failure) {
      setStorageError(message(failure));
    }
  }
  async function commit(returnFocus: boolean, keepEditing = false, drain = false) {
    const complete = () => {
      if (active.current && !keepEditing) finish(returnFocus);
    };
    if ((!active.current && !drain) || finishing.current) return;
    let selected = current.current;
    if (!selected) return;
    if (drain && !active.current) {
      // A replacement cell/tab may already own a newer durable revision.
      try {
        if (
          loadNativeEditorDraft(selected.userId, selected.projectId, key)?.revision !==
          selected.revision
        )
          return;
      } catch {
        return;
      }
    }
    if (pending.current.has(selected.revision)) {
      complete();
      return;
    }
    if (composing.current) {
      deferredBlur.current = !returnFocus;
      return;
    }
    const { context: ctx, document: doc, target: selectedTarget } = latest.current;
    // Query text is durable input, but only a catalog selection can become a type command.
    if (typeCell && selected.values.query !== undefined) {
      if (active.current) setError(t('입력을 보관했습니다. 다시 포커스하여 수정하세요.'));
      complete();
      return;
    }
    if (selected.values.value === selected.before.value) {
      try {
        discardNativeEditorDraft(selected.userId, selected.projectId, selected);
        if (!keepEditing) {
          current.current = null;
          if (active.current) setDraft(null);
        }
        complete();
      } catch (failure) {
        if (active.current) setStorageError(message(failure));
      }
      return;
    }
    const snapshot = ctx.snapshot;
    // Shared commands are ordered by the server. An ACK or another writer's
    // command advances the baseline without making an open field uneditable.
    if (
      selected.expected.databaseRevision === snapshot.project.databaseRevision &&
      (selected.expected.sequence !== snapshot.sequence ||
        selected.expected.version !== snapshot.project.version)
    ) {
      let confirmedBefore = selected.before.value ?? '';
      try {
        if (snapshot.sourceDocument.schemaVersion === 2)
          confirmedBefore = nativeInlineInput(snapshot.sourceDocument, selectedTarget).value;
      } catch {
        /* A locally added object may not have a confirmed server counterpart yet. */
      }
      selected = {
        ...selected,
        revision: nativeDurableId(),
        expected: {
          ...selected.expected,
          version: snapshot.project.version,
          sequence: snapshot.sequence,
        },
        before: { value: confirmedBefore },
      };
      persist(selected);
    }
    if (
      ctx.busy ||
      selected.userId !== ctx.userId ||
      selected.projectId !== snapshot.project.id ||
      selected.expected.version !== snapshot.project.version ||
      selected.expected.sequence !== snapshot.sequence ||
      selected.expected.databaseRevision !== snapshot.project.databaseRevision
    ) {
      if (active.current)
        setError(t('저장 기준이 변경되었습니다. 보관된 입력을 최신 내용과 비교해 주세요.'));
      complete();
      return;
    }
    try {
      storeNativeEditorDraft(selected);
      if (active.current) setStorageError('');
      const commandDocument =
        typeCell && submitted?.type
          ? {
              ...doc,
              columns: doc.columns?.map((column) =>
                column.id === selectedTarget.columnId
                  ? { ...column, physical: { ...column.physical, type: submitted.type! } }
                  : column,
              ),
            }
          : doc;
      const command = typeCell
        ? nativeInlineTypeCommand(commandDocument, selectedTarget, selected.values.value ?? '')
        : nativeInlineCommand(doc, selectedTarget, selected.values.value ?? '');
      if (!command) {
        complete();
        return;
      }
      pending.current.add(selected.revision);
      if (active.current)
        setSubmitted({
          revision: selected.revision,
          value: selected.values.value ?? '',
          ...(command.type === 'patch_column' && command.patch.physical?.type
            ? { type: command.patch.physical.type }
            : {}),
          display:
            typeCell &&
            input.column &&
            command.type === 'patch_column' &&
            command.patch.physical?.type
              ? nativeTypeCurrentLabel(
                  {
                    ...input.column,
                    physical: { ...input.column.physical, type: command.patch.physical.type },
                  },
                  doc,
                )
              : (selected.values.value ?? ''),
          sequence: snapshot.sequence,
          accepted: false,
        });
      complete();
      const saved = await ctx.onSave([command], selected.expected, {
        key,
        revision: selected.revision,
      });
      if (active.current)
        setSubmitted((value) =>
          value?.revision === selected.revision
            ? saved
              ? { ...value, accepted: true, sequence: latest.current.context.snapshot.sequence }
              : null
            : value,
        );
      if (current.current?.revision !== selected.revision) return;
      if (saved) {
        discardNativeEditorDraft(selected.userId, selected.projectId, selected);
        const next = keepEditing ? { ...selected, before: { ...selected.values } } : null;
        current.current = next;
        if (active.current) {
          setDraft(next);
          setError('');
        }
      } else if (active.current) setError(t('입력을 보관했습니다. 다시 포커스하여 수정하세요.'));
    } catch (failure) {
      if (active.current)
        setSubmitted((value) => (value?.revision === selected.revision ? null : value));
      if (!active.current || current.current?.revision !== selected.revision) return;
      setError(message(failure));
      complete();
      if (typeCell && latest.current.onAdvancedFormat) advanced();
    } finally {
      pending.current.delete(selected.revision);
    }
  }
  function keyDown(event: KeyboardEvent<HTMLSpanElement>) {
    if (!editing) return;
    event.stopPropagation();
    if (event.nativeEvent.isComposing || event.keyCode === 229 || composing.current) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      cancel();
    } else if (
      (!typeCell ||
        (latest.current.document.database.kind === 'generic' &&
          current.current?.values.value?.startsWith('custom:'))) &&
      event.key === 'Enter'
    ) {
      event.preventDefault();
      void commit(true);
    }
  }
  const liveHandlers: Pick<
    HTMLAttributes<HTMLSpanElement>,
    | 'onFocus'
    | 'onClick'
    | 'onDoubleClick'
    | 'onPointerDown'
    | 'onKeyDown'
    | 'onKeyDownCapture'
    | 'onCompositionStart'
    | 'onCompositionEnd'
  > = {
    onFocus: (event) => {
      if (event.target !== event.currentTarget) return;
      if (returningFromAdvanced.current) returningFromAdvanced.current = false;
      else begin();
    },
    onClick: (event) => {
      event.stopPropagation();
      if (!editing) begin();
    },
    onDoubleClick: (event) => {
      event.stopPropagation();
      if (!editing) begin();
    },
    onPointerDown: (event) => {
      if (editing) event.stopPropagation();
    },
    onKeyDown: keyDown,
    onKeyDownCapture: (event) => {
      if (
        editing &&
        (event.nativeEvent.isComposing || event.keyCode === 229 || composing.current) &&
        (event.key === 'Enter' || event.key === 'Escape')
      )
        event.stopPropagation();
      else if (editing && event.key === 'Escape') keyDown(event);
      else if (editing && typeCell && event.altKey && event.key === 'Enter') {
        event.preventDefault();
        event.stopPropagation();
        advanced();
      } else if (!editing && (event.key === 'F2' || event.key === 'Enter')) {
        event.preventDefault();
        event.stopPropagation();
        begin();
      }
    },
    onCompositionStart: () => {
      composing.current = true;
      autosave.compositionProps.onCompositionStart();
    },
    onCompositionEnd: () => {
      composing.current = false;
      autosave.compositionProps.onCompositionEnd();
      if (deferredBlur.current) {
        deferredBlur.current = false;
        queueMicrotask(() => {
          if (active.current) void commit(false);
        });
      }
    },
  };
  const dispatch = useCommittedEvent((name: keyof typeof liveHandlers, event: never) =>
    liveHandlers[name]?.(event),
  );
  const stableHandlers = useMemo<typeof liveHandlers>(
    () => ({
      onFocus: (event) => dispatch('onFocus', event as never),
      onClick: (event) => dispatch('onClick', event as never),
      onDoubleClick: (event) => dispatch('onDoubleClick', event as never),
      onPointerDown: (event) => dispatch('onPointerDown', event as never),
      onKeyDown: (event) => dispatch('onKeyDown', event as never),
      onKeyDownCapture: (event) => dispatch('onKeyDownCapture', event as never),
      onCompositionStart: (event) => dispatch('onCompositionStart', event as never),
      onCompositionEnd: (event) => dispatch('onCompositionEnd', event as never),
    }),
    [dispatch],
  );
  const presentation = (
    <Tooltip content={`${fieldLabel}: ${display || emptyLabel}`}>
      <span
        {...stableHandlers}
        ref={root}
        className={[
          title ? 'table-inline table-title-inline' : 'table-inline',
          typeCell ? 'table-type-trigger' : '',
          className,
        ]
          .filter(Boolean)
          .join(' ')}
        data-inline-cell
        data-inline-key={key}
        data-dirty={dirty || undefined}
        aria-label={fieldLabel}
        title={`${fieldLabel}: ${display || emptyLabel}`}
        tabIndex={editing || context.busy ? -1 : 0}
      >
        {editing ? (
          typeCell ? (
            <>
              {(draft?.values.value ?? input.value).startsWith('custom:') &&
              document.database.kind === 'generic' ? (
                <Input
                  autoFocus
                  aria-label={t('사용자 정의 타입')}
                  value={(draft?.values.value ?? input.value).slice(7)}
                  onChange={(event) => change(`custom:${event.target.value}`)}
                  onBlur={() => {
                    void commit(false);
                  }}
                />
              ) : (
                <SearchType
                  value={draft?.values.value ?? input.value}
                  options={typeOptions.map((option) => ({ ...option, label: t(option.label) }))}
                  query={draft?.values.query}
                  onQueryChange={(query) => change(current.current?.values.value ?? '', query)}
                  label={fieldLabel}
                  autoFocus
                  showSearchIcon={false}
                  onValueChange={(value) => change(value)}
                  onEditEnd={(reason) => {
                    if (reason === 'escape') {
                      if (!composing.current) cancel();
                    } else if (!(
                      reason === 'selection' && current.current?.values.value === 'custom:'
                    ))
                      void commit(reason === 'selection');
                  }}
                />
              )}
              {onAdvancedFormat && (
                <Button
                  tabIndex={-1}
                  aria-label={t('고급 형식 편집')}
                  onPointerDown={(event) => {
                    event.preventDefault();
                    event.stopPropagation();
                  }}
                  onClick={advanced}
                >
                  …
                </Button>
              )}
            </>
          ) : (
            <Input
              autoFocus
              aria-label={fieldLabel}
              {...(title ? { className: 'table-title-input', maxLength: 120 } : {})}
              value={draft?.values.value ?? input.value}
              onChange={(event) => change(event.target.value)}
              onBlur={() => {
                void commit(false);
              }}
            />
          )
        ) : (
          (submitted?.display ?? display) || '—'
        )}
        {draft?.values.query !== undefined && <span role="status">{draft.values.query}</span>}
        {(error || storageError) && <span role="alert">{error || storageError}</span>}
      </span>
    </Tooltip>
  );
  // Keep the idle display tree stable across ACKs; events still dispatch to the latest committed state.
  // Active editors always receive a fresh tree (including type options, validation and ACK state).
  return useMemo(
    () => presentation,
    [
      editing ? presentation : null,
      dispatch,
      fieldLabel,
      display,
      title,
      className,
      typeCell,
      key,
      dirty,
      context.busy,
      submitted?.display,
      draft?.values.query,
      error,
      storageError,
      emptyLabel,
    ],
  );
}

const emptyInlineTypeOptions: ReturnType<typeof nativeInlineTypeOptions> = [];
