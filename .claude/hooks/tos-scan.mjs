#!/usr/bin/env node
// 저장소 전체 약관 위반 스캔. /verify, /tos-check 스킬과 CI에서 사용한다.
// 사용: node .claude/hooks/tos-scan.mjs   (위반이 있으면 exit 1)

import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join, relative, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { findViolations, isExempt, isManifest } from './tos-patterns.mjs';

const root = process.env.CLAUDE_PROJECT_DIR ?? join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const TARGETS = ['src', 'src-tauri/src', 'src-tauri/Cargo.toml', 'src-tauri/tauri.conf.json', 'src-tauri/capabilities', 'package.json', 'index.html'];
const EXT = /\.(rs|ts|tsx|js|jsx|mjs|cjs|json|toml|html|css)$/;

function walk(p, out) {
  if (!existsSync(p)) return;
  const st = statSync(p);
  if (st.isDirectory()) {
    for (const name of readdirSync(p)) {
      if (name === 'node_modules' || name === 'target' || name === 'gen') continue;
      walk(join(p, name), out);
    }
  } else if (EXT.test(p)) {
    out.push(p);
  }
}

const files = [];
for (const t of TARGETS) walk(join(root, t), files);

let count = 0;
for (const f of files) {
  const rel = relative(root, f);
  if (isExempt(rel)) continue;
  const hits = findViolations(readFileSync(f, 'utf8'), { manifest: isManifest(rel) });
  for (const h of hits) {
    count++;
    console.log(`${rel}:${h.line}  ${h.why}  \`${h.match}\``);
  }
}

if (count) {
  console.log(`\n🚫 약관 위반 의심 ${count}건 (파일 ${files.length}개 검사)`);
  process.exit(1);
}
console.log(`✅ 약관 위반 패턴 없음 (파일 ${files.length}개 검사)`);
