#!/usr/bin/env node
// PreToolUse 훅: Edit / Write / MultiEdit / Bash 호출 전에 블리자드 약관 위반을 차단한다.
// 위반 시 exit 2 + stderr 메시지 → Claude Code가 도구 호출을 막고 메시지를 Claude에게 전달한다.

import { readFileSync } from 'node:fs';
import { DEP_PATTERNS, GAME_INSTALL_PATH, findViolations, isExempt, isManifest } from './tos-patterns.mjs';

let input;
try {
  input = JSON.parse(readFileSync(0, 'utf8'));
} catch {
  process.exit(0); // 입력을 못 읽으면 막지 않는다
}

const { tool_name: tool, tool_input: ti = {} } = input;
const problems = [];

if (tool === 'Edit' || tool === 'Write' || tool === 'MultiEdit') {
  const filePath = ti.file_path ?? '';

  if (GAME_INSTALL_PATH.test(filePath)) {
    problems.push('게임 설치 폴더에 파일 쓰기 (금지 3 / 파일 쓰기 범위 규칙)');
  }

  if (!isExempt(filePath)) {
    // 새로 들어가는 텍스트만 검사한다 (위반 코드를 지우는 편집은 허용)
    const texts =
      tool === 'Write'
        ? [ti.content ?? '']
        : tool === 'Edit'
          ? [ti.new_string ?? '']
          : (ti.edits ?? []).map((e) => e.new_string ?? '');
    const manifest = isManifest(filePath);
    for (const t of texts) {
      for (const h of findViolations(t, { manifest })) {
        problems.push(`${h.why} — \`${h.match}\``);
      }
    }
  }
}

if (tool === 'Bash') {
  const cmd = ti.command ?? '';

  // 의존성 설치 명령
  if (/\b(pnpm|npm|yarn|bun)\s+(add|install|i)\b|\bcargo\s+add\b/.test(cmd)) {
    for (const { re, why } of DEP_PATTERNS) {
      const m = cmd.match(re);
      if (m) problems.push(`${why} — \`${(m[2] ?? m[0]).trim()}\``);
    }
  }

  // 게임 설치 폴더 변경
  if (GAME_INSTALL_PATH.test(cmd) && /(\b(cp|mv|rm|rmdir|del|copy|move|xcopy|robocopy|tee|touch|mkdir|ln)\b|sed\s+-i|>)/i.test(cmd)) {
    problems.push('게임 설치 폴더 변경 명령 (금지 3 / 파일 쓰기 범위 규칙)');
  }
}

if (problems.length) {
  const uniq = [...new Set(problems)];
  process.stderr.write(
    [
      '🚫 블리자드 약관 가드가 이 작업을 차단했습니다.',
      ...uniq.map((p) => `- ${p}`),
      '',
      'CLAUDE.md의 "절대 금지" 규칙에 해당합니다. 구현하지 말고 사용자에게 이유를 설명한 뒤,',
      '"허용" 표의 방식(리플레이 사후 분석, 프로세스 이름 조회, 공식 런처 인자 등)으로 대안을 제시하세요.',
      '오탐이라고 판단되면 사용자에게 확인을 받으세요 (.claude/hooks/tos-patterns.mjs).',
    ].join('\n'),
  );
  process.exit(2);
}

process.exit(0);
