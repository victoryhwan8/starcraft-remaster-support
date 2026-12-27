//! F-01 설치 경로 탐지 / F-02 게임 실행 / F-03 실행 상태 확인
//!
//! 약관 규칙(CLAUDE.md):
//! - 레지스트리는 읽기 전용으로만 조회한다.
//! - 게임 실행은 공식 런처 인자(`--exec="launch S1"`)만 사용한다.
//! - 실행 상태는 프로세스 "이름"만 확인한다. 핸들을 열어 메모리/스레드에 접근하지 않는다.

use serde::Serialize;
use std::path::Path;
use sysinfo::{ProcessRefreshKind, ProcessesToUpdate, System};

/// 경로를 어디서 찾았는지
#[derive(Debug, Clone, Copy, Serialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub enum PathSource {
    /// 사용자가 직접 지정
    User,
    /// 레지스트리에서 찾음
    Registry,
    /// 기본 설치 경로에서 찾음
    Default,
    /// 찾지 못함
    NotFound,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct DetectedPath {
    pub path: Option<String>,
    pub source: PathSource,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct InstallInfo {
    pub starcraft: DetectedPath,
    pub battlenet: DetectedPath,
    /// 현재 OS가 Windows인지 (macOS 개발 환경에서는 실행 기능 비활성화용)
    pub supported_os: bool,
}

const STARCRAFT_DEFAULT_PATHS: &[&str] = &[
    r"C:\Program Files (x86)\StarCraft",
    r"C:\Program Files\StarCraft",
];

const BATTLENET_DEFAULT_PATHS: &[&str] = &[
    r"C:\Program Files (x86)\Battle.net\Battle.net.exe",
    r"C:\Program Files\Battle.net\Battle.net.exe",
];

/// 게임 프로세스 이름 (대소문자 무시 비교)
const GAME_PROCESS_NAMES: &[&str] = &["starcraft.exe"];

/// StarCraft 설치 폴더로 보이는지 확인
pub fn is_starcraft_dir(path: &str) -> bool {
    let p = Path::new(path);
    p.is_dir()
        && (p.join("StarCraft Launcher.exe").is_file()
            || p.join("x86_64").join("StarCraft.exe").is_file()
            || p.join("x86").join("StarCraft.exe").is_file()
            || p.join("StarCraft.exe").is_file())
}

pub fn is_battlenet_exe(path: &str) -> bool {
    let p = Path::new(path);
    p.is_file()
        && p.file_name()
            .and_then(|n| n.to_str())
            .is_some_and(|n| n.eq_ignore_ascii_case("Battle.net.exe"))
}

fn detect_one(
    user: Option<&String>,
    registry: impl FnOnce() -> Option<String>,
    defaults: &[&str],
    is_valid: fn(&str) -> bool,
) -> DetectedPath {
    if let Some(p) = user.filter(|p| is_valid(p)) {
        return DetectedPath { path: Some(p.clone()), source: PathSource::User };
    }
    if let Some(p) = registry().filter(|p| is_valid(p)) {
        return DetectedPath { path: Some(p), source: PathSource::Registry };
    }
    if let Some(p) = defaults.iter().find(|p| is_valid(p)) {
        return DetectedPath { path: Some((*p).to_string()), source: PathSource::Default };
    }
    DetectedPath { path: None, source: PathSource::NotFound }
}

pub fn detect(user_sc: Option<&String>, user_bnet: Option<&String>) -> InstallInfo {
    InstallInfo {
        starcraft: detect_one(
            user_sc,
            registry::starcraft_install_path,
            STARCRAFT_DEFAULT_PATHS,
            is_starcraft_dir,
        ),
        battlenet: detect_one(
            user_bnet,
            registry::battlenet_exe_path,
            BATTLENET_DEFAULT_PATHS,
            is_battlenet_exe,
        ),
        supported_os: cfg!(target_os = "windows"),
    }
}

/// 레지스트리 읽기 전용 조회
#[cfg(target_os = "windows")]
mod registry {
    use winreg::{enums::HKEY_LOCAL_MACHINE, RegKey};

    fn read(subkey: &str, value: &str) -> Option<String> {
        RegKey::predef(HKEY_LOCAL_MACHINE)
            .open_subkey(subkey) // 기본 권한 KEY_READ (읽기 전용)
            .ok()?
            .get_value::<String, _>(value)
            .ok()
            .map(|s| s.trim_end_matches('\\').to_string())
            .filter(|s| !s.is_empty())
    }

    pub fn starcraft_install_path() -> Option<String> {
        read(r"SOFTWARE\WOW6432Node\Blizzard Entertainment\Starcraft", "InstallPath")
            .or_else(|| read(r"SOFTWARE\Blizzard Entertainment\Starcraft", "InstallPath"))
    }

    pub fn battlenet_exe_path() -> Option<String> {
        read(
            r"SOFTWARE\WOW6432Node\Microsoft\Windows\CurrentVersion\Uninstall\Battle.net",
            "InstallLocation",
        )
        .map(|dir| format!(r"{dir}\Battle.net.exe"))
    }
}

#[cfg(not(target_os = "windows"))]
mod registry {
    pub fn starcraft_install_path() -> Option<String> {
        None
    }
    pub fn battlenet_exe_path() -> Option<String> {
        None
    }
}

/// F-02 게임 실행: Battle.net 공식 실행 인자 사용.
/// Battle.net을 찾지 못하면 설치 폴더의 공식 런처(StarCraft Launcher.exe)를 실행한다.
#[cfg(target_os = "windows")]
pub fn launch(info: &InstallInfo) -> Result<&'static str, String> {
    use std::os::windows::process::CommandExt;
    use std::process::Command;

    if let Some(bnet) = &info.battlenet.path {
        // raw_arg: 바로가기와 동일하게 `--exec="launch S1"` 형태 그대로 전달
        Command::new(bnet)
            .raw_arg(r#"--exec="launch S1""#)
            .spawn()
            .map_err(|e| format!("Battle.net 실행 실패: {e}"))?;
        return Ok("battlenet");
    }

    if let Some(sc) = &info.starcraft.path {
        let launcher = Path::new(sc).join("StarCraft Launcher.exe");
        if launcher.is_file() {
            Command::new(&launcher)
                .current_dir(sc)
                .spawn()
                .map_err(|e| format!("StarCraft Launcher 실행 실패: {e}"))?;
            return Ok("launcher");
        }
    }

    Err("Battle.net 또는 StarCraft 설치 경로를 찾을 수 없습니다. 설정에서 경로를 지정해 주세요.".into())
}

#[cfg(not(target_os = "windows"))]
pub fn launch(_info: &InstallInfo) -> Result<&'static str, String> {
    Err("게임 실행은 Windows에서만 지원합니다.".into())
}

/// F-03 실행 상태: 프로세스 이름만 조회한다 (CPU/메모리/명령줄 등 추가 정보는 수집하지 않음).
pub fn is_game_running() -> bool {
    let Ok(mut sys) = System::new() else {
        return false;
    };
    sys.refresh_processes_specifics(ProcessesToUpdate::All, true, ProcessRefreshKind::nothing());
    sys.processes().values().any(|p| {
        p.name()
            .to_str()
            .is_some_and(|n| GAME_PROCESS_NAMES.iter().any(|g| n.eq_ignore_ascii_case(g)))
    })
}
