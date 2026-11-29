# Tell Desk: disclosure and grades on Midnight

[Back to the README](../README.md). The contract and its own README: [`desk/`](../desk), [`desk/README.md`](../desk/README.md).

Finding a leak is half the job; telling the team without telling everyone else is the other half. [**Tell Desk**](../desk) is a Compact contract for private, provable responsible disclosure, and the on-chain registry of Tell's grades.

- **Seal.** A researcher seals a finding. The public ledger keeps `persistentCommit({digest, project}, nonce)` as the report id, a researcher tag that differs on every report, and the time. Not the content, not the project, not the researcher.
- **Acknowledge and fix.** The maintainer proves in zero knowledge that they hold a credential registered for the project the sealed report is about (a Merkle membership proof) and that they hold this report's opening. The chain shows that one of the registered maintainers answered (the version 2 demo registers five credentials, so an answer hides among five; with one it would say who); not which one, not which project. Tell registers a credential from the maintainer's key (a hash of their secret) and the project it checked off chain; the circuit builds the leaf, so a credential checked for one project works for no other.
- **Reveal.** After the fix, or after a 90-day embargo, either side opens the seal. Anyone with the published text can check it against the digest: the finding existed, in this form, when it was sealed.
- **Grades.** Tell's attester key records `code hash → grade, rules version, scan`; a wallet computes the code hash from any contract's state and reads the grade. Maintainers can publish their own, stored apart, flagged as self-reported, and keyed by code hash and project, so no project can take another's slot.

## Public ledger and private state

Midnight gives every contract two ledgers: the public one everyone replicates, and private state that stays on each user's device and enters only as witnesses to proofs. Desk puts on the public ledger only what someone must be able to check without trusting anyone.

| Data | Where | Why |
|---|---|---|
| Report text | nowhere on chain; only its SHA-256, and only after reveal | the content is the secret |
| Report digest, project id, nonce | researcher's and maintainer's private state; public only on reveal | the opening of the seal |
| Report id = `persistentCommit({digest, project}, nonce)` | public | hiding and binding: the receipt that proves priority |
| Researcher secret | researcher's private state | authorship |
| Researcher tag = `persistentHash("tell-desk:researcher", secret, id)` | public | lets the researcher retract without a stable identifier: every report's tag differs |
| Maintainer secret | maintainer's private state | the credential |
| Maintainer key = `persistentHash("tell-desk:maintainer-key", secret)` | the maintainer and Tell, off chain | what Tell checks against the repository and registers |
| Credential leaf = `persistentHash("tell-desk:maintainer", key, project)` | public, as a Merkle tree leaf | built by the circuit; hides the key and the project |
| Merkle path | maintainer's device | a witness; only the root it leads to is disclosed |
| Status, seal time, last change | public | the point of the desk: anyone can see a report was answered and fixed |
| Grades | public | a registry wallets read |

## Every `disclose()`, justified

| Circuit | `disclose(…)` | Why it is safe |
|---|---|---|
| constructor | attester hash, embargo length | configuration, public on purpose |
| `stamp` (seal, acknowledge, fix, retract) | `now` | the block already says when; the contract asserts `now ≤ block time < now + 2 h` |
| `proveMaintainer` | `merkleTreePathRoot(path)` | every maintainer proving against the current tree gets the same root |
| `seal` | the report id | a commitment with a fresh 32-byte nonce: hiding even to someone who guesses the text and project |
| `seal` | the researcher tag | keyed by a 256-bit secret and different per report: unlinkable |
| `acknowledge`, `markFixed`, `retract` | `id` | an argument that is public already |
| `reveal` | `id`, opening | the reveal step of a commit-reveal |
| `registerMaintainer` | credential leaf | a hash of the maintainer key and the project; both stay private inputs |
| `attest`, `selfGrade` | code hash, grade, rules, scan | a public registry; a self-report names its project |
| `handOver` | proposed attester hash | configuration; it takes effect when the proposed key accepts |

