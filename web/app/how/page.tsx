// Copyright (C) 2026 Rohan Borade
// SPDX-License-Identifier: Apache-2.0

import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHead } from '@/components/ui';

export const metadata: Metadata = {
  title: 'How it works',
  description: 'Tell traces private inputs through the Compact compiler’s own circuit form to every public ledger operation, then grades what leaks.',
};

const STEPS = [
  {
    t: 'Compile with the real compiler',
    d: 'Tell reads the contract’s pragma and runs the Compact compiler that accepts it, preferring 0.31.1 for Ledger 8 contracts and using 0.36.0 for Ledger 9 (mainnet since November 6, 2026: events and cross-contract calls), and falling back through every other version the pragma allows. No proving keys are built, so this takes about a second.',
    code: 'compactc --trace-passes --skip-zk contract.compact',
  },
  {
    t: 'Take the compiler’s own circuit form',
    d: 'Among the compiler’s passes is reduce-to-circuit: helper circuits inlined, loops unrolled, every step a guarded binding. Tell reads exactly this, so it sees the contract the way the proof does, never a re-implementation of Compact. Constructors are not proved and never reach that pass, so Tell takes them from drop-safe-casts and lowers them to the same form.',
    code: '(= %guard %t.12 (public-ledger %ballots insert %tag %h))',
  },
  {
    t: 'Trace every private input',
    d: 'Witness results and circuit arguments are private by Compact’s rules. Tell follows each one through hashes, commitments, comparisons, struct fields and branches, keeping track of how much of it survives: the value itself, a guessable function of it, a yes/no fact, or nothing.',
    code: 'c = choice(): Uint<8>; assert(c < 4) → persistentHash → 2 unknown bits',
  },
  {
    t: 'Read the public transcript',
    d: 'Every ledger operation is public: its operands, and whether it ran at all. So are the initial state a constructor writes, events (emit) and the arguments of cross-contract calls on Ledger 9. Each operand and each branch guard is checked against the traced inputs.',
    code: 'ballots.insert(tag, hash(choice)) → guessable, 4 guesses',
  },
  {
    t: 'Grade and report',
    d: 'Findings are grouped per idea, pinned to a source line, graded A to F, and exported as text, JSON or SARIF for GitHub code scanning. For guessable hashes, secrets in the clear, the same tag on every action, branches and personal values, Tell also writes a patch, compiles it and scans it again; it offers the patch only if the finding is gone and nothing new appears at medium or worse.',
    code: 'grade F · 1 critical · ballot-leaky.compact:36',
  },
];

const KINDS = [
  ['Guessable hash', 'critical / high', 'A hash or commitment whose only unknown input is small: a vote, an age, a salary, a location. Brute force recovers it. Critical up to 40 bits. assert(x < N) counts: a vote among four candidates is 2 bits, whatever its type.'],
  ['Secret in the clear', 'critical / high', 'A secret key reaches the ledger as a readable value, or is returned from a circuit; or a value the contract hashes as a key somewhere is written raw somewhere else.'],
  ['Private bytes or personal data in the clear', 'medium', 'A seed or private key written as-is (seed, key, secret, sk: not a public key, id or commitment); a salary, an age or a location written as a readable value.'],
  ['Secret-dependent branch', 'medium / low', 'Which ledger operations run depends on a private value. Includes count leaks: a fixed-size loop that only touches the ledger for used slots. Low when nothing in the circuit identifies the caller (an anonymous tally).'],
  ['Same tag on every action', 'medium', 'Each repeated action stores the same hash of a key, so one identified action unmasks the rest.'],
  ['Wallet key published', 'medium / low', 'A user’s ownPublicKey() is stored, tying all their activity to one wallet. Low when it is an officer key set once (owner, authority).'],
  ['Linkable tag', 'low / info', 'The same hash of a key is published by several circuits, tying a user’s transactions together. Fine for registrations and nullifiers.'],
  ['Published value', 'low / info', 'A private input is written as a readable value. Usually on purpose; listed so nothing is hidden.'],
  ['Published yes/no fact', 'info', 'A comparison over a private value is stored: one bit per call.'],
];

