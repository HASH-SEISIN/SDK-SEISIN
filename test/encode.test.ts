import assert from "node:assert/strict";
import { keccak256, toBytes } from "viem";
import { encodeClose, encodeOpen, SELECTORS, termsHash } from "../src/index.ts";

assert.equal(SELECTORS.open, "0x1941142e");
assert.equal(SELECTORS.release, "0x37bdc99b");
assert.equal(SELECTORS.decline, "0xa0355f4e");
assert.equal(SELECTORS.refund, "0x278ecde1");

const release7 = "0x37bdc99b" + "0".repeat(63) + "7";
assert.equal(encodeClose("release", 7n), release7);

const payee = "0x1111111111111111111111111111111111111111";
const hash = "0x" + "ab".repeat(32);
const open = encodeOpen(payee, 1000000000000000000n, hash, 1_700_000_000n);
assert.equal(open.slice(0, 10), SELECTORS.open);
assert.equal(open.length, 2 + 8 + 64 * 4);

const salt = "0x" + "11".repeat(32);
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
