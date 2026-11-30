import {
  IconArrowUpRight, IconBook, IconCpu, IconHome2, IconMicrophone, IconPlayerStop, IconReplace,
  IconShieldCheck, IconWaveSine, type TablerIcon,
} from "@tabler/icons-react";
import type { AppConfig, HistoryRecord, WorkflowStatus } from "../types";
import HistoryPage from "../components/HistoryPage";
import PanelHeader from "../components/PanelHeader";
import { activeHotkeys, displayShortcut } from "../domain/hotkeys";
import type { AppLanguage, TextBundle } from "../domain/i18n";
import { translateWorkflowMessage, workflowModeLabel } from "../domain/i18n";
import { modelService } from "../domain/modelServices";
import type { CorrectionSection } from "../domain/navigation";
import { parseCorrectionRulesText, parseDictionaryText } from "../domain/correctionText";

export default function HomePage({
  config,
  status,
  busy,
  history,
  inputDevicesChecked,
  hasInputDevice,
  audioDevicesRefreshing,
  onToggle,
  onCancel,
  onOpenPermissionGuide,
  onRefreshAudioDevices,
  onRefreshHistory,
  onOpenHistoryPage,
  onOpenModels,
  onOpenCorrectionSection,
  onCopyHistory,
  onRetryHistory,
  onDeleteHistory,
  onOpenLearning,
  canRetryHistory,
  canDeleteHistory,
  language,
  text,
}: {
  config: AppConfig;
  status: WorkflowStatus;
  busy: boolean;
  history: HistoryRecord[];
  inputDevicesChecked: boolean;
  hasInputDevice: boolean;
  audioDevicesRefreshing: boolean;
  onToggle: () => void;
  onCancel: () => void;
  onOpenPermissionGuide: () => void;
  onRefreshAudioDevices: () => void;
  onRefreshHistory: () => void;
  onOpenHistoryPage: () => void;
  onOpenModels: () => void;
  onOpenCorrectionSection: (section: CorrectionSection) => void;
  onCopyHistory: (text: string, label: string) => void;
  onRetryHistory: (record: HistoryRecord) => Promise<void>;
  onDeleteHistory: (record: HistoryRecord) => Promise<void>;
  onOpenLearning?: (id: string) => void;
  canRetryHistory: boolean;
  canDeleteHistory: boolean;
  language: AppLanguage;
  text: TextBundle;
}) {
  const statusLabel = workflowModeLabel(status.mode, language);
  const message = translateWorkflowMessage(status, language);
  const processing = status.mode === "processing";
  const recording = status.mode === "recording";
  const ActionIcon = recording || processing ? IconPlayerStop : IconMicrophone;
  const shortcuts = activeHotkeys(config);
  const correctionModel = config.llm.model.trim();
  const correctionService = modelService(config, config.llm.service_id)?.name;
  return (
    <div className="home-stack">
      {inputDevicesChecked && !hasInputDevice ? (
        <div className="device-warning-banner">
          <div>
            <strong>{text.home.noInputDeviceTitle}</strong>
            <span>{text.home.noInputDeviceText}</span>
          </div>
          <button className="secondary small" type="button" disabled={audioDevicesRefreshing} onClick={onRefreshAudioDevices}>
            {audioDevicesRefreshing ? text.common.checking : text.home.refreshInputDevices}
          </button>
        </div>
      ) : null}
      <section className="panel home-overview">
        <PanelHeader title={text.nav.home} icon={IconHome2} action={
          <button className="secondary small compact-button" type="button" onClick={onOpenPermissionGuide}>
            <IconShieldCheck size={16} aria-hidden="true" />{text.home.permissionGuide}
          </button>
        } />
        <div className="home-recording-card" data-mode={status.mode}>
          <div className="home-recording-status" role="status">
            <span className="home-recording-icon"><IconWaveSine size={24} aria-hidden="true" /></span>
            <div>
              <h2>{statusLabel}</h2>
              {message !== statusLabel && (status.code !== "ready" || status.detail) ? <p>{message}</p> : null}
            </div>
          </div>
          <div className="home-recording-actions">
            <div className="hotkey-list">
              {shortcuts.length ? shortcuts.map((hotkey) => <kbd className="hotkey-pill" key={hotkey}>{displayShortcut(hotkey)}</kbd>)
                : <span className="hotkey-pill muted">{text.home.hotkeyDisabled}</span>}
            </div>
            <button className={recording || processing ? "primary danger compact-button" : "primary compact-button"}
              type="button" disabled={busy || status.mode === "starting"} onClick={processing ? onCancel : onToggle}>
              <ActionIcon size={17} aria-hidden="true" />
              {processing ? text.overlay.cancel : recording ? text.home.stopAndProcess : text.home.startRecording}
            </button>
          </div>
        </div>
        <div className="summary-grid">
          <Summary icon={IconWaveSine} label={text.home.asr} value={language === "zh-CN" ? "火山引擎 WebSocket" : "Volcengine WebSocket"} onClick={onOpenModels} />
          <Summary
            icon={IconCpu}
            label={text.home.llm}
            value={correctionService ? `${correctionService} / ${correctionModel || text.home.unconfigured}` : text.home.unconfigured}
            detail={text.home.raceModeStatus(config.llm.race_enabled ?? false)}
            onClick={onOpenModels}
          />
          <Summary
            icon={IconBook}
            label={text.home.dictionaryItems}
            value={text.home.itemCount(parseDictionaryText(config.correction.dictionary_text ?? "").filter((line) => line.kind === "entry").length)}
            onClick={() => onOpenCorrectionSection("dictionary")}
          />
          <Summary
            icon={IconReplace}
            label={text.home.correctionItems}
            value={text.home.itemCount(parseCorrectionRulesText(config.correction.correction_rules_text ?? "").filter((line) => line.kind === "rule").length)}
            onClick={() => onOpenCorrectionSection("rules")}
          />
        </div>
      </section>
      <HistoryPage title={text.home.latestHistory} history={history} onRefresh={onRefreshHistory} onOpenFullHistory={onOpenHistoryPage} onCopy={onCopyHistory} onRetry={onRetryHistory} onDelete={onDeleteHistory} onOpenLearning={onOpenLearning} language={language} canRetry={canRetryHistory} canDelete={canDeleteHistory} text={text} />
    </div>
  );
}

function Summary({ icon: Icon, label, value, detail, onClick }: { icon: TablerIcon; label: string; value: string; detail?: string; onClick: () => void }) {
  return (
    <button className="summary-item" type="button" onClick={onClick} aria-label={`${label}：${value}${detail ? `，${detail}` : ""}`}>
      <span className="summary-label"><Icon size={16} aria-hidden="true" />{label}<IconArrowUpRight className="summary-link" size={13} aria-hidden="true" /></span>
      <strong>{value}</strong>
      {detail ? <small>{detail}</small> : null}
    </button>
  );
}
