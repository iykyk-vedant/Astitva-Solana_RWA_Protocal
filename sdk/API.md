# Astitva SDK API reference

This reference covers the public exports of `astitva-solana-rwa-sdk` version 0.1.3. It describes the current experimental client; the deployed Anchor program remains the authority for account constraints and state transitions.

## Import paths

```ts
import {
  createRegistryClient,
  deriveRegistryAddresses,
  hashDocument,
} from "astitva-solana-rwa-sdk";

import {
  buildDistributionTree,
  canonicalReceiptBytes,
  getDistributionProof,
  hashReceiptLeaf,
  verifyDistributionProof,
  type DistributionProof,
  type DistributionReceipt,
} from "astitva-solana-rwa-sdk/distribution";
```

`DistributionProof` is exported by the `/distribution` subpath. The root entry point exports the other functions and the `DistributionReceipt` and `DistributionTree` types.

## Common conventions

- `PublicKey` and `Signer` come from `@solana/web3.js`; `Idl` and `Provider` come from `@coral-xyz/anchor`.
- Identifiers and commitments are `Uint8Array` values. Asset IDs, document keys, hashes, and opaque investor references are 32 bytes unless stated otherwise.
- Amounts and protocol `u64` values use JavaScript `bigint`, in the smallest unit of the named currency. Configure TypeScript for ES2020 or newer.
- All transaction methods return `Promise<string>` containing the confirmed transaction signature returned by Anchor's `.rpc()`.
- The provider wallet must sign and hold the role required by the instruction. Optional `signers` add web3.js signers; they do not grant authority.
- Do not use actual personal, identity, property-title, tax, or payment data with this prototype.

## Document hashing

### `hashDocument(bytes)`

Hashes local document bytes with protocol domain separation and returns a 32-byte SHA-256 commitment. It does not upload the document or prove authenticity, legal title, or correctness.

```ts
const commitment = hashDocument(new Uint8Array(await file.arrayBuffer()));
```

| Parameter | Type | Meaning |
|---|---|---|
| `bytes` | `Uint8Array` | Exact document bytes to hash. |

## Distribution proof helpers

These functions run locally and need no provider, RPC connection, or wallet.

### `DistributionReceipt`

| Field | Type | Meaning |
|---|---|---|
| `programId` | `Uint8Array` (32 bytes) | Registry program public key bytes. |
| `asset` | `Uint8Array` (32 bytes) | Asset public key bytes. |
| `epochId` | `bigint` | Distribution epoch ID (`u64`). |
| `investorRef` | `Uint8Array` (32 bytes) | High-entropy opaque reference; never raw identity data. |
| `gross` | `bigint` | Receipt gross amount in smallest currency units (`u64`). |
| `withheld` | `bigint` | Receipt withheld amount (`u64`). |
| `net` | `bigint` | Must equal `gross - withheld`. |
| `currencyCode` | `string` | Three uppercase ASCII letters, such as `INR`. |
| `decimals` | `number` | Integer from 0 to 255. |
| `nonce` | `bigint` | Receipt nonce (`u64`) to distinguish commitments. |

### `canonicalReceiptBytes(receipt)`

Returns the versioned, domain-separated canonical byte encoding used for a receipt leaf. Throws if field lengths, amount ranges, currency code, decimals, or net arithmetic are invalid.

### `hashReceiptLeaf(receipt)`

Returns the 32-byte SHA-256 leaf hash for a receipt. Applies the receipt leaf prefix and canonical encoding.

### `buildDistributionTree(receipts)`

Builds a Merkle tree and returns `{ leaves, root }` as `DistributionTree`. Rejects an empty array, duplicate receipt commitments, or invalid receipt fields. The `leaves` array contains 32-byte hashes in input order; `root` is the 32-byte set root.

```ts
const tree = buildDistributionTree(receipts);
```

### `getDistributionProof(tree, leafIndex)`

Returns a `DistributionProof` for a leaf position. `leafIndex` is zero-based and must be within `tree.leaves`.

`DistributionProof` fields:

- `leafIndex: number` — zero-based leaf position.
- `leafCount: number` — total leaves represented by the proof.
- `siblings: Uint8Array[]` — ordered 32-byte sibling hashes.

### `verifyDistributionProof(receipt, proof, expectedRoot)`

