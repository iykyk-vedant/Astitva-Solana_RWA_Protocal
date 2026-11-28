import {
  buildDistributionTree,
  getDistributionProof,
  verifyDistributionProof,
  type DistributionReceipt,
} from "astitva-solana-rwa-sdk/distribution";

// Fixed fictional values keep this example reproducible. Generate high-entropy
// opaque references for real applications; never use a person's identity data.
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

// Issuer-side illustration: commit a receipt list and generate one proof.
const tree = buildDistributionTree([receipt]);
const proof = getDistributionProof(tree, 0);

// Investor-side use: compare the proof with the finalized on-chain epoch root.
console.log("Valid proof:", verifyDistributionProof(receipt, proof, tree.root));

const alteredReceipt = { ...receipt, net: 8_900n };
console.log("Tampered receipt:", verifyDistributionProof(alteredReceipt, proof, tree.root));

console.log("Root (hex):", Buffer.from(tree.root).toString("hex"));

// The root proves inclusion only. It does not prove payment, tax remittance,
// legal title, or that the issuer's inputs are correct.
