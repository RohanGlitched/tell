// Copyright (C) 2026 Rohan Borade
// SPDX-License-Identifier: Apache-2.0
//
// Two leaks from industries the Wave 3 plan named. Manufacturing: an inspection that adds a lot
// to a public quarantine list only when its private measurement is out of tolerance. Gaming: a
// card room that seats every hand under the same player tag. Each attack reads only public
// ledger state; the fixed contract stops it, and so do the patches `tell --fix` writes.

import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { describe, it, expect, beforeAll } from 'vitest';
import { setNetworkId } from '@midnight-ntwrk/midnight-js-network-id';
import { Sim, rand32, hex } from './sim.js';
import { findCompilers, scanFile } from '../../engine/src/index.js';
import { planFixes, type FilePlan } from '../../engine/src/fix.js';

import * as InspectLeaky from '../managed/inspect-leaky/contract/index.js';
import * as InspectFixed from '../managed/inspect-fixed/contract/index.js';
import * as CardroomLeaky from '../managed/cardroom-leaky/contract/index.js';
import * as CardroomFixed from '../managed/cardroom-fixed/contract/index.js';

setNetworkId('undeployed');

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Mod = any;
const pick = <T,>(xs: readonly T[]) => xs[Math.floor(Math.random() * xs.length)];

// ---------------------------------------------------------------------------------------------
// Manufacturing: the quarantine list is written only for lots out of tolerance.

type LotPS = { measurement: bigint; salt: Uint8Array };
const inspectWitnesses = {
  measurement: ({ privateState }: { privateState: LotPS }) => [privateState, privateState.measurement],
  measureSalt: ({ privateState }: { privateState: LotPS }) => [privateState, privateState.salt],
};
const TOLERANCE = 500n;

function inspectLots(m: Mod) {
  const lots = Array.from({ length: 12 }, (_, i) => ({ id: rand32(), measurement: i % 3 === 0 ? 520n + BigInt(i) : 400n + BigInt(i) }));
  const sim = new Sim<LotPS>(m, inspectWitnesses as never, { measurement: 0n, salt: rand32() }, TOLERANCE);
  const accepted: typeof lots = [];
  for (const l of lots)
    try {
      sim.call({ measurement: l.measurement, salt: rand32() }, 'inspect', l.id);
      accepted.push(l);
    } catch {
      /* the patched contract rejects one outcome */
    }
  return { sim, lots, accepted };
}

describe('inspect (manufacturing): a branch on a private measurement', () => {
  it('leaky: every failed lot is read off the public quarantine list, without opening a commitment', () => {
    const { sim, lots } = inspectLots(InspectLeaky);
    const failed = new Set(lots.filter((l) => l.measurement > TOLERANCE).map((l) => hex(l.id)));
    const listed = new Set([...(sim.ledger.quarantine as Iterable<Uint8Array>)].map(hex));
    expect(failed.size).toBe(4);
    expect(listed).toEqual(failed);
    expect(sim.ledger.inspections.size()).toBe(BigInt(lots.length));
  });

  it('fixed: a failed lot and a passed lot leave the same trace; nothing tells them apart', () => {
    const { sim, lots } = inspectLots(InspectFixed);
    expect(sim.ledger.inspections.size()).toBe(BigInt(lots.length));
    // every call wrote one 32-byte commitment and nothing else, whatever the measurement
    const shapes = new Set(sim.transcripts.map((t) => JSON.stringify(t, (_k, v) => (v instanceof Uint8Array ? `bytes${v.length}` : typeof v === 'bigint' ? 'n' : v)).length));
    expect(shapes.size).toBe(1);
  });
});

// ---------------------------------------------------------------------------------------------
// Gaming: the same seat tag on every hand.

type PlayerPS = { key: Uint8Array; hand: Uint8Array; salt: Uint8Array };
const cardWitnesses = (extra: Record<string, unknown> = {}) => ({
  playerKey: ({ privateState }: { privateState: PlayerPS }) => [privateState, privateState.key],
  hand: ({ privateState }: { privateState: PlayerPS }) => [privateState, privateState.hand],
  handSalt: ({ privateState }: { privateState: PlayerPS }) => [privateState, privateState.salt],
  ...extra,
});

