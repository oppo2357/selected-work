# Proof Radio engine

Each of the eight recorded rounds uses three distinct [poidh](https://poidh.xyz) claim titles. The complete correct title is the input to [ChatEVM](https://chatevm.abxfs.app). The recorded clue is the model's original reply, including its punctuation. The game selects rounds whose clues suggest an answer. A fresh call may give something much stranger.

## Sources and reproducibility

The December 15, 2026 snapshot includes 24 different public claim titles from 11 Base bounties. Every choice has a source URL. Append `/data` and look up `claims[].claimId` to check the exact title, as in [bounty 1579](https://poidh.xyz/base/bounty/1579/data). All bounty and claim numbers here are poidh website IDs. The project brief is [Base bounty 1601](https://poidh.xyz/base/bounty/1601).

The [ChatEVM whitepaper, section 7](https://1-339c4d0f78d3e565fce6207a50f1a3c816131cad-1.abxfs.app/paper/ChatEVM_whitepaper.pdf) describes the replay interface. The [deployed site's configuration](https://chatevm.abxfs.app/js/config.js) supplies the Ethereum chain ID, three public RPCs, gas cap and [model address](https://etherscan.io/address/0x3165ad535cfde975687fcb1999a7b6f8e9b1c6d0). The [site's ABI](https://chatevm.abxfs.app/js/abi.js) identifies the two method selectors.

Each capture ran `chat(bytes)` with the original UTF-8 title and the recorded Ethereum block number. The request omits `from` and sets gas to `0x1000000`. Each row stores the input, normalized model input, reply, seed, block and provider. Calling `replay(bytes,bytes32)` at a newer block reproduces the same result without historical state. These are read-only simulations. They leave no transaction, token or stored conversation on-chain.

## Browser API

Serve `index.js`, `chatevm.js` and `rounds.js` together as JavaScript modules. Loading the archive makes no external requests.

```js
import { ROUNDS, liveRound, verifyRound } from './engine/index.js';
const recorded = ROUNDS[0];
const matches = await verifyRound(recorded);
const latest = await liveRound(recorded);
```

- `answer` is a zero-based index into `choices`. Each title is public, and a browser can inspect the solution.
- `verifyRound` checks the normalized input, reply and seed. It returns a boolean after a successful replay and rejects on communication or protocol errors.
- `liveRound` returns a new object with `source: 'live'`. On failure the caller can keep the original `source: 'recorded'` object.
- `chat(prompt, options)` and `replay(prompt, seed, options)` expose the same reads directly. All network functions accept an optional final object with `signal`, `block` or `timeoutMs` (default 4500 milliseconds per provider). The contract enforces its 12-token window. Use the vetted prompts in the archive.
- Treat replies as untrusted text. Render them with `textContent`. Live calls disclose the public prompt and normal network metadata to the selected RPC. No player input, wallet or API key is required.

## Checks

Run these from this directory using Node 20 or later. No dependency installation is required.

```sh
node --test engine.test.js
node verify.js
node verify.js --historical
```

The first command is offline. The second reads the public poidh snapshots and replays each reply on mainnet. The last also repeats each original chat at the exact recorded block. Older blocks may require an archive-capable provider. All three listed providers accepted cross-origin chat and replay requests from a local HTTP origin in Chromium on December 15, 2026. Availability and rate limits may change.
