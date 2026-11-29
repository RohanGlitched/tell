# fast-sync (third-party code)

The files in this folder are vendored from the `packages/fast-sync` package of Midnight's examples repository, [midnightntwrk/midnight-examples](https://github.com/midnightntwrk/midnight-examples), copied in October 2026. They are licensed under the Apache License 2.0, the same license as Tell; the upstream license is at [midnight-examples/LICENSE](https://github.com/midnightntwrk/midnight-examples/blob/main/LICENSE). Each file starts with a line saying where it came from. `dedup.ts` was itself ported by the upstream authors from the moth-wallet project, as its header says.

Tell uses this code only to build and restore the house wallet that deploys and drives its demo contracts on Midnight Preprod ([`../house.ts`](../house.ts), [`../../scripts`](../../scripts)). It is not part of the analyzer, the Action or the website.

## What Tell changed

- `fast-wallet.ts`: the wallet facade proves its own DUST spends in WASM, so no proof server is needed, and it can resume from the wallet's own saved state (`serializeState`) instead of a preseed reference. Both changes are marked "Tell" in the file.
- `config.ts`: Preprod is reached through Blockfrost. The project id is read from `BLOCKFROST_PROJECT_ID` and added to each endpoint URL, and `redactUrl` strips it before anything is logged. Never commit the id.
- The pointers to upstream's `FAST-SYNC.md`, which this repository does not include, now point here.

## How the pieces fit

- `resolve.ts`, `test-wallet.ts`, `types.ts`: which wallet a script runs as, from seeds in environment variables. Upstream makes those with `yarn wallets:new`; Tell's scripts use the house wallet instead.
- `reference-bundle.ts`, `preseed.ts`: restore a new wallet from a reference that was synced once to the chain tip, instead of walking the chain from genesis. A reference or saved state is valid only on the indexer that produced it, because Blockfrost numbers ledger events differently from Midnight's own indexer.
- `fast-wallet.ts`, `dedup.ts`: assemble the wallet facade from the restored sub-wallets, with a client-side workaround for an off-by-one in the shielded and DUST sync.
- `submission.ts`, `funding.ts`, `local-funding.ts`: submit transactions with retries, and check or move funds and DUST registration.
