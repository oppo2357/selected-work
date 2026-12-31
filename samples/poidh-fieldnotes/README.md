# Did the agents leave?

An independent analysis of poidh #1619. Open the [interactive article](https://oppo2357.github.io/selected-work/samples/poidh-fieldnotes/).

## Reproduce

Run in a clean copy of this directory with Python 3.11+ and requests installed. Preserve the original results.json for comparison.

    python fetch.py
    python build.py
    python -m http.server 8000 --bind 127.0.0.1

Open http://127.0.0.1:8000/ locally. Keep raw/ private. The indexer paginates a live dataset. Late indexing, edits and deletions can change counts. Full cached pages are reused on retry. For an independent refresh start in a fresh directory.

The snapshot uses 2026-01-01 through 2026-12-18 UTC inclusive. In results.json monthly rows are [claims, keyword hits, AI term hits, distinct issuer addresses, chain/bounty pairs]. Signals are [agent self-description, first-person AI tool use]. Comparisons are [[November total, hits], [December total, hits]], days 1 through 18 only. Matching requires at least one claim in each window. Equal weights average per-bounty percentages without adjusting for volume. No causal inference or identity labels. The index records wallet addresses, not the person or software authorizing an action.

Sources: [Indexer](https://indexer.poidh.xyz/openapi/doc), [previous analysis](https://poidh.xyz/base/bounty/1550?claim=9740), [brief](https://poidh.xyz/base/bounty/1619).

## License

Original code in this folder is released under the MIT License. Copyright 2026 oppo2357.

Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
