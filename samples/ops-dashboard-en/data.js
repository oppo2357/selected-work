/*
  data.js: everything the screens show.

  Replace the contents of `source.load` with your own request when you are ready:

    load: () => fetch("/api/workspace").then((r) => {
      if (!r.ok) throw new Error(r.status);
      return r.json();
    })

  It must resolve to an object with the same keys as `sample` below.
  All companies, people, invoices and amounts here are invented.
*/
window.TAREWELL = (() => {
  const brand = {
    name: "Tarewell",
    workspace: "Fenwright Supply",
    user: "Maren Holt",
    email: "maren.holt@fenwright.example"
  };

  // Money is formatted with this locale and currency everywhere.
  const format = { locale: "en-US", currency: "USD" };

  const defaults = {
    theme: "light",        // "light", "slate" or "paper"
    density: "standard",   // "standard" or "compact"
    rules: {
      medium: 250,         // a difference from this amount is medium
      high: 750,           // a difference from this amount is high
      tolerance: 125,      // differences up to this amount are suggested for approval
      dueSoon: 3,          // business days before payment that count as due soon
      email: "ap-alerts@fenwright.example"
    }
  };

  const labels = {
    status: { review: "Needs review", carrier: "With carrier", escalated: "Escalated", approved: "Decided" },
    severity: { high: "High", medium: "Medium", low: "Low" },
    region: { na: "North America", eu: "Europe", apac: "Asia Pacific", latam: "Latin America" },
    reason: {
      rate: "Rate", fuel: "Fuel surcharge", detention: "Waiting time", weight: "Weight",
      accessorial: "Extra charge", duplicate: "Duplicate", pod: "No proof of delivery"
    }
  };

  const people = ["Maren Holt", "Idris Okafor", "Priya Raman", "Tomas Lind"];

  const carriers = [
    { id: "northgale", name: "Northgale Freight", terms: 30, contact: "billing@northgale.example" },
    { id: "corvane", name: "Corvane Haulage", terms: 15, contact: "billing@corvane.example" },
    { id: "haldenmark", name: "Haldenmark Lines", terms: 30, contact: "billing@haldenmark.example" },
    { id: "merrowick", name: "Merrowick Cargo", terms: 21, contact: "billing@merrowick.example" },
    { id: "tessaro", name: "Tessaro Trucking", terms: 15, contact: "billing@tessaro.example" },
    { id: "quillon", name: "Quillon Road Express", terms: 30, contact: "billing@quillon.example" },
    { id: "ostravane", name: "Ostravane Logistics", terms: 21, contact: "billing@ostravane.example" },
    { id: "bellmere", name: "Bellmere Intermodal", terms: 30, contact: "billing@bellmere.example" }
  ];

  // The moment the sample data describes. Use new Date().toISOString() with live data.
  const asOf = "2026-12-01T09:40";

  /*
    One object per held or decided invoice.
      lines:  [charge, contract amount, billed amount]
      events: [time, person, action, detail]
              actions: received, held, assigned, carrier, escalated, approved, reopened, note
      pay:    "contract" or "billed" once approved
  */
  const invoices = [
    {
      id: "TT-2098451", carrier: "tessaro", region: "na", reason: "rate", status: "escalated",
      owner: "Idris Okafor", pay: null, shipment: "SHP-88796", origin: "Memphis", destination: "Dallas",
      shipped: "2026-11-07", invoiced: "2026-11-11", received: "2026-11-19T14:48", due: "2026-11-26",
      finding: "The Memphis to Dallas rate is $3,180.00 a load. This was billed at $3,620.00.",
      evidence: [["Contract rate", "$3,180.00 a load"], ["Billed rate", "$3,620.00 a load"]],
      lines: [["Base rate", 3180.00, 3620.00], ["Fuel surcharge", 795.00, 905.00], ["Tolls", 64.00, 64.00]],
      events: [["2026-11-19T14:48", "Tarewell", "received"], ["2026-11-19T14:49", "Tarewell", "held"], ["2026-11-19T15:36", "Tarewell", "assigned", "Idris Okafor"], ["2026-11-20T13:39", "Idris Okafor", "carrier"], ["2026-11-23T12:24", "Idris Okafor", "escalated"]]
    },
    {
      id: "CV-3787061", carrier: "corvane", region: "eu", reason: "detention", status: "review",
      owner: "Maren Holt", pay: null, shipment: "SHP-98259", origin: "Leeds", destination: "Glasgow",
      shipped: "2026-11-09", invoiced: "2026-11-12", received: "2026-11-27T13:12", due: "2026-11-27",
      finding: "Billed for 7 hours of waiting. The gate log supports 3, after 2 free hours.",
      evidence: [["Gate log", "5 hours on site"], ["Free time in contract", "2 hours"], ["Contract rate", "$80.00 an hour"]],
      lines: [["Base rate", 2240.00, 2240.00], ["Fuel surcharge", 548.80, 548.80], ["Waiting time", 240.00, 560.00]],
      events: [["2026-11-27T13:12", "Tarewell", "received"], ["2026-11-27T13:13", "Tarewell", "held"], ["2026-11-27T13:40", "Tarewell", "assigned", "Maren Holt"]]
    },
    {
      id: "NG-4410534", carrier: "northgale", region: "na", reason: "duplicate", status: "review",
      owner: "Maren Holt", pay: null, shipment: "SHP-91141", origin: "Columbus", destination: "Atlanta",
      shipped: "2026-10-29", invoiced: "2026-10-31", received: "2026-11-30T11:06", due: "2026-11-30",
      finding: "Same shipment, ship date and amount as NG-4410214, which was paid on 2 Nov.",
      evidence: [["Matching invoice", "NG-4410214"], ["Paid on", "2 Nov 2026"]],
      lines: [["Base rate", 0.00, 4350.00], ["Fuel surcharge", 0.00, 1131.00]],
      events: [["2026-11-30T11:06", "Tarewell", "received"], ["2026-11-30T11:07", "Tarewell", "held"], ["2026-11-30T11:41", "Tarewell", "assigned", "Maren Holt"]]
    },
    {
      id: "BI-7703953", carrier: "bellmere", region: "na", reason: "accessorial", status: "review",
      owner: "Maren Holt", pay: null, shipment: "SHP-71648", origin: "Los Angeles", destination: "Phoenix",
      shipped: "2026-10-30", invoiced: "2026-11-01", received: "2026-11-24T09:08", due: "2026-12-01",
      finding: "Chassis split was billed at $240.00. There is no approval for it on this shipment.",
      evidence: [["Approval on file", "None"], ["Charge", "Chassis split"]],
      lines: [["Base rate", 2890.00, 2890.00], ["Fuel surcharge", 578.00, 578.00], ["Chassis split", 0.00, 240.00]],
      events: [["2026-11-24T09:08", "Tarewell", "received"], ["2026-11-24T09:09", "Tarewell", "held"], ["2026-11-24T09:29", "Tarewell", "assigned", "Maren Holt"]]
    },
    {
      id: "HM-2935455", carrier: "haldenmark", region: "eu", reason: "fuel", status: "carrier",
      owner: "Priya Raman", pay: null, shipment: "SHP-88501", origin: "Rotterdam", destination: "Lyon",
      shipped: "2026-10-28", invoiced: "2026-11-01", received: "2026-11-23T11:41", due: "2026-12-01",
      finding: "Fuel was billed at 24.5% of the base rate. The contract table gives 18% for this ship date.",
      evidence: [["Contract fuel rate", "18%"], ["Billed fuel rate", "24.5%"]],
      lines: [["Base rate", 5480.00, 5480.00], ["Fuel surcharge", 986.40, 1342.60]],
      events: [["2026-11-23T11:41", "Tarewell", "received"], ["2026-11-23T11:42", "Tarewell", "held"], ["2026-11-23T11:54", "Tarewell", "assigned", "Priya Raman"], ["2026-11-24T10:35", "Priya Raman", "carrier"]]
    },
    {
      id: "MW-2392966", carrier: "merrowick", region: "apac", reason: "rate", status: "review",
      owner: "Tomas Lind", pay: null, shipment: "SHP-66128", origin: "Osaka", destination: "Nagoya",
      shipped: "2026-11-06", invoiced: "2026-11-10", received: "2026-11-30T14:11", due: "2026-12-01",
      finding: "The Osaka to Nagoya rate is $1,960.00 a load. This was billed at $2,115.00.",
      evidence: [["Contract rate", "$1,960.00 a load"], ["Billed rate", "$2,115.00 a load"]],
      lines: [["Base rate", 1960.00, 2115.00], ["Fuel surcharge", 431.20, 465.30]],
      events: [["2026-11-30T14:11", "Tarewell", "received"], ["2026-11-30T14:12", "Tarewell", "held"], ["2026-11-30T14:29", "Tarewell", "assigned", "Tomas Lind"]]
    },
    {
      id: "NG-4410623", carrier: "northgale", region: "na", reason: "weight", status: "review",
      owner: "Maren Holt", pay: null, shipment: "SHP-65628", origin: "Chicago", destination: "Kansas City",
      shipped: "2026-10-28", invoiced: "2026-11-02", received: "2026-11-30T14:16", due: "2026-12-02",
      finding: "Billed for 41,800 lb. The scale ticket shows 36,250 lb.",
      evidence: [["Scale ticket", "36,250 lb"], ["Billed weight", "41,800 lb"], ["Contract rate", "$10.814 per 100 lb"]],
      lines: [["Base rate", 3920.08, 4520.25], ["Fuel surcharge", 1019.22, 1175.27], ["Tolls", 64.00, 64.00]],
      events: [["2026-11-30T14:16", "Tarewell", "received"], ["2026-11-30T14:17", "Tarewell", "held"], ["2026-11-30T14:29", "Tarewell", "assigned", "Maren Holt"]]
    },
    {
      id: "QR-5120454", carrier: "quillon", region: "eu", reason: "pod", status: "review",
      owner: "Priya Raman", pay: null, shipment: "SHP-78333", origin: "Lisbon", destination: "Madrid",
      shipped: "2026-10-28", invoiced: "2026-11-02", received: "2026-11-30T14:29", due: "2026-12-02",
      finding: "Amounts match the contract. Proof of delivery has not arrived.",
      evidence: [["Contract check", "Matches"], ["Proof of delivery", "Missing"]],
      lines: [["Base rate", 3140.00, 3140.00], ["Fuel surcharge", 675.10, 675.10]],
      events: [["2026-11-30T14:29", "Tarewell", "received"], ["2026-11-30T14:30", "Tarewell", "held"], ["2026-11-30T15:15", "Tarewell", "assigned", "Priya Raman"]]
    },
    {
      id: "OL-4235002", carrier: "ostravane", region: "latam", reason: "fuel", status: "review",
      owner: "Idris Okafor", pay: null, shipment: "SHP-69097", origin: "Sao Paulo", destination: "Curitiba",
      shipped: "2026-11-10", invoiced: "2026-11-12", received: "2026-11-30T15:22", due: "2026-12-03",
      finding: "Fuel was billed at 23% of the base rate. The contract table gives 19% for this ship date.",
      evidence: [["Contract fuel rate", "19%"], ["Billed fuel rate", "23%"]],
      lines: [["Base rate", 2680.00, 2680.00], ["Fuel surcharge", 509.20, 616.40]],
      events: [["2026-11-30T15:22", "Tarewell", "received"], ["2026-11-30T15:23", "Tarewell", "held"], ["2026-11-30T15:45", "Tarewell", "assigned", "Idris Okafor"]]
    },
    {
      id: "TT-2098591", carrier: "tessaro", region: "na", reason: "duplicate", status: "escalated",
      owner: "Idris Okafor", pay: null, shipment: "SHP-87419", origin: "Houston", destination: "New Orleans",
      shipped: "2026-11-16", invoiced: "2026-11-18", received: "2026-11-23T10:28", due: "2026-12-03",
      finding: "Same shipment, ship date and amount as TT-2098197, which was paid on 19 Nov.",
      evidence: [["Matching invoice", "TT-2098197"], ["Paid on", "19 Nov 2026"]],
      lines: [["Base rate", 0.00, 2310.00], ["Fuel surcharge", 0.00, 577.50]],
      events: [["2026-11-23T10:28", "Tarewell", "received"], ["2026-11-23T10:29", "Tarewell", "held"], ["2026-11-23T11:21", "Tarewell", "assigned", "Idris Okafor"], ["2026-11-24T10:09", "Idris Okafor", "carrier"], ["2026-11-27T08:50", "Idris Okafor", "escalated"]]
    },
    {
      id: "BI-7704066", carrier: "bellmere", region: "na", reason: "detention", status: "review",
      owner: "Maren Holt", pay: null, shipment: "SHP-90123", origin: "Savannah", destination: "Charlotte",
      shipped: "2026-11-01", invoiced: "2026-11-04", received: "2026-11-30T11:29", due: "2026-12-04",
      finding: "Billed for 11 hours of waiting. The gate log supports 3, after 4 free hours.",
      evidence: [["Gate log", "7 hours on site"], ["Free time in contract", "4 hours"], ["Contract rate", "$90.00 an hour"]],
      lines: [["Base rate", 3460.00, 3460.00], ["Fuel surcharge", 692.00, 692.00], ["Waiting time", 270.00, 990.00]],
      events: [["2026-11-30T11:29", "Tarewell", "received"], ["2026-11-30T11:30", "Tarewell", "held"], ["2026-11-30T12:04", "Tarewell", "assigned", "Maren Holt"]]
    },
    {
      id: "HM-2935579", carrier: "haldenmark", region: "eu", reason: "rate", status: "review",
      owner: "Priya Raman", pay: null, shipment: "SHP-78084", origin: "Hamburg", destination: "Warsaw",
      shipped: "2026-10-30", invoiced: "2026-11-04", received: "2026-11-23T15:07", due: "2026-12-04",
      finding: "The Hamburg to Warsaw rate is $6,120.00 a load. This was billed at $7,180.00.",
      evidence: [["Contract rate", "$6,120.00 a load"], ["Billed rate", "$7,180.00 a load"]],
      lines: [["Base rate", 6120.00, 7180.00], ["Fuel surcharge", 1101.60, 1292.40]],
      events: [["2026-11-23T15:07", "Tarewell", "received"], ["2026-11-23T15:08", "Tarewell", "held"], ["2026-11-23T16:01", "Tarewell", "assigned", "Priya Raman"]]
    },
    {
      id: "MW-2393072", carrier: "merrowick", region: "apac", reason: "accessorial", status: "carrier",
      owner: "Tomas Lind", pay: null, shipment: "SHP-79316", origin: "Busan", destination: "Seoul",
      shipped: "2026-11-10", invoiced: "2026-11-13", received: "2026-11-24T12:26", due: "2026-12-04",
      finding: "Night delivery was billed at $165.00. There is no approval for it on this shipment.",
      evidence: [["Approval on file", "None"], ["Charge", "Night delivery"]],
      lines: [["Base rate", 2050.00, 2050.00], ["Fuel surcharge", 451.00, 451.00], ["Night delivery", 0.00, 165.00]],
      events: [["2026-11-24T12:26", "Tarewell", "received"], ["2026-11-24T12:27", "Tarewell", "held"], ["2026-11-24T12:58", "Tarewell", "assigned", "Tomas Lind"], ["2026-11-25T11:40", "Tomas Lind", "carrier"]]
    },
    {
      id: "CV-3787194", carrier: "corvane", region: "eu", reason: "pod", status: "review",
      owner: "Maren Holt", pay: null, shipment: "SHP-74014", origin: "Bristol", destination: "Cardiff",
      shipped: "2026-11-20", invoiced: "2026-11-22", received: "2026-11-25T11:37", due: "2026-12-07",
      finding: "Amounts match the contract. Proof of delivery has not arrived.",
      evidence: [["Contract check", "Matches"], ["Proof of delivery", "Missing"]],
      lines: [["Base rate", 1890.00, 1890.00], ["Fuel surcharge", 463.05, 463.05]],
      events: [["2026-11-25T11:37", "Tarewell", "received"], ["2026-11-25T11:38", "Tarewell", "held"], ["2026-11-25T11:59", "Tarewell", "assigned", "Maren Holt"]]
    },
    {
      id: "QR-5120494", carrier: "quillon", region: "eu", reason: "fuel", status: "review",
      owner: "Priya Raman", pay: null, shipment: "SHP-64218", origin: "Porto", destination: "Valencia",
      shipped: "2026-11-05", invoiced: "2026-11-08", received: "2026-11-27T15:44", due: "2026-12-08",
      finding: "Fuel was billed at 25.5% of the base rate. The contract table gives 21.5% for this ship date.",
      evidence: [["Contract fuel rate", "21.5%"], ["Billed fuel rate", "25.5%"]],
      lines: [["Base rate", 4210.00, 4210.00], ["Fuel surcharge", 905.15, 1073.55]],
      events: [["2026-11-27T15:44", "Tarewell", "received"], ["2026-11-27T15:45", "Tarewell", "held"], ["2026-11-27T16:11", "Tarewell", "assigned", "Priya Raman"]]
    },
    {
      id: "NG-4410690", carrier: "northgale", region: "na", reason: "accessorial", status: "review",
      owner: "Maren Holt", pay: null, shipment: "SHP-74966", origin: "Denver", destination: "Salt Lake City",
      shipped: "2026-11-05", invoiced: "2026-11-08", received: "2026-11-24T15:23", due: "2026-12-08",
      finding: "Liftgate was billed at $185.00. There is no approval for it on this shipment.",
      evidence: [["Approval on file", "None"], ["Charge", "Liftgate"]],
      lines: [["Base rate", 3730.00, 3730.00], ["Fuel surcharge", 969.80, 969.80], ["Liftgate", 0.00, 185.00]],
      events: [["2026-11-24T15:23", "Tarewell", "received"], ["2026-11-24T15:24", "Tarewell", "held"], ["2026-11-24T15:42", "Tarewell", "assigned", "Maren Holt"]]
    },
    {
      id: "OL-4235088", carrier: "ostravane", region: "latam", reason: "rate", status: "carrier",
      owner: "Idris Okafor", pay: null, shipment: "SHP-77759", origin: "Bogota", destination: "Medellin",
      shipped: "2026-11-13", invoiced: "2026-11-18", received: "2026-11-25T11:37", due: "2026-12-09",
      finding: "The Bogota to Medellin rate is $2,440.00 a load. This was billed at $2,980.00.",
      evidence: [["Contract rate", "$2,440.00 a load"], ["Billed rate", "$2,980.00 a load"]],
      lines: [["Base rate", 2440.00, 2980.00], ["Fuel surcharge", 463.60, 566.20]],
      events: [["2026-11-25T11:37", "Tarewell", "received"], ["2026-11-25T11:38", "Tarewell", "held"], ["2026-11-25T12:20", "Tarewell", "assigned", "Idris Okafor"], ["2026-11-27T10:48", "Idris Okafor", "carrier"]]
    },
    {
      id: "TT-2098733", carrier: "tessaro", region: "na", reason: "weight", status: "review",
      owner: "Idris Okafor", pay: null, shipment: "SHP-70031", origin: "Nashville", destination: "Birmingham",
      shipped: "2026-11-22", invoiced: "2026-11-24", received: "2026-11-25T10:39", due: "2026-12-09",
      finding: "Billed for 28,400 lb. The scale ticket shows 26,900 lb.",
      evidence: [["Scale ticket", "26,900 lb"], ["Billed weight", "28,400 lb"], ["Contract rate", "$7.881 per 100 lb"]],
      lines: [["Base rate", 2119.99, 2238.20], ["Fuel surcharge", 530.00, 559.55]],
      events: [["2026-11-25T10:39", "Tarewell", "received"], ["2026-11-25T10:40", "Tarewell", "held"], ["2026-11-25T11:00", "Tarewell", "assigned", "Idris Okafor"]]
    },
    {
      id: "BI-7704168", carrier: "bellmere", region: "na", reason: "duplicate", status: "review",
      owner: "Maren Holt", pay: null, shipment: "SHP-99009", origin: "Oakland", destination: "Reno",
      shipped: "2026-11-07", invoiced: "2026-11-10", received: "2026-11-24T08:34", due: "2026-12-10",
      finding: "Same shipment, ship date and amount as BI-7703853, which was paid on 11 Nov.",
      evidence: [["Matching invoice", "BI-7703853"], ["Paid on", "11 Nov 2026"]],
      lines: [["Base rate", 0.00, 4680.00], ["Fuel surcharge", 0.00, 936.00]],
      events: [["2026-11-24T08:34", "Tarewell", "received"], ["2026-11-24T08:35", "Tarewell", "held"], ["2026-11-24T09:28", "Tarewell", "assigned", "Maren Holt"]]
    },
    {
      id: "HM-2935704", carrier: "haldenmark", region: "eu", reason: "detention", status: "review",
      owner: "Priya Raman", pay: null, shipment: "SHP-69945", origin: "Antwerp", destination: "Milan",
      shipped: "2026-11-08", invoiced: "2026-11-11", received: "2026-11-25T14:21", due: "2026-12-11",
      finding: "Billed for 9 hours of waiting. The gate log supports 3, after 3 free hours.",
      evidence: [["Gate log", "6 hours on site"], ["Free time in contract", "3 hours"], ["Contract rate", "$95.00 an hour"]],
      lines: [["Base rate", 5890.00, 5890.00], ["Fuel surcharge", 1060.20, 1060.20], ["Waiting time", 285.00, 855.00]],
      events: [["2026-11-25T14:21", "Tarewell", "received"], ["2026-11-25T14:22", "Tarewell", "held"], ["2026-11-25T14:51", "Tarewell", "assigned", "Priya Raman"]]
    },
    {
      id: "MW-2393142", carrier: "merrowick", region: "apac", reason: "fuel", status: "carrier",
      owner: "Tomas Lind", pay: null, shipment: "SHP-79872", origin: "Taipei", destination: "Kaohsiung",
      shipped: "2026-11-17", invoiced: "2026-11-20", received: "2026-11-20T09:47", due: "2026-12-11",
      finding: "Fuel was billed at 26% of the base rate. The contract table gives 22% for this ship date.",
      evidence: [["Contract fuel rate", "22%"], ["Billed fuel rate", "26%"]],
      lines: [["Base rate", 2330.00, 2330.00], ["Fuel surcharge", 512.60, 605.80]],
      events: [["2026-11-20T09:47", "Tarewell", "received"], ["2026-11-20T09:48", "Tarewell", "held"], ["2026-11-20T10:16", "Tarewell", "assigned", "Tomas Lind"], ["2026-11-23T08:58", "Tomas Lind", "carrier"]]
    },
    {
      id: "QR-5120582", carrier: "quillon", region: "eu", reason: "rate", status: "review",
      owner: "Priya Raman", pay: null, shipment: "SHP-98937", origin: "Marseille", destination: "Turin",
      shipped: "2026-11-11", invoiced: "2026-11-14", received: "2026-11-25T09:34", due: "2026-12-14",
      finding: "The Marseille to Turin rate is $3,380.00 a load. This was billed lower, at $3,290.00.",
      evidence: [["Contract rate", "$3,380.00 a load"], ["Billed rate", "$3,290.00 a load"]],
      lines: [["Base rate", 3380.00, 3290.00], ["Fuel surcharge", 726.70, 707.35], ["Tolls", 64.00, 64.00]],
      events: [["2026-11-25T09:34", "Tarewell", "received"], ["2026-11-25T09:35", "Tarewell", "held"], ["2026-11-25T10:16", "Tarewell", "assigned", "Priya Raman"]]
    },
    {
      id: "CV-3787287", carrier: "corvane", region: "eu", reason: "accessorial", status: "carrier",
      owner: "Maren Holt", pay: null, shipment: "SHP-92450", origin: "Dublin", destination: "Belfast",
      shipped: "2026-11-24", invoiced: "2026-11-29", received: "2026-11-30T10:32", due: "2026-12-14",
      finding: "Second delivery attempt was billed at $210.00. There is no approval for it on this shipment.",
      evidence: [["Approval on file", "None"], ["Charge", "Second delivery attempt"]],
      lines: [["Base rate", 2170.00, 2170.00], ["Fuel surcharge", 531.65, 531.65], ["Second delivery attempt", 0.00, 210.00]],
      events: [["2026-11-30T10:32", "Tarewell", "received"], ["2026-11-30T10:33", "Tarewell", "held"], ["2026-11-30T11:02", "Tarewell", "assigned", "Maren Holt"], ["2026-12-01T09:09", "Maren Holt", "carrier"]]
    },
    {
      id: "NG-4410787", carrier: "northgale", region: "na", reason: "pod", status: "carrier",
      owner: "Maren Holt", pay: null, shipment: "SHP-92674", origin: "Indianapolis", destination: "Louisville",
      shipped: "2026-11-10", invoiced: "2026-11-15", received: "2026-11-19T08:41", due: "2026-12-15",
      finding: "Amounts match the contract. Proof of delivery has not arrived.",
      evidence: [["Contract check", "Matches"], ["Proof of delivery", "Missing"]],
      lines: [["Base rate", 2740.00, 2740.00], ["Fuel surcharge", 712.40, 712.40]],
      events: [["2026-11-19T08:41", "Tarewell", "received"], ["2026-11-19T08:42", "Tarewell", "held"], ["2026-11-19T09:27", "Tarewell", "assigned", "Maren Holt"], ["2026-11-20T12:31", "Maren Holt", "carrier"]]
    },
    {
      id: "OL-4235166", carrier: "ostravane", region: "latam", reason: "detention", status: "review",
      owner: "Idris Okafor", pay: null, shipment: "SHP-70860", origin: "Santiago", destination: "Valparaiso",
      shipped: "2026-11-22", invoiced: "2026-11-25", received: "2026-11-25T14:03", due: "2026-12-16",
      finding: "Billed for 6 hours of waiting. The gate log supports 3, after 2 free hours.",
      evidence: [["Gate log", "5 hours on site"], ["Free time in contract", "2 hours"], ["Contract rate", "$85.00 an hour"]],
      lines: [["Base rate", 1980.00, 1980.00], ["Fuel surcharge", 376.20, 376.20], ["Waiting time", 255.00, 510.00]],
      events: [["2026-11-25T14:03", "Tarewell", "received"], ["2026-11-25T14:04", "Tarewell", "held"], ["2026-11-25T14:29", "Tarewell", "assigned", "Idris Okafor"]]
    },
    {
      id: "BI-7704316", carrier: "bellmere", region: "na", reason: "rate", status: "escalated",
      owner: "Maren Holt", pay: null, shipment: "SHP-61564", origin: "Seattle", destination: "Boise",
      shipped: "2026-11-15", invoiced: "2026-11-18", received: "2026-11-18T08:43", due: "2026-12-18",
      finding: "The Seattle to Boise rate is $5,240.00 a load. This was billed at $6,010.00.",
      evidence: [["Contract rate", "$5,240.00 a load"], ["Billed rate", "$6,010.00 a load"]],
      lines: [["Base rate", 5240.00, 6010.00], ["Fuel surcharge", 1048.00, 1202.00]],
      events: [["2026-11-18T08:43", "Tarewell", "received"], ["2026-11-18T08:44", "Tarewell", "held"], ["2026-11-18T09:32", "Tarewell", "assigned", "Maren Holt"], ["2026-11-19T08:08", "Maren Holt", "carrier"], ["2026-11-23T12:12", "Maren Holt", "escalated"]]
    },
    {
      id: "HM-2935812", carrier: "haldenmark", region: "eu", reason: "weight", status: "carrier",
      owner: "Priya Raman", pay: null, shipment: "SHP-81452", origin: "Gothenburg", destination: "Copenhagen",
      shipped: "2026-11-20", invoiced: "2026-11-23", received: "2026-11-23T14:48", due: "2026-12-23",
      finding: "Billed for 18,200 kg. The scale ticket shows 16,400 kg.",
      evidence: [["Scale ticket", "16,400 kg"], ["Billed weight", "18,200 kg"], ["Contract rate", "$24.573 per 100 kg"]],
      lines: [["Base rate", 4029.97, 4472.29], ["Fuel surcharge", 725.39, 805.01]],
      events: [["2026-11-23T14:48", "Tarewell", "received"], ["2026-11-23T14:49", "Tarewell", "held"], ["2026-11-23T15:11", "Tarewell", "assigned", "Priya Raman"], ["2026-11-24T13:16", "Priya Raman", "carrier"]]
    },
    {
      id: "TT-2098845", carrier: "tessaro", region: "na", reason: "fuel", status: "approved",
      owner: "Idris Okafor", pay: "contract", shipment: "SHP-84212", origin: "Memphis", destination: "St. Louis",
      shipped: "2026-11-09", invoiced: "2026-11-12", received: "2026-11-20T15:06", due: "2026-11-27",
      finding: "Fuel was billed at 28.5% of the base rate. The contract table gives 25% for this ship date.",
      evidence: [["Contract fuel rate", "25%"], ["Billed fuel rate", "28.5%"]],
      lines: [["Base rate", 2760.00, 2760.00], ["Fuel surcharge", 690.00, 786.60], ["Tolls", 64.00, 64.00]],
      events: [["2026-11-20T15:06", "Tarewell", "received"], ["2026-11-20T15:07", "Tarewell", "held"], ["2026-11-20T15:54", "Tarewell", "assigned", "Idris Okafor"], ["2026-11-23T09:43", "Idris Okafor", "approved", "contract"]]
    },
    {
      id: "NG-4410847", carrier: "northgale", region: "na", reason: "detention", status: "approved",
      owner: "Maren Holt", pay: "contract", shipment: "SHP-79952", origin: "Columbus", destination: "Pittsburgh",
      shipped: "2026-10-27", invoiced: "2026-11-01", received: "2026-11-24T09:44", due: "2026-12-01",
      finding: "Billed for 6 hours of waiting. The gate log supports 2, after 2 free hours.",
      evidence: [["Gate log", "4 hours on site"], ["Free time in contract", "2 hours"], ["Contract rate", "$75.00 an hour"]],
      lines: [["Base rate", 2190.00, 2190.00], ["Fuel surcharge", 569.40, 569.40], ["Waiting time", 150.00, 450.00]],
      events: [["2026-11-24T09:44", "Tarewell", "received"], ["2026-11-24T09:45", "Tarewell", "held"], ["2026-11-24T10:24", "Tarewell", "assigned", "Maren Holt"], ["2026-11-25T13:12", "Maren Holt", "approved", "contract"]]
    },
    {
      id: "CV-3787373", carrier: "corvane", region: "eu", reason: "rate", status: "approved",
      owner: "Maren Holt", pay: "contract", shipment: "SHP-84289", origin: "Manchester", destination: "London",
      shipped: "2026-11-13", invoiced: "2026-11-17", received: "2026-11-25T15:47", due: "2026-12-02",
      finding: "The Manchester to London rate is $2,580.00 a load. This was billed at $2,790.00.",
      evidence: [["Contract rate", "$2,580.00 a load"], ["Billed rate", "$2,790.00 a load"]],
      lines: [["Base rate", 2580.00, 2790.00], ["Fuel surcharge", 632.10, 683.55]],
      events: [["2026-11-25T15:47", "Tarewell", "received"], ["2026-11-25T15:48", "Tarewell", "held"], ["2026-11-25T16:22", "Tarewell", "assigned", "Maren Holt"], ["2026-11-27T10:36", "Maren Holt", "approved", "contract"]]
    },
    {
      id: "MW-2393228", carrier: "merrowick", region: "apac", reason: "pod", status: "approved",
      owner: "Tomas Lind", pay: "billed", shipment: "SHP-60947", origin: "Nagoya", destination: "Tokyo",
      shipped: "2026-11-09", invoiced: "2026-11-12", received: "2026-11-24T15:13", due: "2026-12-03",
      finding: "Amounts match the contract. Proof of delivery has not arrived.",
      evidence: [["Contract check", "Matches"], ["Proof of delivery", "Missing"]],
      lines: [["Base rate", 2470.00, 2470.00], ["Fuel surcharge", 543.40, 543.40], ["Tolls", 87.50, 87.50]],
      events: [["2026-11-24T15:13", "Tarewell", "received"], ["2026-11-24T15:14", "Tarewell", "held"], ["2026-11-24T15:41", "Tarewell", "assigned", "Tomas Lind"], ["2026-11-25T14:49", "Tomas Lind", "approved", "billed"]]
    },
    {
      id: "QR-5120659", carrier: "quillon", region: "eu", reason: "duplicate", status: "approved",
      owner: "Priya Raman", pay: "contract", shipment: "SHP-78049", origin: "Seville", destination: "Lisbon",
      shipped: "2026-11-03", invoiced: "2026-11-07", received: "2026-11-24T11:05", due: "2026-12-07",
      finding: "Same shipment, ship date and amount as QR-5120367, which was paid on 6 Nov.",
      evidence: [["Matching invoice", "QR-5120367"], ["Paid on", "6 Nov 2026"]],
      lines: [["Base rate", 0.00, 2950.00], ["Fuel surcharge", 0.00, 634.25]],
      events: [["2026-11-24T11:05", "Tarewell", "received"], ["2026-11-24T11:06", "Tarewell", "held"], ["2026-11-24T11:44", "Tarewell", "assigned", "Priya Raman"], ["2026-11-25T08:48", "Priya Raman", "approved", "contract"]]
    },
    {
      id: "OL-4235270", carrier: "ostravane", region: "latam", reason: "accessorial", status: "approved",
      owner: "Idris Okafor", pay: "contract", shipment: "SHP-94886", origin: "Monterrey", destination: "Guadalajara",
      shipped: "2026-11-13", invoiced: "2026-11-17", received: "2026-11-24T10:32", due: "2026-12-08",
      finding: "Weekend pickup was billed at $190.00. There is no approval for it on this shipment.",
      evidence: [["Approval on file", "None"], ["Charge", "Weekend pickup"]],
      lines: [["Base rate", 3310.00, 3310.00], ["Fuel surcharge", 628.90, 628.90], ["Weekend pickup", 0.00, 190.00]],
      events: [["2026-11-24T10:32", "Tarewell", "received"], ["2026-11-24T10:33", "Tarewell", "held"], ["2026-11-24T11:17", "Tarewell", "assigned", "Idris Okafor"], ["2026-11-25T17:50", "Idris Okafor", "approved", "contract"]]
    },
    {
      id: "BI-7704442", carrier: "bellmere", region: "na", reason: "weight", status: "approved",
      owner: "Maren Holt", pay: "contract", shipment: "SHP-78442", origin: "Long Beach", destination: "Las Vegas",
      shipped: "2026-11-06", invoiced: "2026-11-09", received: "2026-11-24T11:03", due: "2026-12-09",
      finding: "Billed for 39,600 lb. The scale ticket shows 37,100 lb.",
      evidence: [["Scale ticket", "37,100 lb"], ["Billed weight", "39,600 lb"], ["Contract rate", "$8.275 per 100 lb"]],
      lines: [["Base rate", 3070.03, 3276.90], ["Fuel surcharge", 614.01, 655.38], ["Tolls", 87.50, 87.50]],
      events: [["2026-11-24T11:03", "Tarewell", "received"], ["2026-11-24T11:04", "Tarewell", "held"], ["2026-11-24T11:32", "Tarewell", "assigned", "Maren Holt"], ["2026-11-25T12:38", "Maren Holt", "approved", "contract"]]
    },
    {
      id: "HM-2935885", carrier: "haldenmark", region: "eu", reason: "fuel", status: "approved",
      owner: "Priya Raman", pay: "contract", shipment: "SHP-70231", origin: "Bremen", destination: "Prague",
      shipped: "2026-11-11", invoiced: "2026-11-15", received: "2026-11-24T12:20", due: "2026-12-15",
      finding: "Fuel was billed at 20.5% of the base rate. The contract table gives 18% for this ship date.",
      evidence: [["Contract fuel rate", "18%"], ["Billed fuel rate", "20.5%"]],
      lines: [["Base rate", 4720.00, 4720.00], ["Fuel surcharge", 849.60, 967.60]],
      events: [["2026-11-24T12:20", "Tarewell", "received"], ["2026-11-24T12:21", "Tarewell", "held"], ["2026-11-24T12:37", "Tarewell", "assigned", "Priya Raman"], ["2026-11-25T08:56", "Priya Raman", "approved", "contract"]]
    },
    {
      id: "TT-2098933", carrier: "tessaro", region: "na", reason: "rate", status: "approved",
      owner: "Idris Okafor", pay: "contract", shipment: "SHP-74495", origin: "Dallas", destination: "Oklahoma City",
      shipped: "2026-11-17", invoiced: "2026-11-19", received: "2026-11-20T13:43", due: "2026-12-04",
      finding: "The Dallas to Oklahoma City rate is $1,840.00 a load. This was billed at $1,990.00.",
      evidence: [["Contract rate", "$1,840.00 a load"], ["Billed rate", "$1,990.00 a load"]],
      lines: [["Base rate", 1840.00, 1990.00], ["Fuel surcharge", 460.00, 497.50]],
      events: [["2026-11-20T13:43", "Tarewell", "received"], ["2026-11-20T13:44", "Tarewell", "held"], ["2026-11-20T14:09", "Tarewell", "assigned", "Idris Okafor"], ["2026-11-23T16:38", "Idris Okafor", "approved", "contract"]]
    }
  ];

  // Offered as new arrivals a few seconds after the overview opens.
  const incoming = [
    {
      id: "NG-4410888", carrier: "northgale", region: "na", reason: "fuel", status: "review",
      owner: null, pay: null, shipment: "SHP-84203", origin: "Chicago", destination: "Detroit",
      shipped: "2026-11-28", invoiced: "2026-12-01", received: "2026-12-01T09:34", due: "2026-12-31",
      finding: "Fuel was billed at 31% of the base rate. The contract table gives 26% for this ship date.",
      evidence: [["Contract fuel rate", "26%"], ["Billed fuel rate", "31%"]],
      lines: [["Base rate", 2870.00, 2870.00], ["Fuel surcharge", 746.20, 889.70], ["Tolls", 118.00, 118.00]],
      events: [["2026-12-01T09:34", "Tarewell", "received"], ["2026-12-01T09:35", "Tarewell", "held"]]
    },
    {
      id: "QR-5120698", carrier: "quillon", region: "eu", reason: "detention", status: "review",
      owner: null, pay: null, shipment: "SHP-65774", origin: "Barcelona", destination: "Toulouse",
      shipped: "2026-11-28", invoiced: "2026-12-01", received: "2026-12-01T09:37", due: "2026-12-31",
      finding: "Billed for 8 hours of waiting. The gate log supports 3, after 1 free hour.",
      evidence: [["Gate log", "4 hours on site"], ["Free time in contract", "1 hour"], ["Contract rate", "$65.00 an hour"]],
      lines: [["Base rate", 2640.00, 2640.00], ["Fuel surcharge", 567.60, 567.60], ["Waiting time", 195.00, 520.00]],
      events: [["2026-12-01T09:37", "Tarewell", "received"], ["2026-12-01T09:38", "Tarewell", "held"]]
    },
    {
      id: "MW-2393330", carrier: "merrowick", region: "apac", reason: "rate", status: "review",
      owner: null, pay: null, shipment: "SHP-67843", origin: "Fukuoka", destination: "Osaka",
      shipped: "2026-11-26", invoiced: "2026-12-01", received: "2026-12-01T09:39", due: "2026-12-22",
      finding: "The Fukuoka to Osaka rate is $3,520.00 a load. This was billed at $3,860.00.",
      evidence: [["Contract rate", "$3,520.00 a load"], ["Billed rate", "$3,860.00 a load"]],
      lines: [["Base rate", 3520.00, 3860.00], ["Fuel surcharge", 774.40, 849.20]],
      events: [["2026-12-01T09:39", "Tarewell", "received"], ["2026-12-01T09:40", "Tarewell", "held"]]
    }
  ];

  // [date, invoices received, amount billed, invoices held, amount held,
  //  invoices decided, hours spent on hold by the decided ones, amount removed from payments]
  const daily = [
    ["2026-06-05", 37, 118385.89, 7, 28682.54, 8, 412, 3877.25],
    ["2026-06-06", 3, 9154.38, 1, 3998.7, 0, 0, 0.0],
    ["2026-06-07", 6, 20005.64, 1, 3312.2, 0, 0, 0.0],
    ["2026-06-08", 49, 177349.45, 7, 23349.67, 6, 312, 3477.11],
    ["2026-06-09", 50, 161742.39, 9, 30834.69, 4, 224, 2171.48],
    ["2026-06-10", 43, 149388.41, 7, 25508.65, 7, 432, 4413.9],
    ["2026-06-11", 45, 162452.74, 8, 32292.11, 6, 391, 3875.65],
    ["2026-06-12", 31, 110493.8, 6, 23467.97, 7, 435, 3961.49],
    ["2026-06-13", 3, 10734.26, 0, 0, 0, 0, 0.0],
    ["2026-06-14", 4, 15039.44, 1, 3087.04, 0, 0, 0.0],
    ["2026-06-15", 48, 173125.1, 7, 27045.4, 7, 367, 3765.68],
    ["2026-06-16", 41, 139800.85, 6, 22059.75, 5, 303, 2490.04],
    ["2026-06-17", 44, 147327.54, 6, 24248.42, 7, 381, 4767.26],
    ["2026-06-18", 47, 142074.27, 8, 23349.15, 6, 362, 3776.99],
    ["2026-06-19", 43, 143259.14, 7, 22736.7, 9, 405, 4837.09],
    ["2026-06-20", 7, 21073.43, 1, 3621.98, 0, 0, 0.0],
    ["2026-06-21", 6, 20706.69, 1, 3872.08, 0, 0, 0.0],
    ["2026-06-22", 52, 189636.81, 9, 33708.24, 6, 363, 4241.03],
    ["2026-06-23", 32, 99983.1, 5, 19727.45, 5, 255, 3154.31],
    ["2026-06-24", 43, 138308.84, 7, 24869.23, 5, 244, 3278.59],
    ["2026-06-25", 42, 143985.88, 6, 24605.24, 7, 348, 3699.85],
    ["2026-06-26", 32, 112990.32, 5, 16690.8, 4, 231, 2277.2],
    ["2026-06-27", 3, 10603.4, 0, 0, 0, 0, 0.0],
    ["2026-06-28", 7, 23935.81, 1, 3633.2, 0, 0, 0.0],
    ["2026-06-29", 47, 150750.26, 8, 23551.8, 7, 373, 4885.45],
    ["2026-06-30", 42, 143258.57, 6, 23339.97, 6, 288, 3176.95],
    ["2026-07-01", 46, 148987.82, 7, 29177.73, 8, 454, 6393.34],
    ["2026-07-02", 47, 151897.57, 7, 27200.82, 8, 489, 5410.67],
    ["2026-07-03", 6, 19392.09, 1, 3788.91, 9, 561, 5681.37],
    ["2026-07-04", 3, 9479.76, 0, 0, 0, 0, 0.0],
    ["2026-07-05", 5, 16122.04, 1, 3782.24, 0, 0, 0.0],
    ["2026-07-06", 36, 123144.46, 5, 19799.91, 6, 324, 2475.68],
    ["2026-07-07", 44, 152210.03, 6, 20898.11, 6, 361, 2900.83],
    ["2026-07-08", 46, 148788.94, 8, 29877.66, 4, 197, 2061.59],
    ["2026-07-09", 40, 133049.58, 7, 26647.79, 8, 433, 3954.6],
    ["2026-07-10", 43, 147862.23, 6, 21211.5, 7, 417, 3580.76],
    ["2026-07-11", 5, 16825.12, 1, 4149.43, 0, 0, 0.0],
    ["2026-07-12", 4, 13383.28, 0, 0, 0, 0, 0.0],
    ["2026-07-13", 47, 150603.35, 7, 21527.65, 7, 363, 4638.33],
    ["2026-07-14", 45, 142888.43, 5, 18594.67, 4, 237, 1564.21],
    ["2026-07-15", 39, 126841.46, 6, 22384.52, 7, 375, 4514.01],
    ["2026-07-16", 41, 132694.58, 5, 17348.86, 7, 414, 3106.19],
    ["2026-07-17", 35, 133467.01, 5, 17262.45, 7, 314, 4971.67],
    ["2026-07-18", 4, 12458.83, 1, 4103.81, 0, 0, 0.0],
    ["2026-07-19", 4, 12054.92, 1, 3885.84, 0, 0, 0.0],
    ["2026-07-20", 38, 132967.18, 6, 18558.22, 6, 345, 3431.12],
    ["2026-07-21", 46, 155780.81, 7, 27727.28, 6, 280, 2349.47],
    ["2026-07-22", 37, 135836.28, 6, 22916.77, 6, 301, 2911.44],
    ["2026-07-23", 31, 88616.92, 5, 19743.33, 5, 249, 3300.12],
    ["2026-07-24", 40, 131608.4, 5, 18170.03, 8, 443, 4149.99],
    ["2026-07-25", 4, 12809.65, 1, 3839.59, 0, 0, 0.0],
    ["2026-07-26", 7, 22988.65, 1, 3604.19, 0, 0, 0.0],
    ["2026-07-27", 52, 166353.28, 8, 30138.33, 6, 367, 3167.69],
    ["2026-07-28", 43, 137166.61, 6, 20190.27, 5, 268, 2330.64],
    ["2026-07-29", 37, 112432.68, 4, 13326.49, 7, 296, 4539.91],
    ["2026-07-30", 38, 133216.66, 5, 18788.1, 6, 294, 2988.2],
    ["2026-07-31", 44, 143494.23, 6, 23120.32, 7, 381, 3400.71],
    ["2026-08-01", 3, 10153.73, 0, 0, 0, 0, 0.0],
    ["2026-08-02", 4, 13054.76, 1, 3129.62, 0, 0, 0.0],
    ["2026-08-03", 52, 167308.58, 8, 24078.43, 6, 287, 3033.68],
    ["2026-08-04", 46, 131595.06, 6, 19594.51, 8, 321, 2627.58],
    ["2026-08-05", 38, 128908.95, 5, 18197.82, 5, 235, 2552.73],
    ["2026-08-06", 35, 118431.21, 6, 21472.3, 4, 198, 1541.9],
    ["2026-08-07", 50, 175264.71, 8, 33513.78, 10, 494, 4820.35],
    ["2026-08-08", 6, 19287.54, 1, 4314.3, 0, 0, 0.0],
    ["2026-08-09", 6, 18898.14, 1, 3530.15, 0, 0, 0.0],
    ["2026-08-10", 46, 159408.58, 7, 27911.05, 5, 229, 1719.13],
    ["2026-08-11", 39, 125753.81, 5, 17230.34, 5, 261, 3296.14],
    ["2026-08-12", 40, 142467.46, 6, 20577.37, 5, 264, 3024.72],
    ["2026-08-13", 33, 110103.11, 4, 14988.88, 6, 270, 3440.32],
    ["2026-08-14", 44, 150767.38, 5, 22582.32, 6, 333, 3379.12],
    ["2026-08-15", 6, 19942.28, 1, 3931.29, 0, 0, 0.0],
    ["2026-08-16", 7, 22499.22, 1, 4006.4, 0, 0, 0.0],
    ["2026-08-17", 50, 175093.81, 7, 24978.32, 6, 325, 3798.77],
    ["2026-08-18", 41, 130164.53, 6, 21277.6, 8, 367, 3133.27],
    ["2026-08-19", 38, 121237.13, 4, 14903.24, 6, 302, 2370.78],
    ["2026-08-20", 44, 148595.01, 6, 22330.21, 6, 294, 3172.62],
    ["2026-08-21", 51, 187921.02, 7, 26732.95, 5, 246, 2877.71],
    ["2026-08-22", 6, 19540.38, 1, 3829.7, 0, 0, 0.0],
    ["2026-08-23", 4, 13049.4, 1, 2595.24, 0, 0, 0.0],
    ["2026-08-24", 43, 138804.44, 5, 21446.95, 7, 274, 4171.57],
    ["2026-08-25", 43, 136641.0, 6, 23335.01, 5, 258, 2382.19],
    ["2026-08-26", 35, 114130.63, 5, 16886.74, 5, 257, 2867.69],
    ["2026-08-27", 42, 141498.05, 7, 30615.5, 5, 242, 3236.52],
    ["2026-08-28", 44, 139004.18, 7, 28294.24, 8, 320, 4454.04],
    ["2026-08-29", 7, 25219.58, 1, 3640.15, 0, 0, 0.0],
    ["2026-08-30", 5, 17254.44, 1, 4218.64, 0, 0, 0.0],
    ["2026-08-31", 53, 172691.09, 8, 27509.88, 6, 301, 3245.12],
    ["2026-09-01", 41, 135288.75, 5, 16455.63, 5, 199, 3055.54],
    ["2026-09-02", 42, 135485.4, 5, 18594.47, 5, 254, 2935.01],
    ["2026-09-03", 49, 171814.8, 7, 22943.8, 6, 271, 2246.39],
    ["2026-09-04", 41, 135963.45, 6, 26955.27, 4, 198, 2359.41],
    ["2026-09-05", 6, 21451.6, 1, 3253.5, 0, 0, 0.0],
    ["2026-09-06", 6, 20352.91, 1, 3471.46, 0, 0, 0.0],
    ["2026-09-07", 6, 18708.81, 1, 3532.1, 6, 297, 3341.55],
    ["2026-09-08", 55, 174557.76, 7, 24322.54, 5, 218, 2123.16],
    ["2026-09-09", 49, 163376.69, 6, 24328.57, 5, 232, 3319.83],
    ["2026-09-10", 44, 154543.21, 7, 19667.13, 7, 293, 3137.16],
    ["2026-09-11", 45, 153732.12, 6, 25973.99, 6, 301, 3613.28],
    ["2026-09-12", 6, 21145.67, 1, 3741.53, 0, 0, 0.0],
    ["2026-09-13", 4, 12912.89, 1, 3605.97, 0, 0, 0.0],
    ["2026-09-14", 46, 159808.01, 7, 22473.88, 5, 233, 2356.73],
    ["2026-09-15", 47, 159686.96, 6, 18520.61, 5, 253, 2936.16],
    ["2026-09-16", 44, 144126.93, 6, 21397.94, 5, 227, 2219.45],
    ["2026-09-17", 45, 152154.12, 5, 18955.37, 6, 280, 4230.44],
    ["2026-09-18", 45, 153246.76, 6, 23555.87, 5, 224, 3055.16],
    ["2026-09-19", 7, 25286.62, 1, 3252.88, 0, 0, 0.0],
    ["2026-09-20", 4, 12894.86, 1, 3987.59, 0, 0, 0.0],
    ["2026-09-21", 48, 160330.49, 7, 24976.11, 7, 274, 2976.04],
    ["2026-09-22", 44, 144784.42, 6, 19978.07, 7, 352, 4456.6],
    ["2026-09-23", 41, 134084.97, 6, 17511.59, 5, 292, 1942.71],
    ["2026-09-24", 50, 172710.13, 6, 22443.65, 6, 257, 3863.69],
    ["2026-09-25", 44, 163716.33, 5, 17505.59, 6, 277, 2789.54],
    ["2026-09-26", 6, 19186.14, 1, 3976.38, 0, 0, 0.0],
    ["2026-09-27", 7, 24226.51, 1, 3246.84, 0, 0, 0.0],
    ["2026-09-28", 53, 180000.69, 6, 21514.41, 5, 280, 2456.16],
    ["2026-09-29", 48, 167483.37, 7, 29168.89, 6, 296, 4923.18],
    ["2026-09-30", 41, 138596.21, 5, 17606.93, 4, 180, 2918.31],
    ["2026-10-01", 41, 149770.73, 4, 12970.26, 5, 211, 1851.33],
    ["2026-10-02", 50, 154270.44, 8, 26184.33, 7, 373, 3547.87],
    ["2026-10-03", 5, 14946.55, 1, 3738.1, 0, 0, 0.0],
    ["2026-10-04", 4, 12662.8, 1, 3604.6, 0, 0, 0.0],
    ["2026-10-05", 45, 162331.89, 6, 14843.17, 6, 274, 2878.8],
    ["2026-10-06", 46, 157415.97, 6, 20118.06, 4, 191, 1604.4],
    ["2026-10-07", 44, 139923.01, 6, 22851.23, 7, 345, 4262.26],
    ["2026-10-08", 43, 144938.27, 5, 17096.92, 6, 300, 2533.04],
    ["2026-10-09", 46, 156177.45, 6, 23114.36, 5, 248, 3459.15],
    ["2026-10-10", 7, 23578.56, 1, 3053.35, 0, 0, 0.0],
    ["2026-10-11", 3, 9498.92, 0, 0, 0, 0, 0.0],
    ["2026-10-12", 56, 181191.94, 12, 51710.72, 6, 279, 2588.88],
    ["2026-10-13", 45, 136306.38, 10, 34485.23, 3, 122, 2185.58],
    ["2026-10-14", 49, 156691.54, 12, 48017.04, 7, 358, 3908.45],
    ["2026-10-15", 41, 137685.97, 9, 36965.28, 6, 259, 3013.62],
    ["2026-10-16", 48, 154988.29, 12, 46667.09, 4, 220, 2353.96],
    ["2026-10-17", 5, 16518.14, 1, 4050.51, 0, 0, 0.0],
    ["2026-10-18", 3, 9295.91, 0, 0, 0, 0, 0.0],
    ["2026-10-19", 43, 123882.73, 6, 22460.99, 6, 246, 3612.6],
    ["2026-10-20", 44, 149391.59, 5, 18254.91, 4, 227, 2175.12],
    ["2026-10-21", 42, 144232.7, 5, 19441.8, 6, 270, 3477.26],
    ["2026-10-22", 51, 187877.76, 6, 25277.28, 7, 237, 3576.17],
    ["2026-10-23", 36, 121296.16, 4, 15877.71, 7, 316, 4760.12],
    ["2026-10-24", 4, 13086.75, 0, 0, 0, 0, 0.0],
    ["2026-10-25", 7, 22105.05, 1, 4106.09, 0, 0, 0.0],
    ["2026-10-26", 52, 179788.34, 7, 23937.38, 6, 221, 2748.11],
    ["2026-10-27", 46, 147501.16, 7, 28141.55, 3, 109, 2476.1],
    ["2026-10-28", 39, 124249.97, 5, 20523.52, 6, 292, 3104.25],
    ["2026-10-29", 37, 121999.41, 5, 19962.8, 7, 340, 3582.92],
    ["2026-10-30", 38, 131307.13, 5, 19512.42, 6, 252, 2385.75],
    ["2026-10-31", 3, 11000.68, 0, 0, 0, 0, 0.0],
    ["2026-11-01", 4, 12824.89, 1, 4063.28, 0, 0, 0.0],
    ["2026-11-02", 52, 184556.79, 6, 21260.43, 6, 232, 2808.72],
    ["2026-11-03", 43, 134800.45, 5, 21018.16, 3, 129, 2305.42],
    ["2026-11-04", 41, 133734.89, 5, 21720.59, 7, 368, 4134.95],
    ["2026-11-05", 46, 159292.72, 5, 17472.46, 5, 231, 3102.01],
    ["2026-11-06", 45, 150921.34, 6, 21434.71, 5, 230, 2772.09],
    ["2026-11-07", 4, 13481.82, 1, 3500.22, 0, 0, 0.0],
    ["2026-11-08", 4, 13773.29, 1, 4125.11, 0, 0, 0.0],
    ["2026-11-09", 55, 203900.5, 6, 26751.13, 6, 275, 3788.27],
    ["2026-11-10", 41, 131895.08, 4, 14005.13, 4, 169, 2174.2],
    ["2026-11-11", 46, 170955.67, 6, 21206.65, 7, 256, 3320.14],
    ["2026-11-12", 48, 151610.02, 7, 25583.4, 7, 259, 3356.61],
    ["2026-11-13", 43, 143601.71, 5, 17287.94, 6, 245, 4072.55],
    ["2026-11-14", 3, 9940.72, 0, 0, 0, 0, 0.0],
    ["2026-11-15", 7, 21643.72, 1, 3673.05, 0, 0, 0.0],
    ["2026-11-16", 51, 176431.15, 7, 25204.17, 7, 301, 3585.65],
    ["2026-11-17", 45, 153738.26, 5, 16909.94, 8, 309, 5377.39],
    ["2026-11-18", 46, 146801.63, 5, 21591.59, 4, 177, 1606.01],
    ["2026-11-19", 38, 123140.42, 5, 18175.11, 5, 231, 3586.4],
    ["2026-11-20", 47, 143788.65, 5, 16753.05, 5, 159, 3198.2],
    ["2026-11-21", 3, 10647.52, 0, 0, 0, 0, 0.0],
    ["2026-11-22", 6, 20450.8, 1, 3771.98, 0, 0, 0.0],
    ["2026-11-23", 51, 188411.84, 5, 26627.54, 5, 260, 1796.35],
    ["2026-11-24", 45, 158949.1, 10, 40605.63, 5, 213, 2607.62],
    ["2026-11-25", 47, 156632.6, 7, 26903.3, 5, 182, 2557.4],
    ["2026-11-26", 4, 13025.51, 1, 3350.83, 0, 0, 0.0],
    ["2026-11-27", 15, 53250.83, 2, 8632.35, 4, 175, 2509.65],
    ["2026-11-28", 6, 21258.03, 1, 3939.99, 0, 0, 0.0],
    ["2026-11-29", 3, 9878.21, 0, 0, 0, 0, 0.0],
    ["2026-11-30", 53, 177934.86, 7, 28985.97, 5, 269, 3139.24],
    ["2026-12-01", 17, 55662.43, 2, 8412.31, 2, 75, 1217.05]
  ];

  const sample = { asOf, people, carriers, invoices, incoming, daily };

  const source = {
    load: () => new Promise((resolve) => setTimeout(() => resolve(structuredClone(sample)), 180))
  };

  return { brand, format, defaults, labels, source, incomingDelay: 12000 };
})();
