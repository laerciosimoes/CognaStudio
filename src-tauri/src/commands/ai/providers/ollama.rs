use super::review_prompt;
use serde::{Deserialize, Serialize};

pub(crate) const DEFAULT_BASE_URL: &str = "http://localhost:11434";

#[derive(Debug, Serialize)]
pub(crate) struct OllamaRequest {
    model: String,
    messages: Vec<OllamaMessage>,
    stream: bool,
}

#[derive(Debug, Serialize)]
struct OllamaMessage {
    role: String,
    content: String,
}

#[derive(Debug, Deserialize)]
struct OllamaResponse {
    message: OllamaResponseMessage,
}

#[derive(Debug, Deserialize)]
struct OllamaResponseMessage {
    content: String,
}

#[derive(Debug, Deserialize)]
struct OllamaModelsResponse {
    #[serde(default)]
    models: Vec<OllamaModelEntry>,
}

#[derive(Debug, Deserialize)]
struct OllamaModelEntry {
    name: String,
}

pub(crate) fn build_request_body(model: &str, artifact_type: &str, content: &str) -> OllamaRequest {
    OllamaRequest {
        model: model.to_string(),
        messages: vec![OllamaMessage {
            role: "user".to_string(),
            content: review_prompt(artifact_type, content),
        }],
        stream: false,
    }
}

pub(crate) fn parse_response(body: &str) -> Result<String, String> {
    let response: OllamaResponse = serde_json::from_str(body).map_err(|e| e.to_string())?;
    Ok(response.message.content)
}

pub(crate) fn parse_models_response(body: &str) -> Result<Vec<String>, String> {
    let response: OllamaModelsResponse = serde_json::from_str(body).map_err(|e| e.to_string())?;
    Ok(response.models.into_iter().map(|entry| entry.name).collect())
}

pub(crate) async fn review(
    client: &reqwest::Client,
    base_url: &str,
    model: &str,
    artifact_type: &str,
    content: &str,
) -> Result<String, String> {
    let body = build_request_body(model, artifact_type, content);
    let response = client
        .post(format!("{base_url}/api/chat"))
        .json(&body)
        .send()
        .await
        .map_err(|e| format!("Could not reach Ollama at {base_url}: {e}"))?;

    let status = response.status();
    let text = response.text().await.map_err(|e| e.to_string())?;

    if !status.is_success() {
        return Err(format!("Ollama API error ({status}): {text}"));
    }

    parse_response(&text)
}

pub(crate) async fn list_models(
    client: &reqwest::Client,
    base_url: &str,
) -> Result<Vec<String>, String> {
    let response = client
        .get(format!("{base_url}/api/tags"))
        .send()
        .await
        .map_err(|e| format!("Could not reach Ollama at {base_url}: {e}"))?;

    let status = response.status();
    let text = response.text().await.map_err(|e| e.to_string())?;

    if !status.is_success() {
        return Err(format!("Ollama API error ({status}): {text}"));
    }

    parse_models_response(&text)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn build_request_body_disables_streaming() {
        let body = build_request_body("llama3.1", "chapter", "Some content");

        assert_eq!(body.model, "llama3.1");
        assert!(!body.stream);
        assert_eq!(body.messages.len(), 1);
        assert!(body.messages[0].content.contains("chapter"));
        assert!(body.messages[0].content.contains("Some content"));
    }

    #[test]
    fn parse_response_extracts_message_content() {
        let body = r#"{"message":{"role":"assistant","content":"Looks good."},"done":true}"#;

        let result = parse_response(body).unwrap();

        assert_eq!(result, "Looks good.");
    }

    #[test]
    fn parse_response_errors_on_malformed_json() {
        let result = parse_response("not json");

        assert!(result.is_err());
    }

    #[test]
    fn parse_models_response_extracts_names() {
        let body = r#"{"models":[{"name":"llama3.1:latest"},{"name":"mistral:latest"}]}"#;

        let result = parse_models_response(body).unwrap();

        assert_eq!(result, vec!["llama3.1:latest", "mistral:latest"]);
    }

    #[test]
    fn parse_models_response_errors_on_malformed_json() {
        let result = parse_models_response("not json");

        assert!(result.is_err());
    }
}
