// Copyright (C) 2026 Rohan Borade
// SPDX-License-Identifier: Apache-2.0
//
// README badge: GET /api/badge/<owner>/<repo> answers an SVG "Tell | grade B" for a public
// GitHub repository, graded by its worst contract on the default branch. The scan is the same
// as the scanner's repository scan, so a repository's tell.json applies and its `exclude` list
// keeps deliberately leaky examples out of the grade. Results are cached for a day (data cache
// and CDN), keyed by the default branch's commit and the engine version, so a push or a new
// release grades afresh while a README view almost never runs the compiler. A first scan
// compiles three contracts at a time and stops at the first F, since only the worst grade shows.

import { unstable_cache } from 'next/cache';
import { scanRepo, UserError } from '@/lib/scan';
import { badgeSvg, validRepo, type BadgeState } from '@/lib/badge';
import type { Grade } from '@/lib/types';

export const runtime = 'nodejs';
export const maxDuration = 60;

const DAY = 86_400;
const TIMEOUT = 50_000;

type Verdict = { state: BadgeState; commit: string | null; at: string };

// Bump when a change to the engine or to what the badge scans should regrade every repository.
const ENGINE = '1.2.0';

async function grade(owner: string, name: string, commit: string | null): Promise<Verdict> {
  const r = await scanRepo(commit ? `github.com/${owner}/${name}/tree/${commit}` : `${owner}/${name}`, { fixes: false, worstOnly: true });
  const ok = r.contracts.filter((c) => c.ok && c.grade);
  let state: BadgeState;
  if (r.contracts.length === 0) state = 'no contracts';
  else if (ok.length === 0) state = 'not compiled';
  else state = ok.map((c) => c.grade as Grade).reduce((w, g) => ('ABCDF'.indexOf(g) > 'ABCDF'.indexOf(w) ? g : w));
  return { state, commit: r.commit ?? null, at: new Date().toISOString() };
}

// The default branch's commit, or null when GitHub does not answer quickly.
async function headCommit(owner: string, name: string): Promise<string | null> {
  try {
    const c = await fetch(`https://api.github.com/repos/${owner}/${name}/commits/HEAD`, {
      headers: { accept: 'application/vnd.github.sha', 'user-agent': 'tell-badge', ...(process.env.GITHUB_TOKEN ? { authorization: `Bearer ${process.env.GITHUB_TOKEN}` } : {}) },
      signal: AbortSignal.timeout(5_000),
      cache: 'no-store',
    });
    const sha = c.ok ? (await c.text()).trim() : '';
    return /^[0-9a-f]{40}$/.test(sha) ? sha : null;
  } catch {
    return null;
  }
}

// Shared across instances by Next's data cache; keyed by the lower-cased repository, its commit
// and the engine version.
const cached = (owner: string, name: string, commit: string | null) =>
  unstable_cache(() => grade(owner, name, commit), ['tell-badge', ENGINE, owner.toLowerCase(), name.toLowerCase(), commit ?? 'HEAD'], { revalidate: DAY, tags: ['tell-badge'] })();

// One scan per repository at a time on this instance; concurrent requests share it.
const inflight = new Map<string, Promise<Verdict>>();

function svg(state: BadgeState, maxAge: number, sMaxAge: number, extra: Record<string, string> = {}) {
  return new Response(badgeSvg(state), {
    headers: {
      'content-type': 'image/svg+xml; charset=utf-8',
      'cache-control': `public, max-age=${maxAge}, s-maxage=${sMaxAge}, stale-while-revalidate=${7 * DAY}`,
      'x-content-type-options': 'nosniff',
      'content-security-policy': "default-src 'none'; style-src 'unsafe-inline'",
      ...extra,
    },
  });
}

export async function GET(_req: Request, ctx: { params: Promise<{ owner: string; repo: string }> }) {
  const { owner, repo } = await ctx.params;
  const name = repo.replace(/\.svg$/i, '');
  if (!validRepo(owner, name)) return svg('not found', 3600, DAY);
  try {
    const commit = await headCommit(owner, name);
    const key = `${owner}/${name}@${commit ?? 'HEAD'}`.toLowerCase();
    let p = inflight.get(key);
    if (!p) {
      p = Promise.race([
        cached(owner, name, commit),
        new Promise<never>((_, reject) => setTimeout(() => reject(new Error('timeout')), TIMEOUT)),
      ]).finally(() => inflight.delete(key));
      inflight.set(key, p);
    }
    const v = await p;
    return svg(v.state, 3600, DAY, { 'x-tell-scanned-at': v.at, ...(v.commit ? { 'x-tell-commit': v.commit } : {}) });
  } catch (e) {
    // a missing repository is stable; a timeout or GitHub hiccup is retried soon
    if (e instanceof UserError && /not found|private/.test(e.message)) return svg('not found', 3600, DAY);
    if ((e as Error).message !== 'timeout') console.error('badge scan failed', (e as Error).message);
    return svg('unknown', 60, 300);
  }
}
