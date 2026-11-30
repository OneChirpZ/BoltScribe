import { IconBook, IconPencil, IconReplace, IconSparkles } from "@tabler/icons-react";
import { useId, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import type { AppConfig, PromptVariable } from "../types";
import CorrectionLineEditor from "../components/CorrectionLineEditor";
import TokenButton from "../components/TokenButton";
import type { TextBundle } from "../domain/i18n";
import type { CorrectionSection } from "../domain/navigation";
import { buildPromptPreview, isBuiltinVariable, normalizeVariableName, variableToken } from "../domain/promptTemplate";
import { enabledDictionaryText, reconcileDisabledDictionaryTerms } from "../domain/correctionText";
import { learningText } from "../domain/learning";
import LearningSection from "./LearningSection";

const promptEditors = ["template", "system", "variables"] as const;
type PromptEditor = (typeof promptEditors)[number];
const vocabularySources = ["manual", "learned"] as const;
type VocabularySource = (typeof vocabularySources)[number];

export default function CorrectionPage({
  config,
  onChange,
  onOpenModels,
  onOpenLearning,
  onOpenRecord,
  section,
  text,
}: {
  config: AppConfig;
  onChange: (config: AppConfig) => void;
  onOpenModels?: () => void;
  section: Exclude<CorrectionSection, "learning">;
  onOpenLearning?: () => void;
  onOpenRecord?: (id: string) => void;
  text: TextBundle;
}) {
  const dictionaryText = config.correction.dictionary_text ?? "";
  const disabledDictionaryTerms = config.correction.disabled_dictionary_terms ?? [];
  const correctionRulesText = config.correction.correction_rules_text ?? "";
  const promptDictionaryText = useMemo(
    () => enabledDictionaryText(dictionaryText, disabledDictionaryTerms),
    [dictionaryText, disabledDictionaryTerms],
  );
  const promptPreview = useMemo(
    () => buildPromptPreview(
      config.correction.user_requirements,
      promptDictionaryText,
      correctionRulesText,
      config.correction.variables,
      config.correction.prompt_template,
    ),
    [config.correction.user_requirements, promptDictionaryText, correctionRulesText, config.correction.variables, config.correction.prompt_template],
  );
  const templateRef = useRef<HTMLTextAreaElement>(null);
  const promptTabsId = useId();
  const [promptEditor, setPromptEditor] = useState<PromptEditor>("template");

  const variables = config.correction.variables ?? [];
  const sectionTitle = {
    dictionary: text.correction.dictionaryNav,
    rules: text.correction.rulesNav,
    prompt: text.correction.promptNav,
  }[section];
  const editorLabels = {
    template: text.correction.template,
    system: text.correction.systemPrompt, variables: text.correction.variablesNav,
  };
  const isDictionary = section === "dictionary";
  const VocabularyIcon = isDictionary ? IconBook : IconReplace;

  function updateDictionaryLines(value: string) {
    onChange({
      ...config,
      correction: {
        ...config.correction,
        dictionary_text: value,
        disabled_dictionary_terms: reconcileDisabledDictionaryTerms(value, disabledDictionaryTerms),
      },
    });
  }

  function updateDisabledDictionaryTerms(disabled_dictionary_terms: string[]) {
    onChange({
      ...config,
      correction: {
        ...config.correction,
        disabled_dictionary_terms,
      },
    });
  }

  function updateCorrectionRuleLines(value: string) {
    onChange({
      ...config,
      correction: {
        ...config.correction,
        correction_rules_text: value,
      },
    });
  }

  function updateVariable(index: number, next: PromptVariable) {
    const nextVariables = variables.map((variable, i) => (i === index ? next : variable));
    onChange({ ...config, correction: { ...config.correction, variables: nextVariables } });
  }

  function removeVariable(index: number) {
    const nextVariables = variables.filter((_, i) => i !== index);
    onChange({ ...config, correction: { ...config.correction, variables: nextVariables } });
  }

  function addVariable() {
    onChange({
      ...config,
      correction: {
        ...config.correction,
        variables: [...variables, { name: "", value: "" }],
      },
    });
  }

  function updatePromptTemplate(prompt_template: string) {
    onChange({
      ...config,
      correction: {
        ...config.correction,
        prompt_template,
      },
    });
  }

  function insertTemplateToken(token: string) {
    const template = config.correction.prompt_template;
    const textarea = templateRef.current;
    const start = textarea?.selectionStart ?? template.length;
    const end = textarea?.selectionEnd ?? template.length;
    const nextTemplate = `${template.slice(0, start)}${token}${template.slice(end)}`;
    updatePromptTemplate(nextTemplate);
    window.requestAnimationFrame(() => {
      templateRef.current?.focus();
      const cursor = start + token.length;
      templateRef.current?.setSelectionRange(cursor, cursor);
    });
  }

  function handlePromptTabKeyDown(event: KeyboardEvent<HTMLButtonElement>, current: PromptEditor) {
    if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) {
      return;
    }
    event.preventDefault();
    const currentIndex = promptEditors.indexOf(current);
    const nextIndex = event.key === "Home"
      ? 0
      : event.key === "End"
        ? promptEditors.length - 1
        : event.key === "ArrowRight"
          ? (currentIndex + 1) % promptEditors.length
          : (currentIndex - 1 + promptEditors.length) % promptEditors.length;
    const next = promptEditors[nextIndex];
    setPromptEditor(next);
    const tabList = event.currentTarget.parentElement;
    window.requestAnimationFrame(() => {
      const tabs = tabList?.querySelectorAll<HTMLButtonElement>("button[role='tab']");
      tabs?.[nextIndex]?.focus();
    });
  }

  return (
    <section className={`panel correction-page correction-page-${section}`}>
      <header className={section === "prompt" ? "correction-subpage-header" : "vocabulary-page-title"}>
        {section !== "prompt" ? <span className="vocabulary-title-icon"><VocabularyIcon size={22} aria-hidden="true" /></span> : null}
        <h1>{sectionTitle}</h1>
      </header>

      <div className={`correction-subpage-body correction-subpage-body-${section}`}>
        {section !== "prompt" ? (
          <VocabularyWorkspace
            key={section}
            language={config.ui.app_language}
            isDictionary={isDictionary}
            manual={isDictionary ? (
              <CorrectionLineEditor kind="dictionary" value={dictionaryText} text={text}
                disabledDictionaryTerms={disabledDictionaryTerms} onChange={updateDictionaryLines}
                onDisabledDictionaryTermsChange={updateDisabledDictionaryTerms} />
            ) : (
              <CorrectionLineEditor kind="rules" value={correctionRulesText} onChange={updateCorrectionRuleLines} text={text} />
            )}
            learned={<LearningSection kind={isDictionary ? "dictionary" : "rule"} config={config} onChange={onChange}
              onOpenModels={onOpenModels} onOpenLearning={onOpenLearning} onOpenRecord={onOpenRecord} />}
          />
        ) : null}

        {section === "prompt" ? (
          <div className="correction-prompt-workspace">
            <section className="correction-prompt-editor">
              <div className="prompt-editor-toolbar">
                <div className="segmented-control prompt-tabs" role="tablist" aria-label={text.correction.promptEditorLabel}>
                  {promptEditors.map((tab) => (
                    <button
                      key={tab}
                      className={promptEditor === tab ? "active" : ""}
                      type="button"
                      role="tab"
                      id={`${promptTabsId}-${tab}-tab`}
                      aria-controls={`${promptTabsId}-${tab}-panel`}
                      aria-selected={promptEditor === tab}
                      tabIndex={promptEditor === tab ? 0 : -1}
                      onClick={() => setPromptEditor(tab)}
                      onKeyDown={(event) => handlePromptTabKeyDown(event, tab)}
                    >
                      {editorLabels[tab]}
                    </button>
                  ))}
                </div>
                {promptEditor === "template" ? (
                  <div className="template-tokens">
                    {["{{user_requirements}}", "{{dictionary}}", "{{correction_rules}}", "{{raw_text}}"].map((token) => (
                      <TokenButton key={token} token={token} onClick={insertTemplateToken} label={text.correction.insertToken(token)} />
                    ))}
                    {variables.filter((variable) => variable.name.trim()).map((variable, index) => {
                      const token = variableToken(variable.name);
                      return <TokenButton key={`${variable.name}-${index}`} token={token} onClick={insertTemplateToken} label={text.correction.insertToken(token)} />;
                    })}
                  </div>
                ) : null}
              </div>
              <div
                className="correction-prompt-panel"
                id={`${promptTabsId}-${promptEditor}-panel`}
                role="tabpanel"
                aria-labelledby={`${promptTabsId}-${promptEditor}-tab`}
              >
                {promptEditor === "template" ? (
                  <div className="prompt-template-fields">
                    <label className="prompt-requirements-field">
                      <span className="field-label">{text.correction.requirementsNav}</span>
                      <textarea rows={2}
                        value={config.correction.user_requirements}
                        onChange={(event) => onChange({ ...config, correction: { ...config.correction, user_requirements: event.target.value } })} />
                    </label>
                    {config.correction.user_requirements && !config.correction.prompt_template.includes("{{user_requirements}}") ? (
                      <button type="button" className="secondary small" onClick={() => updatePromptTemplate(config.correction.prompt_template + "\n{{user_requirements}}")}>
                        {config.ui.app_language === "en-US" ? "Include requirements in template" : "将纠错要求加入模板"}
                      </button>
                    ) : null}
                    <label className="correction-fill-field">
                      <span className="field-label">{config.ui.app_language === "en-US" ? "Template body" : "模板正文"}</span>
                      <textarea ref={templateRef} className="correction-fill-editor prompt-workspace-textarea"
                        value={config.correction.prompt_template} spellCheck={false}
                        onChange={(event) => updatePromptTemplate(event.target.value)} />
                    </label>
                  </div>
                ) : promptEditor === "variables" ? (
                  <PromptVariablesEditor
                    variables={variables}
                    onAdd={addVariable}
                    onUpdate={updateVariable}
                    onRemove={removeVariable}
                    text={text}
                  />
                ) : (
                  <label className="correction-fill-field">
                    <span className="visually-hidden">{text.correction.systemPrompt}</span>
                    <textarea
                      className="correction-fill-editor prompt-workspace-textarea"
                      value={config.llm.system_prompt}
                      onChange={(event) => onChange({ ...config, llm: { ...config.llm, system_prompt: event.target.value } })}
                    />
                  </label>
                )}
              </div>
            </section>
            <section className="correction-message-preview" aria-label={text.correction.preview}>
              <div className="preview-title">{text.correction.preview}</div>
              <div className="preview-message preview-system-message">
                <h2>{text.correction.systemMessage}</h2>
                <pre>{config.llm.system_prompt}</pre>
              </div>
              <div className="preview-message preview-user-message">
                <h2>{text.correction.userMessage}</h2>
                <pre>{promptPreview}</pre>
              </div>
              <p className="preview-sample-note">{text.correction.sampleTranscriptNote}</p>
            </section>
          </div>
        ) : null}

      </div>
    </section>
  );
}

