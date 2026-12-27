---
name: verify
description: 변경 후 프론트 빌드, Rust 체크/클리피, 약관 스캔을 한 번에 돌려 검증한다. 작업을 끝냈다고 말하기 전, 커밋 전에 사용한다.
---

아래를 순서대로 실행하고 결과를 표로 보고한다. 하나가 실패해도 나머지는 계속 실행한다.

| 단계 | 명령 | 비고 |
|---|---|---|
| 1. 약관 스캔 | `node .claude/hooks/tos-scan.mjs` | 실패 시 최우선으로 보고 |
| 2. 프론트 빌드 | `pnpm build` | tsc 타입체크 + vite 빌드 |
| 3. Rust 체크 | `cargo check --manifest-path src-tauri/Cargo.toml` | macOS 기준 |
| 4. Rust 린트 | `cargo clippy --manifest-path src-tauri/Cargo.toml -- -D warnings` | 경고는 보고만, 수정은 사용자 확인 후 |
| 5. 포맷 확인 | `cargo fmt --manifest-path src-tauri/Cargo.toml -- --check` | |

## 주의

- macOS에서는 `#[cfg(target_os = "windows")]` 코드가 컴파일되지 않는다. Windows 전용 코드를 바꿨다면
  `rustup target list --installed`에 `x86_64-pc-windows-msvc`가 있을 때만
  `cargo check --manifest-path src-tauri/Cargo.toml --target x86_64-pc-windows-msvc`를 추가로 시도하고,
  없으면 "Windows 전용 코드는 CI(.github/workflows/build-windows.yml)에서 확인 필요"라고 명시한다.
- 실패를 숨기지 않는다. 실패한 명령의 핵심 오류 출력을 그대로 인용한다.
- 모두 통과해도 "Windows 실기 검증은 별도"임을 함께 알린다.
