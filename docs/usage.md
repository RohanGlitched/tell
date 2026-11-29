# Using Tell

[Back to the README](../README.md).

## On the web

[tell-midnight.vercel.app/scan](https://tell-midnight.vercel.app/scan): paste a contract or a GitHub repository. The report shows each finding with the bits revealed, the public transcript of each circuit, and the verified fix with a before-and-after re-scan. Share it as a link (the contract travels inside the link; nothing is stored) or download it as JSON, SARIF or Markdown. Put your grade in a README with `https://tell-midnight.vercel.app/api/badge/<owner>/<repo>`. The sample buttons (the zoo contracts, Midnight's current Voting example and the retired election example) answer from scans made ahead of time by the same engine and compilers, and the report labels them as precomputed samples; anything you paste or edit is compiled live.

## On the command line

```bash
compact update 0.31.1 && compact update 0.36.0     # Midnight's compiler manager
npm ci
npx tsx engine/src/cli.ts path/to/contracts                      # readable report
npx tsx engine/src/cli.ts . --json                               # machine-readable
npx tsx engine/src/cli.ts . --sarif tell.sarif --fail-on high    # for CI
npx tsx engine/src/cli.ts path/to/contracts --fix-dry-run        # verified fixes as a diff
npx tsx engine/src/cli.ts path/to/contracts --fix                # apply them and scan again
```

On the leaky ballot from the zoo, `--fix` wraps the stored hash in a `persistentCommit` with a fresh nonce from a new witness named after the field (`persistentCommit<Bytes<32>>(choiceHash(c), ballotsNonce())`, plus `witness ballotsNonce(): Bytes<32>;`) and the grade goes from F to B. When the contract already declares a salt witness that nothing calls, or one named for the same field, Tell reuses it instead of adding one, so the fix is a single line; on the demo ballot in pull request [#1](https://github.com/RohanGlitched/tell/pull/1) it is `ballots.insert(tag, disclose(persistentCommit<Bytes<32>>(choiceHash(c), ballotSalt())));`. The vault goes from F to A (checked in [`engine/test/fix.test.ts`](../engine/test/fix.test.ts)). Seven leaky zoo contracts (the original five, the card room and the inspection record) get a verified fix, and the zoo's attacks recover nothing from the patched contracts ([`zoo/test/autofix.test.ts`](../zoo/test/autofix.test.ts), [`zoo/test/industry.test.ts`](../zoo/test/industry.test.ts)). Where no rewrite is safe (a wallet key used as an identity, a token amount), Tell says so and gives the manual fix.

## In CI, with pull-request review

```yaml
permissions:
  contents: read
  pull-requests: write    # inline review comments
  security-events: write  # findings in code scanning
steps:
  - uses: actions/checkout@v4
  - uses: RohanGlitched/tell@v1
    with:
      path: contract
      fail-on: high
      # compact-version: '0.36.0'   # for Ledger 9 contracts (events, contract calls); 0.31.1 by default
```

Findings go to GitHub code scanning on the line that leaks. On a pull request, Tell comments on the changed lines with what is revealed in bits and, when the patch fits inside the diff, a **Commit suggestion** button for the verified fix. Re-runs edit their own comments instead of piling up new ones. See it on a real pull request: [#1](https://github.com/RohanGlitched/tell/pull/1) adds a ballot that stores a hash of each vote, and Tell's review is on it. Inputs, permissions, fork behaviour and a workflow to copy: [docs/action.md](action.md), [`examples/tell-pr-review.yml`](../examples/tell-pr-review.yml).

## In VS Code

The [extension](../vscode) marks leaking lines on open and save, shows the fix on hover and in a quick fix, and puts the grade in the status bar. Download [`tell-vscode-1.2.0.vsix`](https://github.com/RohanGlitched/tell/releases/download/v1.2.0/tell-vscode-1.2.0.vsix) from the [v1.2.0 release](https://github.com/RohanGlitched/tell/releases/tag/v1.2.0), or build it with `npm run package -w vscode` (`vscode/dist/tell-vscode.vsix`); on Windows, install it in a WSL window, next to the compiler. Not on the Marketplace yet.

## In a coding agent (MCP)

The [MCP server](../mcp) gives Claude Code, Claude Desktop, Cursor or VS Code agent mode three tools: `tell_scan`, `tell_check_fix` (grade before and after an edit) and `tell_explain_rule`, plus a `privacy-review` prompt that scans, fixes and re-checks until the grade is A.

```bash
npm run build -w mcp
claude mcp add tell -- node /path/to/tell/mcp/dist/server.js
```

Not published to npm yet.

## Marking intended disclosures

Some disclosures are the point. Mark the line once and Tell stops reporting it, everywhere:

```compact
seeds.insert(slot, s); // tell:allow published
```

## Declared intent (`tell.json`)

Tell guesses intent from shape and names. Where you know better, say so once in a `tell.json` (or `.tellrc.json`) next to your contracts or at the repository root; the CLI, the Action and the MCP server pick up the nearest one (`--policy <file>` to choose one, `--no-policy` to ignore them):

```json
{
  "witnesses": { "deviceKey": "secret", "now": "public" },
  "arguments": { "vote.choice": "secret" },
  "circuits": { "enroll": { "once": true }, "check": { "caller": "identified" } },
  "intended": [{ "kind": "published", "field": "winner", "reason": "the draw result is public" }],
  "exclude": ["test/fixtures/**", "examples/**/*-leaky*"]
}
```

- `secret`: private data whatever its name (published in the clear it is a secret leak; an argument ranks like a witness). `public`: an observer knows it already, so it adds nothing to a hash.
- `once`: each holder runs the circuit once (an enrolment), so the tag it stores does not line up repeated actions.
- `caller`: `identified` when transactions can be tied to their sender outside the circuit; branches and membership lookups then rate as for an identified caller. The default, `anonymous`, is what Midnight gives by itself (see Limits).
- `intended`: findings that match are kept in the JSON and SARIF, marked suppressed with the reason. `files` holds per-file overrides. A typo is an error, never a silent no-op.
- `exclude`: globs of contracts a directory scan leaves out, such as deliberately leaky examples and test fixtures. Paths are relative to the `tell.json`; `*` matches within a folder, `**` any number of folders, `?` one character. The CLI (`tell .`), the Action, the MCP server and the website's repository scan and badge all honour it, and the CLI prints how many contracts it left out and which file excluded them. A contract named directly (`tell path/to/file.compact`) is still scanned, and `--no-policy` turns the list off. Tell's own [`tell.json`](../tell.json) excludes its leaky zoo contracts, the benchmark cases and the engine's test fixtures, so the repository's badge grades its real contracts.
