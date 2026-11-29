<p align="center"><img src=".github/readme/cover.png" alt="Tell: every contract has a tell. A privacy leak scanner for Midnight." width="100%"></p>

<p align="center">
  <a href="https://github.com/RohanGlitched/tell/actions/workflows/ci.yml"><img src="https://github.com/RohanGlitched/tell/actions/workflows/ci.yml/badge.svg" alt="CI"></a>
  <a href="https://github.com/RohanGlitched/tell/actions/workflows/smoke.yml"><img src="https://github.com/RohanGlitched/tell/actions/workflows/smoke.yml/badge.svg" alt="Daily Preprod smoke check"></a>
  <a href="https://tell-midnight.vercel.app/scan#r=RohanGlitched/tell"><img src="https://tell-midnight.vercel.app/api/badge/RohanGlitched/tell" alt="Tell privacy grade of this repository"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-Apache--2.0-0d1220" alt="Apache-2.0"></a>
  <img src="https://img.shields.io/badge/Compact-0.30%E2%80%930.36.1%20tested%2C%200.29%20supported-1a1040" alt="Compact 0.30 to 0.36.1 tested in CI, 0.29 supported">
  <img src="https://img.shields.io/badge/Ledger-8%20%2B%209-1a1040" alt="Ledger 8 and 9">
  <img src="https://img.shields.io/badge/Midnight-Preprod-ff4fd8" alt="Midnight Preprod">
</p>

<p align="center">
  <b><a href="https://tell-midnight.vercel.app">Live site</a></b> ·
  <b><a href="https://tell-midnight.vercel.app/scan">Scan a contract</a></b> ·
  <b><a href="https://tell-midnight.vercel.app/live">Live on Midnight</a></b> ·
  <b><a href="https://tell-midnight.vercel.app/desk">Tell Desk</a></b> ·
  <b><a href="https://tell-midnight.vercel.app/wave3">Wave 3: you said, we did</a></b> ·
  <b><a href="https://youtu.be/S28cWOXppfI">Demo video (Wave 3)</a></b> ·
  <b><a href="docs/tell-deck-wave3.pdf">Deck (Wave 3)</a></b>
</p>

## Judge's 5-minute path

