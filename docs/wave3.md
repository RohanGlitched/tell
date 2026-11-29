# Wave 3: you said, we did

[Back to the README](../README.md). The same points, with the same statuses, are on [/wave3](https://tell-midnight.vercel.app/wave3).

## The review, point by point

Every point from the Wave 2 review (jkato, October 30, 2026) and the recap sent to all teams, what we changed, and where to check it. Statuses as of November 29, 2026: 12 points, 6 done and 6 in progress.

| You said | What we did | Evidence | Status |
|---|---|---|---|
| "Deploy to testnet and add the contract address to your README" | The leaky and fixed ballots are on Midnight Preprod with six real votes each, and the new Tell Desk contract is deployed there too. Every address is in the README; every transaction is in the deployment records. | [Live contracts](../README.md#live-contracts-on-midnight-preprod), [/live](https://tell-midnight.vercel.app/live) | done |
| "genuine private state with implemented witnesses and a commitment/hash" | A second contract where private state carries the design: Tell Desk seals a finding as a commitment, maintainers answer with a zero-knowledge Merkle membership proof, and nothing about the report, the project or either party is public until the reveal. Every `disclose()` is justified in a table. | [Tell Desk](desk.md), [`desk/`](../desk) | done (v2 on Preprod, full lifecycle: 17 transactions) |
| "Genuinely interesting ecosystem tool, but as a business it is small." | We researched who pays and why now, wrote it down with sources, asked two audit firms for pilot talks (November 7; no reply as of November 29), and did the outreach below. No revenue yet. | [Who it's for and who pays](business.md), [/teams](https://tell-midnight.vercel.app/teams) | in progress |
| "Your real substitutes are the Compact compiler itself and manual review by security firms" | The compiler answers *whether*, Tell *how much*, from the compiler's own output. Audit firms are buyers, not rivals: Tell's per-circuit map is the first day of a privacy review. We also measured Tell against every other Compact analyzer we could find. | [How Tell compares](evidence.md#how-tell-compares), [`bench/RESULTS.md`](../bench/RESULTS.md) | done |
| "the closest Web2 analogues (Slither, Semgrep, Snyk) are free or sold per developer seat" | Free like them, but not sold per seat: Midnight has about 150 active developers a month, too few for seats. The analyzer stays free and open source; money comes from audit-firm licenses and an ecosystem grant first, and later from hosted checks priced per private repository. None of them parses Compact ([Semgrep's supported languages](https://docs.semgrep.dev/supported-languages) list Solidity, Cairo, Circom and Move, not Compact). | [/teams#offers](https://tell-midnight.vercel.app/teams#offers) | done |
| "the buyer pool here is the few dozen teams building on Midnight" | Right for paying production teams today, and we say so. The buyers that matter are audit firms (each serves many teams), the Foundation, and teams who need a privacy report as evidence. Users also reach Tell through coding agents (MCP), VS Code and the on-chain grade registry. | [Honest size](business.md#honest-size) | in progress |
| "tools like this help enhance the ecosystem's apps" | We took Tell to the apps: 11 team issues + 1 upstream issue + 1 upstream PR. Each team issue says only that the scanner found something and asks where to send the details (the first version named the file and the kind of finding; we edited that out the same day). No team has replied, and none has changed the flagged code (survey re-run, November 29). Upstream: see [the order of events](#midnights-election-example-the-order-of-events). | [/adoption](https://tell-midnight.vercel.app/adoption) | in progress |
| "please consider applying to our technical fellowship program" | Applied to the Aliit fellowship on November 7 (Builder and Educate paths); no decision has been published. Tell posted as input to [MPS-0036](https://github.com/midnightntwrk/midnight-improvement-proposals/discussions/413). | [MIP discussion #413](https://github.com/midnightntwrk/midnight-improvement-proposals/discussions/413) | done |
| "if you already have a live product, active users, or revenue, we'd love to hear from you, even if [...] the numbers are small" | Tell is live (site, CLI, Action, badge). The numbers are small and shown as they are, read from GitHub's API by a script (last run November 29): 0 stars, 0 outside repositories using the Action; 11 team issues open with 0 replies; the upstream issue and PR closed by the maintainer. | [/adoption](https://tell-midnight.vercel.app/adoption) | in progress |
| "what you've learned from bringing a product to market [...] and how the Midnight ecosystem might help" | Written up, each item labelled by what it rests on: compiler and network churn is the main maintenance cost (observed, including the incident below); teams hear about a finding on their own repository before anyone else (how we work); verified patches get findings acted on and grades users can see give teams a reason to care (design assumptions, not yet tested: no team has replied). And three asks of the ecosystem. | [What we learned](business.md#what-we-learned-and-how-midnight-can-help) | done |
| "manufacturing, supply chains, gaming" | Tell reads any Compact contract, whatever the industry. Worked examples set in those sectors are being added to the leak zoo, each with its attack test and fix. | [Leak zoo](https://tell-midnight.vercel.app/zoo) | in progress |
| UX 7/10 (the rubric asks for a frontend that connects to the contract end to end) | The scanner gained share links (the contract travels in the link, never stored), a fix view with the verified patch and a re-scan, a README badge and downloads in JSON, SARIF and Markdown. On the contract side the read path is live in the browser: /live reads both ballots from the indexer and runs the attack, and /desk reads Tell Desk and looks up a grade by address. The write path (seal, acknowledge, reveal) runs from the Desk command-line client; a Lace wallet flow is not built yet. Browser tests in Playwright. | [/scan](https://tell-midnight.vercel.app/scan), [/desk](https://tell-midnight.vercel.app/desk), [`web/e2e`](../web/e2e) | in progress |

## What changed since Wave 2

Compared with the Wave 2 submission (tag [`v1.0.0`](https://github.com/RohanGlitched/tell/tree/v1.0.0), October 12) and the README fix after the review ([`d3a9104`](https://github.com/RohanGlitched/tell/commit/d3a9104), October 30):

1. **Engine: Compact 0.36 and Ledger 9.** Events (`emit`) and cross-contract call arguments are public sinks; a branch that picks the callee is a secret-dependent branch. Contracts that need Ledger 9 go to compiler 0.36; everything else still prefers 0.31.1. CI checks the whole zoo under six compilers: 0.30.0, 0.31.1, 0.34.0, 0.35.0, 0.36.0 and 0.36.1.
2. **Engine: constructors.** What a constructor writes is the contract's initial public state; Tell now analyses it (taken from the compiler's `drop-safe-casts` pass, since constructors are not proved).
3. **Engine: token rules.** Shielded coins minted with a public nonce, private values used as public token amounts, and wallet keys from private state.
4. **Verified auto-fix.** `--fix` and `--fix-dry-run`: a patch is offered only after the patched contract compiles with the same compiler, the finding is gone, and nothing new at medium or worse appears ([`engine/src/fix.ts`](../engine/src/fix.ts)).
5. **Pull-request review in the Action.** Comments on the changed lines with the bits revealed and the verified fix as a GitHub suggestion; a job summary with the grade before and after ([docs/action.md](action.md)).
6. **Tell Desk**, a new Compact contract, deployed on Preprod ([`desk/`](../desk), [docs/desk.md](desk.md)).
7. **Radar**: a source-free privacy scan of 329 Preprod contracts from chain data alone ([`radar/`](../radar)).
8. **MCP server** for coding agents and a **VS Code extension** ([`mcp/`](../mcp), [`vscode/`](../vscode)).
9. **Leak zoo: 5 pairs to 13** (raffle with a constructor leak, faucet with a public coin nonce, deposit paid in the clear, a members' club whose claims carry the member's leaf, a keyring whose public account id is a private key, a Ledger 9 poll that emits its vote hash, a card room that seats every hand under the same player tag, an inspection record that adds failed lots to a public list), with 26 attack tests, up from 10.
10. **Benchmark** against Nightshade, compact-guard, compact-lint and OpenZeppelin's Compact detectors on 79 files, and Tell on Nightshade's own published corpus ([`bench/`](../bench), [docs/evidence.md](evidence.md#how-tell-compares)).
11. **Website** redesigned, with new pages for Wave 3, Tell Desk, users and pricing, and adoption.
12. **Outreach**: 11 team issues + 1 upstream issue + 1 upstream PR, and pilot talks requested with two audit firms (below).

Tests went from 97 in two workspaces (87 engine, 10 zoo) to 439 in six, none skipped ([Setup and tests](../README.md#setup-and-tests)).

## Outreach

- **Teams.** On November 7, 2026, the 11 buildathon teams whose contracts showed a finding we confirmed by hand were each sent a public GitHub issue on their own repository. The first version named the file and the kind of finding; we edited that out the same day, so each issue now says only that the scanner found something and asks where to send the details. No team is named anywhere in this repository or on the site; the site shows totals only. As of November 29, the 11 issues have no replies, and the final survey re-run found the flagged code unchanged in all 11 (2 of them pushed other commits).
- **Audit firms.** Pilot talks requested with two firms on November 7; no reply as of November 29.
- **Counting.** "Leaks fixed" counts the 11 team issues and the upstream issue: 0 of 12. The upstream pull request was a proposed README change, not a leak, so it is not counted.

### Midnight's election example: the order of events

- **November 7.** Tell reported that the election example ties each revealed vote to the voter's registration key: issue [midnight-examples#90](https://github.com/midnightntwrk/midnight-examples/issues/90). We also submitted README pull request [#92](https://github.com/midnightntwrk/midnight-examples/pull/92) saying so, and signed the CLA.
- **November 10.** The maintainer, nstanford5, wrote on #92: "once you add verified signatures for commits I'll be happy to get this merged".
- **November 13.** nstanford5 closed #92: "Election has been reworked and replaced by Voting".
- **November 18.** nstanford5 closed #90 as not planned: "This example was retired".
- **Now.** Tell scans the new [`examples/voting/contract/voting.compact`](https://github.com/midnightntwrk/midnight-examples/blob/4c4614c/examples/voting/contract/voting.compact) (midnight-examples at commit `4c4614c`, November 27) at grade **A** (22 findings, all info). The vote-to-registration-key link we reported is gone: ballots are keyed by a separate one-time hash, bound to the proposal and the contract instance. The Voting example is a sample on [/scan](https://tell-midnight.vercel.app/scan).

We do not claim our report caused the rework. This is the order of events and the maintainer's own words.

## Challenges and an incident

- **The live demo broke, from about November 9 to November 29.** Preprod moved to Ledger 9 and began serving contract state in a new format (`contract-state[v8]`). The site's reader could not decode it, so [/live](https://tell-midnight.vercel.app/live) and [/desk](https://tell-midnight.vercel.app/desk) showed errors, and the daily [smoke check](../.github/workflows/smoke.yml) went red every day from November 9 to November 28. Nothing alerted us: a failed scheduled run only shows on the Actions tab.
- **The fix, November 29.** Commit [`a7aa608`](https://github.com/RohanGlitched/tell/commit/a7aa608) reads contract state straight from the indexer and decodes it with `@midnight-ntwrk/compact-runtime` 0.21, using readers generated from the same deployed sources by Compact 0.36.1. No contract was redeployed; Desk's code hashes are unchanged. The smoke check is green again, and a scheduled failure now opens a GitHub issue labelled `smoke`, or updates the one already open.
- **Compiler churn.** Several compiler releases in one buildathon, 0.36.0 and 0.36.1 among them, and the circuit form Tell reads changed shape more than once. CI now checks the zoo under six compilers and Desk under three, in 16 jobs.
- **Preprod wallet handling.** Submitting back-to-back transactions from one wallet needed care: a ledger package one patch behind the network's (8.1.0 against 8.1.3) made every DUST spend fail, and a rejected transaction left the saved wallet state unusable. Desk's lifecycle ran after pinning the network's versions and syncing a fresh wallet.

## Log

| Date | What |
|---|---|
| November 7 | Wave 3 submitted: Desk v2 on Preprod with its full lifecycle, the outreach, the survey's first re-run (96 projects, 271 contracts, 18 at medium or worse), video and deck. |
| from about November 9 | Live demo broken by Preprod's new state format; smoke check red daily. |
| November 13 and 18 | Upstream PR #92 and issue #90 closed by the maintainer (above). |
| November 29 | Live demo fixed (`a7aa608`), no redeploy; Compact 0.36.1 added to CI (16 jobs, green). |
| November 29 | Release [v1.2.0](https://github.com/RohanGlitched/tell/releases/tag/v1.2.0): fixes reuse a salt witness the contract already declares (the fix on PR #1 is one committed line), bounds from `<=`, `>=` and negations, a branch filed under a public id rates medium, `exclude` in `tell.json` (Tell's own badge grades its real contracts: B), two more zoo pairs (13); 439 tests, none skipped; `uses: RohanGlitched/tell@v1` points at it. |
| November 29 | Final survey re-run (`8173846`): the same 111 repositories on their latest commits, 96 projects, 281 contracts, grades A 42, B 35, C 18, F 1, 19 projects at medium or worse; none of the 11 notified teams has changed the flagged code. |
