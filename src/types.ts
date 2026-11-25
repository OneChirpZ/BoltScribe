export interface AppConfig {
  hotkey: string;
  hotkeys: string[];
  hotkey_enabled: boolean[];
  audio: AudioConfig;
  asr: AsrConfig;
  llm: LlmConfig;
  model_services: ModelService[];
  correction: CorrectionConfig;
  learning: LearningConfig;
  ui: UiConfig;
  retention: RetentionConfig;
  system: SystemConfig;
}

export interface AudioConfig {
  input_device_mode: "system_default" | "manual" | string;
  input_device_id: string | null;
  input_device_name: string | null;
  input_device_priority: AudioInputDeviceRef[];
  input_device_blacklist: AudioInputDeviceRef[];
  output_volume_ducking: OutputVolumeDuckingConfig;
  voice_activity_detection: VoiceActivityDetectionConfig;
}

export interface VoiceActivityDetectionConfig {
  enabled: boolean;
  noise_margin_db: number;
  confirmation_ms: number;
  noise_window_ms: number;
  initial_silence_timeout_secs: number;
}

export interface AudioInputDeviceRef {
  id: string;
  name: string;
}

export interface OutputVolumeDuckingConfig {
  enabled: boolean;
  mute_instead_of_reduce: boolean;
  reduction_percent: number;
  device_name_whitelist: string[];
  sound_source_hotkey_fallback_enabled: boolean;
  sound_source_toggle_mute_hotkey: string;
}

export interface AudioInputDevice {
  id: string;
  name: string;
  is_default: boolean;
  platform: string;
}

export interface AudioOutputDevice {
  id: string;
  name: string;
  is_default: boolean;
  platform: string;
  supports_volume_control: boolean;
  supports_mute_control: boolean;
}

export interface AsrConfig {
  provider: string;
  auth_mode: "api_key" | "legacy" | string;
  app_key: string;
  access_key: string;
  resource_id: string;
  stream_url: string;
  submit_url: string;
  query_url: string;
  language: string;
  connection_retry: AsrConnectionRetryConfig;
}

export interface AsrConnectionRetryConfig {
  live_post_stop_max_attempts: number;
  file_max_attempts: number;
  live_connect_timeout_ms: number;
  connect_timeout_ms: number;
  initial_delay_ms: number;
  max_delay_ms: number;
}

export interface LlmConfig {
  service_id: string;
  model: string;
  race_enabled: boolean;
  race_models: string[];
  race_targets: RaceModelTarget[];
  system_prompt: string;
  temperature: number;
  timeout_secs: number;
  fast_mode_enabled: boolean;
  thinking_enabled: boolean;
  thinking_effort: "none" | "minimal" | "low" | "medium" | "high" | "xhigh" | string;
  max_output_tokens: number | null;
}

export interface ModelService {
  id: string;
  name: string;
  provider: "openai" | "volc_ark" | "custom" | string;
  api_format: "chat_completions" | "responses" | string;
  endpoint: string;
  api_key: string;
  models: string[];
}


export interface LearningConfig {
  enabled: boolean;
  llm: LlmConfig;
}

export interface LearnedEntry {
  id: string;
  kind?: LearningEntryKind;
  term: string;
  from: string | null;
  note?: CorrectionNote | null;
  created_at: string;
  record_id: string;
  enabled: boolean;
}

export type LearningEntryKind = "legacy" | "dictionary" | "rule";
export type LearningChangeAction = "approve" | "dismiss" | "undo";

export interface CorrectionNote {
  text: string;
  model_family?: string | null;
}

export interface LearningEntryValue {
  term: string;
  from: string | null;
  enabled: boolean;
  note?: CorrectionNote | null;
}

export interface LearningChange {
  id: string;
  activity_id?: string | null;
  record_id: string;
  kind: LearningEntryKind;
  operation: "add" | "update" | "disable";
  origin: "manual" | "learned";
  before: LearningEntryValue | null;
  after: LearningEntryValue | null;
  status: "pending" | "applied" | "dismissed" | "undone";
  reason: string;
  created_at: string;
  effective?: boolean | null;
}

export type LearningActivityState =
  | "observing"
  | "queued"
  | "analyzing"
  | "learned"
  | "no_change"
  | "no_terms"
  | "skipped"
  | "failed"
  | "interrupted";

export interface LearningActivity {
  id: string;
  record_id: string;
  additional_record_ids?: string[];
  started_at: string;
  updated_at: string;
  finished_at: string | null;
  state: LearningActivityState;
  reason: string | null;
  model: string | null;
  service_id: string | null;
  entries: LearnedEntry[];
  error: string | null;
  original_text?: string | null;
  edited_text?: string | null;
  model_output?: string | null;
}

export interface LearningActivityPage {
  active: LearningActivity[];
  history: LearningActivity[];
  has_more: boolean;
}

export interface LearningStatus {
  observation: {
    supported: boolean;
    active: boolean;
    notifications: number;
    text_reads: number;
    completed: number;
    skipped: number;
  };
  processing: boolean;
  pending: boolean;
  submitted: number;
  analyzed: number;
  accepted: number;
  rejected: number;
  skipped: number;
  last_error: string | null;
}


export interface RaceModelTarget {
  service_id: string;
  model: string;
}

export interface UiConfig {
  app_language: "zh-CN" | "en-US" | string;
  theme: "system" | "light" | "dark" | string;
  recording_overlay_scale: number;
  recording_overlay_snap_range_percent: number;
  recording_overlay_offset_x: number;
  recording_overlay_offset_y: number;
}

export interface RecordingOverlayPositionUpdate {
  recording_overlay_offset_x: number;
  recording_overlay_offset_y: number;
}

