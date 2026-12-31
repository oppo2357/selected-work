# Two open bounties. One expired brief.

[Read the field report](https://oppo2357.github.io/selected-work/poidh-first-mile/) or [open the original bounty](https://poidh.xyz/arbitrum/bounty/351).

Open index.html directly. No dependencies, remote scripts, wallet access or build step. The slider compares an observation time shifted by whole UTC days with the two manually normalized written dates. It never queries current eligibility.

## Audit the evidence

Run `python verify.py` with Python 3.9+ in this directory. It checks positions, absent versus null fields and the two decisions against snapshot.json. The file contains selected public fields only, with response array order preserved. Descriptions are excerpted. No comments, claimant details or account identifiers are included.

The two feeds were fetched around 06:16 UTC on 28 December 2026. To repeat with **current** data, fetch these public endpoints in a browser. Feed order, status and wording may change.

- [20 rows](https://poidh.xyz/bounties/data)
- [100 rows](https://poidh.xyz/bounties/data?limit=100)
- [Arbitrum detail](https://poidh.xyz/arbitrum/bounty/351/data)
- [Base detail](https://poidh.xyz/base/bounty/1492/data)

Match each feed item by (chainId, id), then inspect the unmodified detail response and read the description. The field extract omits unrelated keys. It cannot independently prove absence of a key in a live response.

## Scope

The MIT license covers original work in this directory only. Third-party excerpts remain with their respective authors. This is an independent test, with no affiliation implied.
