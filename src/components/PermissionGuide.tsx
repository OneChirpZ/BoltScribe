import { IconKeyboard, IconMicrophone, IconShieldCheck, IconX, type TablerIcon } from "@tabler/icons-react";
import type { ReactNode } from "react";
import type { PermissionRequestState } from "../domain/permissions";
import type { TextBundle } from "../domain/i18n";

export default function PermissionGuide({
  accessibilityGranted,
  requiresAccessibility,
  microphonePermission,
  onClose,
  onRefreshAccessibility,
  onOpenAccessibility,
  onRequestMicrophone,
  text,
}: {
  accessibilityGranted: boolean | null;
  requiresAccessibility: boolean;
  microphonePermission: PermissionRequestState;
  onClose: () => void;
  onRefreshAccessibility: () => void;
  onOpenAccessibility: () => void;
  onRequestMicrophone: () => void;
  text: TextBundle;
}) {
  const allPermissionsGranted =
    (!requiresAccessibility || accessibilityGranted === true)
    && microphonePermission === "granted";

  return (
    <div className="modal-backdrop" role="presentation">
      <section className="permission-guide" role="dialog" aria-modal="true" aria-labelledby="permission-guide-title">
        <header className="panel-header">
          <div className="page-heading">
            <span className="page-heading-icon"><IconShieldCheck size={22} aria-hidden="true" /></span>
            <div className="permission-guide-heading">
              <h1 id="permission-guide-title">{text.permission.guideTitle}</h1>
              {allPermissionsGranted ? <span className="permission-complete">{text.permission.complete}</span> : null}
            </div>
          </div>
          <button className="quiet-icon-button" type="button" onClick={onClose} aria-label={text.permission.closeGuide}>
            <IconX size={17} aria-hidden="true" />
          </button>
        </header>
        <div className="permission-guide-grid">
          {requiresAccessibility ? (
            <PermissionCard
              icon={IconKeyboard}
              title={text.permission.accessibility}
              status={accessibilityGranted ? text.permission.statusEnabled : text.permission.statusDisabled}
              tone={accessibilityGranted ? "ok" : "danger"}
              description={text.permission.accessibilityDescription}
              actions={(
                <>
                  <button className="secondary small compact-button" type="button" onClick={onRefreshAccessibility}>{text.permission.recheck}</button>
                  <button className="primary small compact-button" type="button" onClick={onOpenAccessibility}>{text.permission.openSettings}</button>
                </>
              )}
            />
          ) : null}
          <PermissionCard
            icon={IconMicrophone}
            title={text.permission.microphone}
            status={microphoneStatusLabel(microphonePermission, text)}
            tone={microphonePermission === "granted" ? "ok" : microphonePermission === "denied" ? "danger" : "muted"}
            description={text.permission.microphoneDescription}
            actions={(
              <button
                className="primary small compact-button"
                type="button"
                disabled={microphonePermission === "checking"}
                onClick={onRequestMicrophone}
              >
                {microphonePermission === "checking" ? text.common.checking : text.permission.requestMicrophone}
              </button>
            )}
          />
        </div>
        <div className="modal-footer">
          <button className="secondary small compact-button" type="button" onClick={onClose}>{text.common.later}</button>
        </div>
      </section>
    </div>
  );
}

function microphoneStatusLabel(status: PermissionRequestState, text: TextBundle) {
  switch (status) {
    case "checking":
      return text.common.checking;
    case "granted":
      return text.permission.statusEnabled;
    case "denied":
      return text.permission.statusDisabled;
    default:
      return text.permission.statusNotRequested;
  }
}

function PermissionCard({
  icon: Icon,
  title,
  status,
  tone,
  description,
  actions,
}: {
  icon: TablerIcon;
  title: string;
  status: string;
  tone: "ok" | "danger" | "muted";
  description: string;
  actions: ReactNode;
}) {
  return (
    <article className="permission-card">
      <div className="permission-card-header">
        <h2><Icon size={17} aria-hidden="true" />{title}</h2>
        <span className={`permission-status ${tone}`}>{status}</span>
      </div>
      <p>{description}</p>
      <div className="permission-card-actions">{actions}</div>
    </article>
  );
}
