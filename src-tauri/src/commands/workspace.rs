use serde::{Deserialize, Serialize};
use std::{
    fs,
    path::{Path, PathBuf},
};

#[derive(Debug, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub(crate) struct BookMetadata {
    pub(crate) title: String,
    pub(crate) author: String,
    pub(crate) language: String,
    pub(crate) status: String,
}

#[derive(Debug, Serialize)]
pub(crate) struct Workspace {
    pub(crate) root: String,
    pub(crate) metadata: BookMetadata,
    pub(crate) brief: String,
    pub(crate) strategy: String,
    pub(crate) outline: String,
}

pub(crate) fn workspace_file(root: &str, name: &str) -> PathBuf {
    Path::new(root).join(name)
}

#[tauri::command]
pub(crate) fn create_workspace(root: String, metadata: BookMetadata) -> Result<Workspace, String> {
    fs::create_dir_all(workspace_file(&root, "chapters")).map_err(|e| e.to_string())?;
    fs::create_dir_all(workspace_file(&root, "research")).map_err(|e| e.to_string())?;
    fs::create_dir_all(workspace_file(&root, "reviews")).map_err(|e| e.to_string())?;
    fs::create_dir_all(workspace_file(&root, "exports")).map_err(|e| e.to_string())?;
    fs::create_dir_all(workspace_file(&root, ".cogna/executions")).map_err(|e| e.to_string())?;

    let yaml = serde_yaml::to_string(&metadata).map_err(|e| e.to_string())?;
    fs::write(workspace_file(&root, "book.yaml"), yaml).map_err(|e| e.to_string())?;

    let brief = "# Book Brief\n\n## Purpose\n\nDescribe why this book should exist.\n\n## Audience\n\nWho should read it?\n\n## Reader transformation\n\nWhat should change after reading it?\n".to_string();
    fs::write(workspace_file(&root, "brief.md"), &brief).map_err(|e| e.to_string())?;
    let strategy = "# Book Strategy\n".to_string();
    fs::write(workspace_file(&root, "strategy.md"), &strategy).map_err(|e| e.to_string())?;
    let outline = "parts: []\n".to_string();
    fs::write(workspace_file(&root, "outline.yaml"), &outline).map_err(|e| e.to_string())?;

    Ok(Workspace {
        root,
        metadata,
        brief,
        strategy,
        outline,
    })
}

#[tauri::command]
pub(crate) fn open_workspace(root: String) -> Result<Workspace, String> {
    let yaml = fs::read_to_string(workspace_file(&root, "book.yaml"))
        .map_err(|_| "The selected folder is not a CognaStudio workspace.".to_string())?;
    let metadata = serde_yaml::from_str(&yaml).map_err(|e| e.to_string())?;
    let brief = fs::read_to_string(workspace_file(&root, "brief.md")).unwrap_or_default();
    let strategy = fs::read_to_string(workspace_file(&root, "strategy.md")).unwrap_or_default();
    let outline = fs::read_to_string(workspace_file(&root, "outline.yaml")).unwrap_or_default();
    Ok(Workspace {
        root,
        metadata,
        brief,
        strategy,
        outline,
    })
}

#[tauri::command]
pub(crate) fn save_brief(root: String, content: String) -> Result<(), String> {
    fs::write(workspace_file(&root, "brief.md"), content).map_err(|e| e.to_string())
}

#[tauri::command]
pub(crate) fn save_strategy(root: String, content: String) -> Result<(), String> {
    fs::write(workspace_file(&root, "strategy.md"), content).map_err(|e| e.to_string())
}

#[tauri::command]
pub(crate) fn save_outline(root: String, content: String) -> Result<(), String> {
    fs::write(workspace_file(&root, "outline.yaml"), content).map_err(|e| e.to_string())
}

#[tauri::command]
pub(crate) fn update_status(root: String, status: String) -> Result<BookMetadata, String> {
    let path = workspace_file(&root, "book.yaml");
    let yaml = fs::read_to_string(&path).map_err(|e| e.to_string())?;
    let mut metadata: BookMetadata = serde_yaml::from_str(&yaml).map_err(|e| e.to_string())?;
    metadata.status = status;
    let updated_yaml = serde_yaml::to_string(&metadata).map_err(|e| e.to_string())?;
    fs::write(&path, updated_yaml).map_err(|e| e.to_string())?;
    Ok(metadata)
}

