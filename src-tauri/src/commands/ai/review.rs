use super::providers::{self, ProviderKind};
use super::registry;
use super::settings::{get_ai_settings, get_api_key};

#[tauri::command]
pub(crate) async fn review_content(
    app: tauri::AppHandle,
    artifact_type: String,
    content: String,
) -> Result<String, String> {
    let settings = get_ai_settings(app.clone())?;
    let assignment = settings.tasks.get(&artifact_type).cloned().unwrap_or_default();

    let provider = registry::list_providers(app)?
        .into_iter()
        .find(|p| p.id == assignment.provider_id)
        .ok_or_else(|| format!("Provider \"{}\" is not configured.", assignment.provider_id))?;

    let api_key = if provider.requires_api_key {
        Some(get_api_key(&provider.id)?.ok_or_else(|| {
            format!(
                "No API key configured for {}. Add one in Settings.",
                provider.label
            )
        })?)
    } else {
        None
    };

    let client = reqwest::Client::new();
    let kind = ProviderKind::parse(&provider.kind)?;
    let model = &assignment.model;

    match kind {
        ProviderKind::Anthropic => {
            providers::anthropic::review(
                &client,
                api_key.as_deref().unwrap(),
                &provider.base_url,
                model,
                &artifact_type,
                &content,
            )
            .await
        }
        ProviderKind::OpenAi => {
            providers::openai::review(
                &client,
                api_key.as_deref().unwrap(),
                &provider.base_url,
                model,
                &artifact_type,
                &content,
            )
            .await
        }
        ProviderKind::Gemini => {
            providers::gemini::review(
                &client,
                api_key.as_deref().unwrap(),
                &provider.base_url,
                model,
                &artifact_type,
                &content,
            )
            .await
        }
        ProviderKind::DeepSeek => {
            providers::deepseek::review(
                &client,
                api_key.as_deref().unwrap(),
                &provider.base_url,
                model,
                &artifact_type,
                &content,
            )
            .await
        }
        ProviderKind::Ollama => {
            providers::ollama::review(&client, &provider.base_url, model, &artifact_type, &content)
                .await
        }
        ProviderKind::OpenAiCompatible => {
            providers::openai_compatible::review(
                &client,
                api_key.as_deref(),
                &provider.base_url,
                model,
                &artifact_type,
                &content,
            )
            .await
        }
    }
}
