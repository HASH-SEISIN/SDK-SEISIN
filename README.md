# Seisin SDK

Builds unsigned calldata for `SeisinEscrow`. The caller signs and sends it. This package holds no key and sends no transaction.

It is not the Bittensor SDK. It does not read Finney, and it does not accept an SS58 address.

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
| `encodeOpen(payee, amount, termsHash, deadline)` | calldata for `open(address,uint256,bytes32,uint64)` |
| `encodeClose("release" \| "decline" \| "refund", id)` | calldata for that call |

Selectors are the first four bytes of `keccak256` of the signature:

| Signature | Selector |
|---|---|
| `open(address,uint256,bytes32,uint64)` | `0x1941142e` |
| `release(uint256)` | `0x37bdc99b` |
| `decline(uint256)` | `0xa0355f4e` |
| `refund(uint256)` | `0x278ecde1` |

`release` is the payer. `decline` is the payee. `refund` is the payer, and only after the deadline. The contract enforces that. This package only encodes the call.

## Check

```bash
npm install
npm test
```
