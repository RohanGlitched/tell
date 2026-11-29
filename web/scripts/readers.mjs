// Copyright (C) 2026 Rohan Borade
// SPDX-License-Identifier: Apache-2.0
//
// Compiles the generated code the site reads chain state with (lib/contracts/<name>/contract):
// the two demo ballots and Tell Desk, from the same Compact sources that were deployed, with
// Compact 0.36.1. Preprod runs Ledger 9 and serves contract state as
// `midnight:contract-state[v8]`, which only compact-runtime 0.21 (onchain-runtime-v4) decodes;
// 0.36.x is the compiler that generates code for that runtime. The deployed contracts are
// unchanged: a contract's ledger layout comes from its source, so the new code reads the old
// contracts' state. Needs `compact` (WSL or Linux); not part of the build, run it when a source
// changes:  node scripts/readers.mjs
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const COMPILER = '+0.36.1';
const here = path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'));
const root = path.resolve(here, '../..');
const sources = {
  'ballot-leaky': path.join(root, 'zoo/contracts/ballot-leaky.compact'),
  'ballot-fixed': path.join(root, 'zoo/contracts/ballot-fixed.compact'),
  desk: path.join(root, 'desk/contracts/desk.compact'),
};
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'tell-readers-'));
for (const [name, file] of Object.entries(sources)) {
  // The ballots pin language 0.23 exactly; 0.36 speaks a newer language that accepts the same source.
  const src = path.join(tmp, `${name}.compact`);
  fs.writeFileSync(src, fs.readFileSync(file, 'utf8').replace(/pragma language_version [^;]+;/, 'pragma language_version >= 0.23;'));
  const out = path.join(tmp, name);
  process.stdout.write(`compact ${COMPILER} ${name}… `);
  execFileSync('compact', ['compile', COMPILER, '--skip-zk', src, out], { stdio: ['ignore', 'ignore', 'inherit'] });
  const dst = path.resolve(here, '../lib/contracts', name, 'contract');
  fs.mkdirSync(dst, { recursive: true });
  for (const f of ['index.js', 'index.d.ts']) fs.copyFileSync(path.join(out, 'contract', f), path.join(dst, f));
  console.log('ok');
}
fs.rmSync(tmp, { recursive: true, force: true });
