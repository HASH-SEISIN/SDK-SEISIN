import { keccak256, toBytes } from "viem";

/** Robinhood Chain. */
export const CHAIN_ID = 4663;

/** Bridged TAO. ERC-20, 18 decimals. */
export const TAO_ADDRESS = "0xf3081494B87e8D5fb7960f066E931D1D0e6E3d67";

/** SeisinEscrow on chain 4663. */
export const ESCROW_ADDRESS = "0x8c825f208348ac3f25176484ba6a416d0c7417a7";

/** Market asset on Robinhood Chain. Not the token SeisinEscrow accounts for. */
export const SEISIN_ADDRESS = "0x0A833a4d5943e248dd3b1e64643d2911c46f92E5";

export const TAO_DECIMALS = 18;

const SIGNATURES = {
  open: "open(address,uint256,bytes32,uint64)",
  release: "release(uint256)",
  decline: "decline(uint256)",
  refund: "refund(uint256)",
  termsMatch: "termsMatch(uint256,bytes,bytes32)",
} as const;

const APPROVE_SIGNATURE = "approve(address,uint256)";

function selectorOf(signature: string): string {
  return keccak256(toBytes(signature)).slice(0, 10);
}

export const SELECTORS = {
  open: selectorOf(SIGNATURES.open),
  release: selectorOf(SIGNATURES.release),
  decline: selectorOf(SIGNATURES.decline),
  refund: selectorOf(SIGNATURES.refund),
  termsMatch: selectorOf(SIGNATURES.termsMatch),
} as const;

export const APPROVE_SELECTOR = selectorOf(APPROVE_SIGNATURE);

const READ_SIGNATURES = {
  locked: "locked()",
  outstanding: "outstanding()",
  nextId: "nextId()",
  booksMatch: "booksMatch()",
  token: "token()",
  tao: "TAO()",
  claims: "claims(uint256)",
} as const;

/** Calldata for the views. A zero-argument view is only its selector. */
export const READ_SELECTORS = {
  locked: selectorOf(READ_SIGNATURES.locked),
  outstanding: selectorOf(READ_SIGNATURES.outstanding),
  nextId: selectorOf(READ_SIGNATURES.nextId),
  booksMatch: selectorOf(READ_SIGNATURES.booksMatch),
  token: selectorOf(READ_SIGNATURES.token),
  tao: selectorOf(READ_SIGNATURES.tao),
  claims: selectorOf(READ_SIGNATURES.claims),
} as const;

const CLAIM_STATES = ["None", "Open", "Released", "Refunded"] as const;
export type ClaimState = (typeof CLAIM_STATES)[number];

export type DecodedClaim = {
  payer: string;
  payee: string;
  amount: bigint;
  termsHash: string;
  deadline: bigint;
  state: ClaimState;
};

function isAddress(value: string): boolean {
  return /^0x[0-9a-fA-F]{40}$/.test(value);
}

function isWord(value: string): boolean {
  return /^0x[0-9a-fA-F]{64}$/.test(value);
}

function word(value: bigint, bits = 256): string {
  if (value < 0n || value >= 1n << BigInt(bits)) {
    throw new Error(`Value does not fit in ${bits} bits.`);
  }
  return value.toString(16).padStart(64, "0");
}

function utf8(value: string): Uint8Array {
  return new TextEncoder().encode(value);
}

/** keccak256(salt ++ utf8(terms)). Salt is 32 bytes of hex. Terms are always UTF-8, even when they start with 0x. */
export function termsHash(salt: string, terms: string): string {
  if (!isWord(salt)) throw new Error("Salt must be 32 bytes of hex.");
  if (!terms) throw new Error("Terms are empty.");
  const body = utf8(terms);
  const joined = new Uint8Array(32 + body.length);
  joined.set(toBytes(salt));
  joined.set(body, 32);
  return keccak256(joined);
}

function refuseContractPayee(payee: string): void {
  const lower = payee.toLowerCase();
  if (BigInt(payee) === 0n) throw new Error("Payee is the zero address.");
  if (
    lower === ESCROW_ADDRESS.toLowerCase() ||
    lower === TAO_ADDRESS.toLowerCase() ||
    lower === SEISIN_ADDRESS.toLowerCase()
  ) {
    throw new Error("Payee must not be the escrow, bridged TAO, or the SEISIN market asset.");
  }
}

