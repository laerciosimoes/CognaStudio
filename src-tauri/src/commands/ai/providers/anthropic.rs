use super::review_prompt;
use serde::{Deserialize, Serialize};

pub(crate) const DEFAULT_MODEL: &str = "claude-sonnet-5";
pub(crate) const DEFAULT_BASE_URL: &str = "https://api.anthropic.com";
const API_VERSION: &str = "2023-06-01";

#[derive(Debug, Serialize)]
pub(crate) struct AnthropicRequest {
    model: String,
    max_tokens: u32,
    messages: Vec<AnthropicMessage>,
}

#[derive(Debug, Serialize)]
struct AnthropicMessage {
    role: String,
    content: String,
}

#[derive(Debug, Deserialize)]
struct AnthropicResponse {
    content: Vec<AnthropicContentBlock>,
}

#[derive(Debug, Deserialize)]
struct AnthropicContentBlock {
    #[serde(rename = "type")]
    kind: String,
    #[serde(default)]
    text: Option<String>,
}

#[derive(Debug, Deserialize)]
struct AnthropicModelsResponse {
    data: Vec<AnthropicModelEntry>,
}

#[derive(Debug, Deserialize)]
struct AnthropicModelEntry {
    id: String,
}

pub(crate) fn build_request_body(
    model: &str,
    artifact_type: &str,
    content: &str,
) -> AnthropicRequest {
    AnthropicRequest {
        model: model.to_string(),
        max_tokens: 1024,
        messages: vec![AnthropicMessage {
            role: "user".to_string(),
            content: review_prompt(artifact_type, content),
        }],
    }
}

pub(crate) fn parse_response(body: &str) -> Result<String, String> {
    let response: AnthropicResponse = serde_json::from_str(body).map_err(|e| e.to_string())?;
    response
        .content
        .into_iter()
        .find(|block| block.kind == "text")
        .and_then(|block| block.text)
        .ok_or_else(|| "Anthropic response contained no text content.".to_string())
}

pub(crate) async fn review(
    client: &reqwest::Client,
    api_key: &str,
    base_url: &str,
    model: &str,
    artifact_type: &str,
    content: &str,
) -> Result<String, String> {
    let body = build_request_body(model, artifact_type, content);
    let response = client
        .post(format!("{base_url}/v1/messages"))
        .header("x-api-key", api_key)
        .header("anthropic-version", API_VERSION)
        .json(&body)
        .send()
        .await
        .map_err(|e| e.to_string())?;

    let status = response.status();
    let text = response.text().await.map_err(|e| e.to_string())?;

    if !status.is_success() {
        return Err(format!("Anthropic API error ({status}): {text}"));
    }

    parse_response(&text)
}

pub(crate) fn parse_models_response(body: &str) -> Result<Vec<String>, String> {
    let response: AnthropicModelsResponse =
        serde_json::from_str(body).map_err(|e| e.to_string())?;
    Ok(response.data.into_iter().map(|entry| entry.id).collect())
}

pub(crate) async fn list_models(
    client: &reqwest::Client,
    api_key: &str,
    base_url: &str,
) -> Result<Vec<String>, String> {
    let response = client
        .get(format!("{base_url}/v1/models"))
        .header("x-api-key", api_key)
        .header("anthropic-version", API_VERSION)
        .send()
        .await
        .map_err(|e| e.to_string())?;

    let status = response.status();
    let text = response.text().await.map_err(|e| e.to_string())?;

    if !status.is_success() {
        return Err(format!("Anthropic API error ({status}): {text}"));
    }

    parse_models_response(&text)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn build_request_body_includes_model_and_prompt() {
        let body = build_request_body("claude-sonnet-5", "brief", "Some content");

        assert_eq!(body.model, "claude-sonnet-5");
        assert_eq!(body.max_tokens, 1024);
        assert_eq!(body.messages.len(), 1);
        assert_eq!(body.messages[0].role, "user");
        assert!(body.messages[0].content.contains("brief"));
        assert!(body.messages[0].content.contains("Some content"));
    }

    #[test]
    fn parse_response_extracts_text_block() {
        let body = r#"{"content":[{"type":"text","text":"Looks good."}]}"#;

        let result = parse_response(body).unwrap();

        assert_eq!(result, "Looks good.");
    }

    #[test]
    fn parse_response_skips_non_text_blocks() {
        let body = r#"{"content":[{"type":"other"},{"type":"text","text":"Second block."}]}"#;

        let result = parse_response(body).unwrap();

        assert_eq!(result, "Second block.");
    }

    #[test]
    fn parse_response_errors_when_no_text_block() {
        let body = r#"{"content":[]}"#;

        let result = parse_response(body);

        assert!(result.is_err());
    }

    #[test]
    fn parse_response_errors_on_malformed_json() {
        let result = parse_response("not json");

        assert!(result.is_err());
    }

    #[test]
    fn parse_models_response_extracts_ids() {
        let body = r#"{"data":[{"id":"claude-sonnet-5"},{"id":"claude-haiku-4-5"}]}"#;

        let result = parse_models_response(body).unwrap();

        assert_eq!(result, vec!["claude-sonnet-5", "claude-haiku-4-5"]);
    }

    #[test]
    fn parse_models_response_errors_on_malformed_json() {
        let result = parse_models_response("not json");

        assert!(result.is_err());
    }
}
