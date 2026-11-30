import { IconHeadphones, IconKeyboard, IconVolume, IconVolumeOff } from "@tabler/icons-react";
import { useId } from "react";
import Field from "../../components/Field";
import HelpTip from "../../components/HelpTip";
import ShortcutPicker from "../../components/ShortcutPicker";
import { soundSourceShortcutKeyOptions } from "../../domain/hotkeys";
import type { TextBundle } from "../../domain/i18n";
import { supportsOutputVolumeDucking, supportsSoundSourceHotkeyFallback } from "../../domain/platform";
import type { AppConfig, AudioOutputDevice, OutputVolumeDuckingConfig } from "../../types";
import AudioDeviceName from "./AudioDeviceName";

export default function OutputDuckingSection({
  config,
  audioOutputDevices,
  onChange,
  text,
}: {
  config: AppConfig;
  audioOutputDevices: AudioOutputDevice[];
  onChange: (config: AppConfig) => void;
  text: TextBundle;
}) {
  const modeName = useId();
  const canDuck = supportsOutputVolumeDucking();
  const supportsFallback = supportsSoundSourceHotkeyFallback();
  const ducking = normalizedOutputDucking(config);
  const fallbackEnabled = supportsFallback && ducking.sound_source_hotkey_fallback_enabled;
  const selectedNames = ducking.device_name_whitelist;
  const currentDevice = audioOutputDevices.find((device) => device.is_default);
  const currentExcluded = Boolean(currentDevice && selectedNames.length && !selectedNames.includes(currentDevice.name));
  const currentStatus = currentDevice && !currentExcluded ? deviceStatus(currentDevice, text, fallbackEnabled) : null;
  const availableNames = new Set(audioOutputDevices.map((device) => device.name));
  const missingNames = selectedNames.filter((name) => !availableNames.has(name));

  function update(patch: Partial<OutputVolumeDuckingConfig>) {
    onChange({
      ...config,
      audio: {
        ...config.audio,
        output_volume_ducking: { ...ducking, ...patch },
      },
    });
  }

  function toggleDeviceName(name: string, checked: boolean) {
    const otherNames = selectedNames.filter((item) => item !== name);
    update({ device_name_whitelist: checked ? uniqueStrings([...otherNames, name]) : otherNames });
  }

  function updateReduction(value: string) {
    update({ reduction_percent: clampPercent(Number(value)) });
  }

  return (
    <section className="settings-section output-ducking-block">
      <header className="section-title">
        <div className="settings-heading-with-help">
          <h2><IconVolume size={18} aria-hidden="true" />{text.settings.audioOutputVolumeDucking}</h2>
          {canDuck ? <HelpTip content={text.settings.outputVolumeDuckingHelp} /> : null}
        </div>
        <label className="toggle-row settings-compact-toggle">
          <input type="checkbox" checked={ducking.enabled} disabled={!canDuck}
            onChange={(event) => update({ enabled: event.target.checked })} />
          <span>{text.settings.outputVolumeDuckingEnabled}</span>
        </label>
      </header>
      {!canDuck ? <p className="settings-help-text">{text.settings.outputVolumeDuckingUnsupported}</p> : null}
      {ducking.enabled && canDuck ? (
        <>
          <div className="audio-device-columns output-ducking-layout">
            <div className="output-ducking-primary">
              <div className="output-current-device">
                {currentDevice ? <>
                  <span>{text.settings.outputVolumeDuckingCurrent}</span>
                  <strong>{currentDevice.name}</strong>
                </> : <span>{text.settings.outputVolumeDuckingNoOutputDevice}</span>}
                {currentExcluded ? <small>{text.settings.outputVolumeDuckingCurrentExcluded}</small> : null}
                {currentStatus ? <span className="output-device-warning">
                  {currentStatus.label}<HelpTip content={currentStatus.help} />
                </span> : null}
              </div>
              <fieldset className="audio-mode">
                <legend>{text.settings.outputVolumeDuckingMode}</legend>
                <div className="audio-mode-options">
                  <label className="audio-mode-option">
                    <input type="radio" name={modeName} checked={!ducking.mute_instead_of_reduce}
                      onChange={() => update({ mute_instead_of_reduce: false })} />
                    <IconVolume size={15} aria-hidden="true" />{text.settings.outputVolumeDuckingReduce}
                  </label>
                  <label className="audio-mode-option">
                    <input type="radio" name={modeName} checked={ducking.mute_instead_of_reduce}
                      onChange={() => update({ mute_instead_of_reduce: true })} />
                    <IconVolumeOff size={15} aria-hidden="true" />{text.settings.outputVolumeDuckingMuteInstead}
                  </label>
                  <HelpTip content={text.settings.outputVolumeDuckingMuteInsteadHelp} />
                </div>
              </fieldset>
              {!ducking.mute_instead_of_reduce ? (
                <Field label={text.settings.outputVolumeDuckingReduction} group>
                  <div className="range-with-value output-ducking-range">
                    <input className="range-input" type="range" aria-label={text.settings.outputVolumeDuckingReduction}
                      min="0" max="100" step="1" value={ducking.reduction_percent}
                      onChange={(event) => updateReduction(event.target.value)} />
                    <input type="number" aria-label={text.settings.outputVolumeDuckingReduction}
                      min="0" max="100" step="1" value={ducking.reduction_percent}
                      onChange={(event) => updateReduction(event.target.value)} />
                    <span>%</span>
                  </div>
                </Field>
              ) : null}
            </div>
            <Field label={<><IconHeadphones size={16} aria-hidden="true" />{text.settings.outputVolumeDuckingWhitelist}</>} className="audio-device-group" group>
              <div className="audio-device-list">
                {audioOutputDevices.map((device) => {
                  const status = deviceStatus(device, text, fallbackEnabled);
                  const detail = [device.is_default ? text.settings.audioDeviceDefault : "", status?.label].filter(Boolean).join(" · ");
                  return (
                    <label key={device.id} className="audio-device-row audio-device-option">
                      <input type="checkbox" checked={selectedNames.includes(device.name)}
                        onChange={(event) => toggleDeviceName(device.name, event.target.checked)} />
                      <AudioDeviceName name={device.name} detail={detail} />
                    </label>
                  );
                })}
                {missingNames.map((name) => (
                  <label key={name} className="audio-device-row audio-device-option">
                    <input type="checkbox" checked onChange={(event) => toggleDeviceName(name, event.target.checked)} />
                    <AudioDeviceName name={name} detail={text.settings.audioDeviceUnavailable} />
                  </label>
                ))}
              </div>
              {audioOutputDevices.length === 0 ? <p className="settings-help-text">{text.settings.audioNoOutputDevices}</p> : null}
              {selectedNames.length === 0 ? <p className="settings-help-text">{text.settings.outputVolumeDuckingWhitelistAll}</p> : null}
            </Field>
          </div>
          {supportsFallback ? (
            <div className="sound-source-fallback">
              <div className="section-title">
                <label className="toggle-row settings-compact-toggle">
                  <input type="checkbox" checked={ducking.sound_source_hotkey_fallback_enabled}
                    onChange={(event) => update({ sound_source_hotkey_fallback_enabled: event.target.checked })} />
                  <IconKeyboard size={16} aria-hidden="true" />
                  <span>{text.settings.outputVolumeDuckingSoundSourceFallback}</span>
                </label>
                <HelpTip content={text.settings.outputVolumeDuckingSoundSourceHelp} />
              </div>
              {fallbackEnabled ? <ShortcutPicker
                label={text.settings.outputVolumeDuckingSoundSourceHotkey}
                enabled
                value={ducking.sound_source_toggle_mute_hotkey}
                onChange={(value) => update({ sound_source_toggle_mute_hotkey: value })}
                text={text}
                platform="macos"
                keyOptions={soundSourceShortcutKeyOptions}
                showEnabledToggle={false}
              /> : null}
            </div>
          ) : null}
        </>
      ) : null}
    </section>
  );
}

