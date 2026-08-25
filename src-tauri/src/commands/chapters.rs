use super::workspace::workspace_file;
use serde::Serialize;
use std::fs;

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub(crate) struct ChapterSummary {
    pub(crate) filename: String,
    pub(crate) title: String,
    pub(crate) order: u32,
}

fn slugify(title: &str) -> String {
    let mut slug = String::new();
    let mut last_was_dash = false;
    for ch in title.to_lowercase().chars() {
        if ch.is_ascii_alphanumeric() {
            slug.push(ch);
            last_was_dash = false;
        } else if !last_was_dash && !slug.is_empty() {
            slug.push('-');
            last_was_dash = true;
        }
    }
    while slug.ends_with('-') {
        slug.pop();
    }
    if slug.is_empty() {
        "chapter".to_string()
    } else {
        slug
    }
}

fn parse_chapter_filename(filename: &str) -> Option<(u32, String)> {
    let stem = filename.strip_suffix(".md")?;
    let (order_part, rest) = stem.split_once('-')?;
    let order: u32 = order_part.parse().ok()?;
    Some((order, rest.to_string()))
}

fn extract_title(content: &str, fallback: &str) -> String {
    for line in content.lines() {
        if let Some(heading) = line.strip_prefix("# ") {
            let trimmed = heading.trim();
            if !trimmed.is_empty() {
                return trimmed.to_string();
            }
        }
    }
    fallback.replace('-', " ")
}

#[tauri::command]
pub(crate) fn list_chapters(root: String) -> Result<Vec<ChapterSummary>, String> {
    let dir = workspace_file(&root, "chapters");
    let entries = match fs::read_dir(&dir) {
        Ok(entries) => entries,
        Err(_) => return Ok(Vec::new()),
    };

    let mut chapters = Vec::new();
    for entry in entries {
        let entry = entry.map_err(|e| e.to_string())?;
        let file_name = entry.file_name();
        let Some(filename) = file_name.to_str() else {
            continue;
        };
        let Some((order, rest)) = parse_chapter_filename(filename) else {
            continue;
        };
        let content = fs::read_to_string(entry.path()).unwrap_or_default();
        let title = extract_title(&content, &rest);
        chapters.push(ChapterSummary {
            filename: filename.to_string(),
            title,
            order,
        });
    }

    chapters.sort_by_key(|chapter| chapter.order);
    Ok(chapters)
}

#[tauri::command]
pub(crate) fn create_chapter(root: String, title: String) -> Result<ChapterSummary, String> {
    let dir = workspace_file(&root, "chapters");
    fs::create_dir_all(&dir).map_err(|e| e.to_string())?;

    let next_order = list_chapters(root.clone())?
        .iter()
        .map(|chapter| chapter.order)
        .max()
        .unwrap_or(0)
        + 1;

    let slug = slugify(&title);
    let filename = format!("{next_order:02}-{slug}.md");
    let content = format!("# {title}\n\n");
    fs::write(dir.join(&filename), content).map_err(|e| e.to_string())?;

    Ok(ChapterSummary {
        filename,
        title,
        order: next_order,
    })
}

#[tauri::command]
pub(crate) fn read_chapter(root: String, filename: String) -> Result<String, String> {
    fs::read_to_string(workspace_file(&root, &format!("chapters/{filename}")))
        .map_err(|e| e.to_string())
}

#[tauri::command]
pub(crate) fn save_chapter(root: String, filename: String, content: String) -> Result<(), String> {
    fs::write(
        workspace_file(&root, &format!("chapters/{filename}")),
        content,
    )
    .map_err(|e| e.to_string())
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::sync::atomic::{AtomicU32, Ordering};

    static TEST_COUNTER: AtomicU32 = AtomicU32::new(0);

    fn temp_workspace() -> String {
        let id = TEST_COUNTER.fetch_add(1, Ordering::SeqCst);
        let dir = std::env::temp_dir().join(format!(
            "cognastudio-chapters-test-{}-{}",
            std::process::id(),
            id
        ));
        fs::create_dir_all(&dir).unwrap();
        dir.to_string_lossy().into_owned()
    }

    #[test]
    fn list_chapters_returns_empty_when_dir_missing() {
        let root = temp_workspace();

        let chapters = list_chapters(root).unwrap();

        assert!(chapters.is_empty());
    }

    #[test]
    fn create_chapter_assigns_incrementing_order() {
        let root = temp_workspace();

        let first = create_chapter(root.clone(), "Introduction".to_string()).unwrap();
        let second = create_chapter(root, "Getting Started".to_string()).unwrap();

        assert_eq!(first.order, 1);
        assert_eq!(second.order, 2);
    }

    #[test]
    fn list_chapters_parses_title_from_heading() {
        let root = temp_workspace();
        create_chapter(root.clone(), "Introduction".to_string()).unwrap();

        let dir = workspace_file(&root, "chapters");
        fs::write(
            dir.join("01-introduction.md"),
            "# Custom Title\n\nBody text",
        )
        .unwrap();

        let chapters = list_chapters(root).unwrap();

        assert_eq!(chapters[0].title, "Custom Title");
    }

    #[test]
    fn list_chapters_falls_back_to_filename_when_no_heading() {
        let root = temp_workspace();
        let dir = workspace_file(&root, "chapters");
        fs::create_dir_all(&dir).unwrap();
        fs::write(dir.join("01-no-heading.md"), "Just body text").unwrap();

        let chapters = list_chapters(root).unwrap();

        assert_eq!(chapters[0].title, "no heading");
    }

    #[test]
    fn list_chapters_skips_non_conforming_filenames() {
        let root = temp_workspace();
        let dir = workspace_file(&root, "chapters");
        fs::create_dir_all(&dir).unwrap();
        fs::write(dir.join("notes.md"), "not a chapter").unwrap();
        fs::write(dir.join("readme.txt"), "not markdown").unwrap();

        let chapters = list_chapters(root).unwrap();

        assert!(chapters.is_empty());
    }

    #[test]
    fn save_chapter_then_read_chapter_round_trips() {
        let root = temp_workspace();
        let chapter = create_chapter(root.clone(), "Introduction".to_string()).unwrap();

        save_chapter(
            root.clone(),
            chapter.filename.clone(),
            "# Introduction\n\nUpdated body".to_string(),
        )
        .unwrap();

        let content = read_chapter(root, chapter.filename).unwrap();
        assert_eq!(content, "# Introduction\n\nUpdated body");
    }
}
