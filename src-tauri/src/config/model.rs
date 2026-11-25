use super::defaults;
use serde::{Deserialize, Serialize};

pub const VAD_MIN_NOISE_MARGIN_DB: u32 = 1;
pub const VAD_MAX_NOISE_MARGIN_DB: u32 = 40;
pub const VAD_MIN_CONFIRMATION_MS: u32 = 240;
pub const VAD_MAX_CONFIRMATION_MS: u32 = 2_000;
pub const VAD_CONFIRMATION_STEP_MS: u32 = 20;
pub const VAD_MIN_NOISE_WINDOW_MS: u32 = 400;
pub const VAD_MAX_NOISE_WINDOW_MS: u32 = 3_000;
pub const VAD_NOISE_WINDOW_STEP_MS: u32 = 100;
pub const VAD_CONTINUOUS_SPEECH_MS: u32 = 240;
pub const ASR_MIN_LIVE_POST_STOP_MAX_ATTEMPTS: u32 = 1;
pub const ASR_MAX_LIVE_POST_STOP_MAX_ATTEMPTS: u32 = 20;
pub const ASR_MIN_FILE_MAX_ATTEMPTS: u32 = 1;
pub const ASR_MAX_FILE_MAX_ATTEMPTS: u32 = 10;
pub const ASR_MIN_LIVE_CONNECT_TIMEOUT_MS: u32 = 500;
pub const ASR_MAX_LIVE_CONNECT_TIMEOUT_MS: u32 = 10_000;
pub const ASR_MIN_CONNECT_TIMEOUT_MS: u32 = 1_000;
pub const ASR_MAX_CONNECT_TIMEOUT_MS: u32 = 60_000;
pub const ASR_MIN_RETRY_INITIAL_DELAY_MS: u32 = 100;
pub const ASR_MAX_RETRY_INITIAL_DELAY_MS: u32 = 10_000;
pub const ASR_MIN_RETRY_MAX_DELAY_MS: u32 = 100;
pub const ASR_MAX_RETRY_MAX_DELAY_MS: u32 = 30_000;

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct AppConfig {
    #[serde(default = "defaults::default_hotkey")]
    pub hotkey: String,
    #[serde(default)]
    pub hotkeys: Vec<String>,
    #[serde(default)]
    pub hotkey_enabled: Vec<bool>,
    #[serde(default)]
    pub audio: AudioConfig,
    pub asr: AsrConfig,
    pub llm: LlmConfig,
    #[serde(default)]
    pub model_services: Vec<ModelService>,
    pub correction: CorrectionConfig,
    #[serde(default)]
    pub learning: crate::learning::LearningConfig,
    #[serde(default)]
    pub ui: UiConfig,
    #[serde(default)]
    pub retention: RetentionConfig,
    #[serde(default)]
    pub system: SystemConfig,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
pub struct AudioConfig {
    #[serde(default = "defaults::default_input_device_mode")]
    pub input_device_mode: String,
    #[serde(default)]
    pub input_device_id: Option<String>,
    #[serde(default)]
    pub input_device_name: Option<String>,
    #[serde(default)]
    pub input_device_priority: Vec<AudioInputDeviceRef>,
    #[serde(default)]
    pub input_device_blacklist: Vec<AudioInputDeviceRef>,
    #[serde(default)]
    pub output_volume_ducking: OutputVolumeDuckingConfig,
    #[serde(default)]
    pub voice_activity_detection: VoiceActivityDetectionConfig,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
pub struct VoiceActivityDetectionConfig {
    #[serde(default = "defaults::default_vad_enabled")]
    pub enabled: bool,
    #[serde(default = "defaults::default_vad_noise_margin_db")]
    pub noise_margin_db: u32,
    #[serde(default = "defaults::default_vad_confirmation_ms")]
    pub confirmation_ms: u32,
    #[serde(default = "defaults::default_vad_noise_window_ms")]
    pub noise_window_ms: u32,
    #[serde(default = "defaults::default_vad_initial_silence_timeout_secs")]
    pub initial_silence_timeout_secs: u32,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
pub struct AudioInputDeviceRef {
    #[serde(default)]
    pub id: String,
    #[serde(default)]
    pub name: String,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
pub struct OutputVolumeDuckingConfig {
    #[serde(default)]
    pub enabled: bool,
    #[serde(default)]
    pub mute_instead_of_reduce: bool,
    #[serde(default = "defaults::default_output_volume_ducking_reduction_percent")]
    pub reduction_percent: u32,
    #[serde(default)]
    pub device_name_whitelist: Vec<String>,
    #[serde(default)]
    pub sound_source_hotkey_fallback_enabled: bool,
    #[serde(default = "defaults::default_sound_source_toggle_mute_hotkey")]
    pub sound_source_toggle_mute_hotkey: String,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct AsrConfig {
    pub provider: String,
    #[serde(default)]
    pub auth_mode: String,
    pub app_key: String,
    pub access_key: String,
    pub resource_id: String,
    #[serde(default = "defaults::default_stream_url")]
    pub stream_url: String,
    #[serde(default = "defaults::default_submit_url")]
    pub submit_url: String,
    #[serde(default = "defaults::default_query_url")]
    pub query_url: String,
    pub language: String,
    #[serde(default)]
    pub connection_retry: AsrConnectionRetryConfig,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
pub struct AsrConnectionRetryConfig {
    /// Extra live connection attempts allowed after recording stops. While audio
    /// capture is active, retryable connection failures keep using bounded backoff.
    #[serde(default = "defaults::default_asr_live_post_stop_max_attempts")]
    pub live_post_stop_max_attempts: u32,
    /// Total connection attempts for the delayed recorded-file race branch, including the first.
    #[serde(default = "defaults::default_asr_file_max_attempts")]
    pub file_max_attempts: u32,
    /// Wall-clock budget for one live DNS/TCP/TLS connection attempt.
    #[serde(default = "defaults::default_asr_live_connect_timeout_ms")]
    pub live_connect_timeout_ms: u32,
    /// Wall-clock budget for one file-ASR DNS/TCP/TLS connection attempt.
    /// This name is retained for backward-compatible configuration loading.
    #[serde(default = "defaults::default_asr_connect_timeout_ms")]
    pub connect_timeout_ms: u32,
    #[serde(default = "defaults::default_asr_retry_initial_delay_ms")]
    pub initial_delay_ms: u32,
    #[serde(default = "defaults::default_asr_retry_max_delay_ms")]
    pub max_delay_ms: u32,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct LlmConfig {
    #[serde(default)]
    pub service_id: String,
    // Legacy input and resolved transport only. Persisted task profiles reference
    // model_services, so credentials have one authoritative location.
    #[serde(default = "defaults::default_llm_provider", skip_serializing)]
    pub provider: String,
    #[serde(default = "defaults::default_llm_api_format", skip_serializing)]
    pub api_format: String,
    #[serde(default, skip_serializing)]
    pub endpoint: String,
    #[serde(default, skip_serializing)]
    pub api_key: String,
    pub model: String,
    #[serde(default, skip_serializing)]
    pub provider_settings: Vec<LlmProviderSettings>,
    #[serde(skip)]
    pub resolved_services: Vec<ModelService>,
    #[serde(default)]
    pub race_enabled: bool,
    #[serde(default)]
    pub race_models: Vec<String>,
    #[serde(default)]
    pub race_targets: Vec<RaceModelTarget>,
    #[serde(default = "defaults::default_system_prompt")]
    pub system_prompt: String,
    pub temperature: f32,
    pub timeout_secs: u64,
    #[serde(default = "defaults::default_fast_mode_enabled")]
    pub fast_mode_enabled: bool,
    #[serde(default)]
    pub thinking_enabled: bool,
    #[serde(default = "defaults::default_thinking_effort")]
    pub thinking_effort: String,
    #[serde(default)]
    pub max_output_tokens: Option<u32>,
    #[serde(default, skip_serializing)]
    pub model_presets: Vec<ModelPreset>,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct ModelService {
    pub id: String,
    pub name: String,
    pub provider: String,
    pub endpoint: String,
    pub api_format: String,
    pub api_key: String,
    #[serde(default)]
    pub models: Vec<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct LlmProviderSettings {
    pub provider: String,
    pub endpoint: String,
    pub api_format: String,
    pub api_key: String,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
pub struct RaceModelTarget {
    #[serde(alias = "provider")]
    pub service_id: String,
    pub model: String,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct UiConfig {
    #[serde(default = "defaults::default_app_language")]
    pub app_language: String,
    #[serde(default = "defaults::default_ui_theme")]
    pub theme: String,
    #[serde(default = "defaults::default_recording_overlay_scale")]
    pub recording_overlay_scale: f32,
    #[serde(default = "defaults::default_recording_overlay_snap_range_percent")]
    pub recording_overlay_snap_range_percent: u16,
    #[serde(default)]
    pub recording_overlay_offset_x: i32,
    #[serde(default)]
    pub recording_overlay_offset_y: i32,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct RetentionConfig {
    #[serde(default = "defaults::default_max_history_records")]
    pub max_history_records: usize,
    #[serde(default = "defaults::default_max_storage_bytes")]
    pub max_storage_bytes: u64,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct SystemConfig {
    #[serde(default)]
    pub launch_at_login: bool,
    #[serde(default)]
    pub hide_dock_icon: bool,
    #[serde(default = "defaults::default_show_menu_bar_icon")]
    pub show_menu_bar_icon: bool,
    #[serde(default = "defaults::default_tray_left_click_recording_enabled")]
    pub tray_left_click_recording_enabled: bool,
    #[serde(default = "defaults::default_fn_long_press_enabled")]
    pub fn_long_press_enabled: bool,
    #[serde(default = "defaults::default_fn_long_press_duration_ms")]
    pub fn_long_press_duration_ms: u64,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct CorrectionConfig {
    pub enabled: bool,
    pub user_requirements: String,
    #[serde(default = "defaults::default_prompt_template")]
    pub prompt_template: String,
    #[serde(default)]
    pub variables: Vec<PromptVariable>,
    #[serde(default)]
    pub dictionary_text: String,
    #[serde(default)]
    pub disabled_dictionary_terms: Vec<String>,
    #[serde(default)]
    pub correction_rules_text: String,
    #[serde(default)]
    pub correction_rules: Vec<CorrectionRule>,
    #[serde(default)]
    pub dictionary: Vec<DictionaryEntry>,
    #[serde(skip)]
    pub(crate) learning_notes: Vec<crate::learning::EntryValue>,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct PromptVariable {
    pub name: String,
    pub value: String,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct ModelPreset {
    pub provider: String,
    pub model: String,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct DictionaryEntry {
    pub term: String,
    pub aliases: Vec<String>,
    pub note: String,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct CorrectionRule {
    pub source: String,
    pub target: String,
    pub note: String,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Default)]
pub struct ConfigImportReport {
    pub format: Option<String>,
    pub version: Option<u32>,
    pub missing_fields: Vec<String>,
    pub unknown_fields: Vec<String>,
    pub invalid_fields: Vec<String>,
    pub notes: Vec<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct ConfigImportResult {
    pub config: AppConfig,
    pub report: ConfigImportReport,
}

impl Default for AppConfig {
    fn default() -> Self {
        Self {
            hotkey: defaults::default_hotkey(),
            hotkeys: defaults::default_hotkey_slots(),
            hotkey_enabled: defaults::default_hotkey_enabled_slots(),
            audio: AudioConfig::default(),
            asr: AsrConfig {
                provider: "volcengine".to_string(),
                auth_mode: defaults::default_asr_auth_mode(),
                app_key: String::new(),
                access_key: String::new(),
                resource_id: "volc.seedasr.sauc.duration".to_string(),
                stream_url: defaults::default_stream_url(),
                submit_url: defaults::default_submit_url(),
                query_url: defaults::default_query_url(),
                language: "zh-CN".to_string(),
                connection_retry: AsrConnectionRetryConfig::default(),
            },
            llm: LlmConfig::default(),
            model_services: super::model_services::default_services(),
            correction: CorrectionConfig {
                enabled: true,
                user_requirements: String::new(),
                prompt_template: defaults::default_prompt_template(),
                variables: Vec::new(),
                dictionary_text: String::new(),
                disabled_dictionary_terms: Vec::new(),
                correction_rules_text: String::new(),
                correction_rules: Vec::new(),
                dictionary: Vec::new(),
                learning_notes: Vec::new(),
            },
            learning: crate::learning::LearningConfig::default(),
            ui: UiConfig::default(),
            retention: RetentionConfig::default(),
            system: SystemConfig::default(),
        }
    }
}

impl Default for LlmConfig {
    fn default() -> Self {
        Self {
            service_id: "openai".into(),
            provider: defaults::default_llm_provider(),
            api_format: defaults::default_llm_api_format(),
            endpoint: String::new(),
            api_key: String::new(),
            model: "gpt-5.4-mini".to_string(),
            provider_settings: Vec::new(),
            resolved_services: Vec::new(),
            race_enabled: false,
            race_models: Vec::new(),
            race_targets: Vec::new(),
            system_prompt: defaults::default_system_prompt(),
            temperature: 0.0,
            timeout_secs: 30,
            fast_mode_enabled: defaults::default_fast_mode_enabled(),
            thinking_enabled: false,
            thinking_effort: defaults::default_thinking_effort(),
            max_output_tokens: None,
            model_presets: Vec::new(),
        }
    }
}

impl Default for AsrConnectionRetryConfig {
    fn default() -> Self {
        Self {
            live_post_stop_max_attempts: defaults::default_asr_live_post_stop_max_attempts(),
            file_max_attempts: defaults::default_asr_file_max_attempts(),
            live_connect_timeout_ms: defaults::default_asr_live_connect_timeout_ms(),
            connect_timeout_ms: defaults::default_asr_connect_timeout_ms(),
            initial_delay_ms: defaults::default_asr_retry_initial_delay_ms(),
            max_delay_ms: defaults::default_asr_retry_max_delay_ms(),
        }
    }
}

impl Default for AudioConfig {
    fn default() -> Self {
        Self {
            input_device_mode: defaults::default_input_device_mode(),
            input_device_id: None,
            input_device_name: None,
            input_device_priority: Vec::new(),
            input_device_blacklist: Vec::new(),
            output_volume_ducking: OutputVolumeDuckingConfig::default(),
            voice_activity_detection: VoiceActivityDetectionConfig::default(),
        }
    }
}

impl Default for VoiceActivityDetectionConfig {
    fn default() -> Self {
        Self {
            enabled: defaults::default_vad_enabled(),
            noise_margin_db: defaults::default_vad_noise_margin_db(),
            confirmation_ms: defaults::default_vad_confirmation_ms(),
            noise_window_ms: defaults::default_vad_noise_window_ms(),
            initial_silence_timeout_secs: defaults::default_vad_initial_silence_timeout_secs(),
        }
    }
}

impl Default for OutputVolumeDuckingConfig {
    fn default() -> Self {
        Self {
            enabled: false,
            mute_instead_of_reduce: false,
            reduction_percent: defaults::default_output_volume_ducking_reduction_percent(),
            device_name_whitelist: Vec::new(),
            sound_source_hotkey_fallback_enabled: false,
            sound_source_toggle_mute_hotkey: defaults::default_sound_source_toggle_mute_hotkey(),
        }
    }
}

impl Default for SystemConfig {
    fn default() -> Self {
        Self {
            launch_at_login: false,
            hide_dock_icon: false,
            show_menu_bar_icon: defaults::default_show_menu_bar_icon(),
            tray_left_click_recording_enabled: defaults::default_tray_left_click_recording_enabled(
            ),
            fn_long_press_enabled: defaults::default_fn_long_press_enabled(),
            fn_long_press_duration_ms: defaults::default_fn_long_press_duration_ms(),
        }
    }
}

impl Default for UiConfig {
    fn default() -> Self {
        Self {
            app_language: defaults::default_app_language(),
            theme: defaults::default_ui_theme(),
            recording_overlay_scale: defaults::default_recording_overlay_scale(),
            recording_overlay_snap_range_percent:
                defaults::default_recording_overlay_snap_range_percent(),
            recording_overlay_offset_x: 0,
            recording_overlay_offset_y: 0,
        }
    }
}

impl Default for RetentionConfig {
    fn default() -> Self {
        Self {
            max_history_records: defaults::default_max_history_records(),
            max_storage_bytes: defaults::default_max_storage_bytes(),
        }
    }
}
