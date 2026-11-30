import { IconArrowDown, IconArrowUp, IconListNumbers, IconMicrophone, IconMicrophoneOff, IconPlus, IconX } from "@tabler/icons-react";
import type { ReactNode } from "react";
import Field from "../../components/Field";
import HelpTip from "../../components/HelpTip";
import type { TextBundle } from "../../domain/i18n";
import {
  addPriorityDevice,
  applyInputDevicePolicy,
  containsInputDeviceRef,
  findInputDevice,
  inputDevicePolicy,
  inputDeviceRef,
  movePriorityDevice,
  removePriorityDevice,
  toggleBlacklistedDevice,
  type InputDevicePolicy,
} from "../../domain/settingsInputDevices";
import type { AppConfig, AudioInputDevice } from "../../types";
import AudioDeviceName from "./AudioDeviceName";

export default function InputVadSection({
  config,
  audioDevices,
  onChange,
  text,
  actions,
}: {
  config: AppConfig;
  audioDevices: AudioInputDevice[];
  onChange: (config: AppConfig) => void;
  text: TextBundle;
  actions?: ReactNode;
}) {
  const policy = inputDevicePolicy(config);
  const hasAddablePriorityDevice = audioDevices.some(
    (device) => !containsInputDeviceRef(policy.priority, device) && !containsInputDeviceRef(policy.blacklist, device),
  );
  const missingBlacklistedDevices = policy.blacklist.filter((blocked) => !findInputDevice(blocked, audioDevices));
  function updatePolicy(next: InputDevicePolicy) {
    onChange(applyInputDevicePolicy(config, next));
  }

  function addPriority(id: string) {
    const device = audioDevices.find((item) => item.id === id);
    if (device) {
      const next = addPriorityDevice(policy, device);
      if (next !== policy) {
        updatePolicy(next);
      }
    }
  }

  return (
    <section className="settings-section audio-input-section">
      <header className="section-title">
        <div className="settings-heading-with-help">
          <h2><IconMicrophone size={18} aria-hidden="true" />{text.settings.audioInput}</h2>
          <HelpTip content={text.settings.audioInputPolicyHelp} />
        </div>
        {actions}
      </header>
      <div className="audio-device-columns">
        <Field label={<><IconListNumbers size={16} aria-hidden="true" />{text.settings.audioInputPriority}</>} className="audio-device-group" group>
          <ol className="audio-device-list">
            {policy.priority.map((preferred, index) => {
              const available = findInputDevice(preferred, audioDevices);
              return (
                <li className="audio-device-row" key={`${preferred.id}:${preferred.name}`}>
                  <span className="input-device-rank">{index + 1}</span>
                  <AudioDeviceName name={available?.name ?? (preferred.name || preferred.id)}
                    detail={!available ? text.settings.audioDeviceUnavailable : available.is_default ? text.settings.audioDeviceDefault : undefined} />
                  <div className="input-device-row-actions">
                    <button
                      className="quiet-icon-button"
                      type="button"
                      disabled={index === 0}
                      title={text.settings.audioPriorityMoveUp}
                      aria-label={text.settings.audioPriorityMoveUp}
                      onClick={() => updatePolicy(movePriorityDevice(policy, index, -1))}
                    >
                      <IconArrowUp size={15} aria-hidden="true" />
                    </button>
                    <button
                      className="quiet-icon-button"
                      type="button"
                      disabled={index === policy.priority.length - 1}
                      title={text.settings.audioPriorityMoveDown}
                      aria-label={text.settings.audioPriorityMoveDown}
                      onClick={() => updatePolicy(movePriorityDevice(policy, index, 1))}
                    >
                      <IconArrowDown size={15} aria-hidden="true" />
                    </button>
                    <button
                      className="quiet-icon-button audio-remove-device"
                      type="button"
                      title={text.settings.audioPriorityRemove}
                      aria-label={text.settings.audioPriorityRemove}
                      onClick={() => updatePolicy(removePriorityDevice(policy, index))}
                    >
                      <IconX size={15} aria-hidden="true" />
                    </button>
                  </div>
                </li>
              );
            })}
          </ol>
          {policy.priority.length === 0 ? <p className="settings-help-text">{text.settings.audioPriorityEmpty}</p> : null}
          <div className="audio-priority-add">
            <IconPlus size={16} aria-hidden="true" />
            <select
              aria-label={text.settings.audioPriorityAdd}
              value=""
              onChange={(event) => addPriority(event.target.value)}
            >
              <option value="">
                {audioDevices.length === 0
                  ? text.settings.audioNoInputDevices
                  : hasAddablePriorityDevice ? text.settings.audioPriorityAdd : text.settings.audioPriorityNoneAvailable}
              </option>
              {audioDevices.map((device) => {
                const preferred = containsInputDeviceRef(policy.priority, device);
                const blocked = containsInputDeviceRef(policy.blacklist, device);
                return (
                  <option key={device.id} value={device.id} disabled={preferred || blocked}>
                    {device.name}{device.is_default ? text.settings.audioDefaultBadge : ""}
                    {blocked ? text.settings.audioPolicyBlockedBadge : preferred ? text.settings.audioPriorityAddedBadge : ""}
                  </option>
                );
              })}
            </select>
          </div>
        </Field>

        <Field label={<><IconMicrophoneOff size={16} aria-hidden="true" />{text.settings.audioInputBlacklist}</>} className="audio-device-group" group>
          <div className="audio-device-list">
            {audioDevices.map((device) => (
              <label key={device.id} className="audio-device-row audio-device-option">
                <input
                  type="checkbox"
                  checked={containsInputDeviceRef(policy.blacklist, device)}
                  onChange={(event) => updatePolicy(toggleBlacklistedDevice(policy, inputDeviceRef(device), event.target.checked))}
                />
                <AudioDeviceName name={device.name} detail={device.is_default ? text.settings.audioDeviceDefault : undefined} />
              </label>
            ))}
            {missingBlacklistedDevices.map((blocked) => (
              <label key={`${blocked.id}:${blocked.name}`} className="audio-device-row audio-device-option">
                <input
                  type="checkbox"
                  checked
                  onChange={(event) => updatePolicy(toggleBlacklistedDevice(policy, blocked, event.target.checked))}
                />
                <AudioDeviceName name={blocked.name || blocked.id} detail={text.settings.audioDeviceUnavailable} />
              </label>
            ))}
          </div>
          {audioDevices.length === 0 && missingBlacklistedDevices.length === 0 ? <p className="settings-help-text">{text.settings.audioNoInputDevices}</p> : null}
        </Field>
      </div>
    </section>
  );
}
