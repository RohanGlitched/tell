# Who Tell is for, and who pays

[Back to the README](../README.md). The same material, kept current, is on [/teams](https://tell-midnight.vercel.app/teams).

**Who uses it:** Midnight developers (findings on the pull request, before a contract and its history are public for good); auditors and reviewers (a per-circuit map of every disclosure, in bits); coding agents writing Compact (MCP); wallets and dApp directories (grades read from the chain). The people using these apps never share data with Tell: it reads only source code and public state.

## Why now

- **Nobody reviews privacy before deploy any more.** Mainnet deployment needed a reviewed pull request scored on a rubric whose first dimension is Privacy-at-Risk ([rubric](https://github.com/midnightntwrk/midnight-improvement-proposals/blob/main/deployments/contract-deployment-rubric.md)). The deploy guards were lifted in the week before October 4, 2026, and on October 9 the review process was retired: deployment is permissionless and the Foundation does not review contracts; the rubric is kept as optional self-assessment ([issue #361](https://github.com/midnightntwrk/midnight-improvement-proposals/issues/361), [PR #375](https://github.com/midnightntwrk/midnight-improvement-proposals/pull/375)). Tell can be that self-assessment, automated.
- **A problem statement in Midnight's own improvement-proposal repository describes the gap.** [MPS-0036](https://github.com/midnightntwrk/midnight-improvement-proposals/blob/main/mps/mps-0036-security-evidence-for-compact.md) (Proposed) says the compiler's outputs "include no stable privacy-flow account for successful releases". Tell's JSON is a per-release, per-circuit privacy-flow account, and Desk's registry binds a grade to the verifier keys at an address ([Tell and MPS-0036](mps-0036.md)). MPS-0036 has an individual author, but it is published in Midnight's improvement-proposal process, which makes the Foundation a natural sponsor of the maintenance grant below.
- **Regulators now say unsalted hashes are not enough.** The EDPB's final [Guidelines 02/2025 on blockchain](https://www.edpb.europa.eu/documents/guideline/guidelines-on-processing-of-personal-data-through-blockchain-technologies_en) (July 7, 2026), paragraph 52: unsalted or unkeyed hashes "should, in general, not be considered sufficient" for personal data on a public chain. That is Tell's guessable-hash finding. A Tell report is evidence for a data-protection impact assessment, not a legal opinion.
- **New leak surface.** [Ledger 9](https://midnight.network/blog/ledger-9-upgrade-on-mainnet) (mainnet, November 6, 2026) added events and cross-contract calls, both public. Tell covers them.

## Who pays (to be tested; nothing sold yet)

| Stream | Who | Price we will test | Status |
|---|---|---|---|
| Open-source core | everyone | free: CLI, Action, rules, zoo, web scanner, public repositories | live |
| Audit-firm license | firms reviewing Compact | first engagement free, then per engagement or $3,000–6,000 a year per firm | in progress: pilot talks requested with 2 firms on November 7; no reply yet |
| Ecosystem maintenance grant | Midnight Foundation | $30,000–60,000 for 12 months of compiler and ledger tracking, all output open source | planned |
| Release privacy report | teams handling personal data | per release, tied to the compiled artifacts | planned |
| Hosted pull-request checks for private repositories | production teams | $49 per private repository a month, not per seat | planned |

The anchor for audit work: ZK circuit audits already cost 80–120% more than audits of EVM (Solidity) contracts ([Sherlock, 2026](https://www.sherlock.xyz/post/smart-contract-audit-pricing-a-market-reference-for-2026)); a privacy map that saves an auditor a day is worth more than the license. Free analyzers elsewhere are paid for by audit work and grants (Slither, Aderyn); hosted-only analysis has the weakest record ([MythX](https://mythx.io/sunset/) shut down, [OpenZeppelin Defender](https://www.openzeppelin.com/news/doubling-down-on-open-source-and-phasing-out-defender) retired).

## Honest size

Today only a few dozen teams run production contracts on Midnight: about 14 projects went through the mainnet deploy review in six months (19 review records, some of them Midnight's own) ([archived records](https://github.com/midnightntwrk/midnight-improvement-proposals/tree/main/deployments)). The developer base is larger and growing: about 150 monthly active developers in 2026 ([Electric Capital via Midnight](https://midnight.network/blog/electric-capital-report)), active contributors up 325% in a year ([Midnight, August 2026](https://midnight.network/blog/developer-activity-surges)). Seats cannot carry Tell: at Semgrep's $30 a seat ([pricing](https://semgrep.dev/pricing)), all 150 paying would be $54,000 a year, and most of them work on public code that stays free. So Tell does not sell seats.

Counted from the bottom, with sourced counts and the prices above (hypotheses, nothing sold):

| Stream | Count | Price we will test | A year |
|---|---|---|---|
| Audit-firm licenses | 5 firms with Compact or Midnight work we can point to, or named in the Wave 2 review | $3,000–6,000 each | $15,000–30,000 |
| Ecosystem maintenance grant | 1 | $30,000–60,000 for 12 months | $30,000–60,000 |
| Private-repository checks, later | ~14 production teams, one repository each | $49 a month | ≈ $8,000 |
| **Ceiling today, if every one paid** | | | **$53,000–98,000** |

The realistic funding path is an ecosystem grant plus audit-firm licenses, with the Aliit fellowship for reach (it pays no stipend); hosted checks on private repositories come later. Our year-one target is below the ceiling: $15,000–40,000, mostly grant and services. The same table is at [/teams#market](https://tell-midnight.vercel.app/teams#market). The path is audit firms (each serves many teams), the Foundation, and later the same leak class on other ZK chains (Aztec's docs list the same channels: [privacy considerations](https://docs.aztec.network/developers/docs/resources/considerations/privacy_considerations)).

Money for tooling is thin right now: Project Catalyst paused its funding rounds in February 2026 ([CryptoSlate](https://cryptoslate.com/?p=521853)), and its "Midnight: Compact DApps" category lists no funded proposal ([category](https://projectcatalyst.io/funds/15/midnight-compact-dapps)), and the Aliit fellowship pays no stipend ([Midnight blog](https://midnight.network/blog/aliit-fellowship-now-accepting-cohort-2-applications)).

## Competition

The compiler (whether, not how much); [Nightshade](https://forum.midnight.network/t/1377) (launched October 29, 96 rules, flags small-domain hashes by type, broader on non-privacy bugs); compact-guard and compact-lint (smaller, see the benchmark); OpenZeppelin's Compact Security Detectors SDK (2 detectors, no privacy checks); Midnight's own [`/audit-compact`](https://github.com/midnightntwrk/midnight-expert) (LLM review, not repeatable numbers). What only Tell does: bits per circuit from the compiler's own output, verified fixes, attack tests that read the secret back, and a live Preprod demo.

## Pilot status (November 29, 2026)

- **Audit firms:** pilot talks requested with two firms on November 7. No reply as of November 29.
- **Outreach:** 11 team issues + 1 upstream issue + 1 upstream PR. Each team issue says only that the scanner found something and asks where to send the details (the first version named the file and the kind of finding; we edited that out the same day). No team is named here; the site shows totals only. No team has replied, and the November 29 survey re-run found the flagged code unchanged in all 11. Upstream, the maintainers retired the election example, replaced it with Voting (which Tell grades A) and closed issue [#90](https://github.com/midnightntwrk/midnight-examples/issues/90) and README pull request [#92](https://github.com/midnightntwrk/midnight-examples/pull/92); the order of events is in [wave3.md](wave3.md#midnights-election-example-the-order-of-events).
- **Usage:** 0 stars; 0 repositories outside ours use the Action (GitHub code search, which covers default branches only).

Live counts, refreshed from GitHub's API by a script: [/adoption](https://tell-midnight.vercel.app/adoption).

## What we learned, and how Midnight can help

- **A finding needs a fix** (design assumption; no team has replied yet). We expect the next question after a finding to be "how do I fix it": a verified patch is easy to accept, a rule name is extra work. That is why `--fix` and the pull-request suggestion exist.
- **Grades need to be seen** (design assumption, not yet tested with users). A grade only on the developer's screen changes little; one a wallet can read from the chain gives teams a reason to earn a good one. That is Tell Desk's registry.
- **Tell the team before anyone else** (how we work). Each team gets a public issue on its own repository that says only that there is a finding; the file, the line and the fix go wherever the team asks. A leak in a public contract is the team's to fix, not ours to announce.
- **The compiler moves fast** (observed). Several compiler releases in one buildathon, 0.36.0 and Ledger 9 among them, and the circuit form Tell reads changed shape more than once; keeping up is the main maintenance cost.

What would help: a Tell check in `create-mn-app` and Midnight's example repositories; a documented, versioned form of the compiler's `reduce-to-circuit` output (or the privacy-flow output MPS-0036 asks for); introductions to audit firms reviewing Compact and wallet teams that could show a grade before users sign.

## Roadmap

| When | What | How we will know |
|---|---|---|
| November 2026 (Wave 3) | Done: Desk's lifecycle on Preprod, benchmark and survey re-run on the Wave 3 engine (November 7, final run November 29), the live demo fixed for Ledger 9 state (November 29). Next: sector examples in the zoo | transactions in docs/desk.md; `bench/RESULTS.md`; `survey-rerun.json` |
| December–February | One paid pilot or a signed letter of intent with an audit firm; a response to MPS-0036 offering Tell's JSON as a privacy-flow format; MCP server on npm, extension on the Marketplace | first revenue or LOI; MPS discussion link |
| March–May | Hosted pull-request checks for private repositories (free beta); Desk's sponsored transactions so a researcher's wallet is not tied to a seal; Radar over Preprod's whole history | repositories running the Action |
| June onward | Release privacy reports for teams handling personal data; decide on an Aztec port based on demand | paying firms or teams |

The CLI, the Action, every rule and the leak zoo stay free and open source.
