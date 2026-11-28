# Astitva Solana RWA SDK

TypeScript helpers for the experimental Astitva Solana Anchor registry.

| | |
|---|---|
| npm package | [`astitva-solana-rwa-sdk`](https://www.npmjs.com/package/astitva-solana-rwa-sdk) |
| Current version | `0.1.1` |
| License | Apache-2.0 |
| Status | Experimental prototype |

## Install

```sh
npm install astitva-solana-rwa-sdk
```

The SDK uses JavaScript `bigint` values for on-chain `u64` amounts, so use a TypeScript target of ES2020 or newer.

## Verify a receipt proof

The `/distribution` entry point works without a wallet, RPC connection, or deployed program. Install `tsx` if you want to run this TypeScript example directly:

```sh
npm install --save-dev tsx
```

Save the following as `receipt-proof.ts`, then run `npx tsx receipt-proof.ts`:

```ts
import {
  buildDistributionTree,
  getDistributionProof,
  verifyDistributionProof,
  type DistributionReceipt,
} from "astitva-solana-rwa-sdk/distribution";

// Reproducible fictional IDs. Use fresh opaque IDs in an application.
const bytes32 = (value: number) => new Uint8Array(32).fill(value);
const receipt: DistributionReceipt = {
  programId: bytes32(1),
  asset: bytes32(2),
  epochId: 1n,
  investorRef: bytes32(3),
  gross: 10_000n,
  withheld: 1_000n,
  net: 9_000n,
  currencyCode: "INR",
  decimals: 2,
  nonce: 1n,
};

// In production, the issuer builds the tree and publishes its root on-chain.
const tree = buildDistributionTree([receipt]);
const proof = getDistributionProof(tree, 0);

// The investor verifies against the finalized epoch's on-chain root.
console.log(verifyDistributionProof(receipt, proof, tree.root)); // true

const tamperedReceipt = { ...receipt, net: 8_900n };
console.log(verifyDistributionProof(tamperedReceipt, proof, tree.root)); // false
```

The example builds its own tree so it is runnable on its own. To run the checked-in project with a lockfile, clone the repository and use `sdk/examples/receipt-proof`:

```sh
git clone --depth 1 https://github.com/iykyk-vedant/Astitva-Solana_RWA_Protocal.git
cd Astitva-Solana_RWA_Protocal/sdk/examples/receipt-proof
npm ci
npm start
```

In an application, the verifier should use the issuer-provided proof and compare it with the root fetched from the finalized epoch account. A valid proof means the receipt is included in that root; it does not prove payment, tax remittance, or that the supplied information is true.

## Connect to an Anchor deployment

Use the main package entry point for registry transactions and account reads. You need all of the following:

1. A compatible Astitva program deployed to the cluster you want to use.
2. The IDL generated for that deployment.
3. An Anchor provider with a wallet authorized to sign the requested instruction.

```ts
import { AnchorProvider, type Idl, type Wallet } from "@coral-xyz/anchor";
import { Connection } from "@solana/web3.js";
import { createRegistryClient } from "astitva-solana-rwa-sdk";

const connection = new Connection("https://api.devnet.solana.com", "confirmed");
const wallet: Wallet = yourAnchorCompatibleWallet;
const provider = new AnchorProvider(connection, wallet, { commitment: "confirmed" });
const idl: Idl = loadTheIdlForYourDeployment();
const registry = createRegistryClient({ idl, provider });

// Example: derive the asset PDA for an issuer and 32-byte opaque asset ID.
const assetAddress = registry.assetPda(wallet.publicKey, yourAssetId);
```

`loadTheIdlForYourDeployment()` and `yourAssetId` are placeholders for your app's IDL loading and ID generation. A provider does not grant authority: each transaction must be signed by the authority required by the on-chain instruction. The SDK does not deploy or host the program.

## Available helpers

- **Registry client:** `createRegistryClient`, transaction methods, account fetchers, and PDA derivation.
- **Property documents:** `hashDocument` and document registry instructions.
- **Distribution proofs:** `canonicalReceiptBytes`, `hashReceiptLeaf`, `buildDistributionTree`, `getDistributionProof`, and `verifyDistributionProof`.

See the [complete API reference](API.md) for every public export and method, the [repository README](../README.md) for the fictional end-to-end demo and build instructions, and the [security notes](../docs/SECURITY.md) for additional design limits.

## Safety and scope

- This package is an experimental prototype, not an audited production protocol.
- Use fictional or test data only. Never put personal data, identity documents, tax IDs, confidential contracts, or live payment details on-chain.
- Hashes verify bytes; they do not prove document authenticity or legal title.
- Offeree counters are administrative records, not token-holder counts or statutory eligibility decisions.
- Distribution records do not calculate tax, settle payments, or prove tax remittance.
- Legal and tax decisions must be made off-chain by qualified professionals.
