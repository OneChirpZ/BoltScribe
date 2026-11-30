import { IconCpu, IconHistory, IconHome2, IconSettings, IconTextSpellcheck, type TablerIcon } from "@tabler/icons-react";
import type { Page } from "../domain/navigation";

const icons: Record<Page, TablerIcon> = {
  home: IconHome2,
  history: IconHistory,
  models: IconCpu,
  correction: IconTextSpellcheck,
  settings: IconSettings,
};

export default function NavButton({
  current,
  page,
  label,
  onClick,
  ariaExpanded,
}: {
  current: Page;
  page: Page;
  label: string;
  onClick: (page: Page) => void;
  ariaExpanded?: boolean;
}) {
  const Icon = icons[page];
  return (
    <button
      className={current === page ? "nav-button active" : "nav-button"}
      type="button"
      aria-current={current === page ? "page" : undefined}
      aria-expanded={ariaExpanded}
      onClick={() => onClick(page)}
    >
      <span className="nav-button-label"><Icon size={17} aria-hidden="true" />{label}</span>
    </button>
  );
}
