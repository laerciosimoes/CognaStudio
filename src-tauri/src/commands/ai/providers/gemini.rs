use super::review_prompt;
use serde::{Deserialize, Serialize};

pub(crate) const DEFAULT_BASE_URL: &str = "https://generativelanguage.googleapis.com";
const GENERATE_CONTENT_METHOD: &str = "generateContent";

#[derive(Debug, Serialize)]
pub(crate) struct GeminiRequest {
    contents: Vec<GeminiContent>,
}

#[derive(Debug, Serialize)]
struct GeminiContent {
    parts: Vec<GeminiPart>,
}

#[derive(Debug, Serialize)]
struct GeminiPart {
    text: String,
}

#[derive(Debug, Deserialize)]
struct GeminiResponse {
    #[serde(default)]
    candidates: Vec<GeminiCandidate>,
}

#[derive(Debug, Deserialize)]
struct GeminiCandidate {
    content: GeminiResponseContent,
}

#[derive(Debug, Deserialize)]
struct GeminiResponseContent {
    #[serde(default)]
    parts: Vec<GeminiResponsePart>,
}

#[derive(Debug, Deserialize)]
struct GeminiResponsePart {
    #[serde(default)]
    text: Option<String>,
}

#[derive(Debug, Deserialize)]
struct GeminiModelsResponse {
    #[serde(default)]
    models: Vec<GeminiModelEntry>,
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
struct GeminiModelEntry {
    name: String,
    #[serde(default)]
    supported_generation_methods: Vec<String>,
}

pub(crate) fn build_request_body(artifact_type: &str, content: &str) -> GeminiRequest {
    GeminiRequest {
        contents: vec![GeminiContent {
            parts: vec![GeminiPart {
                text: review_prompt(artifact_type, content),
            }],
        }],
    }
}

pub(crate) fn parse_response(body: &str) -> Result<String, String> {
    let response: GeminiResponse = serde_json::from_str(body).map_err(|e| e.to_string())?;
    let text: String = response
        .candidates
        .into_iter()
        .next()
        .ok_or_else(|| "Gemini response contained no candidates.".to_string())?
        .content
        .parts
        .into_iter()
        .filter_map(|part| part.text)
        .collect();

    if text.is_empty() {
        return Err("Gemini response contained no text content.".to_string());
    }

    Ok(text)
}

pub(crate) fn parse_models_response(body: &str) -> Result<Vec<String>, String> {
    let response: GeminiModelsResponse = serde_json::from_str(body).map_err(|e| e.to_string())?;
    Ok(response
        .models
        .into_iter()
        .filter(|entry| {
            entry
                .supported_generation_methods
                .iter()
                .any(|method| method == GENERATE_CONTENT_METHOD)
        })
        .map(|entry| {
            entry
                .name
                .strip_prefix("models/")
                .map(str::to_string)
                .unwrap_or(entry.name)
        })
        .collect())
}

pub(crate) async fn review(
    client: &reqwest::Client,
    api_key: &str,
    base_url: &str,
    model: &str,
    artifact_type: &str,
    content: &str,
) -> Result<String, String> {
    let body = build_request_body(artifact_type, content);
    let response = client
        .post(format!("{base_url}/v1beta/models/{model}:{GENERATE_CONTENT_METHOD}"))
        .query(&[("key", api_key)])
        .json(&body)
        .send()
        .await
        .map_err(|e| e.to_string())?;

    let status = response.status();
    let text = response.text().await.map_err(|e| e.to_string())?;

    if !status.is_success() {
        return Err(format!("Gemini API error ({status}): {text}"));
    }

    parse_response(&text)
}

pub(crate) async fn list_models(
    client: &reqwest::Client,
    api_key: &str,
    base_url: &str,
) -> Result<Vec<String>, String> {
    let response = client
        .get(format!("{base_url}/v1beta/models"))
        .query(&[("key", api_key)])
        .send()
        .await
        .map_err(|e| e.to_string())?;

    let status = response.status();
    let text = response.text().await.map_err(|e| e.to_string())?;

    if !status.is_success() {
        return Err(format!("Gemini API error ({status}): {text}"));
    }

    parse_models_response(&text)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn build_request_body_includes_prompt() {
        let body = build_request_body("brief", "Some content");

        assert_eq!(body.contents.len(), 1);
        assert_eq!(body.contents[0].parts.len(), 1);
        assert!(body.contents[0].parts[0].text.contains("brief"));
        assert!(body.contents[0].parts[0].text.contains("Some content"));
    }

    #[test]
    fn parse_response_extracts_text() {
        let body = r#"{"candidates":[{"content":{"parts":[{"text":"Looks good."}]}}]}"#;

        let result = parse_response(body).unwrap();

        assert_eq!(result, "Looks good.");
    }

    #[test]
    fn parse_response_joins_multiple_parts() {
        let body =
            r#"{"candidates":[{"content":{"parts":[{"text":"Part one. "},{"text":"Part two."}]}}]}"#;

        let result = parse_response(body).unwrap();

        assert_eq!(result, "Part one. Part two.");
    }

    #[test]
    fn parse_response_errors_when_empty() {
        let body = r#"{"candidates":[]}"#;

        let result = parse_response(body);

        assert!(result.is_err());
    }

    #[test]
    fn parse_response_errors_on_malformed_json() {
        let result = parse_response("not json");

        assert!(result.is_err());
    }

    #[test]
    fn parse_models_response_filters_to_generate_content_capable_models() {
        let body = r#"{"models":[
            {"name":"models/gemini-2.5-pro","supportedGenerationMethods":["generateContent"]},
            {"name":"models/embedding-001","supportedGenerationMethods":["embedContent"]}
        ]}"#;

        let result = parse_models_response(body).unwrap();

        assert_eq!(result, vec!["gemini-2.5-pro"]);
    }

    #[test]
    fn parse_models_response_strips_models_prefix() {
        let body = r#"{"models":[{"name":"models/gemini-2.5-flash","supportedGenerationMethods":["generateContent"]}]}"#;

        let result = parse_models_response(body).unwrap();

        assert_eq!(result, vec!["gemini-2.5-flash"]);
    }

    #[test]
    fn parse_models_response_errors_on_malformed_json() {
        let result = parse_models_response("not json");

        assert!(result.is_err());
    }
}
