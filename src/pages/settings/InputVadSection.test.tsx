import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { createBrowserPreviewState } from "../../app/api/previewData";
import { translations } from "../../domain/i18n";
import type { AudioInputDevice } from "../../types";
import InputVadSection from "./InputVadSection";

const text = translations["zh-CN"];
const preferred: AudioInputDevice = { id: "preferred", name: "Wireless Mic", is_default: true, platform: "macos" };
const blocked: AudioInputDevice = { id: "blocked", name: "Capture Card", is_default: false, platform: "macos" };
const newlyConnected: AudioInputDevice = { id: "new", name: "New Microphone", is_default: false, platform: "windows" };

function inputConfig() {
  const config = createBrowserPreviewState().config;
  config.audio.input_device_priority = [{ id: preferred.id, name: preferred.name }];
  config.audio.input_device_blacklist = [{ id: blocked.id, name: blocked.name }];
  return config;
}

describe("InputVadSection", () => {
  it("keeps the selector enabled and explains devices that cannot be added", () => {
    const onChange = vi.fn();
    render(<InputVadSection config={inputConfig()} audioDevices={[preferred, blocked]} onChange={onChange} text={text} />);

    const select = screen.getByRole("combobox", { name: text.settings.audioPriorityAdd }) as HTMLSelectElement;
    expect(select.disabled).toBe(false);
    expect(select.selectedOptions[0].textContent).toBe("暂无可添加设备");
    expect((screen.getByRole("option", { name: "Wireless Mic（系统默认）（已添加）" }) as HTMLOptionElement).disabled).toBe(true);
    expect((screen.getByRole("option", { name: "Capture Card（已屏蔽）" }) as HTMLOptionElement).disabled).toBe(true);
    expect(onChange).not.toHaveBeenCalled();
  });

  it("adds a newly discovered microphone without duplicating or unblocking existing devices", () => {
    const config = inputConfig();
    const onChange = vi.fn();
    const { rerender } = render(<InputVadSection config={config} audioDevices={[preferred, blocked]} onChange={onChange} text={text} />);
    const audioDevices = [preferred, blocked, newlyConnected];
    rerender(<InputVadSection config={config} audioDevices={audioDevices} onChange={onChange} text={text} />);

    const select = screen.getByRole("combobox", { name: text.settings.audioPriorityAdd }) as HTMLSelectElement;
    expect(select.selectedOptions[0].textContent).toBe(text.settings.audioPriorityAdd);
    expect((screen.getByRole("option", { name: newlyConnected.name }) as HTMLOptionElement).disabled).toBe(false);
    fireEvent.change(select, { target: { value: preferred.id } });
    fireEvent.change(select, { target: { value: blocked.id } });
    expect(onChange).not.toHaveBeenCalled();

    fireEvent.change(select, { target: { value: newlyConnected.id } });
    expect(onChange).toHaveBeenCalledOnce();
    const next = onChange.mock.calls[0][0];
    expect(next.audio.input_device_priority).toEqual([
      { id: preferred.id, name: preferred.name },
      { id: newlyConnected.id, name: newlyConnected.name },
    ]);
    expect(next.audio.input_device_blacklist).toEqual(config.audio.input_device_blacklist);
    rerender(<InputVadSection config={next} audioDevices={audioDevices} onChange={onChange} text={text} />);
    expect(select.value).toBe("");
    expect((screen.getByRole("option", { name: "New Microphone（已添加）" }) as HTMLOptionElement).disabled).toBe(true);
  });

  it("shows when no input devices are connected", () => {
    render(<InputVadSection config={inputConfig()} audioDevices={[]} onChange={vi.fn()} text={text} />);

    const select = screen.getByRole("combobox", { name: text.settings.audioPriorityAdd }) as HTMLSelectElement;
    expect(select.disabled).toBe(false);
    expect(select.selectedOptions[0].textContent).toBe(text.settings.audioNoInputDevices);
  });
});
