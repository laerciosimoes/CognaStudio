use std::{fs, path::Path};
use tauri::Manager;

fn last_workspace_file(config_dir: &Path) -> std::path::PathBuf {
    config_dir.join("last_workspace.txt")
}

fn read_last_workspace(config_dir: &Path) -> Option<String> {
    fs::read_to_string(last_workspace_file(config_dir)).ok()
}

fn write_last_workspace(config_dir: &Path, root: &str) -> Result<(), String> {
    fs::create_dir_all(config_dir).map_err(|e| e.to_string())?;
    fs::write(last_workspace_file(config_dir), root).map_err(|e| e.to_string())
}

#[tauri::command]
pub(crate) fn get_last_workspace(app: tauri::AppHandle) -> Option<String> {
    let config_dir = app.path().app_config_dir().ok()?;
    read_last_workspace(&config_dir)
}

#[tauri::command]
pub(crate) fn set_last_workspace(app: tauri::AppHandle, root: String) -> Result<(), String> {
    let config_dir = app.path().app_config_dir().map_err(|e| e.to_string())?;
    write_last_workspace(&config_dir, &root)
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::sync::atomic::{AtomicU32, Ordering};

    static TEST_COUNTER: AtomicU32 = AtomicU32::new(0);

    fn temp_config_dir() -> std::path::PathBuf {
        let id = TEST_COUNTER.fetch_add(1, Ordering::SeqCst);
        std::env::temp_dir().join(format!(
            "cognastudio-last-workspace-test-{}-{}",
            std::process::id(),
            id
        ))
    }

    #[test]
    fn returns_none_when_nothing_saved_yet() {
        let dir = temp_config_dir();

        assert_eq!(read_last_workspace(&dir), None);
    }

    #[test]
    fn round_trips_the_saved_path() {
        let dir = temp_config_dir();

        write_last_workspace(&dir, "/books/demo").unwrap();

        assert_eq!(read_last_workspace(&dir), Some("/books/demo".to_string()));
    }

    #[test]
    fn overwrites_a_previously_saved_path() {
        let dir = temp_config_dir();

        write_last_workspace(&dir, "/books/first").unwrap();
        write_last_workspace(&dir, "/books/second").unwrap();

        assert_eq!(read_last_workspace(&dir), Some("/books/second".to_string()));
    }

    #[test]
    fn creates_the_config_dir_if_it_does_not_exist_yet() {
        let dir = temp_config_dir();

        assert!(!dir.exists());
        write_last_workspace(&dir, "/books/demo").unwrap();

        assert!(dir.exists());
    }
}
