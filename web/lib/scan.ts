// Copyright (C) 2026 Rohan Borade
// SPDX-License-Identifier: Apache-2.0
//
// Server-side scanning for the website: a pasted contract, or a public GitHub
// repository fetched as a tarball. The same engine as the CLI, and the same tell.json: a
// repository's policy applies to its contracts, and its `exclude` list leaves out the ones it
// names (deliberately leaky examples, test fixtures), so the badge grades the real contracts.

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { x as untar } from 'tar';
import { findCompilers, listContracts, scanFile, POLICY_FILES, type Compiler, type ContractResult } from '@tell/engine';
import { attachFixes } from './fixes';

const MAX_SOURCE = 200_000;
const MAX_TARBALL = 25 * 1024 * 1024;
const MAX_CONTRACTS = 30;

let compilers: Promise<Compiler[]> | null = null;

// Vercel does not keep the executable bit on bundled files: copy each compiler to /tmp once.
function prepareCompilers(): Promise<Compiler[]> {
  if (compilers) return compilers;
  compilers = (async () => {
    const bundled = path.join(process.cwd(), 'bin');
    if (fs.existsSync(bundled)) {
      const dirs: string[] = [];
      for (const v of fs.readdirSync(bundled)) {
        const src = path.join(bundled, v, 'compactc.bin');
        if (!fs.existsSync(src)) continue;
        const dir = path.join(os.tmpdir(), 'tell-compilers', v);
        const dest = path.join(dir, 'compactc.bin');
        if (!fs.existsSync(dest)) {
          fs.mkdirSync(dir, { recursive: true });
          fs.copyFileSync(src, dest);
          fs.chmodSync(dest, 0o755);
        }
        dirs.push(dir);
      }
      process.env.TELL_COMPILERS = dirs.join(',');
    }
    return findCompilers();
  })();
  return compilers;
}

// `include "…"` and `import "…"` make the compiler read another file. A pasted contract may not
// read any file; a repository's contracts may only read files inside the repository.
const FILE_REFS = /^\s*(?:include|import)\s+"([^"]*)"/gm;
function unsafeRefs(src: string, file: string, root: string | null): string[] {
  return [...src.matchAll(FILE_REFS)]
    .map((m) => m[1])
    .filter((ref) => {
      if (root === null || path.isAbsolute(ref) || ref.includes(String.fromCharCode(0))) return true;
      const target = path.resolve(path.dirname(file), ref);
      return target !== root && !target.startsWith(root + path.sep);
    });
}

export type ScanResponse = {
  kind: 'source' | 'repo';
  repo?: string;
  commit?: string | null;
  contracts: ContractResult[];
  skipped?: number;
  compilers: string[];
  ms: number;
  // a sample's result, made ahead of time by the same engine and compiler
  precomputed?: boolean;
  // contracts the repository's tell.json excludes
  excluded?: number;
  // the scan stopped at the first grade F (the badge needs only the worst grade)
  stoppedAtF?: boolean;
};

// The cheap checks on a pasted contract, before any compiler runs. Throws a UserError.
export function checkSource(source: string) {
  if (source.length > MAX_SOURCE) throw new UserError(`That contract is ${Math.round(source.length / 1000)} kB; the limit is 200 kB.`, 413);
  if (!/pragma\s+language_version/.test(source)) throw new UserError('Paste a whole Compact contract, starting with `pragma language_version …;`.');
  if (unsafeRefs(source, '', null).length)
    throw new UserError('A pasted contract cannot include or import other files. Scan its GitHub repository instead, or paste it with the included code inlined.');
}

// The file name a pasted contract is scanned under.
export function sourceFileName(name = 'contract.compact') {
  const safe = name.replace(/[^\w.-]/g, '_').replace(/^\.+/, '') || 'contract.compact';
  return safe.endsWith('.compact') ? safe : safe + '.compact';
}

