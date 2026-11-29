# Astitva Solana RWA Registry

Astitva is an open-source Solana program and TypeScript SDK for recording evidence and workflow events around a fictional real-estate asset. Its three registry modules share one asset identity:

1. **Property documents** — issuer-owned assets, versioned document commitments, verifier authorization, and attestations.
2. **Private placement** — offerings, opaque offeree references, and append-only invitation, application, allotment, and withdrawal events.
3. **Rental distributions and receipts** — checked epoch totals, a Merkle receipt root, finalization, and linked corrections.

The companion [Astitva Estate application](https://github.com/iykyk-vedant/Astitva_Estate) connects issuer and verifier workflows to this protocol.

> **Scope:** A hash checks byte integrity, not document authenticity or property title. A receipt proof checks inclusion in a committed root, not payment or tax remittance. This code does not provide legal compliance, identity verification, tax calculation, bank settlement, or title transfer. Use fictional or test data only.

## Architecture

![Animated Astitva registry architecture and data flow](docs/architecture-flow.gif)

Open the [editable SVG](docs/architecture-diagram.svg), [detailed architecture image](docs/architecture-detailed.png), or [detailed SVG](docs/architecture-detailed.svg).

The current implementation uses **one Anchor program with three separated Rust modules**. This keeps the shared asset relationship enforceable without cross-program account decoding or CPI. The SDK builds transactions, fetches accounts, hashes documents, and creates/verifies receipt proofs.

```mermaid
flowchart LR
  Issuer[Issuer / registrar / verifier]
  App[Astitva Estate or another client]
  SDK[TypeScript SDK]
  Wallet[Authorized wallet signs]
  Program[One Anchor program]
  Asset[Shared AssetRegistry PDA]
  Property[Property document module]
  Placement[Private placement module]
  Distribution[Distribution and receipt module]
  Private[Private files, identity mapping, legal and tax judgments]
  Investor[Investor receipt checker]

  Issuer --> App --> SDK
  Wallet --> SDK --> Program
  Program --> Asset
  Program --> Property
  Program --> Placement
  Program --> Distribution
  Property -. asset link .-> Asset
  Placement -. asset link .-> Asset
  Distribution -. asset link .-> Asset
  Private -->|selected commitments and supplied totals| App
  Distribution -->|finalized root| Investor
  Private -->|private receipt proof| Investor
```

### Property lifecycle

```mermaid
flowchart LR
  A[Issuer creates asset] --> B[Add versioned document commitments]
  B --> C[Authorize verifier]
  C --> D[Verifier signs scoped attestation]
  D --> E[Create offering and opaque offeree refs]
  E --> F[Append invitation, application, and allotment events]
  F --> G[Create and finalize distribution epoch]
  G --> H[Investor checks receipt proof locally]
  B --> I[Add correction as a new version]
  I --> B
```

The chain enforces signers, account ownership, PDA relationships, append-only versions, placement transitions, checked arithmetic, and finalized roots. Identity mapping, source documents, title status, eligibility, legal interpretation, rental accounting, taxes, and settlement remain off-chain.

## Quick start

### Requirements

- Rust and Cargo
- Solana CLI 2.2.1
- Anchor CLI 0.31.1
- Node.js 22 and pnpm 10.20.0
- On Windows, use WSL 2 with Ubuntu for the Solana toolchain

Install dependencies, build the program, and run the protocol and SDK checks:

```sh
pnpm install --frozen-lockfile
anchor build
anchor keys sync
anchor build
anchor test
pnpm test:unit
pnpm typecheck
```

The first build creates a local program keypair. `anchor keys sync` updates the declared program address to match that keypair; the second build produces the matching artifact. `anchor test` starts a local validator and runs the Anchor integration suite.

### Run the fictional lifecycle locally

Start the local validator with the built program:

```sh
solana-test-validator --reset \
  --bpf-program target/deploy/indian_rwa_registry-keypair.json \
  target/deploy/indian_rwa_registry.so
```

In another terminal, use the configured wallet and run:

```sh
anchor run showcase
```

This creates a fictional asset, two valuation versions, verifier and registrar permissions, placement events, and a distribution epoch. It prints a valid receipt proof and a tampered proof result. All created identifiers and keypairs are for local testing.

To verify a receipt proof without a wallet or validator, run the checked-in TypeScript example:

```sh
cd sdk/examples/receipt-proof
npm ci
npm start
```

## SDK

The published package is [`astitva-solana-rwa-sdk`](https://www.npmjs.com/package/astitva-solana-rwa-sdk):

```sh
npm install astitva-solana-rwa-sdk
```

The SDK provides typed registry transactions and account fetchers, PDA helpers, document hashing, canonical receipt encoding, Merkle tree/proof creation, and local proof verification. Use `bigint` for on-chain `u64` amounts and an ES2020-or-newer TypeScript target. See the [SDK guide](sdk/README.md) and [API reference](sdk/API.md).

## Devnet deployment

The currently documented devnet program address is:

```text
Bt9HpxHpiTwTg4iJpEn3hKKktakc6scc1hZNAdLKYwQs
```

Verify the live program before relying on the deployment record:

```sh
solana program show Bt9HpxHpiTwTg4iJpEn3hKKktakc6scc1hZNAdLKYwQs --url devnet
```

To deploy from a funded devnet wallet, keep the keypair outside Git and pass its path explicitly:

```sh
solana config set --url devnet
solana balance --keypair /path/to/devnet-deployer.json --url devnet
anchor build
anchor deploy --program-name indian_rwa_registry --provider.cluster devnet --provider.wallet /path/to/devnet-deployer.json
```

Review the target cluster, signer, program ID, and upgrade authority before deployment. Never commit a wallet keypair.

## Security and limitations

- Every state mutation requires the appropriate issuer, registrar, or verifier signature.
- Asset, offering, and epoch accounts are tied together through verified PDA relationships.
- Corrections append records and link to prior versions; they do not erase history.
- Identifiers should be high-entropy opaque values. Never store PAN, Aadhaar, raw identity data, private contracts, or confidential financial records on-chain.
- Offeree counts are not token-holder counts and do not implement a statutory limit.
- The optional mint link is informational; this protocol does not enforce token transfer restrictions.
- This prototype has not been audited and is not intended for real assets or funds.

Read the [architecture contracts](docs/ARCHITECTURE.md), [security invariants](docs/SECURITY.md), [design decisions](docs/DECISIONS.md), and [external dependency ledger](docs/EXTERNAL_DEPENDENCIES.md).

## License

Apache-2.0. See [LICENSE](LICENSE).