#[tauri::command]
pub(crate) fn update_title(root: String, title: String) -> Result<BookMetadata, String> {
    if title.trim().is_empty() {
        return Err("Title cannot be empty".to_string());
    }
    let path = workspace_file(&root, "book.yaml");
    let yaml = fs::read_to_string(&path).map_err(|e| e.to_string())?;
    let mut metadata: BookMetadata = serde_yaml::from_str(&yaml).map_err(|e| e.to_string())?;
    metadata.title = title;
    let updated_yaml = serde_yaml::to_string(&metadata).map_err(|e| e.to_string())?;
    fs::write(&path, updated_yaml).map_err(|e| e.to_string())?;
    Ok(metadata)
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::sync::atomic::{AtomicU32, Ordering};

    static TEST_COUNTER: AtomicU32 = AtomicU32::new(0);

    fn temp_workspace() -> String {
        let id = TEST_COUNTER.fetch_add(1, Ordering::SeqCst);
        let dir =
            std::env::temp_dir().join(format!("cognastudio-test-{}-{}", std::process::id(), id));
        fs::create_dir_all(&dir).unwrap();
        dir.to_string_lossy().into_owned()
    }

    fn sample_metadata() -> BookMetadata {
        BookMetadata {
            title: "Sample Book".to_string(),
            author: "Ada".to_string(),
            language: "en".to_string(),
            status: "draft".to_string(),
        }
    }

    #[test]
    fn update_status_changes_only_status() {
        let root = temp_workspace();
        create_workspace(root.clone(), sample_metadata()).unwrap();

        let updated = update_status(root, "in-progress".to_string()).unwrap();

        assert_eq!(updated.status, "in-progress");
        assert_eq!(updated.title, "Sample Book");
        assert_eq!(updated.author, "Ada");
        assert_eq!(updated.language, "en");
    }

    #[test]
    fn update_status_persists_to_disk() {
        let root = temp_workspace();
        create_workspace(root.clone(), sample_metadata()).unwrap();
        update_status(root.clone(), "complete".to_string()).unwrap();

        let reloaded = open_workspace(root).unwrap();

        assert_eq!(reloaded.metadata.status, "complete");
    }

    #[test]
    fn update_status_errors_when_book_yaml_missing() {
        let root = temp_workspace();

        let result = update_status(root, "complete".to_string());

        assert!(result.is_err());
    }

    #[test]
    fn update_title_changes_only_title() {
        let root = temp_workspace();
        create_workspace(root.clone(), sample_metadata()).unwrap();

        let updated = update_title(root, "New Title".to_string()).unwrap();

        assert_eq!(updated.title, "New Title");
        assert_eq!(updated.author, "Ada");
        assert_eq!(updated.language, "en");
        assert_eq!(updated.status, "draft");
    }

    #[test]
    fn update_title_persists_to_disk() {
        let root = temp_workspace();
        create_workspace(root.clone(), sample_metadata()).unwrap();
        update_title(root.clone(), "New Title".to_string()).unwrap();

        let reloaded = open_workspace(root).unwrap();

        assert_eq!(reloaded.metadata.title, "New Title");
    }

    #[test]
    fn update_title_errors_when_book_yaml_missing() {
        let root = temp_workspace();

        let result = update_title(root, "New Title".to_string());

        assert!(result.is_err());
    }

    #[test]
    fn update_title_rejects_empty_title() {
        let root = temp_workspace();
        create_workspace(root.clone(), sample_metadata()).unwrap();

        let result = update_title(root.clone(), "   ".to_string());

        assert!(result.is_err());
        let reloaded = open_workspace(root).unwrap();
        assert_eq!(reloaded.metadata.title, "Sample Book");
    }

    #[test]
    fn create_workspace_scaffolds_outline() {
        let root = temp_workspace();

        let created = create_workspace(root, sample_metadata()).unwrap();

        assert_eq!(created.outline, "parts: []\n");
    }

    #[test]
    fn save_outline_persists_to_disk() {
        let root = temp_workspace();
        create_workspace(root.clone(), sample_metadata()).unwrap();

        save_outline(root.clone(), "parts:\n  - Introduction\n".to_string()).unwrap();

        let reloaded = open_workspace(root).unwrap();
        assert_eq!(reloaded.outline, "parts:\n  - Introduction\n");
    }
}
