import { useEffect, useState } from "react";
import { displayShortcutParts, formatShortcut, parseShortcut, shortcutKeyOptions, shortcutModifierOptions } from "../domain/hotkeys";
import type { ShortcutModifier } from "../domain/hotkeys";
import type { TextBundle } from "../domain/i18n";
import { runtimePlatform, type RuntimePlatform } from "../domain/platform";

type ShortcutKeyOption = {
  value: string;
  label: string;
};

export default function ShortcutPicker({
  label,
  enabled,
  value,
  onEnabledChange,
  onChange,
  text,
  platform: platformOverride,
  keyOptions,
  showEnabledToggle = true,
}: {
  label: string;
  enabled: boolean;
  value: string;
  onEnabledChange?: (enabled: boolean) => void;
  onChange: (value: string) => void;
  text: TextBundle;
  platform?: RuntimePlatform;
  keyOptions?: ShortcutKeyOption[];
  showEnabledToggle?: boolean;
}) {
  const platform = platformOverride ?? runtimePlatform();
  const parts = parseShortcut(value, platform);
  const modifierOptions = shortcutModifierOptions(platform);
  const platformKeyOptions = keyOptions ?? shortcutKeyOptions(platform);
  const [draftModifiers, setDraftModifiers] = useState<ShortcutModifier[]>(parts.modifiers);
  useEffect(() => {
    setDraftModifiers(parts.modifiers);
  }, [value, platform]);
  const options = platformKeyOptions.some((option) => option.value === parts.key) || !parts.key
    ? platformKeyOptions
    : [{ value: parts.key, label: parts.key }, ...platformKeyOptions];
  const activeModifiers = parts.key ? parts.modifiers : draftModifiers;

  function setKey(key: string) {
    onChange(formatShortcut({ modifiers: activeModifiers, key }));
  }

  function toggleModifier(modifier: ShortcutModifier) {
    const modifiers = activeModifiers.includes(modifier)
      ? activeModifiers.filter((item) => item !== modifier)
      : [...activeModifiers, modifier];
    if (parts.key) {
      onChange(formatShortcut({ ...parts, modifiers }));
    } else {
      setDraftModifiers(modifiers);
    }
  }

  return (
    <div className="shortcut-picker" role="group" aria-label={label}>
      <div className="shortcut-picker-header">
        <span className="shortcut-picker-title">{label}</span>
        {enabled ? <code>{displayShortcutParts(activeModifiers, parts.key, platform) || text.common.unset}</code>
          : <span className="shortcut-picker-off">{text.common.disabled}</span>}
        {showEnabledToggle ? (
          <label className="toggle-row settings-compact-toggle">
            <input type="checkbox" aria-label={`${label} · ${text.common.enabled}`} checked={enabled}
              onChange={(event) => onEnabledChange?.(event.target.checked)} />
          </label>
        ) : null}
      </div>
      {enabled ? <div className="shortcut-controls">
        <div className="shortcut-modifiers">
          {modifierOptions.map((modifier) => (
            <button
              key={modifier.value}
              type="button"
              className={activeModifiers.includes(modifier.value) ? "modifier-button active" : "modifier-button"}
              aria-pressed={activeModifiers.includes(modifier.value)}
              onClick={() => toggleModifier(modifier.value)}
            >
              {modifier.label}
            </button>
          ))}
        </div>
        <select className="shortcut-key-select" aria-label={`${label} · ${text.settings.shortcutKey}`} value={parts.key} onChange={(event) => setKey(event.target.value)}>
          <option value="">{text.common.unset}</option>
          {options.map((option) => (
            <option key={option.value} value={option.value}>{option.label}</option>
          ))}
        </select>
      </div> : null}
    </div>
  );
}
