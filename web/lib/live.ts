// Copyright (C) 2026 Rohan Borade
// SPDX-License-Identifier: Apache-2.0
//
// Reads the two demo ballots' public state from a Midnight indexer and
// runs the attack Tell predicts: hash the four candidates, match the ballots.

import { ContractState } from '@midnight-ntwrk/compact-runtime';
import deployments from '@/data/deployments.json';
import type { NetworkName } from './networks';
import * as Leaky from './contracts/ballot-leaky/contract/index.js';
import * as Fixed from './contracts/ballot-fixed/contract/index.js';

type Deployments = { network?: NetworkName; contracts?: Record<string, { address: string; votes: { voter: number; registerTx: string; voteTx: string }[] }> };
const DEP = deployments as Deployments;
export const NETWORK: NetworkName = DEP.network ?? 'preview';

// Preprod is served by Blockfrost; its project id stays on the server.
export function indexer(): [string, string] {
  if (NETWORK === 'preview') return ['https://indexer.preview.midnight.network/api/v4/graphql', 'wss://indexer.preview.midnight.network/api/v4/graphql/ws'];
  const key = process.env.BLOCKFROST_PROJECT_ID?.trim();
  if (!key) throw new Error('BLOCKFROST_PROJECT_ID is not set');
  const q = `?project_id=${encodeURIComponent(key)}`;
  return [`https://midnight-preprod.blockfrost.io/api/v0${q}`, `wss://midnight-preprod.blockfrost.io/api/v0/ws${q}`];
}
// A contract's current public state, straight from the indexer's GraphQL API. Preprod runs Ledger 9
// and serves state as `midnight:contract-state[v8]`; compact-runtime 0.21 decodes it, and the
// contract code in lib/contracts is compiled for that runtime (scripts/readers.mjs).
export async function contractState(address: string): Promise<ContractState | null> {
  const r = await fetch(indexer()[0], {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ query: 'query ($address: HexEncoded!) { contractAction(address: $address) { state } }', variables: { address } }),
    signal: AbortSignal.timeout(20_000),
    cache: 'no-store',
  });
  // The URL carries the project id: report the status only.
  if (!r.ok) throw new Error(`indexer answered ${r.status}`);
  const body = (await r.json()) as { data?: { contractAction?: { state?: string } | null }; errors?: { message?: string }[] };
  if (body.errors?.length) throw new Error(`indexer error: ${body.errors[0]?.message ?? 'unknown'}`);
  const state = body.data?.contractAction?.state;
  return state ? ContractState.deserialize(Buffer.from(state, 'hex')) : null;
}

const CANDIDATES = ['Asha', 'Bilal', 'Chen', 'Dara'];
const hex = (b: Uint8Array) => Buffer.from(b).toString('hex');

export type LiveBallot = {
  contract: 'ballot-leaky' | 'ballot-fixed';
  address: string;
  voters: number;
  ballots: { tag: string; value: string; recovered: string | null }[];
  tally: Record<string, number> | null;
  txs: { voter: number; registerTx: string; voteTx: string }[];
};
export type LiveResponse = { network: NetworkName; readAt: string; ballots: LiveBallot[]; error?: string };

let cache: { at: number; data: LiveResponse } | null = null;

export async function readLive(): Promise<LiveResponse> {
  if (cache && Date.now() - cache.at < 15_000) return cache.data;
  const table = new Map([0n, 1n, 2n, 3n].map((c) => [hex(Leaky.pureCircuits.choiceHash(c)), CANDIDATES[Number(c)]]));
  const ballots: LiveBallot[] = [];
  for (const [name, mod] of [
    ['ballot-leaky', Leaky],
    ['ballot-fixed', Fixed],
  ] as const) {
    const dep = DEP.contracts?.[name];
    if (!dep) continue;
    const st = await contractState(dep.address);
    if (!st) throw new Error(`no contract state at ${dep.address}`);
    const l = mod.ledger(st.data);
    const rows = [...(l.ballots as Iterable<[Uint8Array, Uint8Array]>)].map(([t, v]) => ({ tag: hex(t), value: hex(v), recovered: table.get(hex(v)) ?? null }));
    const tally = name === 'ballot-leaky' ? rows.reduce<Record<string, number>>((a, r) => (r.recovered ? ((a[r.recovered] = (a[r.recovered] ?? 0) + 1), a) : a), {}) : null;
    ballots.push({ contract: name, address: dep.address, voters: Number(l.voters.size()), ballots: rows, tally, txs: dep.votes.map(({ voter, registerTx, voteTx }) => ({ voter, registerTx, voteTx })) });
  }
  const data: LiveResponse = { network: NETWORK, readAt: new Date().toISOString(), ballots };
  cache = { at: Date.now(), data };
  return data;
}
