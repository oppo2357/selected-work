/* Everything a new product needs to change, apart from the page text in index.html.
   Money is in US dollars. Times are in milliseconds unless a name says otherwise. */
window.SITE = {
  brand: {
    name: "Fishplate",
    npm: "@fishplate/node",
    pip: "fishplate",
    go: "github.com/fishplate/fishplate-go",
    apiHost: "https://api.fishplate.example",
    keyPrefix: "fp_test_"
  },

  /* "pad", "night" or "timetable". Set picker to false to hide the three swatches. */
  palette: { initial: "pad", picker: true },

  /* The path of one event. `ms` drives the ruler, the playground trace and the totals. */
  stops: [
    { id: "accept", name: "Accept", ms: 9,
      text: "We check the API key and the payload size, then look up the idempotency key. An event we have already seen stops here, and you get the original ID back.",
      fail: "You get a 4xx with the field that was wrong. Nothing is queued." },
    { id: "store", name: "Store", ms: 6,
      text: "The event is written to three availability zones before we answer 202. From that point it is our job to deliver it.",
      fail: "If two zones cannot confirm the write, you get a 503 and your client library retries with the same key." },
    { id: "queue", name: "Queue", ms: 3,
      text: "Each endpoint has its own queue. A customer whose server is slow holds up their own events and nobody else's.",
      fail: "The queue moves to another zone. Events keep the order you sent them in." },
    { id: "sign", name: "Sign", ms: 2,
      text: "The body and a timestamp are signed with HMAC-SHA256. While a secret is being rotated, we send both signatures for 24 hours.",
      fail: "The event stays in the queue. We never send an unsigned request." },
    { id: "deliver", name: "Deliver", ms: 48,
      text: "We send the request from a fixed set of IP addresses. Any 2xx within 15 seconds counts as delivered.",
      fail: "We wait 5 seconds and try again, doubling the wait up to one hour, for 72 hours. After that we stop, and keep the event so you can replay it." }
  ],

  /* Playground: how long the last step takes for a customer in each region. */
  regions: { "us-east": 48, "eu-west": 86, "ap-south": 178 },

  pricing: {
    annualDiscount: 0.20,           // taken off the base fee only
    defaults: { events: 12000000, gb: 140, seats: 14, annual: false },
    limits: { events: [10000, 200000000], gb: [1, 5000], seats: [1, 100] },
    /* perThousand is the price of 1,000 events above the included volume. */
    plans: [
      { id: "starter", name: "Starter", base: 30,
        events: 250000, perThousand: 0.06, gb: 5, perGb: 0.50, seats: 3, perSeat: 15,
        maxGb: 50, maxSeats: 5 },
      { id: "pro", name: "Pro", base: 250,
        events: 5000000, perThousand: 0.03, gb: 100, perGb: 0.25, seats: 10, perSeat: 15 },
      { id: "enterprise", name: "Enterprise", base: 2000,
        events: 50000000, perThousand: 0.014, gb: 1000, perGb: 0.12, seats: 50, perSeat: 12,
        quote: { termMonths: 12, validDays: 30, sla: "99.99%", response: "30 minutes, day and night" } }
    ],
    /* Ticking one of these makes Enterprise the only plan that fits. */
    enterpriseOnly: [
      { id: "sso", label: "Single sign-on (SAML, SCIM)", no: "No single sign-on" },
      { id: "tenant", label: "A region reserved for us", no: "Shared regions only" }
    ]
  },

  /* Sample measurements. Replace them with your own before you publish.
     latency: [p50, p95, p99] in ms. throughput: events a second. */
  benchmark: {
    approaches: ["A cron job and a table", "Your own queue and workers", "Fishplate"],
    latency: {
      healthy: [[31000, 58000, 64000], [74, 190, 420], [68, 97, 141]],
      slow: [[48000, 240000, 610000], [96, 4800, 31000], [68, 99, 152]]
    },
    throughput: { healthy: [13, 2400, 5000], slow: [2, 310, 4960] },
    cost: {
      volumes: [1000000, 10000000, 50000000],
      hourly: 95, gb: 100, seats: 10,
      own: [
        { fixed: 60, perMillion: 8, hours: 6, maxEvents: 30000000 },
        { fixed: 220, perMillion: 6, hours: 12 }
      ],
      vendorHours: 1
    }
  },

  /* Leave endpoint empty and the form shows a preview without sending anything.
     Add a URL that accepts a JSON POST to receive requests. */
  form: { endpoint: "" }
};
