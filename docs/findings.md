# What Tell finds, and how

[Back to the README](../README.md).

## What it finds

| Line | Compiler | Tell |
|---|---|---|
| `disclose(hash(vote))` | accepted | 2 bits once asserted below four; four guesses recover it |
| `disclose(hash(id, salary))` | accepted | `id` is public in the same call; the salary falls to brute force |
| `if (disclose(bid >= reserve)) a.insert(t) else b.insert(t)` | accepted | which set was written shows the bid's side |
| `posts.insert(n, disclose(hash(key)))` | accepted | the same tag on every post: one identified post unmasks all |
| `owner = disclose(degradeToTransient(sk))` | accepted | a cast, not a hash: the key is on the ledger |
| `receiveUnshielded(color, disclose(bidAmount()))` | accepted | a sealed bid paid in the clear is the bid |

| Finding | Severity | Example |
|---|---|---|
| Guessable hash | critical / high | `ballots.insert(tag, persistentHash(choice))` after `assert(choice < 4)`: 2 bits, four guesses |
| Secret in the clear | critical / high | `owner = disclose(secretKey())`; a value hashed as a key in one circuit and written raw in another |
| Public value used as a private key | critical | `accountId = disclose(id); encKey = disclose(ecMulGenerator(id))`: the published id is the encryption key's private scalar |
| Secret-dependent branch | medium | writing `qualified` or `belowReserve` depending on a hidden bid; count leaks in fixed-size loops; a branch that decides which contract is called |
| Same tag on every action | medium | every post stores `hash(memberKey)`, so one identified post unmasks the rest |
| Private value as a public token amount | medium | `receiveUnshielded(color, disclose(bidAmount()))`; also minted amounts and the amount fields of standard events |
| Shielded coin with a public nonce | medium / low | `mintShieldedToken(d, 100, evolveNonce(n, ledgerNonce), left(ownPublicKey()))`: nonce, color and amount are public, so anyone with a list of wallet keys can tell who received the coin |
| Wallet key published | medium | `ownPublicKey()`, or a `ZswapCoinPublicKey` from private state, stored or emitted, names the wallet |
| Private bytes or personal data in the clear | medium | a seed or private key written as-is; a salary or a location written to a map |
| Membership shown by a lookup | medium | `assert(members.member(disclose(hash(key))))`: the lookup key is public, so every "anonymous" claim names its member |
| Linkable tag | low / info | the same `hash(sk)` in register, commit and reveal; a key tag with no domain separator and no contract address, the same in any contract that hashes the secret this way |
| Published value / yes-no fact | info | values written on purpose, listed so nothing is hidden |
| Value returned from a circuit | low / info | a secret returned to the DApp: it leaves the proof, but it is not on chain (see Limits) |

These apply wherever a value becomes public: ledger writes, **the constructor** (the initial state, readable the moment the contract is deployed), **events** (`emit`, Ledger 9) and **cross-contract call arguments** (Ledger 9).

Grades run from A (nothing above info) to F (anything critical). Severity follows what is revealed:

- `assert(x < N)` bounds a value to log2(N) bits, so a vote among four candidates is 2 bits, whatever its type.
- A hash whose other inputs are already public counts only its private part: `hash(tag, vote)` with `tag` on the ledger is a hash of the vote.
- Circuit arguments are as private as witnesses in Compact, but usually carry public inputs, so they rank one step lower; a hash of a small argument is still high. An argument written as `disclose(arg)` is public on purpose.
- A branch is not reported when every operation it touches looks the same on both paths, when the value is published anyway, or (as low) when nothing in the circuit identifies the caller: a public tally of anonymous votes.
- Officer keys set once (`owner`, `authority`) and access checks against them are low: that is the usual admin design.

## How it works

1. **Runs the real Compact compiler** with `--trace-passes --skip-zk`, matched to the contract's `pragma`, preferring 0.31.1 and falling back through 0.36, 0.35, 0.34, 0.30 and 0.29. Ledger 9 contracts (events, contract calls) declare `pragma language_version >= 0.25`, which 0.31.1 does not accept, so they go to 0.36.
2. **Reads the compiler's own `reduce-to-circuit` form**: helpers inlined, loops unrolled, every step a guarded binding. The constructor is not proved, so it never reaches that pass; Tell takes it from `drop-safe-casts` and lowers it to the same form. Compilers before 0.31, and 0.36, print some forms differently; Tell normalises all of them.
3. **Traces every witness result and circuit argument** through hashes, commitments, casts, comparisons, struct fields and branches to every public ledger operation, event and contract call, counting how many unknown bits survive.
4. **Grades and reports** as text, JSON or SARIF, with the line, the public transcript of each circuit and the fix.
5. **Verifies fixes.** For each finding at medium or worse it tries the rewrite the zoo's fixed contracts use, compiles the patch with the same compiler and scans it again; only patches that compile, remove the finding and add nothing at medium or worse are offered.

Tell starts where `disclose()` stops. It works on the compiler's own output, so it complements the compiler instead of competing with it, and could run as one of its passes.