const QUIET = [
  'An officer key set once (owner, authority) and access checks against it: the usual admin design.',
  'A branch that runs the same operation, with the same public operands, on both paths: the transcript looks the same either way.',
  'A branch on a value the circuit already publishes in the clear: nothing new is learned.',
  'A commitment whose randomness is a strong private value: hiding and unlinkable.',
  'Shielded-coin plumbing (coin commitments, nullifiers): the protocol’s own privacy. Whether a receive or spend happened at all is still checked, and a mint’s amount is public.',
  'A Merkle root passed to checkRoot: it must equal a public root anyway.',
  'An input the same call already publishes: it adds no secrecy to a hash, and is not reported twice.',
  'Hashes that mix in a per-use nonce, salt or a changing counter: one-time values link nothing.',
  'Branches on tree positions, division hints and the current time: public in practice, reported as low.',
  'Caller-supplied arguments: as private as witnesses in Compact, but usually public inputs, so they rank one step lower. A hash of a small or personal argument is still high; one the source writes as disclose(arg) is public on purpose.',
];

const CHANGELOG = [
  ['2026-11-29', 'Release v1.2.0 (github.com/RohanGlitched/tell/releases/tag/v1.2.0): fixes reuse a salt witness the contract already declares, so a pull-request fix can be one committed line; new nonce witnesses are named after their field; bounds from <=, >= and negations; a branch whose outcome is filed under a public id rates medium; an exclude list in tell.json, honoured by the CLI, the Action, the MCP server and this site’s repository scan and badge; two more zoo pairs (13). uses: RohanGlitched/tell@v1 points at it.'],
  ['2026-11-29', 'Final survey re-run: the same 111 repositories on their latest commits, 96 projects, 281 contracts, grades A 42, B 35, C 18, F 1, 19 projects at medium or worse. None of the 11 notified teams has changed the flagged code.'],
  ['2026-11-29', 'Incident fixed. From about November 9, Preprod (now on Ledger 9) served contract state in a new format, contract-state[v8], that /live and /desk could not decode, and the daily smoke check went red every day. Commit a7aa608 reads the state straight from the indexer and decodes it with compact-runtime 0.21; no contract was redeployed. The check is green again, and a scheduled failure now opens or updates a GitHub issue.'],
  ['2026-11-29', 'Compact 0.36.1 added to CI: the zoo on six compilers (0.30.0, 0.31.1, 0.34.0, 0.35.0, 0.36.0, 0.36.1) and Desk on three, 16 jobs.'],
  ['2026-11', 'Benchmark against Nightshade, compact-guard, compact-lint and OpenZeppelin’s Compact detectors on 79 files, with the bias stated first (bench/): run on the Wave 2 engine, then again on the Wave 3 engine, and on November 29 on the v1.2.0 engine with the same scores. Tell also ran on Nightshade’s published corpus of 465 contracts without a crash.'],
  ['2026-11', 'tell.json: declare which inputs are secret or public, which circuits run once and which disclosures are intended, in one file the CLI, the Action and the MCP server read.'],
  ['2026-11', 'Radar: a privacy scan of Preprod contracts from chain data alone, no source needed (radar/).'],
  ['2026-11', 'MCP server for coding agents (scan, explain a finding, propose a fix) and a VS Code extension that shows findings in the editor.'],
  ['2026-11', 'Tell Desk: a Compact contract on Preprod for sealed, provable disclosure of a leak and an on-chain registry of grades keyed by code hash.'],
  ['2026-11', 'Pull-request review in the GitHub Action: a comment on each changed line with the bits revealed and the verified fix as a suggestion, and the grade before and after in the job summary.'],
  ['2026-11', 'Verified auto-fix: --fix and --fix-dry-run, and Apply fix on this site. A patch is offered only if it compiles with the same compiler, the finding is gone and nothing new appears at medium or worse.'],
  ['2026-11', 'Token rules: shielded coins minted with a public nonce, private values used as public token amounts, wallet keys taken from private state.'],
  ['2026-11', 'Constructors analysed: what a constructor writes is the initial public state, taken from the compiler’s drop-safe-casts pass.'],
  ['2026-11', 'Compact 0.36 and Ledger 9: events and cross-contract call arguments are public sinks; a branch that picks the callee is a secret-dependent branch. The zoo gains a Ledger 9 poll pair, and CI checks the zoo under 0.30, 0.31.1, 0.34, 0.35 and 0.36.'],
  ['2026-10-12', 'Severity follows what is revealed, not names: assert bounds, raw private bytes and personal data, circuit return values, guarded shielded receives, balanced and anonymous branches. Regression tests from three reviews; the zoo is checked under compilers 0.30 to 0.35 in CI; SARIF severity on rules for GitHub.'],
  ['2026-10-12', 'Unshielded transfers, mints and ownPublicKey() analysed; casts are no longer read as hashes; officer keys and access checks reported low.'],
  ['2026-10-12', 'Survey of every public Midnight Buildathon repository; compiler fallback across pragma ranges; count-leak wording; per-use nonce and struct-field rules.'],
  ['2026-10-12', 'Web scanner with leak map; SARIF export; suppression comments.'],
  ['2026-10-11', 'Engine: compiler trace reader, information flow, five finding kinds; leak zoo with attack tests.'],
];

