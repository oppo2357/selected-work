# Proof Radio

[Play the eight broadcasts](https://oppo2357.github.io/selected-work/samples/proof-radio/) · [Base bounty #1601](https://poidh.xyz/base/bounty/1601)

Which of three real poidh claims did a tiny language model on Ethereum hear? Listen for a repeated word, a sideways association or a surprisingly apt proverb. If the signal is too faint, **Hint** gives the shape of one word in the source title. Only one option fits. No account or wallet is needed.

## Where a broadcast comes from

1. The 24 titles in [the station log](engine/rounds.js) are claims on [poidh](https://poidh.xyz/). For each choice, append `/data` to the bounty URL and look up its numeric claimId in the claims array.
2. The exact title of one claim per round went to [ChatEVM](https://chatevm.abxfs.app/) on Ethereum mainnet via a read-only call to [the model](https://etherscan.io/address/0x3165ad535cfde975687fcb1999a7b6f8e9b1c6d0). We curated eight recordings for play. The model did not see the other choices or pick a winner.
3. Each round stores the original input, what the model read, the seed, block and unedited reply. After guessing, open **Inspect the signal** to re-run that input and seed against the contract at the current head. A match requires the decoded input, seed and response to agree. If the public RPC services are unavailable, the recordings still play.
4. The hint is computed locally by matching first and last letters and word length, excluding every pattern present in another option. It is independent of the model.

## Run locally

Serve this folder with Python 3 using `python -m http.server 8010 --bind 127.0.0.1` and visit http://127.0.0.1:8010/. No dependencies, build step, analytics or API keys. Source includes the answers, so play first if you want a fair score.

**New signal** sends the same title to the live model again. The block and answer can change. Only an optional replay or new signal contacts a public Ethereum provider. See [the client](engine/chatevm.js) for endpoints. The provider receives the request and your IP. External links open the respective sites.

Original code and interface are MIT licensed. Claim titles are attributed to their authors through the linked poidh records. The license does not cover third-party content or model outputs.
