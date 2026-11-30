import { fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { expect, it, vi } from "vitest";
import { createBrowserPreviewState } from "../../app/api/previewData";
import { translations } from "../../domain/i18n";
import OutputDuckingSection from "./OutputDuckingSection";

vi.mock("../../domain/platform", async (importOriginal) => ({
  ...await importOriginal<typeof import("../../domain/platform")>(),
  supportsOutputVolumeDucking: () => true,
  supportsSoundSourceHotkeyFallback: () => true,
}));

function OutputFixture() {
  const preview = createBrowserPreviewState();
  const [config, setConfig] = useState(() => {
    preview.config.audio.output_volume_ducking!.enabled = true;
    preview.config.audio.output_volume_ducking!.sound_source_hotkey_fallback_enabled = false;
    return preview.config;
  });
  return <OutputDuckingSection config={config} audioOutputDevices={preview.audioOutputDevices}
    onChange={setConfig} text={translations["zh-CN"]} />;
}

it("reveals only active output controls and retains the settings when switching modes", () => {
  render(<OutputFixture />);
  const slider = () => screen.getByRole("slider", { name: "降低幅度" }) as HTMLInputElement;
  const fallback = screen.getByRole("checkbox", { name: "SoundSource 静音回退" });
  const shortcut = () => screen.queryByRole("combobox", { name: "SoundSource 静音快捷键 · 主按键" });

  fireEvent.change(slider(), { target: { value: "42" } });
  fireEvent.click(screen.getByRole("radio", { name: "直接静音" }));
  expect(screen.queryByRole("slider")).toBeNull();
  fireEvent.click(screen.getByRole("radio", { name: "降低音量" }));
  expect(slider().value).toBe("42");

  expect(shortcut()).toBeNull();
  fireEvent.click(fallback);
  fireEvent.change(shortcut()!, { target: { value: "B" } });
  fireEvent.click(fallback);
  expect(shortcut()).toBeNull();
  fireEvent.click(fallback);
  expect((shortcut() as HTMLSelectElement).value).toBe("B");
});
