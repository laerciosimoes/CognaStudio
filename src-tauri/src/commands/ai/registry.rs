use super::providers::{self, ProviderKind};
use super::settings;
use serde::{Deserialize, Serialize};
use std::path::{Path, PathBuf};
use tauri::Manager;

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub(crate) struct ProviderDefinition {
    pub(crate) id: String,
    pub(crate) label: String,
    pub(crate) kind: String,
    pub(crate) base_url: String,
    pub(crate) requires_api_key: bool,
    pub(crate) built_in: bool,
    #[serde(default)]
    pub(crate) models: Vec<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize, Default)]
pub(crate) struct ProviderRegistry {
    pub(crate) providers: Vec<ProviderDefinition>,
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub(crate) struct NewProviderInput {
    pub(crate) label: String,
    pub(crate) base_url: String,
    pub(crate) requires_api_key: bool,
}

#[derive(Debug, Deserialize, Default)]
#[serde(rename_all = "camelCase")]
pub(crate) struct ProviderPatch {
    pub(crate) label: Option<String>,
    pub(crate) base_url: Option<String>,
}

fn default_registry() -> ProviderRegistry {
    ProviderRegistry {
        providers: vec![
            ProviderDefinition {
                id: "anthropic".to_string(),
                label: "Anthropic".to_string(),
                kind: "anthropic".to_string(),
                base_url: providers::anthropic::DEFAULT_BASE_URL.to_string(),
                requires_api_key: true,
                built_in: true,
                models: Vec::new(),
            },
            ProviderDefinition {
                id: "openai".to_string(),
                label: "OpenAI".to_string(),
                kind: "openai".to_string(),
                base_url: providers::openai::DEFAULT_BASE_URL.to_string(),
                requires_api_key: true,
                built_in: true,
                models: Vec::new(),
            },
            ProviderDefinition {
                id: "gemini".to_string(),
                label: "Google Gemini".to_string(),
                kind: "gemini".to_string(),
                base_url: providers::gemini::DEFAULT_BASE_URL.to_string(),
                requires_api_key: true,
                built_in: true,
                models: Vec::new(),
            },
            ProviderDefinition {
                id: "deepseek".to_string(),
                label: "DeepSeek".to_string(),
                kind: "deepseek".to_string(),
                base_url: providers::deepseek::DEFAULT_BASE_URL.to_string(),
                requires_api_key: true,
                built_in: true,
                models: Vec::new(),
            },
            ProviderDefinition {
                id: "ollama".to_string(),
                label: "Ollama (local)".to_string(),
                kind: "ollama".to_string(),
                base_url: providers::ollama::DEFAULT_BASE_URL.to_string(),
                requires_api_key: false,
                built_in: true,
                models: Vec::new(),
            },
        ],
    }
}

fn registry_file(config_dir: &Path) -> PathBuf {
    config_dir.join("providers.json")
}

fn read_provider_registry(config_dir: &Path) -> ProviderRegistry {
    let mut registry = std::fs::read_to_string(registry_file(config_dir))
        .ok()
        .and_then(|contents| serde_json::from_str::<ProviderRegistry>(&contents).ok())
        .unwrap_or_else(default_registry);

    for default_provider in default_registry().providers {
        if !registry.providers.iter().any(|p| p.id == default_provider.id) {
            registry.providers.push(default_provider);
        }
    }

    registry
}

fn write_provider_registry(config_dir: &Path, registry: &ProviderRegistry) -> Result<(), String> {
    std::fs::create_dir_all(config_dir).map_err(|e| e.to_string())?;
    let json = serde_json::to_string_pretty(registry).map_err(|e| e.to_string())?;
    std::fs::write(registry_file(config_dir), json).map_err(|e| e.to_string())
}

fn slugify(label: &str) -> String {
    let mut slug = String::new();
    let mut last_was_dash = true;
    for ch in label.to_lowercase().chars() {
        if ch.is_ascii_alphanumeric() {
            slug.push(ch);
            last_was_dash = false;
        } else if !last_was_dash {
            slug.push('-');
            last_was_dash = true;
        }
    }
    let trimmed = slug.trim_end_matches('-').to_string();
    if trimmed.is_empty() {
        "custom".to_string()
    } else {
        trimmed
    }
}

fn unique_id(base_slug: &str, existing: &[ProviderDefinition]) -> String {
    if !existing.iter().any(|p| p.id == base_slug) {
        return base_slug.to_string();
    }
    let mut suffix = 2;
    loop {
        let candidate = format!("{base_slug}-{suffix}");
        if !existing.iter().any(|p| p.id == candidate) {
            return candidate;
        }
        suffix += 1;
    }
}

#[tauri::command]
pub(crate) fn list_providers(app: tauri::AppHandle) -> Result<Vec<ProviderDefinition>, String> {
    let config_dir = app.path().app_config_dir().map_err(|e| e.to_string())?;
    Ok(read_provider_registry(&config_dir).providers)
}

#[tauri::command]
pub(crate) fn add_provider(
    app: tauri::AppHandle,
    input: NewProviderInput,
) -> Result<ProviderDefinition, String> {
    let label = input.label.trim().to_string();
    let base_url = input.base_url.trim().trim_end_matches('/').to_string();
    if label.is_empty() {
        return Err("Provider label cannot be empty.".to_string());
    }
    if !base_url.starts_with("http://") && !base_url.starts_with("https://") {
        return Err("Provider base URL must start with http:// or https://.".to_string());
    }

    let config_dir = app.path().app_config_dir().map_err(|e| e.to_string())?;
    let mut registry = read_provider_registry(&config_dir);

    let id = unique_id(&slugify(&label), &registry.providers);
    let provider = ProviderDefinition {
        id,
        label,
        kind: ProviderKind::OpenAiCompatible.as_str().to_string(),
        base_url,
        requires_api_key: input.requires_api_key,
        built_in: false,
        models: Vec::new(),
    };

    registry.providers.push(provider.clone());
    write_provider_registry(&config_dir, &registry)?;
    Ok(provider)
}

#[tauri::command]
pub(crate) fn update_provider(
    app: tauri::AppHandle,
    id: String,
    patch: ProviderPatch,
) -> Result<ProviderDefinition, String> {
    let config_dir = app.path().app_config_dir().map_err(|e| e.to_string())?;
    let mut registry = read_provider_registry(&config_dir);

    let provider = registry
        .providers
        .iter_mut()
        .find(|p| p.id == id)
        .ok_or_else(|| format!("Provider \"{id}\" not found."))?;

    if let Some(label) = patch.label {
        let trimmed = label.trim().to_string();
        if trimmed.is_empty() {
            return Err("Provider label cannot be empty.".to_string());
        }
        provider.label = trimmed;
    }
    if let Some(base_url) = patch.base_url {
        let trimmed = base_url.trim().trim_end_matches('/').to_string();
        if !trimmed.starts_with("http://") && !trimmed.starts_with("https://") {
            return Err("Provider base URL must start with http:// or https://.".to_string());
        }
        provider.base_url = trimmed;
    }

    let updated = provider.clone();
    write_provider_registry(&config_dir, &registry)?;
    Ok(updated)
}

#[tauri::command]
pub(crate) fn delete_provider(app: tauri::AppHandle, id: String) -> Result<(), String> {
    let config_dir = app.path().app_config_dir().map_err(|e| e.to_string())?;
    let mut registry = read_provider_registry(&config_dir);

    let provider = registry
        .providers
        .iter()
        .find(|p| p.id == id)
        .ok_or_else(|| format!("Provider \"{id}\" not found."))?;

    if provider.built_in {
        return Err("Built-in providers can't be removed.".to_string());
    }

    settings::delete_api_key_internal(&id)?;
    settings::clear_provider_from_assignments(&config_dir, &id)?;

    registry.providers.retain(|p| p.id != id);
    write_provider_registry(&config_dir, &registry)
}

#[tauri::command]
pub(crate) async fn refresh_provider_models(
    app: tauri::AppHandle,
    id: String,
) -> Result<Vec<String>, String> {
    let config_dir = app.path().app_config_dir().map_err(|e| e.to_string())?;
    let mut registry = read_provider_registry(&config_dir);

    let provider = registry
        .providers
        .iter()
        .find(|p| p.id == id)
        .cloned()
        .ok_or_else(|| format!("Provider \"{id}\" not found."))?;

    let api_key = if provider.requires_api_key {
        Some(settings::get_api_key(&provider.id)?.ok_or_else(|| {
            format!(
                "No API key configured for {}. Add one first.",
                provider.label
            )
        })?)
    } else {
        None
    };

    let client = reqwest::Client::new();
    let kind = ProviderKind::parse(&provider.kind)?;

    let models = match kind {
        ProviderKind::Anthropic => {
            providers::anthropic::list_models(&client, api_key.as_deref().unwrap(), &provider.base_url)
                .await?
        }
        ProviderKind::OpenAi => {
            providers::openai::list_models(&client, api_key.as_deref().unwrap(), &provider.base_url)
                .await?
        }
        ProviderKind::Gemini => {
            providers::gemini::list_models(&client, api_key.as_deref().unwrap(), &provider.base_url)
                .await?
        }
        ProviderKind::DeepSeek => {
            providers::deepseek::list_models(&client, api_key.as_deref().unwrap(), &provider.base_url)
                .await?
        }
        ProviderKind::Ollama => providers::ollama::list_models(&client, &provider.base_url).await?,
        ProviderKind::OpenAiCompatible => {
            providers::openai_compatible::list_models(&client, api_key.as_deref(), &provider.base_url)
                .await?
        }
    };

    if let Some(entry) = registry.providers.iter_mut().find(|p| p.id == id) {
        entry.models = models.clone();
    }
    write_provider_registry(&config_dir, &registry)?;

    Ok(models)
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::sync::atomic::{AtomicU32, Ordering};

    static TEST_COUNTER: AtomicU32 = AtomicU32::new(0);

    fn temp_config_dir() -> PathBuf {
        let id = TEST_COUNTER.fetch_add(1, Ordering::SeqCst);
        std::env::temp_dir().join(format!(
            "cognastudio-registry-test-{}-{}",
            std::process::id(),
            id
        ))
    }

    #[test]
    fn default_registry_seeds_five_builtins() {
        let registry = default_registry();

        assert_eq!(registry.providers.len(), 5);
        assert!(registry.providers.iter().all(|p| p.built_in));
        let ids: Vec<&str> = registry.providers.iter().map(|p| p.id.as_str()).collect();
        assert_eq!(
            ids,
            vec!["anthropic", "openai", "gemini", "deepseek", "ollama"]
        );
    }

    #[test]
    fn read_provider_registry_returns_defaults_when_missing() {
        let dir = temp_config_dir();

        let registry = read_provider_registry(&dir);

        assert_eq!(registry.providers.len(), 5);
    }

    #[test]
    fn write_then_read_round_trips() {
        let dir = temp_config_dir();
        let mut registry = default_registry();
        registry.providers[0].models = vec!["claude-sonnet-5".to_string()];

        write_provider_registry(&dir, &registry).unwrap();
        let reloaded = read_provider_registry(&dir);

        assert_eq!(reloaded.providers[0].models, vec!["claude-sonnet-5"]);
    }

    #[test]
    fn read_provider_registry_falls_back_to_defaults_on_malformed_file() {
        let dir = temp_config_dir();
        std::fs::create_dir_all(&dir).unwrap();
        std::fs::write(registry_file(&dir), "not json").unwrap();

        let registry = read_provider_registry(&dir);

        assert_eq!(registry.providers.len(), 5);
    }

    #[test]
    fn read_provider_registry_appends_missing_builtins() {
        let dir = temp_config_dir();
        let mut registry = default_registry();
        registry.providers.retain(|p| p.id != "ollama");
        write_provider_registry(&dir, &registry).unwrap();

        let reloaded = read_provider_registry(&dir);

        assert!(reloaded.providers.iter().any(|p| p.id == "ollama"));
        assert_eq!(reloaded.providers.len(), 5);
    }

    #[test]
    fn slugify_collapses_non_alphanumeric_runs() {
        assert_eq!(slugify("LM Studio!!"), "lm-studio");
        assert_eq!(slugify("  spaced out  "), "spaced-out");
        assert_eq!(slugify("###"), "custom");
    }

    #[test]
    fn unique_id_dedupes_against_existing_ids() {
        let existing = vec![ProviderDefinition {
            id: "local".to_string(),
            label: "Local".to_string(),
            kind: "openai_compatible".to_string(),
            base_url: "http://localhost:1234".to_string(),
            requires_api_key: false,
            built_in: false,
            models: Vec::new(),
        }];

        assert_eq!(unique_id("local", &existing), "local-2");
        assert_eq!(unique_id("other", &existing), "other");
    }
}
