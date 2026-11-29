// Copyright (C) 2026 Rohan Borade
// SPDX-License-Identifier: Apache-2.0

import fs from 'node:fs';
import path from 'node:path';
import { analyze, type Finding, type Report, type Severity } from './analyze.js';
import { compileForAnalysis, findCompilers, isContractFile, type Compiler } from './compile.js';
import { readProgram } from './ir.js';
import { excludedBy, findPolicyFile, policyFor, readPolicyFile, type Policy, type PolicyBody, type ResolvedPolicy } from './policy.js';

export * from './analyze.js';
export * from './ir.js';
export * from './compile.js';
export * from './policy.js';

export const SEVERITIES: Severity[] = ['critical', 'high', 'medium', 'low', 'info'];
export const severityRank = (s: Severity) => SEVERITIES.indexOf(s);

export type Grade = 'A' | 'B' | 'C' | 'D' | 'F';
export type ContractResult = {
  file: string;
  compiler: string | null;
  language: string | null;
  ok: boolean;
  error?: string;
  grade?: Grade;
  report?: Report;
  counts?: Record<Severity, number>;
};

export function gradeOf(findings: Finding[]): Grade {
  const live = findings.filter((f) => !f.suppressed);
  if (live.some((f) => f.severity === 'critical')) return 'F';
  if (live.some((f) => f.severity === 'high')) return 'D';
  if (live.some((f) => f.severity === 'medium')) return 'C';
  if (live.some((f) => f.severity === 'low')) return 'B';
  return 'A';
}

// `// tell:allow` (optionally `tell:allow branch`) on the line or the line above.
export function applySuppressions(findings: Finding[], src: string) {
  const lines = src.split('\n');
  for (const f of findings) {
    if (!f.line) continue;
    for (const l of [lines[f.line - 1], lines[f.line - 2]]) {
      const m = l?.match(/tell:allow(?:\s+([\w-]+(?:\s*,\s*[\w-]+)*))?/);
      if (m && (!m[1] || m[1].split(/\s*,\s*/).includes(f.kind))) {
        f.suppressed = true;
        f.suppressedBy ??= 'tell:allow';
      }
    }
  }
}

export function analyzeIr(ir: string, src?: string, policy?: ResolvedPolicy | PolicyBody): Report {
  const report = analyze(readProgram(ir), { sourceText: src, policy });
  if (src) applySuppressions(report.findings, src);
  return report;
}

// policyFile: a tell.json to use (null: none, even if one is found); policy: an inline policy.
// Without either, the nearest tell.json or .tellrc.json above the contract applies.
export type ScanOptions = { policyFile?: string | null; policy?: Policy };

export async function scanFile(file: string, compilers?: Compiler[], opts: ScanOptions = {}): Promise<ContractResult> {
  const src = fs.readFileSync(file, 'utf8');
  let pol: ResolvedPolicy | undefined;
  try {
    pol = policyFor(file, opts);
  } catch (e) {
    return { file, compiler: null, language: null, ok: false, error: (e as Error).message };
  }
  const c = await compileForAnalysis(file, compilers);
  if (!c.ok) return { file, compiler: c.compiler?.version ?? null, language: c.compiler?.language ?? null, ok: false, error: c.error };
  let report: Report;
  try {
    report = analyzeIr(c.ir, src, pol);
  } catch (e) {
    return { file, compiler: c.compiler.version, language: c.compiler.language, ok: false, error: `Tell could not analyze this contract: ${(e as Error).message.slice(0, 300)}` };
  }
  const counts = Object.fromEntries(SEVERITIES.map((s) => [s, report.findings.filter((f) => f.severity === s && !f.suppressed).length])) as Record<Severity, number>;
  return { file, compiler: c.compiler.version, language: c.compiler.language, ok: true, report, counts, grade: gradeOf(report.findings) };
}

const SKIP = new Set(['node_modules', '.git', 'managed', 'dist', 'build', '.next', 'out', 'target']);

export type Excluded = { file: string; pattern: string; policy: string };

// The contracts under root, and those a policy's `exclude` list leaves out (see policy.ts). Only
// a directory walk excludes: a contract named directly is always scanned.
export function listContracts(root: string, opts: ScanOptions = {}): { files: string[]; excluded: Excluded[] } {
  if (fs.statSync(root).isFile()) return { files: [root], excluded: [] };
  const found: string[] = [];
  const walk = (d: string) => {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      if (e.isDirectory()) {
        if (!SKIP.has(e.name) && !e.name.startsWith('.')) walk(path.join(d, e.name));
      } else if (e.name.endsWith('.compact')) {
        const f = path.join(d, e.name);
        try {
          if (isContractFile(fs.readFileSync(f, 'utf8'))) found.push(f);
        } catch {
          /* unreadable file */
        }
      }
    }
  };
  walk(root);
  found.sort();
  if (opts.policyFile === null) return { files: found, excluded: [] };
  // each contract's own policy (the nearest tell.json), unless one is given for all
  const given: { policy: Policy; base: string; source: string } | null = opts.policy
    ? { policy: opts.policy, base: path.resolve(root), source: 'inline' }
    : opts.policyFile
      ? (() => {
          const p = readPolicyFile(opts.policyFile);
          return p ? { policy: p, base: path.dirname(path.resolve(opts.policyFile)), source: opts.policyFile } : null;
        })()
      : null;
  const byFile = new Map<string, Policy | null>();
  const files: string[] = [];
  const excluded: Excluded[] = [];
  for (const f of found) {
    let use = given;
    if (!opts.policy && !opts.policyFile) {
      const pf = findPolicyFile(f);
      if (pf && !byFile.has(pf)) byFile.set(pf, readPolicyFile(pf));
      const p = pf ? byFile.get(pf) : null;
      use = pf && p ? { policy: p, base: path.dirname(pf), source: pf } : null;
    }
    const hit = use ? excludedBy(use.policy, use.base, f) : null;
    if (hit && use) excluded.push({ file: f, pattern: hit, policy: use.source });
    else files.push(f);
  }
  return { files, excluded };
}

export function findContracts(root: string, opts: ScanOptions = {}): string[] {
  return listContracts(root, opts).files;
}

export async function scanPath(root: string, opts: ScanOptions = {}): Promise<ContractResult[]> {
  const compilers = await findCompilers();
  const results: ContractResult[] = [];
  for (const f of findContracts(root, opts)) results.push(await scanFile(f, compilers, opts));
  return results;
}
