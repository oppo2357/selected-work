# Japan weather and earthquake history · free Python preview

[Open the Tokyo sample](https://x402-intel-api-262249810904.us-central1.run.app/sample/japan-jma-alerts) or run the two unsigned requests below with Python 3.9+. No wallet, API key or packages are needed.

    python -X utf8 preview.py

- HTTP 200 returns a Tokyo forecast and a count of historical earthquakes across Japan. The region selects the weather only. This is not a real-time warning service.
- HTTP 402 is expected. The Osaka request asks for three earthquake records. Only the price and payment terms come back. The resource URL identifies the route and does not confirm the query parameters.

The script checks the quoted 0.03 USDC on Base against the expected terms and stops before payment. It never signs or resubmits. See [Yofune Intel pricing](https://x402-intel-api-262249810904.us-central1.run.app/pricing) for current terms before using a paid client.

Run the offline checks with `python -m unittest test_preview`.
