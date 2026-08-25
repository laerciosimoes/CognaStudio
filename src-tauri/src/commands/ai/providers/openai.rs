use super::review_prompt;
use serde::{Deserialize, Serialize};

pub(crate) const DEFAULT_BASE_URL: &str = "https://api.openai.com";

#[derive(Debug, Serialize)]
pub(crate) struct OpenAiRequest {
    model: String,
    messages: Vec<OpenAiMessage>,
}

#[derive(Debug, Serialize)]
struct OpenAiMessage {
    role: String,
    content: String,
}

#[derive(Debug, Deserialize)]
struct OpenAiResponse {
    choices: Vec<OpenAiChoice>,
}

#[derive(Debug, Deserialize)]
struct OpenAiChoice {
    message: OpenAiResponseMessage,
}

#[derive(Debug, Deserialize)]
struct OpenAiResponseMessage {
    content: String,
}

#[derive(Debug, Deserialize)]
struct OpenAiModelsResponse {
    data: Vec<OpenAiModelEntry>,
}

#[derive(Debug, Deserialize)]
struct OpenAiModelEntry {
    id: String,
}

pub(crate) fn build_request_body(model: &str, artifact_type: &str, content: &str) -> OpenAiRequest {
    OpenAiRequest {
        model: model.to_string(),
        messages: vec![OpenAiMessage {
            role: "user".to_string(),
            content: review_prompt(artifact_type, content),
        }],
    }
}

pub(crate) fn parse_response(body: &str) -> Result<String, String> {
    let response: OpenAiResponse = serde_json::from_str(body).map_err(|e| e.to_string())?;
    response
        .choices
        .into_iter()
        .next()
        .map(|choice| choice.message.content)
        .ok_or_else(|| "OpenAI response contained no choices.".to_string())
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
        .post(format!("{base_url}/v1/chat/completions"))
        .bearer_auth(api_key)
        .json(&body)
        .send()
        .await
        .map_err(|e| e.to_string())?;

    let status = response.status();
    let text = response.text().await.map_err(|e| e.to_string())?;

    if !status.is_success() {
        return Err(format!("OpenAI API error ({status}): {text}"));
    }

    parse_response(&text)
}

pub(crate) fn parse_models_response(body: &str) -> Result<Vec<String>, String> {
    let response: OpenAiModelsResponse = serde_json::from_str(body).map_err(|e| e.to_string())?;
    Ok(response.data.into_iter().map(|entry| entry.id).collect())
}

pub(crate) async fn list_models(
    client: &reqwest::Client,
    api_key: &str,
    base_url: &str,
) -> Result<Vec<String>, String> {
    let response = client
        .get(format!("{base_url}/v1/models"))
        .bearer_auth(api_key)
        .send()
        .await
        .map_err(|e| e.to_string())?;

    let status = response.status();
    let text = response.text().await.map_err(|e| e.to_string())?;

    if !status.is_success() {
        return Err(format!("OpenAI API error ({status}): {text}"));
    }

    parse_models_response(&text)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn build_request_body_includes_model_and_prompt() {
        let body = build_request_body("gpt-4o", "strategy", "Some content");

        assert_eq!(body.model, "gpt-4o");
        assert_eq!(body.messages.len(), 1);
        assert_eq!(body.messages[0].role, "user");
        assert!(body.messages[0].content.contains("strategy"));
        assert!(body.messages[0].content.contains("Some content"));
    }

    #[test]
    fn parse_response_extracts_message_content() {
        let body = r#"{"choices":[{"message":{"content":"Looks good."}}]}"#;

        let result = parse_response(body).unwrap();

        assert_eq!(result, "Looks good.");
    }

    #[test]
    fn parse_response_errors_when_no_choices() {
        let body = r#"{"choices":[]}"#;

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
        let body = r#"{"data":[{"id":"gpt-4o"},{"id":"gpt-4o-mini"}]}"#;

        let result = parse_models_response(body).unwrap();

        assert_eq!(result, vec!["gpt-4o", "gpt-4o-mini"]);
    }

    #[test]
    fn parse_models_response_errors_on_malformed_json() {
        let result = parse_models_response("not json");

        assert!(result.is_err());
    }
}
