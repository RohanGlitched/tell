# Evidence: zoo, tests, survey, Radar and benchmark

[Back to the README](../README.md).

## Zoo, tests and survey

- **Leak zoo** ([`zoo/`](../zoo)): thirteen leaky contracts and their fixes, twelve on Ledger 8 and one on Ledger 9 (Compact 0.36). Each leak is carried out by an attack test that reads only public data (initial state, ledger state, transaction effects, events) and recovers the secret; each fix stops it. 35 tests: 26 attack tests (24 on Ledger 8, 2 on the Ledger 9 poll) and 9 that apply Tell's verified fixes to seven of the leaky contracts and run the attacks again. CI also runs the Action on the zoo (every leaky contract must fail at medium, every fixed one pass) and checks the zoo contract by contract under Compact 0.30, 0.31.1, 0.34, 0.35, 0.36.0 and 0.36.1.
- **Precision tests** ([`engine/test`](../engine/test)): 281 tests for the analyzer, the fixer, the policy file (its `exclude` list included) and the pull-request review. Every zoo leak reported once, nothing above low on the fixes, regression cases from review, Ledger 9 and constructor cases, the fixer and the pull-request review.
- **Survey** ([`engine/scripts/survey.ts`](../engine/scripts/survey.ts), results in [`web/data/survey.json`](../web/data/survey.json), run October 11 with the Wave 2 engine): every public repository linked from the buildathon on AKINDO: 111 repositories, 365 contracts found, 248 compiled with the compiler each one's pragma asks for, 96 projects analysed. 15 projects had a finding at medium or worse; 44 had linkable tags. Every medium-or-worse finding was read by hand. Results are in aggregate; no team is named. Re-run with the Wave 3 engine on each repository's latest commit ([`web/data/survey-rerun.json`](../web/data/survey-rerun.json)): on November 7, 96 projects, 271 contracts, 18 projects at medium or worse; the final re-run on November 29, 96 projects, 281 contracts, 19 at medium or worse (one more project now compiles). The new rules and Compact 0.36 explain the rise since October. Of the 11 notified projects, 2 pushed new commits and none has changed the flagged code.
- **Tell Desk tests** ([`desk/test`](../desk/test)): 40 tests in a simulator that runs the compiled contract: lifecycle, rejections (forged proofs, wrong openings, out-of-order steps) and an attacker who reads only public data.
- **Radar** ([`radar/test`](../radar/test)): 18 tests, including the hash encoding checked against `@midnight-ntwrk/compact-runtime` and the 6-of-6 recovery from a cached Preprod snapshot.
- **Integrations**: 41 MCP server tests (an MCP client calls every tool against the zoo) and 24 VS Code extension tests (including the packaged bundle and the real compiler).

## Radar: reading the chain without the source

Tell reads source code. [Radar](../radar) reads only the chain: every Preprod contract it can find, its public state and the public transcripts of its recent calls. It looks for three things that need no source: guessable hashes (it hashes small domains the way the Compact runtime does and looks for the digests on chain), maps whose hidden values repeat (salted commitments never collide), and tags shared across calls or contracts.

