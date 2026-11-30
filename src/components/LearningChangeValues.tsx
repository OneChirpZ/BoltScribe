import { learningChangeText } from "../domain/learningActivity";
import type { LearningChange, LearningEntryValue } from "../types";

export function LearningChangeValues({ change, language }: { change: LearningChange; language: string }) {
  const text = learningChangeText(language);
  function describe(value: LearningEntryValue) {
    return <>
      <span className="learning-change-term">
        {value.from ? <>{value.from} <span className="learning-entry-arrow" aria-hidden="true">→</span> </> : null}
        <strong>{value.term}</strong>
      </span>
      {value.enabled ? null : <span className="learning-change-paused">{text.paused}</span>}
      {value.note ? <span className="learning-entry-note"><strong>{text.note}</strong> {value.note.text}</span> : null}
    </>;
  }
  return (
    <dl className="learning-change-values" data-paired={Boolean(change.before && change.after)}>
      {change.before ? <div className="learning-change-before"><dt>{text.before}</dt><dd>{describe(change.before)}</dd></div> : null}
      {change.after ? <div><dt>{text.after}</dt><dd>{describe(change.after)}</dd></div> : null}
    </dl>
  );
}
