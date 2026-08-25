use super::providers;
use serde::{Deserialize, Serialize};
use std::collections::BTreeMap;
use std::path::{Path, PathBuf};
use tauri::Manager;

const SERVICE: &str = "studio.cogna.app";

pub(crate) const TASK_KINDS: [&str; 4] = ["brief", "strategy", "outline", "chapter"];

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub(crate) struct TaskModelAssignment {
    pub(crate) provider_id: String,
    pub(crate) model: String,
}

impl Default for TaskModelAssignment {
    fn default() -> Self {
        TaskModelAssignment {
            provider_id: "anthropic".to_string(),
            model: providers::anthropic::DEFAULT_MODEL.to_string(),
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub(crate) struct AiSettings {
    pub(crate) tasks: BTreeMap<String, TaskModelAssignment>,
}

impl Default for AiSettings {
    fn default() -> Self {
        let mut tasks = BTreeMap::new();
        for kind in TASK_KINDS {
            tasks.insert(kind.to_string(), TaskModelAssignment::default());
        }
        AiSettings { tasks }
    }
}

#[derive(Debug, Deserialize)]
#[serde(untagged)]
enum StoredAiSettings {
    Current { tasks: BTreeMap<String, TaskModelAssignment> },
    Legacy { provider: String, model: String },
}

fn migrate_legacy(provider: String, model: String) -> AiSettings {
    let assignment = TaskModelAssignment {
        provider_id: provider,
        model,
    };
    let mut tasks = BTreeMap::new();
    for kind in TASK_KINDS {
        tasks.insert(kind.to_string(), assignment.clone());
    }
    AiSettings { tasks }
}

fn ai_settings_file(config_dir: &Path) -> PathBuf {
    config_dir.join("ai_settings.json")
}

fn parsed_stored_settings(config_dir: &Path) -> Option<StoredAiSettings> {
    std::fs::read_to_string(ai_settings_file(config_dir))
        .ok()
        .and_then(|contents| serde_json::from_str::<StoredAiSettings>(&contents).ok())
}

fn read_ai_settings(config_dir: &Path) -> AiSettings {
    match parsed_stored_settings(config_dir) {
        Some(StoredAiSettings::Current { tasks }) => AiSettings { tasks },
        Some(StoredAiSettings::Legacy { provider, model }) => migrate_legacy(provider, model),
        None => AiSettings::default(),
    }
}

fn write_ai_settings(config_dir: &Path, settings: &AiSettings) -> Result<(), String> {
    std::fs::create_dir_all(config_dir).map_err(|e| e.to_string())?;
    let json = serde_json::to_string_pretty(settings).map_err(|e| e.to_string())?;
    std::fs::write(ai_settings_file(config_dir), json).map_err(|e| e.to_string())
}

/// Resets any task currently assigned to `provider_id` back to the default
/// (anthropic) assignment. Used when a custom provider is deleted so no task
/// is left pointing at a provider that no longer exists.
pub(crate) fn clear_provider_from_assignments(
    config_dir: &Path,
    provider_id: &str,
) -> Result<(), String> {
    let mut settings = read_ai_settings(config_dir);
    let mut changed = false;
    for assignment in settings.tasks.values_mut() {
        if assignment.provider_id == provider_id {
            *assignment = TaskModelAssignment::default();
            changed = true;
        }
    }
    if changed {
        write_ai_settings(config_dir, &settings)?;
    }
    Ok(())
}

#[tauri::command]
pub(crate) fn get_ai_settings(app: tauri::AppHandle) -> Result<AiSettings, String> {
    let config_dir = app.path().app_config_dir().map_err(|e| e.to_string())?;
    let was_legacy = matches!(
        parsed_stored_settings(&config_dir),
        Some(StoredAiSettings::Legacy { .. })
    );
    let settings = read_ai_settings(&config_dir);
    if was_legacy {
        let _ = write_ai_settings(&config_dir, &settings);
    }
    Ok(settings)
}

#[tauri::command]
pub(crate) fn set_task_model(
    app: tauri::AppHandle,
    task_kind: String,
    provider_id: String,
    model: String,
) -> Result<(), String> {
    let config_dir = app.path().app_config_dir().map_err(|e| e.to_string())?;
    let mut settings = read_ai_settings(&config_dir);
    settings
        .tasks
        .insert(task_kind, TaskModelAssignment { provider_id, model });
    write_ai_settings(&config_dir, &settings)
}

fn keychain_entry(provider: &str) -> Result<keyring::Entry, String> {
    keyring::Entry::new(SERVICE, &format!("{provider}-api-key")).map_err(|e| e.to_string())
}

/// Reads the stored API key for `provider`. Not exposed as a command — only
/// `review_content` / `refresh_provider_models` need the actual secret; the
/// frontend only ever learns whether a key is present via `get_api_key_present`.
pub(crate) fn get_api_key(provider: &str) -> Result<Option<String>, String> {
    let entry = keychain_entry(provider)?;
    match entry.get_password() {
        Ok(password) => Ok(Some(password)),
        Err(keyring::Error::NoEntry) => Ok(None),
        Err(e) => Err(e.to_string()),
    }
}

pub(crate) fn delete_api_key_internal(provider: &str) -> Result<(), String> {
    let entry = keychain_entry(provider)?;
    match entry.delete_credential() {
        Ok(()) | Err(keyring::Error::NoEntry) => Ok(()),
        Err(e) => Err(e.to_string()),
    }
}

// Touches the real OS keychain (Keychain Services / Credential Manager / Secret
// Service) — deliberately untested, same rationale as get_last_workspace /
// set_last_workspace: disproportionate to mock, and Linux CI has no Secret
// Service daemon to satisfy a live call.
#[tauri::command]
pub(crate) fn get_api_key_present(provider: String) -> Result<bool, String> {
    Ok(get_api_key(&provider)?.is_some())
}

#[tauri::command]
pub(crate) fn set_api_key(provider: String, key: String) -> Result<(), String> {
    keychain_entry(&provider)?
        .set_password(&key)
        .map_err(|e| e.to_string())
}

#[tauri::command]
pub(crate) fn delete_api_key(provider: String) -> Result<(), String> {
    delete_api_key_internal(&provider)
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::sync::atomic::{AtomicU32, Ordering};

    static TEST_COUNTER: AtomicU32 = AtomicU32::new(0);

    fn temp_config_dir() -> PathBuf {
        let id = TEST_COUNTER.fetch_add(1, Ordering::SeqCst);
        std::env::temp_dir().join(format!(
            "cognastudio-ai-settings-test-{}-{}",
            std::process::id(),
            id
        ))
    }

    #[test]
    fn read_ai_settings_returns_default_when_missing() {
        let dir = temp_config_dir();

        let settings = read_ai_settings(&dir);

        assert_eq!(settings.tasks.len(), 4);
        for kind in TASK_KINDS {
            let assignment = settings.tasks.get(kind).unwrap();
            assert_eq!(assignment.provider_id, "anthropic");
            assert_eq!(assignment.model, providers::anthropic::DEFAULT_MODEL);
        }
    }

    #[test]
    fn write_then_read_round_trips() {
        let dir = temp_config_dir();
        let mut settings = AiSettings::default();
        settings.tasks.insert(
            "chapter".to_string(),
            TaskModelAssignment {
                provider_id: "openai".to_string(),
                model: "gpt-4o".to_string(),
            },
        );

        write_ai_settings(&dir, &settings).unwrap();
        let reloaded = read_ai_settings(&dir);

        let chapter = reloaded.tasks.get("chapter").unwrap();
        assert_eq!(chapter.provider_id, "openai");
        assert_eq!(chapter.model, "gpt-4o");
        let brief = reloaded.tasks.get("brief").unwrap();
        assert_eq!(brief.provider_id, "anthropic");
    }

    #[test]
    fn read_ai_settings_falls_back_to_default_on_malformed_file() {
        let dir = temp_config_dir();
        std::fs::create_dir_all(&dir).unwrap();
        std::fs::write(ai_settings_file(&dir), "not json").unwrap();

        let settings = read_ai_settings(&dir);

        assert_eq!(settings.tasks.len(), 4);
    }

    #[test]
    fn read_ai_settings_migrates_legacy_flat_shape_to_all_four_tasks() {
        let dir = temp_config_dir();
        std::fs::create_dir_all(&dir).unwrap();
        std::fs::write(
            ai_settings_file(&dir),
            r#"{"provider":"openai","model":"gpt-4o"}"#,
        )
        .unwrap();

        let settings = read_ai_settings(&dir);

        assert_eq!(settings.tasks.len(), 4);
        for kind in TASK_KINDS {
            let assignment = settings.tasks.get(kind).unwrap();
            assert_eq!(assignment.provider_id, "openai");
            assert_eq!(assignment.model, "gpt-4o");
        }
    }

    #[test]
    fn clear_provider_from_assignments_resets_matching_tasks_to_default() {
        let dir = temp_config_dir();
        let mut settings = AiSettings::default();
        settings.tasks.insert(
            "chapter".to_string(),
            TaskModelAssignment {
                provider_id: "custom-1".to_string(),
                model: "some-model".to_string(),
            },
        );
        write_ai_settings(&dir, &settings).unwrap();

        clear_provider_from_assignments(&dir, "custom-1").unwrap();

        let reloaded = read_ai_settings(&dir);
        let chapter = reloaded.tasks.get("chapter").unwrap();
        assert_eq!(chapter.provider_id, "anthropic");
    }

    #[test]
    fn set_task_model_read_modify_write_only_touches_the_target_task() {
        // Mirrors the set_task_model command body (which needs an AppHandle
        // and so can't be unit-tested directly): read, insert one task, write.
        let dir = temp_config_dir();
        write_ai_settings(&dir, &AiSettings::default()).unwrap();

        let mut settings = read_ai_settings(&dir);
        settings.tasks.insert(
            "outline".to_string(),
            TaskModelAssignment {
                provider_id: "gemini".to_string(),
                model: "gemini-2.5-pro".to_string(),
            },
        );
        write_ai_settings(&dir, &settings).unwrap();

        let reloaded = read_ai_settings(&dir);
        let outline = reloaded.tasks.get("outline").unwrap();
        assert_eq!(outline.provider_id, "gemini");
        assert_eq!(outline.model, "gemini-2.5-pro");
        let brief = reloaded.tasks.get("brief").unwrap();
        assert_eq!(brief.provider_id, "anthropic");
    }
}
