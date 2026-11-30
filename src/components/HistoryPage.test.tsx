import { fireEvent, render, screen, within } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { createBrowserPreviewState } from "../app/api/previewData";
import { translations } from "../domain/i18n";
import HistoryPage from "./HistoryPage";

it("opens record actions in a floating menu and returns keyboard focus", () => {
  const record = createBrowserPreviewState().history[0];
  const onCopy = vi.fn();
  render(<HistoryPage history={[record]} canRetry canDelete onCopy={onCopy} onRefresh={vi.fn()}
    onRetry={vi.fn()} onDelete={vi.fn()} onOpenLearning={vi.fn()} text={translations["zh-CN"]} />);

  const trigger = screen.getByRole("button", { name: "更多操作" });
  trigger.focus();
  fireEvent.keyDown(trigger, { key: "ArrowDown" });

  const menu = screen.getByRole("menu", { name: "更多操作" });
  const raw = within(menu).getByRole("menuitem", { name: "复制原文" });
  expect(screen.getByRole("article").contains(menu)).toBe(false);
  expect(document.activeElement).toBe(raw);
  fireEvent.keyDown(raw, { key: "ArrowDown" });
  expect(document.activeElement).toBe(within(menu).getByRole("menuitem", { name: "学习记录" }));
  fireEvent.keyDown(menu, { key: "Escape" });
  expect(screen.queryByRole("menu")).toBeNull();
  expect(document.activeElement).toBe(trigger);

  fireEvent.click(trigger);
  fireEvent.click(screen.getByRole("menuitem", { name: "复制原文" }));
  expect(onCopy).toHaveBeenCalledWith(record.raw_text, translations["zh-CN"].history.rawLabel);
  expect(screen.queryByRole("menu")).toBeNull();
});
