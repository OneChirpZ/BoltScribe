import { IconChevronLeft, IconChevronRight } from "@tabler/icons-react";
import type { HistoryRecord } from "../types";
import HistoryPage from "../components/HistoryPage";
import type { TextBundle } from "../domain/i18n";

export default function HistoryRecordsPage({
  history,
  pageIndex,
  pageSize,
  hasOlder,
  onRefresh,
  onPreviousPage,
  onNextPage,
  onCopyHistory,
  onRetryHistory,
  onDeleteHistory,
  onOpenLearning,
  language,
  canRetryHistory,
  canDeleteHistory,
  text,
}: {
  history: HistoryRecord[];
  pageIndex: number;
  pageSize: number;
  hasOlder: boolean;
  onRefresh: () => void;
  onPreviousPage: () => void;
  onNextPage: () => void;
  onCopyHistory: (text: string, label: string) => void;
  onRetryHistory: (record: HistoryRecord) => Promise<void>;
  onDeleteHistory: (record: HistoryRecord) => Promise<void>;
  onOpenLearning?: (id: string) => void;
  language?: string;
  canRetryHistory: boolean;
  canDeleteHistory: boolean;
  text: TextBundle;
}) {
  return (
    <div className="page-stack">
      <HistoryPage
        title={text.history.title}
        history={history}
        onRefresh={onRefresh}
        onCopy={onCopyHistory}
        onRetry={onRetryHistory}
        onDelete={onDeleteHistory}
        onOpenLearning={onOpenLearning}
        language={language}
        canRetry={canRetryHistory}
        canDelete={canDeleteHistory}
        text={text}
        footer={pageIndex > 0 || hasOlder ? (
          <div className="history-pagination">
            <button className="secondary small compact-button" type="button" disabled={pageIndex === 0} onClick={onPreviousPage}>
              <IconChevronLeft size={15} aria-hidden="true" />{text.history.previous}
            </button>
            <span>{text.history.pageNumber(pageIndex + 1)} · {text.history.perPage(pageSize)}</span>
            <button className="secondary small compact-button" type="button" disabled={!hasOlder} onClick={onNextPage}>
              {text.history.next}<IconChevronRight size={15} aria-hidden="true" />
            </button>
          </div>
        ) : undefined}
      />
    </div>
  );
}
