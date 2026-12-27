#!/usr/bin/env node
// SessionStart 훅: FEATURES.md의 요약 표를 세션 컨텍스트에 넣어, 현재 기능 진행 상황을 바로 알 수 있게 한다.

import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const root = process.env.CLAUDE_PROJECT_DIR ?? process.cwd();
const path = join(root, 'FEATURES.md');
if (!existsSync(path)) process.exit(0);

const text = readFileSync(path, 'utf8');
const m = text.match(/## 요약\s*\n([\s\S]*?)\n---/);
if (!m) process.exit(0);

console.log(
  [
    '## 현재 기능 현황 (FEATURES.md 요약)',
    m[1].trim(),
    '',
    '- 기능 작업 전후로 FEATURES.md 상태를 갱신한다 (/feature 스킬).',
    '- 모든 변경은 CLAUDE.md의 블리자드 약관 규칙을 따른다. 편집 시 약관 가드 훅이 금지 API를 차단한다.',
  ].join('\n'),
);
