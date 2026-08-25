# CognaStudio

**Where ideas become artifacts.**

CognaStudio is a local-first, open-source desktop workspace for creating books and other structured knowledge artifacts with AI assistance.

# CognaStudio

**The open-source IDE for knowledge creation.**

CognaStudio is a local-first workspace for creating, evolving and publishing knowledge artifacts with AI assistance.

Instead of chatting with AI, you work on structured projects composed of versioned artifacts such as briefs, outlines, research, chapters, documentation and more.

Everything is stored as plain files (Markdown + YAML), works offline, is Git-friendly, and supports multiple LLM providers including OpenAI, Anthropic, Ollama and LM Studio.

CognaStudio transforms AI from a chatbot into a structured workspace for creating complex intellectual work.


## Current vertical slice

- Create a book workspace in any local folder
- Store project metadata in `book.yaml`
- Edit and save `brief.md`
- Prepare folders for chapters, research, reviews, exports, and execution history
- Open existing workspaces

## Principles

- Local-first
- File-based: Markdown + YAML
- Human-controlled workflow
- No database
- No background agents
- LLM providers will be pluggable

## Requirements

- Node.js 20+
- Rust stable
- Platform prerequisites required by Tauri 2

## Run

```bash
npm install
npm run tauri dev
```

## Workspace format

```text
my-book/
├── book.yaml
├── brief.md
├── strategy.md
├── outline.yaml
├── chapters/
├── research/
├── reviews/
├── exports/
└── .cogna/
    └── executions/
```

## Next milestones

1. Structured strategy editor
2. Outline tree editor
3. Chapter and section management
4. LLM provider abstraction
5. Preview-before-apply AI actions
6. Git-backed version history
7. Markdown export

## License

A license has not yet been selected. Apache-2.0 is a strong default for this project.