export async function scanSource(source: string, name = 'contract.compact'): Promise<ScanResponse> {
  const t = Date.now();
  checkSource(source);
  const list = await prepareCompilers();
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tell-src-'));
  try {
    const file = path.join(dir, sourceFileName(name));
    fs.writeFileSync(file, source);
    const r = await scanFile(file, list);
    // verified patches are made against the file on disk, before it is renamed and removed
    await attachFixes(r, list, path.basename(file), t + 40_000);
    r.file = path.basename(file);
    return { kind: 'source', contracts: [r], compilers: list.map((c) => c.version), ms: Date.now() - t };
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

export function parseRepo(input: string): { owner: string; name: string; ref: string | null } | null {
  const s = input.trim().replace(/\.git$/, '');
  const m = s.match(/^(?:https?:\/\/)?(?:www\.)?github\.com\/([\w.-]+)\/([\w.-]+)(?:\/(?:tree|blob)\/([\w./-]+))?/) ?? s.match(/^([\w.-]+)\/([\w.-]+)$/);
  if (!m) return null;
  return { owner: m[1], name: m[2], ref: m[3]?.split('/')[0] ?? null };
}

// Run fn over items, at most `limit` at a time, keeping the results in order; stop() ends early.
async function pool<T, R>(items: T[], limit: number, fn: (x: T) => Promise<R>, stop: (r: R) => boolean): Promise<R[]> {
  const out: R[] = new Array(items.length);
  let next = 0;
  let done = false;
  const worker = async () => {
    while (!done && next < items.length) {
      const i = next++;
      out[i] = await fn(items[i]);
      if (stop(out[i])) done = true;
    }
  };
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
  return out.filter((r) => r !== undefined);
}

// fixes: attach verified patches (the scanner); worstOnly: only the worst grade matters (the
// badge), so stop at the first F. Contracts compile a few at a time: each is its own process.
export async function scanRepo(input: string, opts: { fixes?: boolean; worstOnly?: boolean } = {}): Promise<ScanResponse> {
  const t = Date.now();
  const r = parseRepo(input);
  if (!r) throw new UserError('Give a public GitHub repository, like `github.com/owner/repo`.');
  const list = await prepareCompilers();
  // Pin the scan to a commit so every finding links to the exact line on GitHub.
  let sha: string | null = null;
  try {
    const c = await fetch(`https://api.github.com/repos/${r.owner}/${r.name}/commits/${encodeURIComponent(r.ref ?? 'HEAD')}`, {
      headers: { accept: 'application/vnd.github.sha', 'user-agent': 'tell-scanner', ...(process.env.GITHUB_TOKEN ? { authorization: `Bearer ${process.env.GITHUB_TOKEN}` } : {}) },
    });
    if (c.ok) sha = (await c.text()).trim().slice(0, 40) || null;
  } catch {
    /* fall back to the default branch without a pinned commit */
  }
  const url = `https://codeload.github.com/${r.owner}/${r.name}/tar.gz/${sha ?? r.ref ?? 'HEAD'}`;
  const res = await fetch(url, { redirect: 'follow' });
  if (res.status === 404) throw new UserError(`github.com/${r.owner}/${r.name} was not found, or it is private.`, 404);
  if (!res.ok || !res.body) throw new UserError(`GitHub answered ${res.status} for that repository. Try again in a minute.`, 502);
  const len = Number(res.headers.get('content-length') ?? 0);
  if (len > MAX_TARBALL) throw new UserError('That repository is over 25 MB; scan it with the CLI instead.', 413);

  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tell-repo-'));
  try {
    let seen = 0;
    const body = Readable.fromWeb(res.body as never);
    body.on('data', (c: Buffer) => {
      seen += c.length;
      if (seen > MAX_TARBALL) body.destroy(new UserError('That repository is over 25 MB; scan it with the CLI instead.', 413));
    });
    // Only Compact sources matter; skip everything else while extracting.
    // Regular files and folders only: a symlink in the archive could point anywhere on this server.
    await pipeline(
      body,
      untar({
        cwd: dir,
        filter: (p, e) => {
          const type = (e as unknown as { type?: string }).type;
          const file = type === 'File' || type === 'OldFile' || type === 'ContiguousFile';
          return type === 'Directory' || (file && (p.endsWith('.compact') || POLICY_FILES.includes(path.posix.basename(p))));
        },
      }),
    );
    const top = fs.readdirSync(dir)[0];
    const root = top ? path.join(dir, top) : dir;
    const commit = sha ?? top?.match(/-([0-9a-f]{40})$/)?.[1] ?? null;
    // the repository's root: a tell.json is looked up no higher than this
    fs.mkdirSync(path.join(root, '.git'), { recursive: true });
    const listed = listContracts(root);
    const files = listed.files.filter((f) => unsafeRefs(fs.readFileSync(f, 'utf8'), f, root).length === 0);
    const one = async (f: string): Promise<ContractResult | undefined> => {
      if (Date.now() - t > 45_000) return undefined;
      const res = await scanFile(f, list);
      const rel = path.relative(root, f).split(path.sep).join('/');
      // fixes only while there is time left; the findings come first
      if (opts.fixes !== false) await attachFixes(res, list, rel, t + 30_000);
      res.file = rel;
      return res;
    };
    const ran = await pool(files.slice(0, MAX_CONTRACTS), opts.fixes === false ? 3 : 2, one, (res) => !!opts.worstOnly && res?.grade === 'F');
    const contracts = ran.filter((x): x is ContractResult => !!x);
    return {
      kind: 'repo',
      repo: `${r.owner}/${r.name}`,
      commit,
      contracts,
      skipped: files.length - contracts.length,
      ...(listed.excluded.length ? { excluded: listed.excluded.length } : {}),
      ...(opts.worstOnly && contracts.some((c) => c.grade === 'F') && contracts.length < files.length ? { stoppedAtF: true } : {}),
      compilers: list.map((c) => c.version),
      ms: Date.now() - t,
    };
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

// A problem with the request, told to the visitor as is. `status` is the HTTP status the API
// answers with: 400 for input that is not a contract or a repository, 404 for a repository that
// does not exist, 413 for one too large, 502 when GitHub fails.
export class UserError extends Error {
  constructor(
    message: string,
    readonly status = 400,
  ) {
    super(message);
  }
}