First scan, November 7, 2026 ([`radar/out/report.json`](../radar/out/report.json), counts only; no contract but Tell's own is named):

- **329 contracts** scanned (every contract that acted in the last 14 days, Preprod contracts named in buildathon repositories, and Tell's ballots); 178,098 state cells and 5,014 calls decoded; 146,059 distinct 32-byte values checked against 320 million hashed candidates.
- **Guessable hashes:** 4 values recovered, all four candidates in Tell's leaky ballot: 6 of 6 votes read off it from chain data alone, 0 of 6 off the fixed one. Nothing in any other contract.
- **Repeated hidden values:** 31 maps in 27 contracts; **linkable tags:** 173 of the 229 contracts with calls reuse a 32-byte value across calls.

Read honestly: the brute force found nothing outside Tell's own leaky contract, so small-domain hashing is either rare on Preprod or uses shapes Radar does not try yet. The repeated-value and linkability counts are signs, not proofs; each needs reading against the contract before a team is told. Method, cost and limits: [`radar/README.md`](../radar/README.md).

## How Tell compares

[`bench/`](../bench) runs Tell, [Nightshade](https://github.com/DicksonWu654/nightshade) (three configurations), [compact-guard](https://github.com/KAMEVETRICS/compact-guard), [compact-lint](https://github.com/wbaxterh/compact-lint) and [OpenZeppelin's Compact Security Detectors](https://github.com/OpenZeppelin/compact-security-detectors-sdk) on 79 Compact files: Tell's leak zoo (20 files: 10 leaky, 10 fixed), 30 cases written for the benchmark (15 leaky, 13 safe, 1 non-privacy bug, 1 value that is never public) and 29 contracts from Midnight's official examples. Zoo and cases together are the labelled set: 25 planted leaks (15 + 10). Numbers from [`bench/RESULTS.md`](../bench/RESULTS.md), re-run November 29, 2026 with the v1.2.0 engine (`477d4b3`): the same scores as the November 7 run with the Wave 3 engine (`d62e618`). The first run (Wave 2 engine, `d3a9104`) is kept there under History.

**Bias, stated first:** Tell's author wrote the benchmark, the zoo is Tell's own development set, and the cases were written knowing what Tell looks for; three of Tell's gains (L11, L12, L16) come from rules added after the first run showed those misses. Read the labelled-set numbers as "does each tool handle these patterns", not as accuracy. The less biased parts are Midnight's examples and Nightshade's own corpus, below.

| Labelled set, medium and above | Leaks found (of 25) | False alarms | Leak quantified |
|---|---|---|---|
| Tell | 23 | 1 | 16 of 23, in bits |
| Tell with a one-line `tell.json` | 23 | 0 | 16 of 23 |
| Nightshade, default rules | 3 | 0 | 1 of 3 |
| Nightshade, generic secrets policy | 14 | 12 | 1 of 14 |
| compact-guard | 5 | 1 | 5 of 5, domain size |
| compact-lint | 0 | 0 | not a privacy tool |
| OpenZeppelin detectors | 0 | 0 | not a privacy tool |

On the 20 leaks both runs share, Tell went from 15 to 18 found at medium or above. One case was relabelled against Tell: L09 (a secret *returned* from a circuit) assumed results are public; a contract call carries only a randomized commitment to its inputs and outputs, so it is not a public leak, and Tell now rates returns low.

On Midnight's 29 examples Tell gives 4 findings at medium or above, 3 real: the election example ties each revealed vote to the voter's registration key (also found by Nightshade with a secrets policy; filed as [midnight-examples#90](https://github.com/midnightntwrk/midnight-examples/issues/90); the example has since been retired upstream and its replacement, Voting, scans A), and two shielded sweeps to `ownPublicKey()` (private-tip-jar, roulette) whose recipient can be confirmed. Nightshade with a generic policy gives 59, 51 of them intended disclosures.

**On someone else's corpus.** Nightshade's 300-root evaluation set is private, so Tell was run on Nightshade's published regression corpus (465 contracts, written by Nightshade's author): 443 analysed, 0 crashes, 30 findings at medium or above (23 real, 4 intended, 3 false alarms from one name rule, since fixed). Of Nightshade's 14 privacy positives Tell finds 9; the other 5 are returned values, which Tell rates low on purpose. Details: [`bench/labels/nightshade-corpus.md`](../bench/labels/nightshade-corpus.md).

Where Tell does better: hashes that are small because of an `assert` bound or because the other inputs are public in the same call (only Tell finds these); the same tag on every action and membership shown by a lookup; constructors, token amounts and coin nonces; a number for each leak; attack tests that read the secret back (10 zoo leaks).

Where the others do better:

- **Branches when nothing identifies the caller** (L06, L10): Tell rates these low on purpose, because a Midnight transaction does not name its sender by itself (fees are shielded DUST), and says so in the finding; `"caller": "identified"` in `tell.json` rates them medium. Nightshade's policy run reports them high.
- **Precision of defaults:** Nightshade's default rules raised no false alarm on any file; Tell's default run raised one at medium (S07, a per-device key tag), which a one-line `tell.json` removes.
- **Non-privacy bugs:** spoofable authorization, unbound Merkle paths, unbounded mints. Tell is silent on these by design; Nightshade covers 96 rules, most of them not about privacy.
- **Speed and no compiler:** the others work from source text in about a second per file or less; Tell compiles every file (675 to 729 s for all 79) and cannot analyse code the compiler rejects (3 experimental examples).

Midnight's own `midnight-expert` `/audit-compact` command (an LLM reviewer) was not run: it needs a paid model.
