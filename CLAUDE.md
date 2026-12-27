# startcraft-support

StarCraft: Remastered(이하 SC:R)를 **게임 외부에서** 보조하는 Windows용 런처/유틸리티.

- 스택: Tauri 2 (Rust) + React 19 + TypeScript + Vite, 패키지 매니저 pnpm
- 대상 OS: Windows 10/11 x64 (개발은 macOS에서 가능, 실제 동작 검증은 Windows에서)
- 프론트엔드: `src/` / 네이티브(Rust): `src-tauri/src/`

---

## 🚫 최우선 규칙: 블리자드 약관(EULA / ToS) 준수

이 프로젝트의 모든 코드·기능 제안·의존성 추가는 아래 규칙을 따른다.
**규칙과 충돌하는 요청은 구현하지 말고, 이유를 설명한 뒤 약관에 맞는 대안을 제시한다.**
사용자가 "테스트용", "개인용", "오프라인 전용"이라고 해도 예외 없다.

### 절대 금지 (구현·제안·예시 코드 모두 금지)

1. **게임 프로세스 메모리 접근**
   - `ReadProcessMemory`, `WriteProcessMemory`, `VirtualQueryEx`, `OpenProcess`(PROCESS_VM_READ/WRITE 권한) 등으로 `StarCraft.exe` 메모리를 읽거나 쓰는 것
   - 실시간 APM/자원/유닛 정보를 메모리에서 읽어오는 오버레이
2. **코드 주입·후킹**
   - DLL 인젝션, `SetWindowsHookEx`로 게임 프로세스에 훅 걸기, API 후킹(Detours, MinHook 등), DirectX/Vulkan/OpenGL 후킹 오버레이
3. **게임 파일 변조**
   - 게임 설치 폴더의 실행 파일, `.dll`, CASC 데이터 수정·패치·교체
   - 블리자드가 공식 지원하지 않는 방식의 모드 로딩
4. **치트·부정 이득**
   - 맵핵, 안개 제거, 상대 정보 노출, 자동 마이크로/매크로, 입력 자동화(게임 중 키·마우스 자동 입력)
   - 게임 화면을 캡처·분석해 실시간으로 플레이 결정을 돕는 기능
5. **Battle.net 네트워크 개입**
   - Battle.net/게임 트래픽 가로채기, 패킷 분석·변조, 프록시, 비공식 서버 접속(PvPGN 등) 지원
   - 비공식 API 리버스 엔지니어링, 로그인 자동화, 계정 정보(아이디/비밀번호/토큰) 수집·저장
6. **안티치트·보호장치 우회**
   - Warden 등 보호 기능 탐지 회피, 디버거 부착, 디컴파일 결과 활용
7. **지식재산권 침해**
   - 블리자드 로고, 게임 아트, 사운드, 폰트, 아이콘을 앱에 포함·재배포
   - 앱 이름·UI가 블리자드 공식 제품처럼 보이게 하는 것 (항상 "비공식 팬 도구"임을 명시)

### 허용 (게임 외부, 공개된 파일·공식 경로만 사용)

| 영역 | 허용 방식 |
|---|---|
| 게임 실행 | `Battle.net.exe --exec="launch S1"` 같은 공식 런처 실행 인자 사용 |
| 설치 경로 탐지 | 레지스트리 **읽기 전용** 조회, 기본 설치 경로 확인 |
| 리플레이 | `Documents\StarCraft\Maps\Replays` 의 `.rep` 파일 **게임 종료 후** 파싱·분석·정리·백업 |
| 맵 | `.scm` / `.scx` 파일 다운로드·복사·정리 (사용자 맵 폴더에만) |
| 설정/단축키 | 사용자 문서 폴더의 설정·단축키 파일 백업/복원 (게임이 실행 중이 아닐 때만) |
| 오버레이 | 게임과 무관한 **별도 always-on-top 창** (빌드오더 메모, 타이머 등 사용자가 직접 입력한 정보만) |
| 외부 연동 | 공개 웹 API(공식 공지, 커뮤니티 맵 사이트 등), Discord Rich Presence(게임 실행 여부만 프로세스 목록으로 확인) |

