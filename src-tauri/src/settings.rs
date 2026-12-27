//! 앱 설정 저장/로드.
//! 저장 위치: 앱 설정 폴더(Windows: %APPDATA%\com.scsupport.launcher\settings.json)
//! 게임 설치 폴더에는 절대 쓰지 않는다. (CLAUDE.md 약관 규칙)

use serde::{Deserialize, Serialize};
use std::{fs, path::PathBuf};
use tauri::{AppHandle, Manager};

#[derive(Debug, Default, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Settings {
    /// 사용자가 직접 지정한 StarCraft 설치 경로 (자동 탐지보다 우선)
    pub starcraft_path: Option<String>,
    /// 사용자가 직접 지정한 Battle.net.exe 경로 (자동 탐지보다 우선)
    pub battlenet_path: Option<String>,
}

fn settings_file(app: &AppHandle) -> Result<PathBuf, String> {
    let dir = app
        .path()
        .app_config_dir()
        .map_err(|e| format!("설정 폴더를 찾을 수 없습니다: {e}"))?;
    Ok(dir.join("settings.json"))
}

pub fn load(app: &AppHandle) -> Settings {
    settings_file(app)
        .ok()
        .and_then(|p| fs::read_to_string(p).ok())
        .and_then(|s| serde_json::from_str(&s).ok())
        .unwrap_or_default()
}

pub fn save(app: &AppHandle, settings: &Settings) -> Result<(), String> {
    let path = settings_file(app)?;
    if let Some(dir) = path.parent() {
        fs::create_dir_all(dir).map_err(|e| format!("설정 폴더 생성 실패: {e}"))?;
    }
    let json = serde_json::to_string_pretty(settings).map_err(|e| e.to_string())?;
    fs::write(path, json).map_err(|e| format!("설정 저장 실패: {e}"))
}
