import type { TablerIcon } from "@tabler/icons-react";
import type { ReactNode } from "react";

export default function PanelHeader({ title, icon: Icon, action, as: Heading = "h1" }: {
  title: string;
  icon?: TablerIcon;
  action?: ReactNode;
  as?: "h1" | "h2";
}) {
  return (
    <header className="panel-header">
      <div className="page-heading">
        {Icon ? <span className="page-heading-icon"><Icon size={22} aria-hidden="true" /></span> : null}
        <Heading>{title}</Heading>
      </div>
      {action}
    </header>
  );
}