function normalizedOutputDucking(config: AppConfig): OutputVolumeDuckingConfig {
  const ducking = config.audio.output_volume_ducking;
  return {
    enabled: ducking?.enabled ?? false,
    mute_instead_of_reduce: ducking?.mute_instead_of_reduce ?? false,
    reduction_percent: ducking?.reduction_percent ?? 70,
    device_name_whitelist: ducking?.device_name_whitelist ?? [],
    sound_source_hotkey_fallback_enabled: ducking?.sound_source_hotkey_fallback_enabled ?? false,
    sound_source_toggle_mute_hotkey: ducking?.sound_source_toggle_mute_hotkey ?? "Cmd+Opt+Ctrl+A",
  };
}

function deviceStatus(device: AudioOutputDevice, text: TextBundle, fallback: boolean) {
  const settings = text.settings;
  if (device.supports_volume_control) return null;
  if (device.supports_mute_control) {
    return { label: settings.outputVolumeDuckingDeviceMuteFallbackBadge, help: settings.outputVolumeDuckingDeviceMuteFallback };
  }
  if (fallback) {
    return { label: settings.outputVolumeDuckingDeviceSoundSourceFallbackBadge, help: settings.outputVolumeDuckingSoundSourceHelp };
  }
  return { label: settings.outputVolumeDuckingDeviceUnsupportedBadge, help: settings.outputVolumeDuckingDeviceUnsupported };
}

function uniqueStrings(items: string[]): string[] {
  const values: string[] = [];
  for (const item of items) {
    const value = item.trim();
    if (value && !values.includes(value)) {
      values.push(value);
    }
  }
  return values;
}

function clampPercent(value: number): number {
  if (!Number.isFinite(value)) {
    return 0;
  }
  return Math.min(100, Math.max(0, Math.round(value)));
}