Returns `true` if the receipt and proof produce `expectedRoot`; otherwise returns `false`. Malformed proof shapes, wrong roots, altered receipt fields, and cross-epoch receipt data fail verification. The expected root should be fetched from the intended finalized epoch account; a proof does not demonstrate payment or tax remittance.

### `DistributionTree`

- `leaves: Uint8Array[]` — ordered receipt leaf hashes.
- `root: Uint8Array` — 32-byte set root.

## Registry client setup

### `new RegistryClient(idl, provider)` and `createRegistryClient({ idl, provider })`

Both create a `RegistryClient` around the supplied compatible Anchor IDL and provider. Prefer the factory in application code. `idl` is the IDL generated for the Astitva program deployment being used; `provider` supplies the connection and wallet. The SDK does not deploy the program or fetch its IDL for you.

`RegistryClient.program` is also exposed as a readonly low-level property for advanced Anchor use. Its dynamic type is an implementation detail; prefer the documented typed methods where possible.

### `deriveRegistryAddresses(programId, assetId, issuer)`

Returns `{ asset }` with the asset PDA derived from the program ID, issuer public key, and 32-byte `assetId`. Use a matching deployed program ID and network.

### `RegistryClient` PDA derivation methods

Each method returns a web3.js `PublicKey`. The client derives addresses using its configured program ID.

| Method | Parameters |
|---|---|
| `assetPda(issuer, assetId)` | Issuer `PublicKey`; 32-byte asset ID. |
| `documentPda(asset, documentKey, version)` | Asset `PublicKey`; 32-byte document key; version `bigint` (`u64`). |
| `verifierAuthorizationPda(asset, verifier)` | Asset and verifier public keys. |
| `attestationPda(document, verifier)` | Document and verifier public keys. |
| `registrarAuthorizationPda(asset, registrar)` | Asset and registrar public keys. |
| `offeringPda(asset, offeringId)` | Asset public key; 32-byte offering ID. |
| `offereePda(offering, offereeRef)` | Offering public key; 32-byte opaque offeree reference. |
| `offereeEventPda(offeree, index)` | Offeree public key; event index (`u32`). |
| `epochPda(asset, epochId)` | Asset public key; epoch ID (`bigint`, `u64`). |
| `correctionPda(epoch, index)` | Epoch public key; correction index (`u32`). |

## Registry transactions

All methods below are `RegistryClient` methods. Each mutation returns a transaction signature and may reject if account relationships, authorization, or program state checks fail.

### Property and verifier methods

| Method | Input | Purpose / requirements |
|---|---|---|
| `createAsset(input)` | `{ issuer, assetId, metadataCommitment, mint?, signers? }` | Creates an issuer-owned asset. `assetId` and `metadataCommitment` are 32 bytes. `mint` is an optional informational `PublicKey` or `null`. Issuer signs. |
| `addDocumentVersion(input)` | `{ issuer, asset, documentKey, version, documentType, documentHash, manifestHash, previousDocument?, signers? }` | Appends a document version. Key and hashes are 32 bytes; version is `bigint`; `previousDocument` is the preceding version account or `null`. Issuer signs. |
| `authorizeVerifier(input)` | `{ issuer, asset, verifier, scope, signers? }` | Authorizes a verifier for selected document categories. `scope` is a non-zero `u8` bitmask: bits 0–5 correspond in order to `titleSearch`, `valuation`, `spvEvidence`, `reraRecord`, `leaseStatement`, `other`. Issuer signs. |
| `revokeVerifier(input)` | `{ issuer, asset, verifier, signers? }` | Revokes current verifier authorization; historical attestations remain records. Issuer signs. |
| `attestDocument(input)` | `{ verifier, asset, document, reviewCommitment, outcome, signers? }` | Adds a verifier attestation. `reviewCommitment` is 32 bytes; `outcome` is `"reviewed"` or `"needsCorrection"`. Verifier signs and must be authorized for the document category. |

`DocumentTypeName` is the union `"titleSearch" | "valuation" | "spvEvidence" | "reraRecord" | "leaseStatement" | "other"`.

### Registrar and offering methods

