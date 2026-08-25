pub(crate) mod anthropic;
pub(crate) mod deepseek;
pub(crate) mod gemini;
pub(crate) mod ollama;
pub(crate) mod openai;
pub(crate) mod openai_compatible;

pub(crate) fn review_prompt(artifact_type: &str, content: &str) -> String {
    format!(
        "You are reviewing a book's {artifact_type}. Give constructive feedback and concrete suggested improvements.\n\n---\n\n{content}"
    )
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub(crate) enum ProviderKind {
    Anthropic,
    OpenAi,
    Gemini,
    DeepSeek,
    Ollama,
    OpenAiCompatible,
}

impl ProviderKind {
    pub(crate) fn parse(value: &str) -> Result<Self, String> {
        match value {
            "anthropic" => Ok(ProviderKind::Anthropic),
            "openai" => Ok(ProviderKind::OpenAi),
            "gemini" => Ok(ProviderKind::Gemini),
            "deepseek" => Ok(ProviderKind::DeepSeek),
            "ollama" => Ok(ProviderKind::Ollama),
            "openai_compatible" => Ok(ProviderKind::OpenAiCompatible),
            other => Err(format!("Unknown AI provider kind \"{other}\".")),
        }
    }

    pub(crate) fn as_str(self) -> &'static str {
        match self {
            ProviderKind::Anthropic => "anthropic",
            ProviderKind::OpenAi => "openai",
            ProviderKind::Gemini => "gemini",
            ProviderKind::DeepSeek => "deepseek",
            ProviderKind::Ollama => "ollama",
            ProviderKind::OpenAiCompatible => "openai_compatible",
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn review_prompt_includes_artifact_type_and_content() {
        let prompt = review_prompt("brief", "Some content");

        assert!(prompt.contains("brief"));
        assert!(prompt.contains("Some content"));
    }

    #[test]
    fn parse_accepts_known_providers() {
        assert_eq!(
            ProviderKind::parse("anthropic").unwrap(),
            ProviderKind::Anthropic
        );
        assert_eq!(ProviderKind::parse("openai").unwrap(), ProviderKind::OpenAi);
        assert_eq!(ProviderKind::parse("gemini").unwrap(), ProviderKind::Gemini);
        assert_eq!(
            ProviderKind::parse("deepseek").unwrap(),
            ProviderKind::DeepSeek
        );
        assert_eq!(ProviderKind::parse("ollama").unwrap(), ProviderKind::Ollama);
        assert_eq!(
            ProviderKind::parse("openai_compatible").unwrap(),
            ProviderKind::OpenAiCompatible
        );
    }

    #[test]
    fn parse_rejects_unknown_provider() {
        assert!(ProviderKind::parse("mystery").is_err());
    }

    #[test]
    fn as_str_round_trips_through_parse() {
        let kinds = [
            ProviderKind::Anthropic,
            ProviderKind::OpenAi,
            ProviderKind::Gemini,
            ProviderKind::DeepSeek,
            ProviderKind::Ollama,
            ProviderKind::OpenAiCompatible,
        ];
        for kind in kinds {
            assert_eq!(ProviderKind::parse(kind.as_str()).unwrap(), kind);
        }
    }
}