function abiBytes(data: Uint8Array): string {
  const hex = Array.from(data, (byte) => byte.toString(16).padStart(2, "0")).join("");
  const rest = data.length % 32 === 0 ? 0 : 32 - (data.length % 32);
  return word(BigInt(data.length)) + hex + "0".repeat(rest * 2);
}

/** Calldata for the token's approve(address,uint256). amount 0 revokes. Value of the transaction is 0. */
export function encodeApprove(spender: string, amount: bigint): string {
  if (!isAddress(spender)) throw new Error("Spender must be a 20-byte hex address.");
  if (BigInt(spender) === 0n) throw new Error("Spender is the zero address.");
  if (amount < 0n) throw new Error("Amount must be zero or greater.");
  return APPROVE_SELECTOR + word(BigInt(spender)) + word(amount);
}

/** Calldata for open(address,uint256,bytes32,uint64). Value of the transaction is 0. */
export function encodeOpen(payee: string, amount: bigint, hash: string, deadline: bigint): string {
  if (!isAddress(payee)) throw new Error("Payee must be a 20-byte hex address.");
  refuseContractPayee(payee);
  if (!isWord(hash)) throw new Error("Terms hash must be 32 bytes of hex.");
  if (amount <= 0n) throw new Error("Amount must be greater than zero.");
  if (deadline < 0n || deadline >= 1n << 64n) throw new Error("Deadline must fit in uint64.");
  return SELECTORS.open + word(BigInt(payee)) + word(amount) + hash.slice(2).toLowerCase() + word(deadline, 64);
}

/** Calldata for termsMatch(uint256,bytes,bytes32). Terms are UTF-8 bytes, including a string that starts with 0x. */
export function encodeTermsMatch(id: bigint, terms: string, salt: string): string {
  if (id < 0n) throw new Error("Claim id must be zero or greater.");
  if (!isWord(salt)) throw new Error("Salt must be 32 bytes of hex.");
  if (!terms) throw new Error("Terms are empty.");
  return SELECTORS.termsMatch + word(id) + word(96n) + salt.slice(2).toLowerCase() + abiBytes(utf8(terms));
}

/** Calldata for release, decline, or refund. Value of the transaction is 0. */
export function encodeClose(action: "release" | "decline" | "refund", id: bigint): string {
  if (id < 0n) throw new Error("Claim id must be zero or greater.");
  return SELECTORS[action] + word(id);
}

/** Calldata for claims(uint256). The caller sends it with eth_call. */
export function encodeClaim(id: bigint): string {
  if (id < 0n) throw new Error("Claim id must be zero or greater.");
  return READ_SELECTORS.claims + word(id);
}

function wordsOf(data: string, count: number): bigint[] {
  if (!/^0x[0-9a-fA-F]*$/.test(data)) throw new Error("Return data must be hex.");
  const body = data.slice(2).toLowerCase();
  if (body.length !== 64 * count) throw new Error(`Return data must be ${count} words.`);
  return Array.from({ length: count }, (_, index) => BigInt(`0x${body.slice(index * 64, (index + 1) * 64)}`));
}

/** One ABI word: locked, outstanding, or nextId. */
export function decodeWord(data: string): bigint {
  const [value] = wordsOf(data, 1);
  return value;
}

/** One ABI bool. Only 0 and 1 are accepted. */
export function decodeBool(data: string): boolean {
  const value = decodeWord(data);
  if (value !== 0n && value !== 1n) throw new Error("Return data is not a bool.");
  return value === 1n;
}

/** One ABI address, lowercase hex. */
export function decodeAddress(data: string): string {
  const value = decodeWord(data);
  if (value >= 1n << 160n) throw new Error("Return data is not an address.");
  return `0x${value.toString(16).padStart(40, "0")}`;
}

/** The six words claims(uint256) returns. State None means that id was never opened. */
export function decodeClaim(data: string): DecodedClaim {
  const [payer, payee, amount, terms, deadline, state] = wordsOf(data, 6);
  if (payer >= 1n << 160n || payee >= 1n << 160n) throw new Error("Claim address is out of range.");
  if (deadline >= 1n << 64n) throw new Error("Claim deadline does not fit in uint64.");
  if (state > 3n) throw new Error("Claim state is out of range.");
  const name = CLAIM_STATES[Number(state)];
  return {
    payer: `0x${payer.toString(16).padStart(40, "0")}`,
    payee: `0x${payee.toString(16).padStart(40, "0")}`,
    amount,
    termsHash: `0x${terms.toString(16).padStart(64, "0")}`,
    deadline,
    state: name,
  };
}
