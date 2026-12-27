# starcraft-remaster-support

StarCraft: Remastered를 게임 **외부에서** 보조하는 Windows용 비공식 런처입니다.

> 이 프로그램은 Blizzard Entertainment와 무관한 비공식 팬 도구입니다. StarCraft는 Blizzard Entertainment, Inc.의 상표입니다.

## 기능

기능 목록과 진행 상태는 [FEATURES.md](./FEATURES.md)에서 관리합니다.

- 게임 설치 경로 자동 탐지
- Battle.net을 통한 게임 실행
- 게임 실행 상태 표시
- (예정) 리플레이 목록·분석, 맵 관리

이 프로그램은 게임 메모리 접근, 코드 주입, 게임 파일 수정, 네트워크 개입을 하지 않습니다. 개발 규칙은 [CLAUDE.md](./CLAUDE.md)를 참고하세요.

## 기술 스택

Tauri 2 (Rust) + React 19 + TypeScript + Vite, 패키지 매니저 pnpm

## 개발

### 준비 (Windows)

- [Microsoft C++ Build Tools](https://visualstudio.microsoft.com/visual-cpp-build-tools/) ("C++를 사용한 데스크톱 개발" 선택)
- [Rust](https://rustup.rs)
- Node.js, pnpm (`npm i -g pnpm`)
- WebView2 (Windows 10/11 기본 포함)

### 실행

```bash
pnpm install
pnpm tauri dev
```

### 설치 파일 빌드

```bash
pnpm tauri build
```

결과물: `src-tauri/target/release/bundle/` (`nsis/*.exe`, `msi/*.msi`)

GitHub에 push하면 GitHub Actions가 Windows 설치 파일을 빌드합니다. **Actions → 해당 실행 → Artifacts**에서 내려받을 수 있습니다.
