import {
  IconArrowRight, IconChevronDown, IconClock, IconCopy, IconDots, IconFileText, IconHistory,
  IconRefresh, IconSparkles, IconTrash, IconX,
} from "@tabler/icons-react";
import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";
import type { HistoryRecord } from "../types";
import type { TextBundle } from "../domain/i18n";
import PanelHeader from "./PanelHeader";

type HistoryMenuAnchor = { recordId: string; trigger: HTMLButtonElement; focusLast?: boolean };

export default function HistoryPage({
  title = "历史记录",
  history,
  onRefresh,
  onCopy,
  onRetry,
  onDelete,
  canRetry,
  canDelete,
  onOpenFullHistory,
  onOpenLearning,
  language = "zh-CN",
  footer,
  text,
}: {
  title?: string;
  history: HistoryRecord[];
  onRefresh: () => void;
  onCopy: (text: string, label: string) => void;
  onRetry: (record: HistoryRecord) => Promise<void>;
  onDelete: (record: HistoryRecord) => Promise<void>;
  canRetry: boolean;
  canDelete: boolean;
  onOpenFullHistory?: () => void;
  onOpenLearning?: (id: string) => void;
  language?: string;
  footer?: ReactNode;
  text: TextBundle;
}) {
  const [logRecord, setLogRecord] = useState<HistoryRecord | null>(null);
  const [retryingId, setRetryingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [menuAnchor, setMenuAnchor] = useState<HistoryMenuAnchor | null>(null);
  const actionsId = useId();

  const closeActions = useCallback((restoreFocus: boolean) => {
    if (restoreFocus) menuAnchor?.trigger.focus({ preventScroll: true });
    setMenuAnchor(null);
  }, [menuAnchor]);

  async function requestRetry(record: HistoryRecord) {
    setRetryingId(record.id);
    try {
      await onRetry(record);
    } finally {
      setRetryingId(null);
    }
  }

  async function requestDelete(record: HistoryRecord) {
    const createdAt = new Date(record.created_at).toLocaleString(language);
    if (!window.confirm(text.history.deleteConfirm(createdAt))) {
      return;
    }
    setDeletingId(record.id);
    try {
      await onDelete(record);
    } finally {
      setDeletingId(null);
    }
  }

  const action = (
    <div className="history-header-actions">
      <button className="secondary small compact-button" type="button" onClick={onRefresh}>
        <IconRefresh size={15} aria-hidden="true" />{text.common.refresh}
      </button>
      {onOpenFullHistory ? <button className="secondary small compact-button" type="button" onClick={onOpenFullHistory}>
        {text.common.allHistory}<IconArrowRight size={15} aria-hidden="true" />
      </button> : null}
    </div>
  );

  return (
    <section className="panel history-panel">
      <PanelHeader title={title} icon={IconHistory} action={action} as={onOpenFullHistory ? "h2" : "h1"} />
      <div className="history-list">
        {history.length === 0 ? <p className="empty">{text.common.emptyHistory}</p> : null}
        {history.map((record) => {
          const correctedText = record.corrected_text.trim() ? record.corrected_text : record.pasted_text;
          const hasCorrection = Boolean(correctedText.trim());
          const copyText = hasCorrection ? correctedText : record.raw_text;
          const displayText = copyText.trim() ? copyText : record.workflow_error || text.history.noText;
          const recordMenu = menuAnchor?.recordId === record.id ? menuAnchor : null;
          const retryable = Boolean(
            record.workflow_error
            && record.audio_path
            && record.raw_text.trim() === ""
            && record.corrected_text.trim() === ""
            && record.pasted_text.trim() === "",
          );
          const retrying = retryingId === record.id;
          const deleting = deletingId === record.id;
          const mutating = retryingId !== null || deletingId !== null;
          return (
            <article className="history-item" key={record.id}>
              <div className="history-item-header">
                <div className="history-meta">
                  <time dateTime={record.created_at}>{new Date(record.created_at).toLocaleString(language)}</time>
                  <span>{record.total_duration_ms} ms</span>
                  {record.workflow_error ? <span className="warning">{text.history.workflowFailed}</span> : null}
                  {record.correction_error ? <span className="warning">{text.history.correctionFallback}</span> : null}
                  {record.injection_error ? <span className="warning">{text.history.pasteFailed}</span> : null}
                  {!record.audio_path ? <span className="history-audio-cleared">{text.history.audioCleared}</span> : null}
                </div>
                <div className="history-actions">
                  {retryable ? (
                    <button className="secondary small compact-button" type="button" disabled={!canRetry || mutating} onClick={() => { void requestRetry(record); }}>
                      <IconRefresh size={15} aria-hidden="true" />
                      {retrying ? text.history.retrying : text.history.retry}
                    </button>
                  ) : null}
                  {copyText.trim() ? <button className="secondary small compact-button" type="button" onClick={() => onCopy(copyText, hasCorrection ? text.history.correctedLabel : text.history.rawLabel)}>
                    <IconCopy size={15} aria-hidden="true" />{hasCorrection ? text.history.copyCorrected : text.history.copyRaw}
                  </button> : null}
                  <button className="quiet-icon-button history-more" type="button" aria-haspopup="menu"
                    aria-label={text.history.moreActions} title={text.history.moreActions} aria-expanded={Boolean(recordMenu)}
                    aria-controls={recordMenu ? actionsId : undefined}
                    onClick={(event) => setMenuAnchor(recordMenu ? null : { recordId: record.id, trigger: event.currentTarget })}
                    onKeyDown={(event) => {
                      if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
                      event.preventDefault();
                      setMenuAnchor({ recordId: record.id, trigger: event.currentTarget, focusLast: event.key === "ArrowUp" });
                    }}>
                    <IconDots size={18} aria-hidden="true" />
                  </button>
                </div>
              </div>
              {recordMenu ? <HistoryActionsMenu id={actionsId} label={text.history.moreActions} anchor={recordMenu} onDismiss={closeActions}>
                {hasCorrection && record.raw_text.trim() ? <button type="button" role="menuitem" tabIndex={-1} onClick={() => {
                  closeActions(true);
                  onCopy(record.raw_text, text.history.rawLabel);
                }}><IconCopy size={15} aria-hidden="true" />{text.history.copyRaw}</button> : null}
                {onOpenLearning ? <button type="button" role="menuitem" tabIndex={-1} onClick={() => {
                  closeActions(true);
                  onOpenLearning(record.id);
                }}><IconSparkles size={15} aria-hidden="true" />{text.history.learningActivity}</button> : null}
                <button type="button" role="menuitem" tabIndex={-1} onClick={() => {
                  closeActions(true);
                  setLogRecord(record);
                }}><IconFileText size={15} aria-hidden="true" />{text.history.viewLog}</button>
                <div className="history-menu-divider" role="separator" />
                <button className="history-delete" type="button" role="menuitem" tabIndex={-1} disabled={!canDelete || mutating} onClick={() => {
                  closeActions(true);
                  void requestDelete(record);
                }}><IconTrash size={15} aria-hidden="true" />{deleting ? text.history.deleting : text.history.delete}</button>
              </HistoryActionsMenu> : null}
              <p className="history-result">{displayText}</p>
              {record.raw_text.trim() && record.raw_text !== displayText ? <details className="history-transcript">
                <summary><IconChevronDown size={14} aria-hidden="true" />{text.history.rawTranscript}</summary>
                <pre>{record.raw_text}</pre>
              </details> : null}
            </article>
          );
        })}
      </div>
      {footer}
      {logRecord ? createPortal(<HistoryLogDialog record={logRecord} language={language} text={text} onClose={() => setLogRecord(null)} />, document.body) : null}
    </section>
  );
}

function HistoryActionsMenu({ id, label, anchor, onDismiss, children }: {
  id: string;
  label: string;
  anchor: HistoryMenuAnchor;
  onDismiss: (restoreFocus: boolean) => void;
  children: ReactNode;
}) {
  const menuRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const menu = menuRef.current!;
    const { trigger } = anchor;
    function placeMenu() {
      const rect = trigger.getBoundingClientRect();
      const { offsetWidth: width, offsetHeight: height } = menu;
      const margin = 8;
      const gap = 5;
      const below = window.innerHeight - rect.bottom - gap - margin;
      const above = rect.top - gap - margin;
      const top = below >= height || below >= above ? rect.bottom + gap : rect.top - gap - height;
      menu.style.top = `${Math.max(margin, Math.min(top, window.innerHeight - height - margin))}px`;
      menu.style.left = `${Math.max(margin, Math.min(rect.right - width, window.innerWidth - width - margin))}px`;
    }

    function handleOutsidePointer(event: PointerEvent) {
      const target = event.target;
      if (target instanceof Node && !menu.contains(target) && !trigger.contains(target)) onDismiss(false);
    }

    function handleScroll(event: Event) {
      if (!(event.target instanceof Node) || !menu.contains(event.target)) onDismiss(true);
    }

    placeMenu();
    const items = menu.querySelectorAll<HTMLButtonElement>('button[role="menuitem"]:not(:disabled)');
    items[anchor.focusLast ? items.length - 1 : 0]?.focus({ preventScroll: true });
    document.addEventListener("pointerdown", handleOutsidePointer, true);
    window.addEventListener("scroll", handleScroll, true);
    window.addEventListener("resize", placeMenu);
    return () => {
      document.removeEventListener("pointerdown", handleOutsidePointer, true);
      window.removeEventListener("scroll", handleScroll, true);
      window.removeEventListener("resize", placeMenu);
    };
  }, [anchor, onDismiss]);

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === "Escape" || event.key === "Tab") {
      if (event.key === "Escape") event.preventDefault();
      onDismiss(true);
      return;
    }
    if (!["ArrowUp", "ArrowDown", "Home", "End"].includes(event.key)) return;

    const items = Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>('button[role="menuitem"]:not(:disabled)'));
    const current = items.findIndex((item) => item === document.activeElement);
    const next = event.key === "Home" ? 0 : event.key === "End" ? items.length - 1
      : (current + items.length + (event.key === "ArrowUp" ? -1 : 1)) % items.length;
    event.preventDefault();
    items[next]?.focus({ preventScroll: true });
  }

  return createPortal(
    <div id={id} role="menu" aria-label={label} className="history-menu" ref={menuRef} onKeyDown={handleKeyDown}>
      {children}
    </div>, document.body,
  );
}

