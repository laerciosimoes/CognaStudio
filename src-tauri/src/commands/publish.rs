use super::{chapters, workspace};
use std::fs;

#[tauri::command]
pub(crate) fn publish_book(root: String) -> Result<String, String> {
    let ws = workspace::open_workspace(root.clone())?;
    let chapter_list = chapters::list_chapters(root.clone())?;

    let mut document = format!("# {}\n\nby {}\n\n", ws.metadata.title, ws.metadata.author);
    document.push_str("## Brief\n\n");
    document.push_str(&ws.brief);
    document.push_str("\n\n## Strategy\n\n");
    document.push_str(&ws.strategy);
    document.push_str("\n\n## Outline\n\n");
    document.push_str(&ws.outline);

    for chapter in &chapter_list {
        let content = chapters::read_chapter(root.clone(), chapter.filename.clone())?;
        document.push_str("\n\n");
        document.push_str(&content);
    }

    let exports_dir = workspace::workspace_file(&root, "exports");
    fs::create_dir_all(&exports_dir).map_err(|e| e.to_string())?;
    let output_path = exports_dir.join("book.md");
    fs::write(&output_path, document).map_err(|e| e.to_string())?;

    Ok(output_path.to_string_lossy().into_owned())
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::commands::chapters::create_chapter;
    use crate::commands::workspace::{create_workspace, BookMetadata};
    use std::sync::atomic::{AtomicU32, Ordering};

    static TEST_COUNTER: AtomicU32 = AtomicU32::new(0);

    fn temp_workspace() -> String {
        let id = TEST_COUNTER.fetch_add(1, Ordering::SeqCst);
        let dir = std::env::temp_dir().join(format!(
            "cognastudio-publish-test-{}-{}",
            std::process::id(),
            id
        ));
        fs::create_dir_all(&dir).unwrap();
        dir.to_string_lossy().into_owned()
    }

    fn sample_metadata() -> BookMetadata {
        BookMetadata {
            title: "Test Book".to_string(),
            author: "Ada".to_string(),
            language: "en".to_string(),
            status: "draft".to_string(),
        }
    }

    #[test]
    fn publish_book_writes_concatenated_export() {
        let root = temp_workspace();
        create_workspace(root.clone(), sample_metadata()).unwrap();
        create_chapter(root.clone(), "Introduction".to_string()).unwrap();

        let output_path = publish_book(root).unwrap();
        let content = fs::read_to_string(&output_path).unwrap();

        assert!(content.contains("Test Book"));
        assert!(content.contains("by Ada"));
        assert!(content.contains("## Brief"));
        assert!(content.contains("# Introduction"));
        assert!(output_path.ends_with("book.md"));
    }

    #[test]
    fn publish_book_errors_for_invalid_workspace() {
        let root = temp_workspace();

        let result = publish_book(root);

        assert!(result.is_err());
    }
}
