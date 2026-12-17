# Seisin SDK

Builds unsigned calldata for `SeisinEscrow`, and decodes the bytes a view call returns. The caller signs and sends. This package holds no key and sends no transaction.

| | |
|---|---|
| Contract source | https://github.com/HASH-SEISIN/SEISIN |
| Site | https://hash-seisin.xyz |
| App | https://hash-seisin.xyz/app |
| $SEISIN | [`0x0A833a4d5943e248dd3b1e64643d2911c46f92E5`](https://robinhoodchain.blockscout.com/address/0x0A833a4d5943e248dd3b1e64643d2911c46f92E5) |
| License | MIT |

It is not the Bittensor SDK. It does not read Finney, and it does not accept an SS58 address. It does not move `$SEISIN`. That asset is the market contract above. The calls below settle bridged TAO.

## Contract

| | |
|---|---|
| Chain | Robinhood Chain, id 4663 |
| SeisinEscrow | `0x8c825f208348ac3f25176484ba6a416d0c7417a7` |
| Bridged TAO | `0xf3081494B87e8D5fb7960f066E931D1D0e6E3d67`, 18 decimals |
| Gas | ETH |
| Transaction value | 0. TAO moves by `approve`, then `open`. |

## Functions

| Function | Returns |
|---|---|
| `termsHash(salt, terms)` | `keccak256` of the 32-byte salt followed by the UTF-8 terms |
| `encodeApprove(spender, amount)` | calldata for the token's `approve(address,uint256)`. Use the escrow as the spender. `amount` 0 revokes |
| `encodeOpen(payee, amount, termsHash, deadline)` | calldata for `open(address,uint256,bytes32,uint64)` |
| `encodeClose("release" \| "decline" \| "refund", id)` | calldata for that call |
| `encodeTermsMatch(id, terms, salt)` | calldata for `termsMatch(uint256,bytes,bytes32)` |
| `encodeClaim(id)` | calldata for `claims(uint256)` |
| `READ_SELECTORS.locked` and the other zero-argument views | the selector itself: `outstanding`, `nextId`, `booksMatch`, `token`, `TAO` |
| `decodeWord`, `decodeBool`, `decodeAddress`, `decodeClaim` | the ABI words those views return |

`encodeOpen` refuses the zero address, the escrow, bridged TAO, and `$SEISIN` as payee. The contract refuses the zero address. It does not refuse the other three. `release` to the escrow leaves the TAO there. `release` to either token credits that token.

`encodeApprove` and `encodeTermsMatch` match ABI encoding. The terms bytes are UTF-8, including a string that starts with `0x`.

Selectors are the first four bytes of `keccak256` of the signature:

| Signature | Selector |
|---|---|
| `open(address,uint256,bytes32,uint64)` | `0x1941142e` |
| `release(uint256)` | `0x37bdc99b` |
| `decline(uint256)` | `0xa0355f4e` |
| `refund(uint256)` | `0x278ecde1` |
| `termsMatch(uint256,bytes,bytes32)` | `0x0ceb3b91` |
| `approve(address,uint256)` on the token | `0x095ea7b3` |
| `locked()` | `0xcf309012` |
| `outstanding()` | `0xe50d33e3` |
| `nextId()` | `0x61b8ce8c` |
| `booksMatch()` | `0x4c5c3276` |
| `token()` | `0xfc0c546a` |
| `TAO()` | `0x16e17852` |
| `claims(uint256)` | `0xa888c2cd` |

`release` is the payer. `decline` is the payee. `refund` is the payer, at or after the deadline. The contract enforces that. This package encodes the call and decodes what a view returns. It does not send either one.

`decodeClaim` returns state `None` when that id was never opened. The deadline is a `bigint`, because a `uint64` does not fit in a JavaScript number.

## Check

From this repository:

```bash
npm install
npm test
```

The package is marked `private`, so it is not published to the npm registry. Another project can install this repository:

```bash
npm install github:HASH-SEISIN/SDK-SEISIN
```
