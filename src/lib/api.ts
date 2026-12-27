import { invoke } from "@tauri-apps/api/core";

export type PathSource = "user" | "registry" | "default" | "notFound";

export interface DetectedPath {
  path: string | null;
  source: PathSource;
}

export interface InstallInfo {
  starcraft: DetectedPath;
  battlenet: DetectedPath;
  supportedOs: boolean;
}

export const api = {
  getInstallInfo: () => invoke<InstallInfo>("get_install_info"),
  setStarcraftPath: (path: string | null) =>
    invoke<InstallInfo>("set_starcraft_path", { path }),
  setBattlenetPath: (path: string | null) =>
    invoke<InstallInfo>("set_battlenet_path", { path }),
  launchGame: () => invoke<"battlenet" | "launcher">("launch_game"),
  isGameRunning: () => invoke<boolean>("is_game_running"),
};

export const SOURCE_LABEL: Record<PathSource, string> = {
  user: "직접 지정",
  registry: "자동 탐지 (레지스트리)",
  default: "자동 탐지 (기본 경로)",
  notFound: "찾지 못함",
};

export const DISCLAIMER =
  "이 프로그램은 Blizzard Entertainment와 무관한 비공식 팬 도구입니다. StarCraft는 Blizzard Entertainment, Inc.의 상표입니다.";
