import { IconAdjustments, IconDatabase, IconHeadphones, IconKeyboard, IconSettings } from "@tabler/icons-react";
import { useState } from "react";
import PageTabs from "../components/PageTabs";
import PanelHeader from "../components/PanelHeader";
import AdvancedSettingsSection from "./settings/AdvancedSettingsSection";
import AppearanceSystemSection from "./settings/AppearanceSystemSection";
import AudioSection from "./settings/AudioSection";
import ConfigPortabilitySection from "./settings/ConfigPortabilitySection";
import DataDirectorySection from "./settings/DataDirectorySection";
import OverlaySection from "./settings/OverlaySection";
import RetentionDataSection from "./settings/RetentionDataSection";
import TriggerSection from "./settings/TriggerSection";
import type { SettingsPageProps } from "./settings/types";

type SettingsTab = "general" | "triggers" | "audio" | "data";

export default function SettingsPage(props: SettingsPageProps) {
  const [tab, setTab] = useState<SettingsTab>("general");
  const { settings } = props.text;
  return (
    <section className="panel page-stack settings-page">
      <PanelHeader title={settings.title} icon={IconSettings} />
      <div className="settings-workspace">
        <PageTabs<SettingsTab> value={tab} onChange={setTab} label={settings.title} paneClassName="settings-pane" tabs={[
          { id: "general", label: settings.generalTab, icon: IconAdjustments, content: <>
            <AppearanceSystemSection {...props} />
            <OverlaySection {...props} />
          </> },
          { id: "triggers", label: settings.triggersTab, icon: IconKeyboard, content: <TriggerSection {...props} /> },
          { id: "audio", label: settings.audioTab, icon: IconHeadphones, content: <>
            <AudioSection {...props} />
            {tab === "audio" ? <AdvancedSettingsSection {...props} /> : null}
          </> },
          { id: "data", label: settings.dataTab, icon: IconDatabase, content: <>
            <DataDirectorySection {...props} />
            <RetentionDataSection {...props} />
            <ConfigPortabilitySection {...props} />
          </> },
        ]} />
      </div>
    </section>
  );
}
