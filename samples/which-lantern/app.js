"use strict";

const cases = [
  ["ambiguous", "Lantern", "Two matches. Ask which town before reporting service."],
  ["unique", "Kite", "One match. Report the delay in Dewport."],
  ["missing", "Quartz", "No matches. Say the station was not found."]
];

const $ = selector => document.querySelector(selector);
function add(parent, tag, text, css) {
  const el = document.createElement(tag);
  if (text !== undefined) el.textContent = text;
  if (css) el.className = css;
  parent.append(el);
  return el;
}

function step(list, label, content) {
  const item = add(list, "li");
  add(item, "span", label, "label");
  if (content !== undefined) add(item, "pre", JSON.stringify(content, null, label === "Tool result" ? 2 : 0));
  return item;
}

function showRun(row, i) {
  const total = row.calls.reduce((sum, call) => sum + call.input_tokens + call.output_tokens, 0);
  const card = add($("#runs"), "article");
  const head = add(card, "h3");
  const label = i ? "After" : "Before";
  add(head, "b", label);
  add(head, "small", i ? "Check towns" : "First match");
  add(head, "span", total + " tokens");
  const line = add(card, "ol");
  step(line, row.tool.name + " · arguments", row.tool.arguments);
  step(line, "Tool result", row.tool.result);
  const final = step(line, "Assistant reply");
  add(final, "p", row.answer);
  add(final, "div", row.passed ? "✓ Answer check passed" : "× Answer check failed",
    row.passed ? "check" : "check fail");

  const meta = add($("#meta"), "div");
  add(meta, "strong", label + " · " + row.ms + " ms overall");
  row.calls.forEach((call, n) => {
    add(meta, "p", "Call " + (n+1) + " · " + call.input_tokens + " in / " +
      call.output_tokens + " out · " + call.ms + " ms");
  });
  add(meta, "p", "Trace ID");
  add(meta, "code", row.trace_id);
  add(meta, "p", "Conversation ID");
  add(meta, "code", row.conversation_id);
  return total;
}

function start(data) {
  const pairs = cases.map(([id]) => ["first", "clarify"].map(variant => {
    const matches = data.filter(r => r.case === id && r.variant === variant);
    const row = matches[0];
    if (matches.length !== 1 || !row.question || !row.tool?.arguments || !row.tool.result ||
        !row.answer || !row.trace_id || !row.conversation_id || typeof row.passed !== "boolean" ||
        !Number.isFinite(row.ms) || !row.calls?.length ||
        !row.calls.every(c => Number.isInteger(c.input_tokens) &&
          Number.isInteger(c.output_tokens) && Number.isFinite(c.ms))) {
      throw Error("Incomplete recording");
    }
    return row;
  }));
  if (pairs.some(([a,b]) => a.question !== b.question)) throw Error("Unmatched questions");

  function select(i) {
    document.querySelectorAll("nav button").forEach((b, j) => b.setAttribute("aria-pressed", i === j));
    $("#question").textContent = pairs[i][0].question;
    $("#expect").textContent = "Expected behavior — " + cases[i][2];
    $("#runs").replaceChildren();
    $("#meta").replaceChildren();
    const [before, after] = pairs[i].map(showRun);
    const delta = after - before;
    $("#delta").textContent = (delta > 0 ? "+" : "") + delta + (Math.abs(delta) === 1 ? " token" : " tokens");
  }
  cases.forEach(([,station], i) => {
    const button = add($("nav"), "button");
    add(button, "small", "0" + (i+1));
    button.append(station);
    button.onclick = () => select(i);
  });
  select(0);
  $("#status").hidden = true;
  $("#viewer").hidden = false;
}

fetch("results.json")
  .then(response => {
    if (!response.ok) throw Error("Recording unavailable");
    return response.json();
  })
  .then(start)
  .catch(() => {
    $("#status").textContent = "The recording could not be loaded. Serve this directory over HTTP with a complete results.json.";
  });