export interface RetentionConfig {
  max_history_records: number;
  max_storage_bytes: number;
}

export interface SystemConfig {
  launch_at_login: boolean;
  hide_dock_icon: boolean;
  show_menu_bar_icon: boolean;
  tray_left_click_recording_enabled: boolean;
  fn_long_press_enabled: boolean;
  fn_long_press_duration_ms: number;
}

export interface CorrectionConfig {
  enabled: boolean;
  user_requirements: string;
  prompt_template: string;
  variables: PromptVariable[];
  dictionary_text: string;
  disabled_dictionary_terms: string[];
  correction_rules_text: string;
  correction_rules: CorrectionRule[];
  dictionary: DictionaryEntry[];
}

export interface PromptVariable {
  name: string;
  value: string;
}

export interface DictionaryEntry {
  term: string;
  aliases: string[];
  note: string;
}

export interface CorrectionRule {
  source: string;
  target: string;
  note: string;
}

export interface ConfigImportReport {
  format: string | null;
  version: number | null;
  missing_fields: string[];
  unknown_fields: string[];
  invalid_fields: string[];
  notes: string[];
}

export interface ConfigImportResult {
  config: AppConfig;
  report: ConfigImportReport;
  warnings: ConfigApplyWarning[];
}

export type ConfigApplyWarningCode =
  | "history_retention_failed"
  | "dock_visibility_failed"
  | "fn_trigger_failed"
  | "tray_sync_failed"
  | "config_event_failed";

export interface ConfigApplyWarning {
  code: ConfigApplyWarningCode;
  detail: string;
}

export interface SaveConfigResult {
  config: AppConfig;
  warnings: ConfigApplyWarning[];
}

export interface DataDirInfo {
  path: string;
  default_path: string;
  is_default: boolean;
  cleanup_warning: string | null;
}

export type WorkflowStage =
  | "idle"
  | "starting"
  | "waiting_for_speech"
  | "recording"
  | "recognizing"
  | "file_asr_fallback"
  | "correcting"
  | "pasting"
  | "complete"
  | "error";

export type WorkflowStatusCode =
  | "ready"
  | "starting_microphone"
  | "stopping"
  | "waiting_for_speech"
  | "recording"
  | "cancelled"
  | "no_speech"
  | "recognizing"
  | "file_asr_fallback"
  | "correcting"
  | "pasting"
  | "paste_complete"
  | "complete_corrected"
  | "complete_correction_fallback"
  | "paste_failed_accessibility"
  | "paste_failed_clipboard"
  | "recording_start_failed"
  | "recording_stop_failed"
  | "recording_cancel_failed"
  | "failed";

export interface VadTestStatus {
  mode: "idle" | "listening" | "voice" | "timed_out" | "error" | string;
  raw_voice_active: boolean;
  voice_active: boolean;
  level: number;
  noise_calibrated: boolean;
  noise_floor: number;
  trigger_threshold: number;
  trigger_progress: number;
  elapsed_ms: number;
  remaining_ms: number;
  noise_margin_db: number;
  confirmation_ms: number;
  noise_window_ms: number;
  revision: number;
  error: string | null;
}

export interface WorkflowStatus {
  mode: "idle" | "starting" | "recording" | "processing" | "error";
  stage: WorkflowStage;
  code: WorkflowStatusCode;
  detail: string | null;
  message: string;
  current_audio_path: string | null;
  last_record_id: string | null;
  revision: number;
}

export interface AudioLevelSample {
  level: number;
  recording_revision: number;
}

export interface LiveAsrDiagnostics {
  connection_attempts: number;
  first_connected_after_ms: number | null;
  peak_buffered_bytes: number;
  last_error_category: string | null;
  fallback_reason: string | null;
}

export interface HistoryRecord {
  id: string;
  created_at: string;
  audio_path: string | null;
  asr_provider: string;
  asr_task_id: string | null;
  audio_started_at: string;
  audio_finished_at: string;
  audio_sample_rate: number;
  audio_channels: number;
  audio_sample_count: number;
  raw_text: string;
  corrected_text: string;
  pasted_text: string;
  correction_enabled: boolean;
  correction_error: string | null;
  correction_logs: LlmCallLog[];
  injection_error: string | null;
  workflow_error: string | null;
  asr_duration_ms: number | null;
  service_audio_duration_ms: number | null;
  live_asr_diagnostics?: LiveAsrDiagnostics | null;
  total_duration_ms: number;
}

export type RecordingCleanupUnit = "day" | "week" | "month";

export interface DeleteHistoryResult {
  deleted_records: number;
  deleted_audio_files: number;
  freed_bytes: number;
}

export interface RecordingCleanupResult {
  deleted_files: number;
  cleared_history_records: number;
  freed_bytes: number;
}

export interface RecordingCleanupPreview {
  recording_files: number;
  recording_bytes: number;
  eligible_files: number;
  eligible_bytes: number;
}

export interface InputStats {
  total_character_count: number;
  total_audio_duration_ms: number;
  average_chars_per_minute: number;
  daily: DailyInputStats[];
}

export interface DailyInputStats {
  date: string;
  record_count: number;
  character_count: number;
  audio_duration_ms: number;
}

export interface LlmUsage {
  input_tokens: number | null;
  output_tokens: number | null;
  total_tokens: number | null;
  reasoning_tokens: number | null;
}

export interface LlmCallLog {
  provider: string;
  model: string;
  api_format: string;
  endpoint: string;
  duration_ms: number;
  success: boolean;
  request_id: string | null;
  requested_service_tier?: string | null;
  service_tier?: string | null;
  finish_reason: string | null;
  usage: LlmUsage | null;
  error: string | null;
}