function VocabularyWorkspace({ language, isDictionary, manual, learned }: {
  language: string;
  isDictionary: boolean;
  manual: ReactNode;
  learned: ReactNode;
}) {
  const [source, setSource] = useState<VocabularySource>("manual");
  const id = useId();
  const text = learningText(language);
  const tabs = useRef<Record<VocabularySource, HTMLButtonElement | null>>({ manual: null, learned: null });
  const labels = {
    manual: isDictionary ? text.manualTerms : text.manualRules,
    learned: isDictionary ? text.terms : text.rules,
  };

  function handleKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    let next: VocabularySource;
    if (event.key === "Home") next = "manual";
    else if (event.key === "End") next = "learned";
    else if (event.key === "ArrowLeft" || event.key === "ArrowRight") next = source === "manual" ? "learned" : "manual";
    else return;

    event.preventDefault();
    setSource(next);
    tabs.current[next]?.focus();
  }

  return (
    <div className="vocabulary-workspace">
      <div className="vocabulary-tabs" role="tablist" aria-label={text.sourceTabs}>
        {vocabularySources.map((item) => {
          const Icon = item === "manual" ? IconPencil : IconSparkles;
          return (
            <button key={item} ref={(element) => { tabs.current[item] = element; }} type="button" role="tab"
              id={`${id}-${item}-tab`} aria-controls={`${id}-${item}-panel`} aria-selected={source === item}
              tabIndex={source === item ? 0 : -1} onClick={() => setSource(item)} onKeyDown={handleKeyDown}>
              <Icon size={16} aria-hidden="true" />{labels[item]}
            </button>
          );
        })}
      </div>
      {vocabularySources.map((item) => (
        <div key={item} className="vocabulary-pane" id={`${id}-${item}-panel`} role="tabpanel"
          aria-labelledby={`${id}-${item}-tab`} hidden={source !== item}>
          {item === "manual" ? manual : learned}
        </div>
      ))}
    </div>
  );
}