function playHands(m: Mod, witnesses = cardWitnesses()) {
  const players = Array.from({ length: 4 }, () => rand32());
  const order = Array.from({ length: 24 }, () => pick(players));
  const sim = new Sim<PlayerPS>(m, witnesses as never, { key: players[0], hand: rand32(), salt: rand32() });
  for (const key of order) sim.call({ key, hand: rand32(), salt: rand32() }, 'play');
  // the attacker: group the hands by seat tag
  const seats = [...(sim.ledger.seats as Iterable<[bigint, Uint8Array]>)];
  const byTag = new Map<string, bigint[]>();
  for (const [n, tag] of seats) byTag.set(hex(tag), [...(byTag.get(hex(tag)) ?? []), n].sort((a, b) => (a < b ? -1 : 1)));
  return { players, order, seats, byTag };
}

describe('cardroom (gaming): the same player tag on every hand', () => {
  it("leaky: every hand is grouped by player; one player's whole history lines up", () => {
    const { order, byTag, players } = playHands(CardroomLeaky);
    expect(byTag.size).toBe(new Set(order.map(hex)).size);
    // learn one player's tag once (say, from a hand they showed) and every other hand of theirs follows
    const me = players.find((p) => order.includes(p))!;
    const mine = order.map((p, i) => (p === me ? BigInt(i) : -1n)).filter((i) => i >= 0n);
    expect(byTag.get(hex(CardroomLeaky.pureCircuits.playerTag(me)))).toEqual(mine);
  });

  it('fixed: every seat tag is different, and a player can still prove a seat was theirs', () => {
    const { order, byTag, seats } = playHands(CardroomFixed);
    expect(byTag.size).toBe(order.length);
    const [n, tag] = seats[5];
    expect(hex(CardroomFixed.pureCircuits.seatTag(order[Number(n)], n))).toBe(hex(tag));
  });
});

// ---------------------------------------------------------------------------------------------
// The patches `tell --fix` writes for both, attacked the same way.

const ZOO = path.resolve(__dirname, '..');
const OUT = path.join(ZOO, 'managed', 'autofix');
const patched: Record<string, { mod: Mod; plan: FilePlan }> = {};

beforeAll(async () => {
  const compilers = await findCompilers();
  const c = compilers.find((x) => x.version === '0.31.1') ?? compilers[0];
  if (!c) throw new Error('no Compact compiler installed');
  fs.mkdirSync(OUT, { recursive: true });
  for (const name of ['inspect', 'cardroom']) {
    const file = path.join(ZOO, 'contracts', `${name}-leaky.compact`);
    const plan = await planFixes(await scanFile(file, compilers), { compilers, root: ZOO });
    if (!plan.combined) throw new Error(`no verified fix for ${name}-leaky`);
    const src = path.join(OUT, `${name}-autofixed.compact`);
    fs.writeFileSync(src, plan.combined.source);
    execFileSync(c.bin, ['--skip-zk', src, path.join(OUT, name)], { stdio: ['ignore', 'ignore', 'inherit'] });
    patched[name] = { plan, mod: await import(pathToFileURL(path.join(OUT, name, 'contract', 'index.js')).href) };
  }
}, 600_000);

describe('tell --fix stops both attacks', () => {
  it('each leaky contract gets one verified patch that removes its finding', () => {
    for (const name of ['inspect', 'cardroom']) {
      const { plan } = patched[name];
      expect(plan.combined!.verification).toMatchObject({ ok: true, compiles: true, gone: true, newFindings: [] });
      expect(['A', 'B']).toContain(plan.combined!.verification.gradeAfter);
    }
    expect(patched.inspect.plan.suggestions[0].rule).toBe('assert-branch');
    expect(patched.cardroom.plan.suggestions[0].rule).toBe('one-time-tag');
  });

  it('inspect, patched: one outcome is accepted, so every accepted call touches the same fields (a behaviour change the patch says it makes)', () => {
    const { sim, lots, accepted } = inspectLots(patched.inspect.mod);
    expect(accepted.length).toBeGreaterThan(0);
    expect(accepted.length).toBeLessThan(lots.length);
    expect(sim.ledger.quarantine.size()).toBe(BigInt(accepted.length));
    expect(patched.inspect.plan.suggestions[0].notes.join(' ')).toContain('changes behaviour');
  });

  it('cardroom, patched: no two hands share a seat tag', () => {
    const { order, byTag } = playHands(patched.cardroom.mod);
    expect(byTag.size).toBe(order.length);
  });
});
