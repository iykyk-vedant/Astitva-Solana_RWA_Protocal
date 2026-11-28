# Verify a receipt proof

This small TypeScript project demonstrates Astitva's distribution Merkle proof helpers. It runs locally with fictional data and needs no wallet, Solana RPC endpoint, or deployed program.

## Run it

Requirements: Node.js 20 or newer and npm.

```sh
npm ci
npm start
```

Expected output includes:

```text
Valid proof: true
Tampered receipt: false
Root (hex): ...
```

The example builds a tree and proof from one fictional receipt so you can run it in isolation. A production verifier should receive the receipt and proof privately and verify them against the root fetched from the finalized on-chain distribution epoch.

This verifies inclusion in a committed root only. It does not prove that money was paid, tax was remitted, legal title exists, or the issuer's data is true. Do not use personal identity or financial data in the example.

See the [complete SDK API reference](../../API.md) and [package guide](../../README.md).
