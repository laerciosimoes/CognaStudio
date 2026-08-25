use super::review_prompt;
use serde::{Deserialize, Serialize};

#[derive(Debug, Serialize)]
pub(crate) struct OpenAiCompatibleRequest {
    model: String,
    messages: Vec<OpenAiCompatibleMessage>,
}

#[derive(Debug, Serialize)]
struct OpenAiCompatibleMessage {
    role: String,
    content: String,
}

#[derive(Debug, Deserialize)]
struct OpenAiCompatibleResponse {
    choices: Vec<OpenAiCompatibleChoice>,
}

#[derive(Debug, Deserialize)]
struct OpenAiCompatibleChoice {
    message: OpenAiCompatibleResponseMessage,
}

#[derive(Debug, Deserialize)]
struct OpenAiCompatibleResponseMessage {
    content: String,
}

#[derive(Debug, Deserialize)]
struct OpenAiCompatibleModelsResponse {
    data: Vec<OpenAiCompatibleModelEntry>,
}

#[derive(Debug, Deserialize)]
struct OpenAiCompatibleModelEntry {
    id: String,
}

pub(crate) fn build_request_body(
    model: &str,
    artifact_type: &str,
    content: &str,
) -> OpenAiCompatibleRequest {
    OpenAiCompatibleRequest {
        model: model.to_string(),
        messages: vec![OpenAiCompatibleMessage {
            role: "user".to_string(),
            content: review_prompt(artifact_type, content),
        }],
    }
}

pub(crate) fn parse_response(body: &str) -> Result<String, String> {
    let response: OpenAiCompatibleResponse =
        serde_json::from_str(body).map_err(|e| e.to_string())?;
    response
        .choices
        .into_iter()
        .next()
        .map(|choice| choice.message.content)
        .ok_or_else(|| "Provider response contained no choices.".to_string())
}

pub(crate) fn parse_models_response(body: &str) -> Result<Vec<String>, String> {
    let response: OpenAiCompatibleModelsResponse =
        serde_json::from_str(body).map_err(|e| e.to_string())?;
    Ok(response.data.into_iter().map(|entry| entry.id).collect())
}

fn with_optional_auth(
    builder: reqwest::RequestBuilder,
    api_key: Option<&str>,
) -> reqwest::RequestBuilder {
    match api_key {
        Some(key) => builder.bearer_auth(key),
        None => builder,
    }
}

pub(crate) async fn review(
    client: &reqwest::Client,
    api_key: Option<&str>,
    base_url: &str,
    model: &str,
    artifact_type: &str,
    content: &str,
) -> Result<String, String> {
    let body = build_request_body(model, artifact_type, content);
    let request = client.post(format!("{base_url}/v1/chat/completions")).json(&body);
    let response = with_optional_auth(request, api_key)
        .send()
        .await
        .map_err(|e| format!("Could not reach {base_url}: {e}"))?;

    let status = response.status();
    let text = response.text().await.map_err(|e| e.to_string())?;

    if !status.is_success() {
        return Err(format!("Provider API error ({status}): {text}"));
    }

    parse_response(&text)
}

pub(crate) async fn list_models(
    client: &reqwest::Client,
    api_key: Option<&str>,
    base_url: &str,
) -> Result<Vec<String>, String> {
    let request = client.get(format!("{base_url}/v1/models"));
    let response = with_optional_auth(request, api_key)
        .send()
        .await
        .map_err(|e| format!("Could not reach {base_url}: {e}"))?;

    let status = response.status();
    let text = response.text().await.map_err(|e| e.to_string())?;

    if !status.is_success() {
        return Err(format!("Provider API error ({status}): {text}"));
    }

    parse_models_response(&text)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn build_request_body_includes_model_and_prompt() {
        let body = build_request_body("llama3", "strategy", "Some content");

        assert_eq!(body.model, "llama3");
        assert_eq!(body.messages.len(), 1);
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
    fn parse_response_errors_when_empty() {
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
        let body = r#"{"data":[{"id":"local-model-a"},{"id":"local-model-b"}]}"#;

        let result = parse_models_response(body).unwrap();

        assert_eq!(result, vec!["local-model-a", "local-model-b"]);
    }

    #[test]
    fn parse_models_response_errors_on_malformed_json() {
        let result = parse_models_response("not json");

        assert!(result.is_err());
    }
}
