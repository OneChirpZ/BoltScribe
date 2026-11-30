import { IconArrowRight, IconList, IconPlayerPause, IconPlayerPlay, IconPlus, IconTextSize, IconTrash } from "@tabler/icons-react";
import { useEffect, useId, useMemo, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import type { TextBundle } from "../domain/i18n";
import {
  appendTextLine,
  normalizedKey,
  parseCorrectionRulesText,
  parseDictionaryText,
  removeTextLine,
  replaceTextLine,
  serializeCorrectionRule,
  serializeDictionaryItem,
  setDictionaryTermDisabled,
  type CorrectionRuleLine,
  type DictionaryLine,
  type TextLineRange,
} from "../domain/correctionText";

type EditorMode = "items" | "text";

export default function CorrectionLineEditor({
  kind,
  value,
  disabledDictionaryTerms = [],
  onChange,
  onDisabledDictionaryTermsChange,
  text,
}: {
  kind: "dictionary" | "rules";
  value: string;
  disabledDictionaryTerms?: string[];
  onChange: (value: string) => void;
  onDisabledDictionaryTermsChange?: (terms: string[]) => void;
  text: TextBundle;
}) {
  const [mode, setMode] = useState<EditorMode>("items");
  const [pendingSelection, setPendingSelection] = useState<TextLineRange | null>(null);
  const bulkEditorRef = useRef<HTMLTextAreaElement>(null);
  const modeTabsId = useId();
  const dictionaryLines = useMemo(() => kind === "dictionary" ? parseDictionaryText(value) : [], [kind, value]);
  const ruleLines = useMemo(() => kind === "rules" ? parseCorrectionRulesText(value) : [], [kind, value]);
  const dictionaryEntries = dictionaryLines.filter((line): line is Extract<DictionaryLine, { kind: "entry" }> => line.kind === "entry");
  const disabledTermSet = new Set(disabledDictionaryTerms.map(normalizedKey).filter(Boolean));
  const enabledDictionaryEntries = dictionaryEntries.filter((line) => !disabledTermSet.has(normalizedKey(line.term)));
  const disabledDictionaryEntries = dictionaryEntries.filter((line) => disabledTermSet.has(normalizedKey(line.term)));
  const rules = ruleLines.filter((line): line is Extract<CorrectionRuleLine, { kind: "rule" }> => line.kind === "rule");
  const unparsedRules = ruleLines.filter((line): line is Extract<CorrectionRuleLine, { kind: "unparsed" }> => line.kind === "unparsed");
  const duplicateTerms = duplicateKeys(dictionaryEntries.map((line) => line.term));
  const duplicateRuleSources = duplicateKeys(rules.map((line) => line.source));

  useEffect(() => {
    if (mode !== "text" || !pendingSelection) {
      return;
    }
    const frame = window.requestAnimationFrame(() => {
      const editor = bulkEditorRef.current;
      editor?.focus();
      editor?.setSelectionRange(pendingSelection.start, pendingSelection.contentEnd);
      setPendingSelection(null);
    });
    return () => window.cancelAnimationFrame(frame);
  }, [mode, pendingSelection]);

  function openTextLine(range: TextLineRange) {
    setPendingSelection(range);
    setMode("text");
  }

  return (
    <div className="correction-line-editor">
      <div className="correction-editor-toolbar">
        <span className="correction-item-count">
          {text.correction.itemCount(kind === "dictionary" ? dictionaryEntries.length : rules.length)}
        </span>
        <ModeSwitch idPrefix={modeTabsId} mode={mode} onChange={setMode} text={text} />
      </div>

      {mode === "text" ? (
        <div
          className="correction-bulk-workspace"
          id={`${modeTabsId}-text-panel`}
          role="tabpanel"
          aria-labelledby={`${modeTabsId}-text-tab`}
        >
          <div className="correction-bulk-panel">
            <label className="correction-fill-field" data-dictionary-text={kind === "dictionary" ? value : undefined}>
              <span className="field-label">
                {kind === "dictionary" ? text.correction.dictionaryTextLabel : text.correction.rulesTextLabel}
              </span>
              <textarea
                ref={bulkEditorRef}
                className="correction-bulk-editor"
                value={value}
                spellCheck={false}
                onChange={(event) => onChange(event.target.value)}
              />
            </label>
            <p className="correction-format-help">
              {kind === "dictionary" ? text.correction.dictionaryHelp : text.correction.correctionRulesHelp}
            </p>
          </div>
          {kind === "dictionary" ? (
            <DisabledDictionarySection
              value={value}
              entries={disabledDictionaryEntries}
              disabledTerms={disabledDictionaryTerms}
              duplicateTerms={duplicateTerms}
              onChange={onChange}
              onDisabledTermsChange={onDisabledDictionaryTermsChange}
              text={text}
            />
          ) : null}
        </div>
      ) : (
        <div
          className="correction-items-panel"
          id={`${modeTabsId}-items-panel`}
          role="tabpanel"
          aria-labelledby={`${modeTabsId}-items-tab`}
        >
          {kind === "dictionary" ? (
            <DictionaryItems
              value={value}
              entries={enabledDictionaryEntries}
              disabledEntries={disabledDictionaryEntries}
              disabledTerms={disabledDictionaryTerms}
              duplicateTerms={duplicateTerms}
              onChange={onChange}
              onDisabledTermsChange={onDisabledDictionaryTermsChange}
              text={text}
            />
          ) : (
            <RuleItems
              value={value}
              rules={rules}
              unparsedRules={unparsedRules}
              duplicateSources={duplicateRuleSources}
              onChange={onChange}
              onOpenTextLine={openTextLine}
              text={text}
            />
          )}
        </div>
      )}
    </div>
  );
}

function ModeSwitch({
  idPrefix,
  mode,
  onChange,
  text,
}: {
  idPrefix: string;
  mode: EditorMode;
  onChange: (mode: EditorMode) => void;
  text: TextBundle;
}) {
  const modes: EditorMode[] = ["items", "text"];

  function handleKeyDown(event: KeyboardEvent<HTMLButtonElement>, currentMode: EditorMode) {
    const currentIndex = modes.indexOf(currentMode);
    let nextIndex = currentIndex;
    if (event.key === "ArrowRight") {
      nextIndex = (currentIndex + 1) % modes.length;
    } else if (event.key === "ArrowLeft") {
      nextIndex = (currentIndex - 1 + modes.length) % modes.length;
    } else if (event.key === "Home") {
      nextIndex = 0;
    } else if (event.key === "End") {
      nextIndex = modes.length - 1;
    } else {
      return;
    }
    event.preventDefault();
    onChange(modes[nextIndex]);
    const tabList = event.currentTarget.parentElement;
    window.requestAnimationFrame(() => {
      const tabs = tabList?.querySelectorAll<HTMLButtonElement>("button[role='tab']");
      tabs?.[nextIndex]?.focus();
    });
  }

  return (
    <div className="segmented-control correction-mode-switch" role="tablist" aria-label={text.correction.modeSwitchLabel}>
      {modes.map((item) => (
        <button
          key={item}
          className={mode === item ? "active" : ""}
          type="button"
          role="tab"
          id={`${idPrefix}-${item}-tab`}
          aria-controls={`${idPrefix}-${item}-panel`}
          aria-selected={mode === item}
          tabIndex={mode === item ? 0 : -1}
          onClick={() => onChange(item)}
          onKeyDown={(event) => handleKeyDown(event, item)}
        >
          {item === "items" ? <IconList size={15} aria-hidden="true" /> : <IconTextSize size={15} aria-hidden="true" />}
          {item === "items" ? text.correction.itemMode : text.correction.textMode}
        </button>
      ))}
    </div>
  );
}

function DictionaryItems({
  value,
  entries,
  disabledEntries,
  disabledTerms,
  duplicateTerms,
  onChange,
  onDisabledTermsChange,
  text,
}: {
  value: string;
  entries: Array<Extract<DictionaryLine, { kind: "entry" }>>;
  disabledEntries: Array<Extract<DictionaryLine, { kind: "entry" }>>;
  disabledTerms: string[];
  duplicateTerms: Set<string>;
  onChange: (value: string) => void;
  onDisabledTermsChange?: (terms: string[]) => void;
  text: TextBundle;
}) {
  const [newTerm, setNewTerm] = useState("");
  const [addError, setAddError] = useState("");
  const addInputRef = useRef<HTMLInputElement>(null);

  function addTerm(event: FormEvent) {
    event.preventDefault();
    const term = serializeDictionaryItem(newTerm);
    if (!term) {
      setAddError(text.correction.termRequired);
      return;
    }
    onChange(appendTextLine(value, term));
    setNewTerm("");
    setAddError("");
    addInputRef.current?.focus();
  }

  return (
    <>
      <form className="dictionary-add-form" onSubmit={addTerm}>
        <label>
          <span className="visually-hidden">{text.correction.addTerm}</span>
          <input
            ref={addInputRef}
            value={newTerm}
            placeholder={text.correction.termPlaceholder}
            onChange={(event) => {
              setNewTerm(event.target.value);
              if (addError) setAddError("");
            }}
            onKeyDown={(event) => {
              if (event.key === "Escape") {
                setNewTerm("");
                setAddError("");
              }
            }}
          />
        </label>
        <button className="primary small vocabulary-button" type="submit"><IconPlus size={16} aria-hidden="true" />{text.correction.addTerm}</button>
        {addError ? <span className="field-error">{addError}</span> : null}
      </form>
      <section className="dictionary-term-section">
        <div className="dictionary-term-section-heading">
          <strong>{text.correction.enabledDictionaryTerms}</strong>
          <span>{text.correction.itemCount(entries.length)}</span>
        </div>
        <div className="dictionary-chip-list" role="list">
          {entries.length === 0 ? (
            <div className="structured-empty dictionary-empty-state">
              {disabledEntries.length === 0 ? text.correction.emptyDictionary : text.correction.emptyEnabledDictionary}
            </div>
          ) : null}
          {entries.map((line) => (
            <DictionaryRow
              key={line.range.index}
              line={line}
              duplicate={duplicateTerms.has(normalizedKey(line.term))}
              disabled={false}
              onToggle={() => onDisabledTermsChange?.(setDictionaryTermDisabled(value, disabledTerms, line.term, true))}
              onDelete={() => onChange(removeTextLine(value, line.range))}
              text={text}
            />
          ))}
        </div>
      </section>
      <DisabledDictionarySection
        value={value}
        entries={disabledEntries}
        disabledTerms={disabledTerms}
        duplicateTerms={duplicateTerms}
        onChange={onChange}
        onDisabledTermsChange={onDisabledTermsChange}
        text={text}
      />
    </>
  );
}

function DisabledDictionarySection({
  value,
  entries,
  disabledTerms,
  duplicateTerms,
  onChange,
  onDisabledTermsChange,
  text,
}: {
  value: string;
  entries: Array<Extract<DictionaryLine, { kind: "entry" }>>;
  disabledTerms: string[];
  duplicateTerms: Set<string>;
  onChange: (value: string) => void;
  onDisabledTermsChange?: (terms: string[]) => void;
  text: TextBundle;
}) {
  if (!entries.length) return null;
  return (
    <section className="dictionary-term-section disabled-dictionary-section">
      <div className="dictionary-term-section-heading">
        <strong>{text.correction.disabledDictionaryTerms}</strong>
        <span>{text.correction.itemCount(entries.length)}</span>
      </div>
      <div className="dictionary-chip-list" role="list">
        {entries.map((line) => (
          <DictionaryRow
            key={line.range.index}
            line={line}
            duplicate={duplicateTerms.has(normalizedKey(line.term))}
            disabled
            onToggle={() => onDisabledTermsChange?.(setDictionaryTermDisabled(value, disabledTerms, line.term, false))}
            onDelete={() => onChange(removeTextLine(value, line.range))}
            text={text}
          />
        ))}
      </div>
    </section>
  );
}

function DictionaryRow({
  line,
  duplicate,
  disabled,
  onToggle,
  onDelete,
  text,
}: {
  line: Extract<DictionaryLine, { kind: "entry" }>;
  duplicate: boolean;
  disabled: boolean;
  onToggle: () => void;
  onDelete: () => void;
  text: TextBundle;
}) {
  const duplicateDescriptionId = `${line.range.index}-duplicate-term`;
  const toggleLabel = disabled ? text.correction.enableTerm(line.term) : text.correction.disableTerm(line.term);
  const deleteLabel = text.correction.deleteTerm(line.term);
  const ToggleIcon = disabled ? IconPlayerPlay : IconPlayerPause;
  const className = ["dictionary-chip", duplicate ? "duplicate" : "", disabled ? "disabled" : ""]
    .filter(Boolean)
    .join(" ");

  return (
    <span className={className} role="listitem">
      <span className="dictionary-chip-text" title={line.term}>{line.term}</span>
      {duplicate ? <span className="visually-hidden" id={duplicateDescriptionId}>{text.correction.duplicateTerm}</span> : null}
      <button
        className="vocabulary-icon-button dictionary-term-toggle"
        type="button"
        onClick={onToggle}
        aria-label={toggleLabel}
        title={toggleLabel}
      >
        <ToggleIcon size={15} aria-hidden="true" />
      </button>
      <button
        className="vocabulary-icon-button vocabulary-delete"
        type="button"
        onClick={onDelete}
        aria-label={deleteLabel}
        title={deleteLabel}
        aria-describedby={duplicate ? duplicateDescriptionId : undefined}
      >
        <IconTrash size={15} aria-hidden="true" />
      </button>
    </span>
  );
}

function RuleItems({
  value,
  rules,
  unparsedRules,
  duplicateSources,
  onChange,
  onOpenTextLine,
  text,
}: {
  value: string;
  rules: Array<Extract<CorrectionRuleLine, { kind: "rule" }>>;
  unparsedRules: Array<Extract<CorrectionRuleLine, { kind: "unparsed" }>>;
  duplicateSources: Set<string>;
  onChange: (value: string) => void;
  onOpenTextLine: (range: TextLineRange) => void;
  text: TextBundle;
}) {
  const [source, setSource] = useState("");
  const [target, setTarget] = useState("");
  const [note, setNote] = useState("");
  const [addError, setAddError] = useState("");
  const sourceRef = useRef<HTMLInputElement>(null);

  function addRule(event: FormEvent) {
    event.preventDefault();
    if (!source.trim()) {
      setAddError(text.correction.sourceRequired);
      return;
    }
    if (!target.trim()) {
      setAddError(text.correction.targetRequired);
      return;
    }
    onChange(appendTextLine(value, serializeCorrectionRule({ source, target, note })));
    setSource("");
    setTarget("");
    setNote("");
    setAddError("");
    sourceRef.current?.focus();
  }

  return (
    <>
      <form className="rule-add-form" onSubmit={addRule}>
        <label>
          <span className="field-label">{text.correction.sourceLabel}</span>
          <input ref={sourceRef} value={source} placeholder={text.correction.sourcePlaceholder} onChange={(event) => { setSource(event.target.value); setAddError(""); }} />
        </label>
        <label>
          <span className="field-label">{text.correction.targetLabel}</span>
          <input value={target} placeholder={text.correction.targetPlaceholder} onChange={(event) => { setTarget(event.target.value); setAddError(""); }} />
        </label>
        <label>
          <span className="field-label">{text.correction.noteLabel}</span>
          <input value={note} placeholder={text.correction.notePlaceholder} onChange={(event) => setNote(event.target.value)} />
        </label>
        <button className="primary small vocabulary-button" type="submit"><IconPlus size={16} aria-hidden="true" />{text.correction.addRule}</button>
        {addError ? <span className="field-error">{addError}</span> : null}
      </form>
      {unparsedRules.length > 0 ? (
        <div className="unparsed-lines-warning" role="status">
          <div>
            <strong>{text.correction.unparsedTitle(unparsedRules.length)}</strong>
            <span>{text.correction.unparsedHelp}</span>
          </div>
          <div className="unparsed-line-actions">
            {unparsedRules.map((line) => (
              <button key={line.range.index} className="secondary small" type="button" onClick={() => onOpenTextLine(line.range)}>
                {text.correction.editTextLine(line.range.index + 1)}
              </button>
            ))}
          </div>
        </div>
      ) : null}
      {rules.length ? <>
        <div className="rule-list-heading" aria-hidden="true">
          <span>{text.correction.sourceLabel}</span>
          <span>{text.correction.targetLabel}</span>
          <span>{text.correction.noteLabel}</span>
        </div>
        <div className="structured-item-list" role="list">
          {rules.map((line) => (
            <RuleRow
              key={line.range.index}
              line={line}
              duplicate={duplicateSources.has(normalizedKey(line.source))}
              onReplace={(nextLine) => onChange(replaceTextLine(value, line.range, nextLine))}
              onDelete={() => onChange(removeTextLine(value, line.range))}
              text={text}
            />
          ))}
        </div>
      </> : <div className="structured-empty">{text.correction.emptyRules}</div>}
    </>
  );
}

function RuleRow({
  line,
  duplicate,
  onReplace,
  onDelete,
  text,
}: {
  line: Extract<CorrectionRuleLine, { kind: "rule" }>;
  duplicate: boolean;
  onReplace: (nextLine: string) => void;
  onDelete: () => void;
  text: TextBundle;
}) {
  const [source, setSource] = useState(line.source);
  const [target, setTarget] = useState(line.target);
  const [note, setNote] = useState(line.note);
  const deleteLabel = text.correction.deleteRule(line.source, line.target);

  useEffect(() => {
    setSource(line.source);
    setTarget(line.target);
    setNote(line.note);
  }, [line.range.raw]);

  function updateRule(nextSource: string, nextTarget: string, nextNote: string) {
    onReplace(serializeCorrectionRule({ source: nextSource, target: nextTarget, note: nextNote }));
  }

  return (
    <div className="rule-item-row" role="listitem">
      <label>
        <span className="visually-hidden">{text.correction.sourceLabel}</span>
        <input
          value={source}
          aria-invalid={!source.trim()}
          onChange={(event) => {
            const nextSource = event.target.value;
            setSource(nextSource);
            updateRule(nextSource, target, note);
          }}
        />
      </label>
      <IconArrowRight className="rule-arrow" size={16} aria-hidden="true" />
      <label>
        <span className="visually-hidden">{text.correction.targetLabel}</span>
        <input
          value={target}
          aria-invalid={!target.trim()}
          onChange={(event) => {
            const nextTarget = event.target.value;
            setTarget(nextTarget);
            updateRule(source, nextTarget, note);
          }}
        />
      </label>
      <label>
        <span className="visually-hidden">{text.correction.noteLabel}</span>
        <input
          value={note}
          onChange={(event) => {
            const nextNote = event.target.value;
            setNote(nextNote);
            updateRule(source, target, nextNote);
          }}
        />
      </label>
      <button className="vocabulary-icon-button vocabulary-delete" type="button" onClick={onDelete} aria-label={deleteLabel} title={deleteLabel}>
        <IconTrash size={16} aria-hidden="true" />
      </button>
      {!source.trim() ? <span className="structured-row-error">{text.correction.sourceRequired}</span> : null}
      {!target.trim() ? <span className="structured-row-error">{text.correction.targetRequired}</span> : null}
      {duplicate ? <span className="structured-row-warning">{text.correction.duplicateRule}</span> : null}
    </div>
  );
}

function duplicateKeys(values: string[]) {
  const counts = new Map<string, number>();
  for (const value of values) {
    const key = normalizedKey(value);
    if (key) counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  return new Set([...counts.entries()].filter(([, count]) => count > 1).map(([key]) => key));
}