export default function HowPage() {
  return (
    <>
      <PageHead kicker="How it works" title="How Tell works">
        <p>
          Midnight proves a circuit ran correctly over private inputs. The proof hides the inputs, but the transaction still carries a public transcript: every
          ledger read and write, with its operands. Tell asks one question of each contract: what can someone reading that transcript work out about the
          private inputs?
        </p>
      </PageHead>
    <div className="wrap pb-16 pt-12 sm:pt-14">

      <ol className="mt-12 space-y-0">
        {STEPS.map((s, i) => (
          <li key={s.t} className="grid gap-4 border-t border-[var(--rule)] py-6 md:grid-cols-[48px_1fr_1fr]">
            <span className="mono text-[13px] text-[var(--graphite)]">{String(i + 1).padStart(2, '0')}</span>
            <div>
              <h2 className="text-[19px] font-semibold">{s.t}</h2>
              <p className="mt-2 text-[15px]">{s.d}</p>
            </div>
            <pre className="tape mono self-start overflow-x-auto rounded-sm px-6 py-3 text-[12.5px]">{s.code}</pre>
          </li>
        ))}
      </ol>

      <section className="mt-14">
        <h2 className="text-[24px] font-semibold">What Tell reports</h2>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full border-collapse text-[15px]">
            <thead>
              <tr className="border-b-2 border-[var(--ink)] text-left">
                <th className="py-2 pr-4 font-semibold">Finding</th>
                <th className="py-2 pr-4 font-semibold">Severity</th>
                <th className="py-2 font-semibold">Meaning</th>
              </tr>
            </thead>
            <tbody>
              {KINDS.map(([k, s, d]) => (
                <tr key={k} className="border-b border-[var(--rule)] align-top">
                  <td className="py-3 pr-4 font-medium">{k}</td>
                  <td className="whitespace-nowrap py-3 pr-4 text-[var(--graphite)]">{s}</td>
                  <td className="py-3">{d}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-[14px] text-[var(--graphite)]">Grades: F for any critical, D for any high, C for any medium, B for low notes only, A otherwise.</p>
      </section>

      <section className="mt-14 grid gap-10 md:grid-cols-2">
        <div>
          <h2 className="text-[24px] font-semibold">What Tell deliberately does not flag</h2>
          <p className="mt-2 text-[15px] text-[var(--graphite)]">
            Each of these rules came from reading real contracts in the survey and removing a false alarm.
          </p>
          <ul className="mt-3 list-disc space-y-2 pl-5 text-[15px]">
            {QUIET.map((q) => (
              <li key={q}>{q}</li>
            ))}
          </ul>
        </div>
        <div id="limits" className="scroll-mt-20">
          <h2 className="text-[24px] font-semibold">Limits</h2>
          <ul className="mt-3 list-disc space-y-2 pl-5 text-[15px]">
            <li>Tell sees the contract, not the dApp around it. A frontend that logs a secret, or a server that sees it, is out of scope.</li>
            <li>It cannot read intent. A value published on purpose looks like a leak; that is why published values are info and why suppression exists.</li>
            <li>Entropy comes from types, narrowed by assert(x &lt; N) bounds and by names that mark personal data. A Bytes&lt;32&gt; with an unremarkable name that holds a short string is still treated as 256 bits.</li>
            <li>Constructors, circuits, return values, events and cross-contract call arguments are analysed. Tell treats call arguments as public, as the compiler does; whether the callee publishes them is a question for the callee’s own scan.</li>
            <li>Names still matter at the edges: officer fields (owner, authority) and personal words (salary, age) adjust severity. Raw private bytes are always listed, but are raised to medium only when the name reads as key material (seed, key, secret); a key under a neutral name shows as a published value.</li>
            <li>Branches where nothing in the circuit identifies the caller are rated low. If the transaction itself identifies the caller, that rating is too low.</li>
            <li>Verified patches cover guessable hashes, secrets in the clear, the same tag on every action, branches outside loops and personal values. Wallet keys, returned secrets and token operations get a fix in words only. A branch patch changes behaviour (the other path is rejected), and the report says so.</li>
            <li>Tell looks for privacy leaks only. Authorization, Merkle binding and mint caps are other bug classes; Nightshade and compact-lint cover them.</li>
            <li>Contracts must compile with a released compiler. Tell cannot analyse code the compiler rejects, and unreleased language versions are reported, not guessed at.</li>
          </ul>
        </div>
      </section>

      <section id="cli" className="mt-14 scroll-mt-20">
        <h2 className="text-[24px] font-semibold">Command line</h2>
        <p className="mt-2 text-[15px]">Needs Node 22+ and the Compact toolchain (<code>compact update 0.31.1</code>).</p>
        <pre className="mono mt-3 overflow-x-auto rounded-sm border border-[var(--rule)] bg-[var(--sheet)] p-4 text-[13px] leading-[1.7]">
          {`git clone https://github.com/RohanGlitched/tell && cd tell && npm install
npx tsx engine/src/cli.ts path/to/your/contracts          # readable report
npx tsx engine/src/cli.ts . --json > tell.json             # machine-readable
npx tsx engine/src/cli.ts . --sarif tell.sarif --fail-on high`}
        </pre>
      </section>

      <section id="ci" className="mt-14 scroll-mt-20">
        <h2 className="text-[24px] font-semibold">In CI</h2>
        <p className="mt-2 text-[15px]">The repository is a GitHub Action. Findings appear in the pull request and the Security tab.</p>
        <pre className="mono mt-3 overflow-x-auto rounded-sm border border-[var(--rule)] bg-[var(--sheet)] p-4 text-[13px] leading-[1.7]">
          {`# .github/workflows/tell.yml
on: [push, pull_request]
permissions: { contents: read, security-events: write }
jobs:
  tell:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: RohanGlitched/tell@v1
        with:
          path: contract
          fail-on: high`}
        </pre>
      </section>

      <section id="suppress" className="mt-14 scroll-mt-20">
        <h2 className="text-[24px] font-semibold">Marking a finding intended</h2>
        <p className="mt-2 max-w-[66ch] text-[15px]">
          Put <code>tell:allow</code> in a comment on the line Tell points at, or the line above. Name the kind to silence only that kind. Suppressed findings
          still appear in JSON, marked, so a reviewer can see what was waived.
        </p>
        <pre className="mono mt-3 overflow-x-auto rounded-sm border border-[var(--rule)] bg-[var(--sheet)] p-4 text-[13px] leading-[1.7]">
          {`// the reveal phase publishes the seed by design
seeds.insert(slot, s); // tell:allow published`}
        </pre>
      </section>

      <section id="policy" className="mt-14 scroll-mt-20">
        <h2 className="text-[24px] font-semibold">Declaring intent with tell.json</h2>
        <p className="mt-2 max-w-[66ch] text-[15px]">
          Tell guesses intent from shape and names. Where you know better, say so once in a <code>tell.json</code> next to your contracts or at the repository
          root: which witnesses are secret or public, which circuits run once, which disclosures are intended and why. The CLI, the GitHub Action and the MCP
          server read the nearest one (<code>--policy</code> to choose a file, <code>--no-policy</code> to ignore it). In the benchmark, one line of it removed
          Tell’s only false alarm. The web scanner does not read a policy yet; it scans with the defaults.
        </p>
        <pre className="mono mt-3 overflow-x-auto rounded-sm border border-[var(--rule)] bg-[var(--sheet)] p-4 text-[13px] leading-[1.7]">
          {`{
  "witnesses": { "deviceKey": "secret", "now": "public" },
  "circuits": { "enroll": { "once": true } },
  "intended": [{ "kind": "published", "field": "winner", "reason": "the draw result is public" }]
}`}
        </pre>
      </section>

      <section id="changelog" className="mt-14 scroll-mt-20">
        <h2 className="text-[24px] font-semibold">Changelog</h2>
        <ul className="mt-3 space-y-2 text-[15px]">
          {CHANGELOG.map(([d, t], i) => (
            <li key={i} className="grid gap-1 sm:grid-cols-[120px_1fr]">
              <span className="mono text-[14px] text-[var(--graphite)]">{d}</span>
              <span>{t}</span>
            </li>
          ))}
        </ul>
        <p className="mt-6 text-[15px]">
          <Link href="/scan">Scan a contract</Link> · <Link href="/zoo">See the leak zoo</Link>
        </p>
      </section>
    </div>
    </>
  );
}
