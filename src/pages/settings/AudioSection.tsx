import { IconRefresh, IconWaveSine } from "@tabler/icons-react";
import { supportsAudioServiceRestart } from "../../domain/platform";
import InputVadSection from "./InputVadSection";
import OutputDuckingSection from "./OutputDuckingSection";
import type { SettingsPageProps } from "./types";

type AudioSectionProps = Pick<
  SettingsPageProps,
  | "config"
  | "audioDevices"
  | "audioOutputDevices"
  | "audioDevicesRefreshing"
  | "audioServiceRestarting"
  | "onChange"
  | "onRefreshAudioDevices"
  | "onRestartAudioService"
  | "vadTestStatus"
  | "canRestartAudioService"
  | "text"
>;

export default function AudioSection(props: AudioSectionProps) {
  const {
    audioDevicesRefreshing,
    audioServiceRestarting,
    canRestartAudioService,
    onRefreshAudioDevices,
    onRestartAudioService,
    text,
    vadTestStatus,
  } = props;

  function confirmAudioServiceRestart() {
    if (window.confirm(text.settings.audioRestartServiceConfirm)) {
      onRestartAudioService();
    }
  }

  return (
    <>
      <InputVadSection
        config={props.config}
        audioDevices={props.audioDevices}
        onChange={props.onChange}
        text={text}
        actions={(
          <div className="section-actions">
            {supportsAudioServiceRestart() ? (
              <button
                className="secondary small compact-button"
                type="button"
                disabled={!canRestartAudioService || audioServiceRestarting || audioDevicesRefreshing || vadTestStatus.mode !== "idle"}
                title={text.settings.audioRestartServiceHelp}
                onClick={confirmAudioServiceRestart}
              >
                <IconWaveSine size={15} aria-hidden="true" />
                {audioServiceRestarting ? text.settings.audioRestartingService : text.settings.audioRestartService}
              </button>
            ) : null}
            <button className="secondary small compact-button" type="button"
              disabled={audioDevicesRefreshing || audioServiceRestarting || vadTestStatus.mode !== "idle"}
              onClick={onRefreshAudioDevices}
            >
              <IconRefresh size={15} aria-hidden="true" />
              {audioDevicesRefreshing ? text.settings.audioRefreshingDevices : text.settings.audioRefreshDevices}
            </button>
          </div>
        )}
      />
      <OutputDuckingSection config={props.config} audioOutputDevices={props.audioOutputDevices} onChange={props.onChange} text={text} />
    </>
  );
}