1. **What Tell is.** A privacy leak scanner for Midnight's Compact contracts. The compiler's `disclose()` check says *whether* private data reaches the public ledger; Tell says *how much*: it runs the real Compact compiler, reads the compiler's own circuit form and reports, per circuit, how many bits of each private input become public, with a fix it has compiled and checked.
2. **Try it (1 minute).** Open [tell-midnight.vercel.app/scan?sample=ballot-leaky](https://tell-midnight.vercel.app/scan?sample=ballot-leaky). The leaky ballot grades **F**: each vote is stored as a hash with 2 bits of entropy, so four guesses recover it. Press **Apply fix**: Tell's patch is compiled and scanned again, and the grade becomes **B**. (Sample buttons answer from precomputed scans; paste your own contract and it is compiled live.)
3. **The live proof (1 minute).** [/live](https://tell-midnight.vercel.app/live) reads both ballots from Midnight Preprod's indexer and runs the attack Tell predicted: **6 of 6 votes recovered from the leaky ballot, 0 of 6 by brute force from the fixed one**. [/desk](https://tell-midnight.vercel.app/desk) reads Tell Desk, our disclosure and grade-registry contract: 5 credentials, 4 sealed reports, 1 fixed and revealed, 4 grades.
4. **The contracts (1 minute).** The ballots: [`zoo/contracts/ballot-leaky.compact`](zoo/contracts/ballot-leaky.compact) and [`ballot-fixed.compact`](zoo/contracts/ballot-fixed.compact). Tell Desk: [`desk/contracts/desk.compact`](desk/contracts/desk.compact), with every `disclose()` justified in [docs/desk.md](docs/desk.md). Addresses: [Live contracts on Midnight Preprod](#live-contracts-on-midnight-preprod).
5. **Run the tests (the rest).** On Linux, macOS or WSL with Node.js 22+ and Midnight's `compact` tool:

   ```bash
   compact update 0.31.1 && compact update 0.36.0
   git clone https://github.com/RohanGlitched/tell && cd tell
   npm ci && npm ci --prefix zoo/ledger9
   npm run test:all      # compiles the zoo and Desk, then 439 tests in six workspaces (about 10 minutes)
   ```

   The same suites run in [CI](https://github.com/RohanGlitched/tell/actions/workflows/ci.yml): 16 jobs, all green on November 29.

## What Tell is

Midnight keeps a contract's private inputs off the chain. What the contract does with them can still give them away: a hash of a vote among four candidates, a branch on a hidden bid, the same tag on every post. Tell traces every private input to every public ledger operation, event and contract call and reports, per circuit, how many bits each one gives away, with the line and the fix: for guessable hashes, secrets in the clear, repeated tags, branches and personal values, a patch it has compiled and checked; for the rest, the fix in words. It runs in the browser, on the command line, as a GitHub Action that reviews pull requests, in VS Code and inside coding agents (MCP). Tell Desk, new in Wave 3, is a Compact contract on Midnight Preprod for private, provable disclosure of the leaks Tell finds and an on-chain registry of its grades.

Built for the [Midnight Buildathon](https://app.akindo.io/wave-hacks/jaMZjqPOBsLXvjdG) on AKINDO: Wave 2 (October 2026, 20 points; [video](https://youtu.be/UXauGr1tmhI), [deck](docs/tell-deck.pdf)) and Wave 3 (November 2026; [video](https://youtu.be/S28cWOXppfI), [deck](docs/tell-deck-wave3.pdf)).

**Documentation:** [Wave 3: you said, we did](docs/wave3.md) · [Using Tell](docs/usage.md) · [What it finds](docs/findings.md) · [Tell Desk](docs/desk.md) · [Evidence: zoo, survey, Radar, benchmark](docs/evidence.md) · [Tell and MPS-0036](docs/mps-0036.md) · [Who it's for and who pays](docs/business.md) · [Limits](docs/limits.md) · [The GitHub Action](docs/action.md)

## Wave 3 at a glance

Status as of November 29, 2026. Every point of the Wave 2 review, in the reviewer's words, with what we did and the evidence: [docs/wave3.md](docs/wave3.md) and [/wave3](https://tell-midnight.vercel.app/wave3) (12 points: 6 done, 6 in progress).

- **On testnet, as the review asked:** both ballots and Tell Desk are on Midnight Preprod, addresses below.
- **A second contract with real private state:** Tell Desk seals findings as commitments, maintainers answer with zero-knowledge Merkle membership proofs, and grades are keyed by code hash. Version 2 has run its whole lifecycle on Preprod (17 transactions).
- **Engine:** Compact 0.36 and Ledger 9 (events and cross-contract calls), constructors, token rules; verified auto-fix; pull-request review in the Action; Radar (a source-free scan of 329 Preprod contracts); MCP server and VS Code extension; leak zoo from 5 pairs to 13. Release [v1.2.0](https://github.com/RohanGlitched/tell/releases/tag/v1.2.0) (November 29): one-line fixes that reuse a contract's own salt witness, `<=`/`>=` bounds, `exclude` in `tell.json`, two more zoo pairs.
- **Outreach:** 11 team issues + 1 upstream issue + 1 upstream PR. Each team issue says only that the scanner found something and asks where to send the details (the first version named the file and the kind of finding; we edited that out the same day). No team has replied, and none has changed the flagged code (survey re-run, November 29). Leaks fixed: 0 of 12 (the PR is not a leak).
- **Upstream:** on November 7 we opened [midnight-examples#90](https://github.com/midnightntwrk/midnight-examples/issues/90) (the election example ties each revealed vote to the voter's registration key), submitted README pull request [#92](https://github.com/midnightntwrk/midnight-examples/pull/92) and signed the CLA. On November 10 the maintainer, nstanford5, wrote on #92: "once you add verified signatures for commits I'll be happy to get this merged". On November 13 nstanford5 closed #92: "Election has been reworked and replaced by Voting". On November 18 nstanford5 closed #90 as not planned: "This example was retired". Tell scans the new [`examples/voting/contract/voting.compact`](https://github.com/midnightntwrk/midnight-examples/blob/4c4614c/examples/voting/contract/voting.compact) (commit `4c4614c`, November 27) at grade A: ballots are keyed by a separate one-time hash, so the link we reported is gone. We do not claim our report caused the change.
- **Business:** who pays and why now, with sources and an honest ceiling ([docs/business.md](docs/business.md)); pilot talks requested with two audit firms on November 7, no reply as of November 29; no revenue yet. Applied to the Aliit fellowship on November 7; no decision has been published.
- **Survey re-run, November 29:** the same 111 repositories on their latest commits, 96 projects, 281 contracts, grades A 42, B 35, C 18, F 1, 19 projects at medium or worse ([`web/data/survey-rerun.json`](web/data/survey-rerun.json); the first run, October 11 with the Wave 2 engine, found 15).

### Challenges and an incident

From about November 9, Preprod (now on Ledger 9) served contract state in a new format, `contract-state[v8]`, that the site could not decode. [/live](https://tell-midnight.vercel.app/live) and [/desk](https://tell-midnight.vercel.app/desk) showed errors, and the daily [smoke check](.github/workflows/smoke.yml) went red every day from November 9 to November 28 without anyone being told. Commit [`a7aa608`](https://github.com/RohanGlitched/tell/commit/a7aa608) (November 29) reads the state straight from the indexer and decodes it with `@midnight-ntwrk/compact-runtime` 0.21, using readers generated from the same deployed sources; no contract was redeployed. The check is green again, and a scheduled failure now opens a GitHub issue labelled `smoke`, or updates the one already open. Other challenges (compiler churn, Preprod wallet handling): [docs/wave3.md](docs/wave3.md#challenges-and-an-incident).

## Live contracts on Midnight Preprod

| Contract | Address | Deploy transaction | On chain so far |
|---|---|---|---|
| Leaky ballot | [`817fd936…741ed0ae`](https://preprod.midnightexplorer.com/contracts/817fd9366be8778cbf4d7d0d501582abd94c79275855ba35fafd3fbd741ed0ae) | `00e8312d4d65f1673f11065954185dc229a80acbdd926d0656cfb14015860e8949` | 6 voters registered, 6 votes |
| Fixed ballot | [`df593aea…3dc673b2`](https://preprod.midnightexplorer.com/contracts/df593aea56bf44c6aead1e085d784cde8fe3f2a09348c997fff3bd173dc673b2) | `00fa5a230c0bb2093f8b12f28d6aade9078f415633def2a168ac9b838091d43429` | 6 voters registered, 6 votes |
| Tell Desk v2 | [`fb970255…a7fb22a5`](https://preprod.midnightexplorer.com/contracts/fb9702556a59b9c70e75b8b414fd8b3de30c0cdde45b010cabedecffa7fb22a5) | `0016dba59b812c76b3edaff54ba939be57992cb7cf3ddecd979b785da21a211133` | 5 credentials, 4 reports sealed (one covers 12 outreach notes), 2 acknowledged, 1 fixed and revealed, 4 grades |

Full addresses: leaky ballot `817fd9366be8778cbf4d7d0d501582abd94c79275855ba35fafd3fbd741ed0ae`, fixed ballot `df593aea56bf44c6aead1e085d784cde8fe3f2a09348c997fff3bd173dc673b2`, Tell Desk v2 `fb9702556a59b9c70e75b8b414fd8b3de30c0cdde45b010cabedecffa7fb22a5`.

Every ballot register and vote transaction is in [`chain/deployments-preprod.json`](chain/deployments-preprod.json); Desk's 17 lifecycle transactions are in [docs/desk.md](docs/desk.md#tell-desk-v2-transactions-on-preprod). The four grades on Desk: leaky ballot F, fixed ballot B and Tell Desk A, attested by Tell, plus Desk's own self-reported A.

**What the fixed ballot still shows, on purpose.** The demo registers voters with the same keys in both ballots, and the voter tag hashes the key with a fixed label and no contract address, so 4 of the 6 voter tags are identical across the two contracts. Anyone can match those voters' ballots from one contract to the other, and where a voter voted the same way in both, the leaky ballot gives the fixed one away. That cross-contract linkable tag is exactly Tell's low-severity finding on the fixed ballot, and the reason it grades B, not A. A real deployment should bind the tag to the contract by hashing in `kernel.self()`.

## Try it

- **On the web:** [tell-midnight.vercel.app/scan](https://tell-midnight.vercel.app/scan). Paste a contract or a GitHub repository; get the findings in bits, each circuit's public transcript and the verified fix with a re-scan; share it as a link (the contract travels inside the link, nothing is stored) or download JSON, SARIF or Markdown. README badge: `https://tell-midnight.vercel.app/api/badge/<owner>/<repo>`.
- **On the command line** (after the setup above):

  ```bash
  npx tsx engine/src/cli.ts path/to/contracts                      # readable report
  npx tsx engine/src/cli.ts . --sarif tell.sarif --fail-on high    # for CI
  npx tsx engine/src/cli.ts path/to/contracts --fix                # apply verified fixes and scan again
  ```

- **In CI, with pull-request review:** `uses: RohanGlitched/tell@v1`. Findings go to code scanning on the line that leaks; on a pull request Tell comments on the changed lines with the bits revealed and a one-click suggestion for the verified fix. See it on [#1](https://github.com/RohanGlitched/tell/pull/1); inputs and permissions in [docs/action.md](docs/action.md).
- **In VS Code and coding agents:** the [extension](vscode) ([`tell-vscode-1.2.0.vsix`](https://github.com/RohanGlitched/tell/releases/download/v1.2.0/tell-vscode-1.2.0.vsix), v1.2.0 release) and the [MCP server](mcp).

Everything else (JSON output, `--fix-dry-run`, `tell:allow` comments, the `tell.json` policy file and its `exclude` list, MCP setup): [docs/usage.md](docs/usage.md).

## How it works

1. **Runs the real Compact compiler** with `--trace-passes --skip-zk`, matched to the contract's `pragma`, preferring 0.31.1 and falling back through 0.36, 0.35, 0.34, 0.30 and 0.29. Ledger 9 contracts (events, contract calls) go to 0.36.
2. **Reads the compiler's own `reduce-to-circuit` form**: helpers inlined, loops unrolled, every step a guarded binding. Constructors come from `drop-safe-casts`.
3. **Traces every witness result and circuit argument** through hashes, commitments, casts, comparisons, struct fields and branches to every public ledger operation, event and contract call, counting how many unknown bits survive.
4. **Grades and reports** A to F, as text, JSON or SARIF, with the line, the public transcript of each circuit and the fix.
5. **Verifies fixes**: each patch is compiled with the same compiler and scanned again; only patches that compile, remove the finding and add nothing at medium or worse are offered.

The rules, severities and examples: [docs/findings.md](docs/findings.md). How Tell compares with Nightshade, compact-guard, compact-lint and OpenZeppelin's detectors on 79 files: [docs/evidence.md](docs/evidence.md#how-tell-compares).

## Setup and tests

Linux, macOS or WSL, with Node.js 22 or later and Midnight's `compact` tool.

```bash
compact update 0.31.1 && compact update 0.36.0
npm ci
npm ci --prefix zoo/ledger9           # Ledger 9 runtime for the poll pair
npm run test:all                      # everything below, in order
```

`npm run test:all` (also `npm test`) compiles the zoo and Tell Desk, then runs each suite in turn: `npm test -w engine`, `-w zoo`, `-w desk`, `-w mcp`, then packages the VS Code extension and runs `-w vscode` and `-w radar`.

| Workspace | Test files | Tests | What |
|---|---|---|---|
| `engine` | 4 | 281 | precision, fixer, policy file and its exclude list, pull-request review |
| `zoo` | 6 | 35 | 26 attack tests that read secrets back from public data, 9 that re-run them on Tell's fixes |
| `desk` | 1 | 40 | lifecycle, rejections, an attacker who reads only public data |
| `mcp` | 1 | 41 | an MCP client calls every tool against the zoo |
| `vscode` | 2 | 24 | including the packaged bundle and the real compiler |
| `radar` | 3 | 18 | offline, from a cached Preprod snapshot |
| **Total** | 17 | **439** | |

All 439 pass, none skipped, in the last CI run on `main` ([`477d4b3`](https://github.com/RohanGlitched/tell/commit/477d4b3), November 29, [16 of 16 jobs](https://github.com/RohanGlitched/tell/actions/runs/46270806517)). Run without `npm run package -w vscode`, the bundle test is skipped: 438 pass, 1 skipped.

**CI** ([`.github/workflows/ci.yml`](.github/workflows/ci.yml)) has 16 jobs: the suites above; the zoo checked contract by contract under six compilers (0.30.0, 0.31.1, 0.34.0, 0.35.0, 0.36.0, 0.36.1); Desk compiled and tested under three (0.35.0, 0.36.0, 0.36.1, [`desk/compat`](desk/compat)); Desk's proving keys and offline dry run; the Action scanning the zoo and Desk (every leaky contract must fail at medium, every fixed one pass, Desk must grade A); the website built and its Playwright browser and API tests run against `next start` (27 pass); and the compiler-install fallback ([`install-compact.sh`](.github/scripts/install-compact.sh)). A daily workflow ([`smoke.yml`](.github/workflows/smoke.yml)) reads the live site's Preprod APIs: 6 of 6 votes from the leaky ballot, 0 of 6 from the fixed one, and Tell Desk's state decoding. A scheduled failure opens or updates one GitHub issue labelled `smoke`.

More evidence (the leak zoo, the survey, Radar and the benchmark): [docs/evidence.md](docs/evidence.md).

## Limits

- Tell is static analysis of what the compiler builds. It reports what the public transcript *can* reveal, not proof that anyone has read it.
- Outside `assert` bounds and personal-data names, it estimates brute-force cost from types, not from the real distribution of values.
- It needs the compiler the pragma asks for, and cannot analyse code the compiler rejects.
- It does not look for non-privacy bugs (authorization, Merkle binding, mint caps).
- Tell Desk: maintainer credentials cannot be revoked yet; nothing limits spam seals; the Preprod demo runs every role from one house wallet.

The full list, including why a circuit's result and a transaction's sender are not public by themselves: [docs/limits.md](docs/limits.md).

## Repository layout

| Path | What |
|---|---|
| [`engine/`](engine) | analyzer, CLI, SARIF output, verified fixer, pull-request review |
| [`zoo/`](zoo) | leaky and fixed contract pairs with attack tests; [`zoo/ledger9`](zoo/ledger9) for Compact 0.36 |
| [`desk/`](desk) | Tell Desk: contract, client, simulator, tests |
| [`chain/`](chain) | house wallet and deploy scripts for Midnight Preprod (ballots, Desk) |
| [`radar/`](radar) | source-free scan of deployed contracts |
| [`bench/`](bench) | benchmark against other Compact analyzers |
| [`mcp/`](mcp), [`vscode/`](vscode) | MCP server for coding agents; VS Code extension |
| [`web/`](web) | the website (Next.js): scanner, Wave 3, Desk, users, adoption, survey, zoo, live demo |
| [`action.yml`](action.yml), [`examples/`](examples) | the GitHub Action and a workflow to copy |
| [`docs/`](docs) | the documentation linked above, and the decks ([Wave 3](docs/tell-deck-wave3.pdf), [Wave 2](docs/tell-deck.pdf)) |

## Roadmap

December to February: one paid pilot or a signed letter of intent with an audit firm; a response to MPS-0036 offering Tell's JSON as a privacy-flow format; the MCP server on npm and the extension on the Marketplace. Then hosted pull-request checks for private repositories, sponsored Desk transactions and Radar over Preprod's whole history. The CLI, the Action, every rule and the leak zoo stay free and open source. Details: [docs/business.md](docs/business.md#roadmap).

## License, attribution and third-party code

Apache-2.0 ([LICENSE](LICENSE)), including all Compact code.

Third-party code: [`chain/src/fast-sync`](chain/src/fast-sync) is vendored from `packages/fast-sync` in [midnightntwrk/midnight-examples](https://github.com/midnightntwrk/midnight-examples) (Apache-2.0), with Tell's changes listed in its [README](chain/src/fast-sync/README.md); it builds the house wallet for the Preprod demo and is not part of the analyzer. The scanner's Voting sample ([`web/data/upstream/voting.compact`](web/data/upstream/voting.compact)) is Midnight's Voting example, copied unchanged under an attribution header.

Built for the Midnight Buildathon on AKINDO. Tell is built on Midnight's tools and runs against Midnight networks: the [Compact compiler](https://github.com/LFDT-Minokawa/compact) (now Minokawa, under LF Decentralized Trust), `@midnight-ntwrk/compact-runtime`, the Midnight ledger and midnight-js packages, Midnight's [example contracts](https://github.com/midnightntwrk/midnight-examples) (used in tests and the benchmark), and Blockfrost's Midnight Preprod indexer. Midnight is a project of the Midnight Foundation; Tell is independent and not endorsed by it.
