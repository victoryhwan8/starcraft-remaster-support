// 블리자드 약관(CLAUDE.md "절대 금지") 위반 패턴 정의.
// tos-guard.mjs(편집 차단 훅)와 tos-scan.mjs(전체 스캔)가 함께 사용한다.

/** 소스 코드에 등장하면 안 되는 API·feature */
export const CODE_PATTERNS = [
  {
    re: /\b(ReadProcessMemory|WriteProcessMemory|NtReadVirtualMemory|NtWriteVirtualMemory|VirtualQueryEx|VirtualAllocEx|VirtualProtectEx)\b/,
    why: '게임 프로세스 메모리 접근 (금지 1)',
  },
  {
    re: /\bOpenProcess\b/,
    why: '프로세스 핸들 열기 — 프로세스는 이름 조회(sysinfo)까지만 허용 (금지 1)',
  },
  {
    re: /\b(CreateRemoteThread|NtCreateThreadEx|SetWindowsHookEx[AW]?|DetourAttach|DetourTransactionBegin|MH_CreateHook|MH_Initialize)\b/,
    why: '코드 주입·후킹 (금지 2)',
  },
  {
    re: /\b(SendInput|keybd_event|mouse_event|PostMessage[AW]|SendMessage[AW])\b/,
    why: '입력 자동화 / 게임 창에 메시지 전송 (금지 4)',
  },
  {
    re: /\b(PrintWindow|DuplicateOutput)\b/,
    why: '게임 화면 캡처 (금지 4)',
  },
  {
    re: /\b(DebugActiveProcess|CheckRemoteDebuggerPresent)\b/,
    why: '디버거 부착 / 보호장치 우회 (금지 6)',
  },
  {
    re: /Win32_System_Diagnostics_Debug|Win32_System_Memory|Win32_UI_Input_KeyboardAndMouse/,
    why: 'windows 크레이트의 메모리 조작·입력 주입 feature (의존성 규칙)',
  },
  {
    re: /\bpvpgn\b/i,
    why: '비공식 서버 접속 (금지 5)',
  },
];

/** 의존성 이름으로 등장하면 안 되는 crate / npm 패키지 */
export const DEP_NAMES = [
  'detour',
  'detour2',
  'retour',
  'minhook',
  'minhook-sys',
  'frida',
  'frida-gum',
  'memory-rs',
  'process-memory',
  'read-process-memory',
  'dll-syringe',
  'injrs',
  'enigo',
  'robotjs',
  '@nut-tree/nut-js',
  '@nut-tree-fork/nut-js',
  'iohook',
];

export const DEP_PATTERNS = [
  {
    re: new RegExp(
      `(^|[\\s"'\`=,\\[])(${DEP_NAMES.map((n) => n.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&')).join('|')})(?=$|[\\s"'\`=@:,\\]])`,
      'm',
    ),
    why: '메모리 해킹·인젝션·후킹·입력 자동화용 의존성 (의존성 규칙)',
  },
  {
    re: /"memoryapi"|"processthreadsapi"/,
    why: 'winapi 메모리/프로세스 조작 feature (의존성 규칙)',
  },
];

/** 게임 설치 폴더 경로 (쓰기 금지 대상) */
export const GAME_INSTALL_PATH = /Program Files( \(x86\))?[\\/]+StarCraft/i;

/** 검사에서 제외할 경로 (규칙 문서·하네스 자체는 금지 단어를 설명하기 위해 포함한다) */
export function isExempt(filePath = '') {
  const p = filePath.replace(/\\/g, '/');
  return /\.md$/i.test(p) || /(^|\/)\.claude\//.test(p);
}

/** 의존성 매니페스트 파일인지 */
export function isManifest(filePath = '') {
  return /(^|[\\/])(Cargo\.toml|package\.json)$/.test(filePath);
}

/**
 * 텍스트에서 위반을 찾는다.
 * @returns {{why: string, match: string, line: number}[]}
 */
export function findViolations(text, { manifest = false } = {}) {
  const patterns = manifest ? [...CODE_PATTERNS, ...DEP_PATTERNS] : CODE_PATTERNS;
  const hits = [];
  const lines = text.split(/\r?\n/);
  lines.forEach((line, i) => {
    for (const { re, why } of patterns) {
      const m = line.match(re);
      if (m) hits.push({ why, match: (m[2] ?? m[0]).trim(), line: i + 1 });
    }
  });
  return hits;
}