No branch depends on a secret. Tell scans Desk at grade **A** (11 circuits, 26 findings, all info: arguments written on purpose), and CI fails if anything at low or above appears. The attacker tests in [`desk/test`](../desk/test) read only public data (ledger state and every transaction's public transcript) and show that two reports by one researcher share no public value, that the digest and the project id appear nowhere before the reveal, and that two acknowledgements by one maintainer share only the tree root every maintainer uses. Threat model and what Desk does not hide (timing, the submitting wallet): [`desk/README.md`](../desk/README.md).

## Desk on Preprod

Version 2 was deployed on November 7, 2026 with the house wallet and has run the whole demo lifecycle, 17 transactions: five maintainer credentials (one per public repository of Tell's author, so an acknowledgement hides among five), four sealed reports (three leak-zoo findings, plus one report that commits to the digests of the 12 outreach notes Tell sent that day), two acknowledgements, a fix and a reveal (the ballot finding: anyone can now check its text against the seal on [/desk](https://tell-midnight.vercel.app/desk)), and four grades: leaky ballot F, fixed ballot B and Desk A attested by Tell, plus Desk's own self-reported A. The addresses are in [Live contracts](../README.md#live-contracts-on-midnight-preprod). Version 1 (`c3b70e8e…f88943d6`, three transactions) is kept for history.

## Tell Desk v2 transactions on Preprod

Tell Desk v2 transactions: register maintainer 1 `008fa8523a2e4940930e901896cfa9bf6c436ec0bd043f258ed3677e1b658d0607`, register maintainer 2 `00b6be89732e476dc1f9b80967102614fa61160c5c647522f970ec3fd14c94865a`, register maintainer 3 `002e0eb00a6ddd7f642e2c205c9c24ff4980a2a088ed90c53c2cf832f6b6e771c7`, register maintainer 4 `00093198adb90f5807b0cc9844c5c5506a7e39f3f1d653bc2e98b94bd736f7285c`, register maintainer 5 `00d923c5fcf572f0cbe2d649095dfb892f9ccb6c7dc193fb1d51329549f4f782c9`, seal ballot `00ca166d8bca33b02450df6499a51513628f1d418e4d847a47f0bab798c30ea248`, seal board `005c871dc0df0a64fb9f36573aa9e71a15a1a60f0ab031def62c76862f8fcc574e`, seal vault `0092665437b3e79977ebf02d114188a909edfc65d465fd3427c4466656b28877cf`, seal outreach bundle `00d1cc9d329d54e2dcf9fdb043915f876e7bc11feab4128bca402a44e32c3b78b3`, acknowledge ballot `0060d056fccd1e37e2a7b4fc196a266ba34f4a63c8258c89a840b32788fc944b6b`, acknowledge board `007a4f4fd95d38b0b051430031d079f8c8e461e4e928a99008581f77222a5c0cc4`, fix ballot `00f3434da35867c02d79ad297a5d6dee4261681051f30f9a6bf74c6db0356a9390`, reveal ballot `00097286ddf02bee2df37244ba0945929538f996d4eb016a63af14713732f56b29`, attest ballot-leaky `00f0a2a040003de81a7aeaf4abc42822791b08cb9e955b76e977a764d86f5ef1ee`, attest ballot-fixed `0092d90a54c1638deaeb7ac5fc44a38806d869dcf991f26ff5c4e4eb307813462d`, attest tell-desk `0012e98d7e08d086a7844d8f25c18d40819d82e2b89d4b4a7aac9a7635cab4f1c9`, self-grade tell-desk `00a4535a499c9b86bc8ee92a83ce72b22deae45280202f3b02f37b7a9a7da69fa2`.

The step names above (seal ballot, seal board, seal vault, the outreach bundle) and the contract names beside the grades are Tell's own labels for its demo reports, kept in the deployment record ([`web/data/desk-deployment.json`](../web/data/desk-deployment.json)). The chain stores none of them: a report on Desk is a commitment, a per-report tag, times and a status, and a grade is keyed by code hash. [/desk](https://tell-midnight.vercel.app/desk) shows the labels and says where they come from.

Reading Desk from the site: Preprod moved to Ledger 9 and, from about November 9, served contract state in a format the site could not decode. Since commit [`a7aa608`](https://github.com/RohanGlitched/tell/commit/a7aa608) (November 29) the site reads the state straight from the indexer and decodes it with `@midnight-ntwrk/compact-runtime` 0.21. Desk was not redeployed and its code hash is unchanged.
