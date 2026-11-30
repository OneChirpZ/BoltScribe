import type { TablerIcon } from "@tabler/icons-react";
import { useId, useRef, type KeyboardEvent, type ReactNode } from "react";

type Tab<T> = { id: T; label: string; icon: TablerIcon; content: ReactNode };

export default function PageTabs<T extends string>({ tabs, value, onChange, label, paneClassName }: {
  tabs: Tab<T>[];
  value: T;
  onChange: (value: T) => void;
  label: string;
  paneClassName?: string;
}) {
  const prefix = useId();
  const buttons = useRef<Array<HTMLButtonElement | null>>([]);

  function handleKeyDown(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    let next: number;
    switch (event.key) {
      case "Home": next = 0; break;
      case "End": next = tabs.length - 1; break;
      case "ArrowLeft": next = (index + tabs.length - 1) % tabs.length; break;
      case "ArrowRight": next = (index + 1) % tabs.length; break;
      default: return;
    }
    event.preventDefault();
    onChange(tabs[next].id);
    buttons.current[next]?.focus();
  }

  return (
    <>
      <div className="page-tabs" role="tablist" aria-label={label}>
        {tabs.map(({ id, label: name, icon: Icon }, index) => (
          <button key={id} ref={(node) => { buttons.current[index] = node; }} type="button" role="tab"
            id={`${prefix}-${id}-tab`} aria-controls={`${prefix}-${id}-panel`} aria-selected={value === id}
            tabIndex={value === id ? 0 : -1} onClick={() => onChange(id)} onKeyDown={(event) => handleKeyDown(event, index)}>
            <Icon size={16} aria-hidden="true" />{name}
          </button>
        ))}
      </div>
      {tabs.map(({ id, content }) => (
        <div key={id} className={paneClassName} id={`${prefix}-${id}-panel`} role="tabpanel"
          aria-labelledby={`${prefix}-${id}-tab`} hidden={value !== id}>
          {content}
        </div>
      ))}
    </>
  );
}
