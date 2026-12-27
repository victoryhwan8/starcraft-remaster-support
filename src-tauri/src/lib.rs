mod game;
mod settings;

use game::InstallInfo;
use settings::Settings;
use tauri::AppHandle;

/// F-01 설치 경로 탐지 (사용자 지정 → 레지스트리 → 기본 경로 순)
#[tauri::command]
fn get_install_info(app: AppHandle) -> InstallInfo {
    let s = settings::load(&app);
    game::detect(s.starcraft_path.as_ref(), s.battlenet_path.as_ref())
}

/// F-01 경로 수동 지정. None을 넘기면 자동 탐지로 되돌린다.
#[tauri::command]
fn set_starcraft_path(app: AppHandle, path: Option<String>) -> Result<InstallInfo, String> {
    if let Some(p) = &path {
        if !game::is_starcraft_dir(p) {
            return Err("선택한 폴더에서 StarCraft를 찾을 수 없습니다.".into());
        }
    }
    let mut s = settings::load(&app);
    s.starcraft_path = path;
    settings::save(&app, &s)?;
    Ok(game::detect(s.starcraft_path.as_ref(), s.battlenet_path.as_ref()))
}

#[tauri::command]
fn set_battlenet_path(app: AppHandle, path: Option<String>) -> Result<InstallInfo, String> {
    if let Some(p) = &path {
        if !game::is_battlenet_exe(p) {
            return Err("Battle.net.exe 파일을 선택해 주세요.".into());
        }
    }
    let mut s: Settings = settings::load(&app);
    s.battlenet_path = path;
    settings::save(&app, &s)?;
    Ok(game::detect(s.starcraft_path.as_ref(), s.battlenet_path.as_ref()))
}

/// F-02 게임 실행
#[tauri::command]
fn launch_game(app: AppHandle) -> Result<&'static str, String> {
    let info = get_install_info(app);
    game::launch(&info)
}

/// F-03 게임 실행 여부
#[tauri::command]
fn is_game_running() -> bool {
    game::is_game_running()
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_dialog::init())
        .invoke_handler(tauri::generate_handler![
            get_install_info,
            set_starcraft_path,
            set_battlenet_path,
            launch_game,
            is_game_running,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
