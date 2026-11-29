# Astitva: Solana RWA Registry

Astitva is an experimental, open-source Solana Anchor program and TypeScript SDK for recording evidence and events around a fictional real-estate asset lifecycle. The Next.js demo app is maintained separately in [Astitva Estate](https://github.com/iykyk-vedant/Astitva_Estate).

**Use it to explore:** property document commitments, private-placement administration, and distribution receipt proofs.

**Do not use it for:** real property, investor identity, legal compliance decisions, tax calculations, or live payments.

> The demo data is fictional. A hash proves byte integrity, not authenticity or title. A receipt proof proves inclusion in a supplied Merkle root, not that money was paid.

## Try the TypeScript SDK

Install the published package:

```sh
npm install astitva-solana-rwa-sdk
```

You can build and verify distribution receipt proofs without a wallet, Solana RPC, or deployed program. Run the complete TypeScript example from the repository root:

```sh
cd sdk/examples/receipt-proof
npm ci
npm start
```

It prints `Valid proof: true` and `Tampered receipt: false`. The example uses fixed fictional values; use fresh opaque IDs in applications. See the [SDK guide](sdk/README.md) and [API reference](sdk/API.md) for integration details.

## What the protocol records

- **Property documents:** issuer-owned asset records, append-only document versions, and verifier authorization and attestations.
- **Private placement:** offerings, opaque offeree references, registrar permissions, and append-only lifecycle events.
- **Rental distributions:** immutable distribution epochs, arithmetic checks, Merkle receipt roots, and linked corrections.

These are three logically separated modules in one Anchor program. The SDK provides client transaction helpers, account fetchers, document hashing, and Merkle proof creation and verification.

## Run the fictional demo locally

### Requirements

- Rust and Cargo
- Solana CLI 2.2.1 and Anchor CLI 0.31.1
- Node.js 22 and pnpm 10.20.0
- On Windows, use WSL 2 with Ubuntu for the Solana toolchain

Install dependencies and build/test the project:

```sh
pnpm install --frozen-lockfile
anchor build
anchor keys sync
anchor build
anchor test
pnpm test:unit
pnpm typecheck
```

On a fresh checkout, the first build creates a local program keypair. `anchor keys sync` aligns the declared program address with that keypair; the second build creates the matching artifact. `anchor test` starts a local validator and runs the integration suite.

Start a local validator with the built program:

```sh
solana-test-validator --reset \
  --bpf-program target/deploy/indian_rwa_registry-keypair.json \
  target/deploy/indian_rwa_registry.so
```

In another terminal, run the fictional lifecycle:

```sh
anchor run demo
```

The demo creates a synthetic property, records two document versions, processes eight opaque offeree references, and creates a distribution epoch. It checks a valid receipt proof and a tampered one. The proof demonstrates inclusion in the committed root only; it does not demonstrate payment.

## Deploy to Solana devnet

The program uses Anchor 0.31.1 and Solana CLI 2.2.1. Its deployment was verified on Solana devnet on November 29, 2026:

```text
Program: Bt9HpxHpiTwTg4iJpEn3hKKktakc6scc1hZNAdLKYwQs
Cluster: Solana devnet
Status: Deployed and executable
Verified slot: 527451340
Upgrade authority: BmM1NWRBES6orjxvDJZxKLZ17WsYF2UxXRAw7f9R3UN6
Deployment transaction: 5vyjMGyDjqnKQNaVG8JPDHeijECApnT8GnDQz3GvWnWbZ7u9dQKsz7DQKhk2z5AAy4W3jwv1aaULhTZGQAviaSqJ
```

[View the deployed program on Solana Explorer](https://explorer.solana.com/address/Bt9HpxHpiTwTg4iJpEn3hKKktakc6scc1hZNAdLKYwQs?cluster=devnet) · [View the deployment transaction](https://explorer.solana.com/tx/5vyjMGyDjqnKQNaVG8JPDHeijECApnT8GnDQz3GvWnWbZ7u9dQKsz7DQKhk2z5AAy4W3jwv1aaULhTZGQAviaSqJ?cluster=devnet)

The private program keypair is intentionally excluded from Git. Keep a secure backup of `target/deploy/indian_rwa_registry-keypair.json`; it must derive the program address above. Never send or commit this file. A separate deployer wallet pays for deployment and becomes the program's upgrade authority.

After installing the pinned toolchain and funding the deployer wallet with devnet SOL, build and deploy from the repository root:

```sh
solana config set --url devnet
solana address --keypair /path/to/devnet-deployer.json
solana balance --keypair /path/to/devnet-deployer.json --url devnet
anchor build
anchor deploy --program-name indian_rwa_registry --provider.cluster devnet --provider.wallet /path/to/devnet-deployer.json
solana program show Bt9HpxHpiTwTg4iJpEn3hKKktakc6scc1hZNAdLKYwQs --url devnet
```

Check that the wallet is the intended upgrade authority and has enough devnet SOL before deploying or upgrading. The current program binary is 462,792 bytes. Deployment requires rent for the program account, transaction fees, and a temporary buffer account, so leave a margin above the program-account rent estimate. Verify each deployment with `solana program show` and keep this record current if the program is upgraded.

Confirm that the program is executable on devnet before claiming a deployment. The address is not evidence of deployment by itself.

## Security and limitations

- Use fictional or test data only. Never store identity documents, personal data, tax IDs, private contracts, or live payment information on-chain.
- A document hash verifies bytes; it does not prove the document is authentic or establish property title.
- Verifier attestations are attributed claims, not independent legal findings.
- Offeree counts are not token-holder counts and do not implement a statutory offering limit.
- Distribution records do not calculate tax or prove bank settlement or tax remittance. Legal and tax determinations remain off-chain.
- This prototype is not audited or intended for production assets or real funds.

Read the [architecture](docs/ARCHITECTURE.md), [security notes](docs/SECURITY.md), [decisions](docs/DECISIONS.md), and [external dependency ledger](docs/EXTERNAL_DEPENDENCIES.md).

## License

Apache-2.0. See [LICENSE](LICENSE).