- 프로세스 확인은 **프로세스 이름 조회까지만** 허용 (예: `sysinfo` 크레이트로 `StarCraft.exe` 실행 여부 확인). 핸들을 열어 메모리·스레드에 접근하지 않는다.
- 파일 쓰기는 사용자 문서 폴더(`Documents\StarCraft\...`)와 앱 자체 데이터 폴더(`%APPDATA%`)로 한정한다. **게임 설치 폴더에는 쓰지 않는다.**

### 판단이 애매할 때

다음 질문 중 하나라도 "예"면 구현하지 않고 사용자에게 먼저 확인한다.
- 게임 프로세스 내부 상태(메모리, 스레드, 렌더링)에 접근하는가?
- 게임 진행 중 플레이어에게 공정하지 않은 정보·이득을 주는가?
- 블리자드가 제공하지 않은 방식으로 게임 파일이나 네트워크를 건드리는가?
- 블리자드 자산을 포함하거나 공식 제품처럼 보이는가?

### 의존성 추가 시

- 새 crate / npm 패키지를 추가하기 전에 메모리 해킹, 인젝션, 후킹 용도(예: `winapi`의 `memoryapi`/`processthreadsapi` 사용 목적, `detour`, `minhook`, `frida`, `memory-rs` 등)가 아닌지 확인한다.
- `windows` / `windows-sys` 크레이트를 쓸 때는 필요한 feature만 켜고, `Win32_System_Diagnostics_Debug`(ReadProcessMemory 계열), `Win32_System_Memory` 등 메모리 조작 feature는 사용하지 않는다.

---

## 기능 관리

- 개발할 기능은 `FEATURES.md`에서 관리한다.
- 새 기능은 **구현 전에** `FEATURES.md`에 정의(설명 / 동작 / 완료 기준 / 약관 검토)부터 추가한다.
- 작업을 시작하거나 끝내면 해당 기능의 상태(📋 → 🚧 → ✅)를 갱신한다.
- `FEATURES.md`에 없는 기능을 요청받으면 먼저 정의서에 추가할지 사용자에게 확인한다.

## 개발 규칙

- 명령어
  - 개발 실행: `pnpm tauri dev`
  - 프론트 빌드: `pnpm build`
  - Windows 번들: `pnpm tauri build` (Windows 환경 또는 CI에서)
- 프론트엔드 ↔ Rust 통신은 `#[tauri::command]` + `invoke()`로만 한다.
- 파일 시스템·레지스트리 접근은 Rust 쪽에서 처리하고, 프론트엔드에는 결과만 넘긴다.
- Windows 전용 코드는 `#[cfg(target_os = "windows")]`로 감싸서 macOS에서도 빌드가 깨지지 않게 한다.
- UI 문구와 주석은 한국어로 작성한다.
- 앱 내 "정보" 화면과 README에 다음 문구를 유지한다:
  > 이 프로그램은 Blizzard Entertainment와 무관한 비공식 팬 도구입니다. StarCraft는 Blizzard Entertainment, Inc.의 상표입니다.

## Claude Code 하네스 (`.claude/`)

- **약관 가드 훅** (`hooks/tos-guard.mjs`, PreToolUse): 금지 API·의존성·게임 설치 폴더 쓰기가 포함된 Edit/Write/Bash를 자동 차단한다. 패턴은 `hooks/tos-patterns.mjs`, 수정 후 `node .claude/hooks/tos-guard.test.mjs`로 회귀 테스트한다. 차단되면 우회하지 말고 사용자에게 설명한다.
- **세션 시작 훅** (`hooks/session-context.mjs`): `FEATURES.md` 요약 표를 컨텍스트에 넣는다.
- **스킬**: `/feature` (기능 정의·상태 관리), `/verify` (약관 스캔 + 빌드 + cargo check/clippy/fmt), `/tos-check` (약관 검토)
- **서브에이전트**: `tos-reviewer` — 변경분의 약관 준수 여부를 PASS/FAIL로 판정 (코드 수정 안 함)
- 개인 설정은 `.claude/settings.local.json`에 둔다 (git 제외).
