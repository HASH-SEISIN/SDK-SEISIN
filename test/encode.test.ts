import assert from "node:assert/strict";
import { keccak256, toBytes } from "viem";
import {
  APPROVE_SELECTOR,
  encodeApprove,
  encodeClose,
  encodeOpen,
  encodeTermsMatch,
  ESCROW_ADDRESS,
  SEISIN_ADDRESS,
  SELECTORS,
  TAO_ADDRESS,
  termsHash,
} from "../src/index.ts";

assert.equal(SELECTORS.open, "0x1941142e");
assert.equal(SELECTORS.release, "0x37bdc99b");
assert.equal(SELECTORS.decline, "0xa0355f4e");
assert.equal(SELECTORS.refund, "0x278ecde1");
assert.equal(SELECTORS.termsMatch, "0x0ceb3b91");
assert.equal(APPROVE_SELECTOR, "0x095ea7b3");
assert.equal(SEISIN_ADDRESS, "0x0A833a4d5943e248dd3b1e64643d2911c46f92E5");

const release7 = "0x37bdc99b" + "0".repeat(63) + "7";
assert.equal(encodeClose("release", 7n), release7);

const payee = "0x1111111111111111111111111111111111111111";
const hash = "0x" + "ab".repeat(32);
const open = encodeOpen(payee, 1000000000000000000n, hash, 1_700_000_000n);
assert.equal(
  open,
  "0x1941142e00000000000000000000000011111111111111111111111111111111111111110000000000000000000000000000000000000000000000000de0b6b3a7640000abababababababababababababababababababababababababababababababab000000000000000000000000000000000000000000000000000000006553f100",
);
assert.equal(
  encodeApprove(ESCROW_ADDRESS, 1000n),
  "0x095ea7b30000000000000000000000008c825f208348ac3f25176484ba6a416d0c7417a700000000000000000000000000000000000000000000000000000000000003e8",
);

const salt = "0x" + "11".repeat(32);
assert.equal(
  encodeTermsMatch(7n, "job", salt),
  "0x0ceb3b9100000000000000000000000000000000000000000000000000000000000000070000000000000000000000000000000000000000000000000000000000000060111111111111111111111111111111111111111111111111111111111111111100000000000000000000000000000000000000000000000000000000000000036a6f620000000000000000000000000000000000000000000000000000000000",
);
assert.equal(
  encodeTermsMatch(1n, "0x6162", salt),
  "0x0ceb3b9100000000000000000000000000000000000000000000000000000000000000010000000000000000000000000000000000000000000000000000000000000060111111111111111111111111111111111111111111111111111111111111111100000000000000000000000000000000000000000000000000000000000000063078363136320000000000000000000000000000000000000000000000000000",
);

for (const blocked of ["0x" + "0".repeat(40), ESCROW_ADDRESS, TAO_ADDRESS, SEISIN_ADDRESS]) {
  assert.throws(() => encodeOpen(blocked, 1n, hash, 1_700_000_000n));
}
assert.throws(() => encodeApprove("0x" + "0".repeat(40), 1n));

const a = termsHash(salt, "job");
const b = termsHash(salt, "other job");
assert.equal(a.length, 66);
assert.notEqual(a, b);

const body = new TextEncoder().encode("0x6162");
const joined = new Uint8Array(32 + body.length);
joined.set(toBytes(salt));
joined.set(body, 32);
assert.equal(termsHash(salt, "0x6162"), keccak256(joined));
assert.equal(body.length, 6);

console.log("seisin sdk encode: ok");
