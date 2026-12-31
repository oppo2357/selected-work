"""Python 3, standard library. Two unsigned GETs. No wallet, retries or payments."""
import base64
import http.client
import json
from decimal import Decimal

HOST = "x402-intel-api-262249810904.us-central1.run.app"
ROUTE = "/v1/japan/jma-alerts"
URL = "https://" + HOST + ROUTE
REQUEST = ROUTE + "?prefecture=osaka&quake_limit=3"
TERMS = dict(scheme="exact", network="eip155:8453", amount="30000",
             asset="0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913",
             payTo="0x672f00bab14defc00bef12a2fb93533ede40a32d")


def get(path, expected):
    conn = http.client.HTTPSConnection(HOST, timeout=15)
    try:
        conn.request("GET", path, headers={"User-Agent": "Yofune-Intel-Smoke/1.0"})
        response = conn.getresponse()
        if response.getheader("Payment-Response") is not None:
            raise ValueError("Unexpected payment receipt on an unsigned request")
        if response.status != expected:
            raise ValueError(f"{path}: expected HTTP {expected}, received {response.status}")
        if expected == 402:
            raw = response.getheader("Payment-Required", "")
            return json.loads(base64.b64decode(raw, validate=True))
        return json.loads(response.read())
    finally:
        conn.close()


def preview(sample, quote):
    # This service quotes a route, without echoing or binding the query parameters.
    if (sample.get("sample") is not True or sample["paid_route"] != URL
            or sample["price_usdc"] != 0.03 or quote["x402Version"] != 2
            or quote["resource"]["url"] != URL or len(quote["accepts"]) != 1
            or not TERMS.items() <= quote["accepts"][0].items()):
        raise ValueError("Pricing or route changed. Check /pricing before proceeding.")
    data = sample["data"]
    forecast = data["jma_weather_forecast"]
    if data["requested_prefecture"] != "tokyo" or forecast["area_code"] != "130010":
        raise ValueError("Unexpected sample region")
    terms = quote["accepts"][0]
    return {
        "free_sample": {
            "tokyo_forecast": {
                "area": forecast["area_name"],
                "issued": forecast["report_datetime"],
                "period_start": forecast["time_defines"][0],
                "forecast": forecast["weathers_ja"][0],
            },
            "japan_wide_earthquake_history_count": len(data["recent_earthquakes"]),
            "coverage": "Forecast and past earthquakes only. No real-time warnings.",
        },
        "quote_only": {
            "requested_path": REQUEST,
            "quoted_resource": quote["resource"]["url"],
            "price_usdc": str(Decimal(terms["amount"]) / 1_000_000),
            "network": terms["network"],
            "pay_to": terms["payTo"],
            "payment_sent": False,
        },
    }


if __name__ == "__main__":
    print(json.dumps(preview(get("/sample/japan-jma-alerts", 200),
                             get(REQUEST, 402)),
                     ensure_ascii=False, indent=2))
