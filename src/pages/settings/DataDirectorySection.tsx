import { IconFolder, IconFolderOpen } from "@tabler/icons-react";
import type { DataDirInfo } from "../../types";
import type { TextBundle } from "../../domain/i18n";

export default function DataDirectorySection({
  dataDir,
  canSave,
  canChangeDataDir,
  onOpenDataDir,
  onChooseDataDir,
  onResetDataDir,
  text,
}: {
  dataDir: DataDirInfo | null;
  canSave: boolean;
  canChangeDataDir: boolean;
  onOpenDataDir: () => void;
  onChooseDataDir: () => void;
  onResetDataDir: () => void;
  text: TextBundle;
}) {
  return (
    <section className="settings-section data-dir-panel">
      <div className="data-dir-heading">
        <div>
          <h2><IconFolder size={17} aria-hidden="true" />{text.settings.dataDirectory}</h2>
          <span>{text.settings.dataDirHelp}</span>
        </div>
        <span className="status-chip">
          {dataDir ? (dataDir.is_default ? text.settings.defaultDataDir : text.settings.customDataDir) : text.common.checking}
        </span>
      </div>
      <div className="data-dir-access">
        <div className="data-dir-path" title={dataDir?.path ?? ""}>{dataDir?.path ?? text.common.checking}</div>
        <div className="section-actions data-dir-actions">
          <button className="secondary small compact-button" type="button" disabled={!canSave} onClick={onOpenDataDir}>
            <IconFolderOpen size={15} aria-hidden="true" />{text.nav.openDataDir}
          </button>
          <button className="secondary small compact-button" type="button" disabled={!canChangeDataDir} onClick={onChooseDataDir}>
            {text.settings.changeDataDir}
          </button>
          <button className="secondary small compact-button" type="button" onClick={onResetDataDir}
            disabled={!canChangeDataDir || !dataDir || dataDir.is_default}>
            {text.settings.resetDataDir}
          </button>
        </div>
      </div>
      {canSave && !canChangeDataDir
        ? <p className="settings-help-text warning">{text.settings.dataDirBusy}</p>
        : null}
    </section>
  );
}
