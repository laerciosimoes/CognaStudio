mod commands;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_fs::init())
        .invoke_handler(tauri::generate_handler![
            commands::workspace::create_workspace,
            commands::workspace::open_workspace,
            commands::workspace::save_brief,
            commands::workspace::save_strategy,
            commands::workspace::save_outline,
            commands::workspace::update_status,
            commands::workspace::update_title,
            commands::last_workspace::get_last_workspace,
            commands::last_workspace::set_last_workspace,
            commands::chapters::list_chapters,
            commands::chapters::create_chapter,
            commands::chapters::read_chapter,
            commands::chapters::save_chapter,
            commands::publish::publish_book,
            commands::ai::settings::get_ai_settings,
            commands::ai::settings::set_task_model,
            commands::ai::settings::get_api_key_present,
            commands::ai::settings::set_api_key,
            commands::ai::settings::delete_api_key,
            commands::ai::registry::list_providers,
            commands::ai::registry::add_provider,
            commands::ai::registry::update_provider,
            commands::ai::registry::delete_provider,
            commands::ai::registry::refresh_provider_models,
            commands::ai::review::review_content
        ])
        .run(tauri::generate_context!())
        .expect("error while running CognaStudio");
}
