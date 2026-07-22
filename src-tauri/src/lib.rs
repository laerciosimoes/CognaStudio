use serde::{Deserialize, Serialize};
use std::{fs, path::{Path, PathBuf}};

#[derive(Debug, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
struct BookMetadata {
    title: String,
    author: String,
    language: String,
    status: String,
}

#[derive(Debug, Serialize)]
struct Workspace {
    root: String,
    metadata: BookMetadata,
    brief: String,
}

fn workspace_file(root: &str, name: &str) -> PathBuf {
    Path::new(root).join(name)
}

#[tauri::command]
fn create_workspace(root: String, metadata: BookMetadata) -> Result<Workspace, String> {
    fs::create_dir_all(workspace_file(&root, "chapters")).map_err(|e| e.to_string())?;
    fs::create_dir_all(workspace_file(&root, "research")).map_err(|e| e.to_string())?;
    fs::create_dir_all(workspace_file(&root, "reviews")).map_err(|e| e.to_string())?;
    fs::create_dir_all(workspace_file(&root, "exports")).map_err(|e| e.to_string())?;
    fs::create_dir_all(workspace_file(&root, ".cogna/executions")).map_err(|e| e.to_string())?;

    let yaml = serde_yaml::to_string(&metadata).map_err(|e| e.to_string())?;
    fs::write(workspace_file(&root, "book.yaml"), yaml).map_err(|e| e.to_string())?;

    let brief = "# Book Brief\n\n## Purpose\n\nDescribe why this book should exist.\n\n## Audience\n\nWho should read it?\n\n## Reader transformation\n\nWhat should change after reading it?\n".to_string();
    fs::write(workspace_file(&root, "brief.md"), &brief).map_err(|e| e.to_string())?;
    fs::write(workspace_file(&root, "strategy.md"), "# Book Strategy\n").map_err(|e| e.to_string())?;
    fs::write(workspace_file(&root, "outline.yaml"), "parts: []\n").map_err(|e| e.to_string())?;

    Ok(Workspace { root, metadata, brief })
}

#[tauri::command]
fn open_workspace(root: String) -> Result<Workspace, String> {
    let yaml = fs::read_to_string(workspace_file(&root, "book.yaml"))
        .map_err(|_| "The selected folder is not a CognaStudio workspace.".to_string())?;
    let metadata = serde_yaml::from_str(&yaml).map_err(|e| e.to_string())?;
    let brief = fs::read_to_string(workspace_file(&root, "brief.md")).unwrap_or_default();
    Ok(Workspace { root, metadata, brief })
}

#[tauri::command]
fn save_brief(root: String, content: String) -> Result<(), String> {
    fs::write(workspace_file(&root, "brief.md"), content).map_err(|e| e.to_string())
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_fs::init())
        .invoke_handler(tauri::generate_handler![create_workspace, open_workspace, save_brief])
        .run(tauri::generate_context!())
        .expect("error while running CognaStudio");
}