function HistoryLogDialog({ record, language, text, onClose }: { record: HistoryRecord; language: string; text: TextBundle; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  useEffect(() => { ref.current?.showModal(); }, []);
  return (
    <dialog className="history-log-dialog" ref={ref} aria-labelledby={titleId} onClose={onClose}
      onClick={(event) => { if (event.target === event.currentTarget) ref.current?.close(); }}>
      <header className="panel-header">
        <div className="page-heading">
          <span className="page-heading-icon"><IconFileText size={20} aria-hidden="true" /></span>
          <div>
            <h1 id={titleId}>{text.history.logTitle}</h1>
            <time dateTime={record.created_at}><IconClock size={13} aria-hidden="true" />{new Date(record.created_at).toLocaleString(language)}</time>
          </div>
        </div>
        <button className="secondary small compact-button" type="button" autoFocus onClick={() => ref.current?.close()}>
          <IconX size={15} aria-hidden="true" />{text.history.closeLog}
        </button>
      </header>
      <div className="history-log-content" tabIndex={0} role="region" aria-labelledby={titleId}><pre>{formatHistoryLog(record)}</pre></div>
    </dialog>
  );
}

function formatHistoryLog(record: HistoryRecord) {
  return JSON.stringify({
    id: record.id,
    created_at: record.created_at,
    audio_path: record.audio_path,
    asr: {
      provider: record.asr_provider,
      task_id: record.asr_task_id,
      duration_ms: record.asr_duration_ms,
      service_audio_duration_ms: record.service_audio_duration_ms,
      live_diagnostics: record.live_asr_diagnostics ?? null,
    },
    audio: {
      started_at: record.audio_started_at,
      finished_at: record.audio_finished_at,
      sample_rate: record.audio_sample_rate,
      channels: record.audio_channels,
      sample_count: record.audio_sample_count,
    },
    correction: {
      enabled: record.correction_enabled,
      error: record.correction_error,
      calls: record.correction_logs ?? [],
    },
    injection: {
      error: record.injection_error,
    },
    workflow_error: record.workflow_error,
    total_duration_ms: record.total_duration_ms,
    raw_text: record.raw_text,
    corrected_text: record.corrected_text,
    pasted_text: record.pasted_text,
  }, null, 2);
}
