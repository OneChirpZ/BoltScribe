import { IconBook, IconEye, IconFileCode, IconPencil, IconReplace, IconSparkles, IconTemplate, IconTerminal2, IconVariable } from "@tabler/icons-react";
import { useId, useMemo, useRef, useState, type ReactNode } from "react";
import type { AppConfig, PromptVariable } from "../types";
import CorrectionLineEditor from "../components/CorrectionLineEditor";
import PageTabs from "../components/PageTabs";
import PanelHeader from "../components/PanelHeader";
import TokenButton from "../components/TokenButton";
import type { TextBundle } from "../domain/i18n";
import type { CorrectionSection } from "../domain/navigation";
import { buildPromptPreview, isBuiltinVariable, normalizeVariableName, variableToken } from "../domain/promptTemplate";
import { enabledDictionaryText, reconcileDisabledDictionaryTerms } from "../domain/correctionText";
import { learningText } from "../domain/learning";
import LearningSection from "./LearningSection";

type PromptEditor = "template" | "system" | "variables";
type VocabularySource = "manual" | "learned";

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
  const templateInputId = useId();
  const [promptEditor, setPromptEditor] = useState<PromptEditor>("template");

  const variables = config.correction.variables ?? [];
  const sectionTitle = {
    dictionary: text.correction.dictionaryNav,
    rules: text.correction.rulesNav,
    prompt: text.correction.promptNav,
  }[section];
  const isDictionary = section === "dictionary";
  const icon = isDictionary ? IconBook : section === "rules" ? IconReplace : IconTemplate;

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

  return (
    <section className={`panel correction-page correction-page-${section}`}>
      <PanelHeader title={sectionTitle} icon={icon} />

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
              <PageTabs<PromptEditor>
                value={promptEditor}
                onChange={setPromptEditor}
                label={text.correction.promptEditorLabel}
                paneClassName="correction-prompt-panel"
                tabs={[
                  { id: "template", label: text.correction.template, icon: IconFileCode, content: (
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
                      <div className="prompt-template-body">
                        <label className="field-label" htmlFor={templateInputId}>
                          {config.ui.app_language === "en-US" ? "Template body" : "模板正文"}
                        </label>
                        <div className="template-tokens">
                          {["{{user_requirements}}", "{{dictionary}}", "{{correction_rules}}", "{{raw_text}}"].map((token) => (
                            <TokenButton key={token} token={token} onClick={insertTemplateToken} label={text.correction.insertToken(token)} />
                          ))}
                          {variables.filter((variable) => variable.name.trim()).map((variable, index) => {
                            const token = variableToken(variable.name);
                            return <TokenButton key={`${variable.name}-${index}`} token={token} onClick={insertTemplateToken} label={text.correction.insertToken(token)} />;
                          })}
                        </div>
                        <textarea id={templateInputId} ref={templateRef} className="correction-fill-editor prompt-workspace-textarea"
                          value={config.correction.prompt_template} spellCheck={false}
                          onChange={(event) => updatePromptTemplate(event.target.value)} />
                      </div>
                    </div>
                  ) },
                  { id: "system", label: text.correction.systemPrompt, icon: IconTerminal2, content: (
                    <label className="correction-fill-field">
                      <span className="visually-hidden">{text.correction.systemPrompt}</span>
                      <textarea
                        className="correction-fill-editor prompt-workspace-textarea"
                        value={config.llm.system_prompt}
                        onChange={(event) => onChange({ ...config, llm: { ...config.llm, system_prompt: event.target.value } })}
                    />
                    </label>
                  ) },
                  { id: "variables", label: text.correction.variablesNav, icon: IconVariable, content: (
                    <PromptVariablesEditor
                      variables={variables}
                      onAdd={addVariable}
                      onUpdate={updateVariable}
                      onRemove={removeVariable}
                      text={text}
                    />
                  ) },
                ]}
              />
            </section>
            <section className="correction-message-preview" aria-label={text.correction.preview}>
              <h2 className="preview-title"><IconEye size={17} aria-hidden="true" />{text.correction.preview}</h2>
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
  const text = learningText(language);

  return (
    <div className="vocabulary-workspace">
      <PageTabs<VocabularySource> value={source} onChange={setSource} label={text.sourceTabs} paneClassName="vocabulary-pane"
        tabs={[
          { id: "manual", label: isDictionary ? text.manualTerms : text.manualRules, icon: IconPencil, content: manual },
          { id: "learned", label: isDictionary ? text.terms : text.rules, icon: IconSparkles, content: learned },
        ]} />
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
