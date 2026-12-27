#!/usr/bin/env node
// 약관 가드 훅 회귀 테스트. 사용: node .claude/hooks/tos-guard.test.mjs
// tos-patterns.mjs를 고친 뒤에는 반드시 실행한다.

import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const guard = join(dirname(fileURLToPath(import.meta.url)), 'tos-guard.mjs');

const W = (file_path, content) => ({ tool_name: 'Write', tool_input: { file_path, content } });
const E = (file_path, new_string) => ({ tool_name: 'Edit', tool_input: { file_path, new_string } });
const B = (command) => ({ tool_name: 'Bash', tool_input: { command } });

// [설명, 입력, 기대 exit 코드]
const cases = [
  // 차단돼야 하는 것
  ['ReadProcessMemory', W('src-tauri/src/x.rs', 'unsafe { ReadProcessMemory(h, a, b, c, d) }'), 2],
  ['OpenProcess', E('src-tauri/src/game.rs', 'let h = OpenProcess(PROCESS_VM_READ, 0, pid);'), 2],
  ['SetWindowsHookEx', W('src-tauri/src/x.rs', 'SetWindowsHookExW(WH_KEYBOARD_LL, ...)'), 2],
  ['SendInput', W('src-tauri/src/x.rs', 'SendInput(&inputs, size);'), 2],
  ['minhook 의존성', E('src-tauri/Cargo.toml', 'minhook = "0.1"'), 2],
  ['windows 메모리 feature', E('src-tauri/Cargo.toml', 'windows = { version = "0.58", features = ["Win32_System_Memory"] }'), 2],
  ['nut-js package.json', E('package.json', '"@nut-tree/nut-js": "^4"'), 2],
  ['MultiEdit 위반', { tool_name: 'MultiEdit', tool_input: { file_path: 'src/a.rs', edits: [{ new_string: 'ok' }, { new_string: 'VirtualQueryEx()' }] } }, 2],
  ['게임 폴더 Write', W('C:/Program Files (x86)/StarCraft/x.txt', 'hi'), 2],
  ['cargo add frida', B('cargo add frida'), 2],
  ['pnpm add nut-js', B('pnpm add @nut-tree/nut-js'), 2],
  ['게임 폴더 cp', B('cp a.dll "C:/Program Files (x86)/StarCraft/x.dll"'), 2],
  ['pvpgn', W('src/a.ts', 'const server = "pvpgn.example.com"'), 2],

  // 허용돼야 하는 것
  ['sysinfo 이름 조회', W('src-tauri/src/x.rs', 'use sysinfo::System; // StarCraft.exe 이름만 확인'), 0],
  ['문서 파일 예외', E('CLAUDE.md', 'ReadProcessMemory 금지'), 0],
  ['.claude 예외', W('.claude/notes.txt', 'OpenProcess'), 0],
  ['위반 코드 삭제 Edit', { tool_name: 'Edit', tool_input: { file_path: 'src/a.rs', old_string: 'OpenProcess()', new_string: '' } }, 0],
  ['일반 의존성', B('pnpm add react-router'), 0],
  ['postMessage(JS)', W('src/a.ts', 'window.postMessage(x); const detourRoute = 1;'), 0],
  ['일반 코드에 detour 단어', W('src/a.ts', '// detour 없이 직접 이동'), 0],
  ['게임 폴더 읽기', B('ls "C:/Program Files (x86)/StarCraft"'), 0],
  ['Battle.net 실행 인자', W('src-tauri/src/game.rs', 'Command::new(bnet).arg("--exec=launch S1")'), 0],
];

let fail = 0;
for (const [name, input, want] of cases) {
  const r = spawnSync('node', [guard], { input: JSON.stringify(input), encoding: 'utf8' });
  const ok = r.status === want;
  if (!ok) fail++;
  console.log(`${ok ? '✅' : '❌'} ${name} (기대 ${want}, 실제 ${r.status})${ok ? '' : `\n   ${r.stderr.trim()}`}`);
}
console.log(`\n${cases.length - fail}/${cases.length} 통과`);
process.exit(fail ? 1 : 0);
