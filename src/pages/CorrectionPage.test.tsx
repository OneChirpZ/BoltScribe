import { fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { expect, it } from "vitest";
import { createBrowserPreviewState } from "../app/api/previewData";
import { translations } from "../domain/i18n";
import CorrectionPage from "./CorrectionPage";

function PromptPage() {
  const [config, setConfig] = useState(() => createBrowserPreviewState().config);
  return <CorrectionPage section="prompt" config={config} onChange={setConfig} text={translations["zh-CN"]} />;
}

it("updates the assembled prompt and preserves requirements when switching editor tabs", () => {
  render(<PromptPage />);
  fireEvent.change(screen.getByRole("textbox", {name: /纠错要求/}), {target:{value:"保留技术术语"}});
  const preview = screen.getByRole("region", {name: translations["zh-CN"].correction.preview});
  expect(preview.textContent).toContain("保留技术术语");
  expect((screen.getByRole("textbox", {name: "模板正文"}) as HTMLTextAreaElement).value).toContain("{{user_requirements}}");
  fireEvent.click(screen.getByRole("tab", {name:translations["zh-CN"].correction.systemPrompt}));
  fireEvent.click(screen.getByRole("tab", {name:"模板"}));
  expect((screen.getByRole("textbox", {name:"纠错要求"}) as HTMLTextAreaElement).value).toBe("保留技术术语");
});

it("switches vocabulary sources by keyboard and preserves a manual draft and learned search", async () => {
  const { config } = createBrowserPreviewState();
  render(<CorrectionPage section="dictionary" config={config} onChange={() => {}} text={translations["zh-CN"]} />);
  const manual = screen.getByRole("tab", { name: "手动词条" });
  const learned = screen.getByRole("tab", { name: "自学习词条" });

  fireEvent.change(screen.getByRole("textbox", { name: "添加词条" }), { target: { value: "Draft term" } });
  fireEvent.keyDown(manual, { key: "ArrowRight" });
  expect(document.activeElement).toBe(learned);
  expect(learned.getAttribute("aria-selected")).toBe("true");
  await screen.findByText("Kubernetes");
  fireEvent.change(screen.getByRole("searchbox"), { target: { value: "DemoTerm" } });
  expect(screen.queryByText("Kubernetes")).toBeNull();

  fireEvent.keyDown(learned, { key: "Home" });
  expect((screen.getByRole("textbox", { name: "添加词条" }) as HTMLInputElement).value).toBe("Draft term");
  fireEvent.click(learned);
  expect((screen.getByRole("searchbox") as HTMLInputElement).value).toBe("DemoTerm");
});