function PromptVariablesEditor({
  variables,
  onAdd,
  onUpdate,
  onRemove,
  text,
}: {
  variables: PromptVariable[];
  onAdd: () => void;
  onUpdate: (index: number, variable: PromptVariable) => void;
  onRemove: (index: number) => void;
  text: TextBundle;
}) {
  const normalizedVariableNames = variables.map((variable) => normalizeVariableName(variable.name));

  return (
    <div className="correction-variables-workspace">
      <div className="correction-variables-toolbar">
        <span>{text.correction.itemCount(variables.length)}</span>
        <button className="primary small" type="button" onClick={onAdd}>{text.correction.addVariable}</button>
      </div>
      <div className="variable-list correction-variable-list">
        {variables.length === 0 ? <div className="structured-empty">{text.correction.emptyVariables}</div> : null}
        {variables.map((variable, index) => {
          const normalizedName = normalizedVariableNames[index];
          const duplicate = Boolean(normalizedName) && normalizedVariableNames.filter((name) => name === normalizedName).length > 1;
          const builtinConflict = isBuiltinVariable(normalizedName);
          return (
            <div className="variable-entry correction-variable-entry" key={index}>
              <label>
                <span className="field-label">{text.correction.variableName}</span>
                <input
                  placeholder={text.correction.variableNamePlaceholder}
                  value={variable.name}
                  onChange={(event) => onUpdate(index, { ...variable, name: normalizeVariableName(event.target.value) })}
                />
              </label>
              <label>
                <span className="field-label">{text.correction.variableValue}</span>
                <textarea
                  placeholder={text.correction.variableValuePlaceholder}
                  value={variable.value}
                  onChange={(event) => onUpdate(index, { ...variable, value: event.target.value })}
                />
              </label>
              <button className="icon-button" type="button" onClick={() => onRemove(index)} aria-label={text.correction.deleteVariable}>×</button>
              {!normalizedName ? <span className="structured-row-error">{text.correction.variableNameRequired}</span> : null}
              {builtinConflict ? <span className="structured-row-error">{text.correction.variableBuiltinConflict}</span> : null}
              {duplicate ? <span className="structured-row-warning">{text.correction.variableDuplicate}</span> : null}
            </div>
          );
        })}
      </div>
    </div>
  );
}