| Method | Input | Purpose / requirements |
|---|---|---|
| `authorizeRegistrar(input)` | `{ issuer, asset, registrar, signers? }` | Authorizes a registrar for an asset. Issuer signs. |
| `revokeRegistrar(input)` | `{ issuer, asset, registrar, signers? }` | Revokes registrar authorization. Issuer signs. |
| `createOffering(input)` | `{ issuer, asset, offeringId, fiscalPeriod, termsCommitment, administrativeOffereeLimit?, signers? }` | Creates an asset-linked offering. `offeringId` and `termsCommitment` are 32 bytes; `fiscalPeriod` is exactly 16 bytes; optional limit is `number` or `null`. Issuer signs. The limit is an administrative guard, not a statutory interpretation. |
| `registerOfferee(input)` | `{ registrar, asset, offering, offereeRef, signers? }` | Registers a unique 32-byte opaque offeree reference. Requires active registrar authorization. Registrar signs. |
| `recordOffereeEvent(input)` | `{ registrar, asset, offering, offeree, event, commitment, allotmentAmount?, signers? }` | Appends an event to the offeree lifecycle. `commitment` is 32 bytes. Event is `"invite"`, `"apply"`, `"allot"`, `"reject"`, or `"withdraw"`. `allotmentAmount` is optional `bigint`. Registrar signs. The program checks the allowed state transition. |
| `closeOffering(input)` | `{ issuer, offering, signers? }` | Closes the offering so further placement events are rejected. Issuer signs. |

### Distribution methods

| Method | Input | Purpose / requirements |
|---|---|---|
| `createDistributionEpoch(input)` | `{ issuer, asset, epochId, currencyCode, decimals, recordDate, snapshotCommitment, gross, expensesAndReserves, distributable, totalWithheld, totalNet, merkleRoot, evidenceManifestCommitment, signers? }` | Creates a distribution epoch. IDs and amounts use `bigint`; currency is three uppercase letters; decimals is `number`; snapshot, Merkle root, and evidence manifest are 32-byte commitments. Issuer signs. The program enforces arithmetic invariants. |
| `finalizeDistributionEpoch(input)` | `{ issuer, epoch, signers? }` | Finalizes an epoch. Finalized data is immutable; issuer signs. |
| `recordCorrection(input)` | `{ issuer, epoch, correctionIndex, currencyCode, decimals, gross, expensesAndReserves, distributable, totalWithheld, totalNet, merkleRoot, evidenceManifestCommitment, reasonCommitment, previousCorrection?, signers? }` | Appends a correction linked to an epoch and optionally the prior correction. Amounts and index are `bigint` except `correctionIndex: number`; commitments are 32 bytes. Issuer signs. The original epoch is preserved. |

### Account fetchers

Each fetcher takes an account `PublicKey` and returns the Anchor-decoded account value as `Promise<any>` in this release. Use the generated IDL for field definitions and account layouts.

| Method | Account |
|---|---|
| `fetchAsset(address)` | Asset registry |
| `fetchDocumentVersion(address)` | Document version |
| `fetchOffering(address)` | Offering |
| `fetchOfferee(address)` | Offeree |
| `fetchDistributionEpoch(address)` | Distribution epoch |

## Exported client types

- `ClientConfig = { idl: Idl; provider: Provider }`
- `DocumentTypeName` — document category union listed above.
- `OffereeEventName = "invite" | "apply" | "allot" | "reject" | "withdraw"`
- `RegistryAddresses` — object with required `asset: PublicKey` and optional `document`, `verifierAuthorization`, `attestation`, `registrarAuthorization`, `offering`, `offeree`, `offereeEvent`, `epoch`, and `correction` public keys.

## Errors and on-chain validation

Local helpers throw `Error` when their arguments are malformed, such as a byte array with the wrong length, invalid `u64`, bad currency code, invalid receipt arithmetic, empty tree, or out-of-range proof index. Proof verification returns `false` for invalid proof data. Transaction methods also reject on Anchor, RPC, wallet, or program errors; see the program IDL and [security notes](../docs/SECURITY.md).

## Trust limitations

A document hash binds bytes, not authenticity or legal title. A verifier attestation is an attributed claim. Receipt inclusion does not prove payment or tax remittance. Offeree counts are not token-holder counts or statutory eligibility. This prototype is not for real identity, property, tax, or financial data.
