import test from 'node:test';
import assert from 'node:assert/strict';
import { decodeAnswer } from './chatevm.js';
import { ROUNDS, MODEL, RPCS, chat, replay, verifyRound, liveRound } from './index.js';

// Independent ABI fixture based on the actual first recorded transmission.
const word = n => n.toString(16).padStart(64, '0');
const encodeText = text => word(Buffer.byteLength(text)) +
  Buffer.from(text).toString('hex').padEnd(Math.ceil(Buffer.byteLength(text) / 32) * 64, '0');
const first = ROUNDS[0];
const answer = '0x' + word(32) + word(96) + word(160) + first.seed.slice(2)
  + encodeText(first.read) + encodeText(first.reply);

function rpcStub(t, customize = () => undefined) {
  const requests = [];
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    const { method, params } = JSON.parse(options.body);
    requests.push({ url, method, params });
    assert.equal(options.method, 'POST');
    assert.equal(options.credentials, 'omit');
    assert.equal(options.referrerPolicy, 'no-referrer');
    assert.equal(options.redirect, 'error');
    assert.ok(RPCS.includes(url));
    const defaults = { eth_chainId: '0x1', eth_blockNumber: '0x1a', eth_call: answer };
    assert.ok(Object.hasOwn(defaults, method));
    const result = customize(url, method) ?? defaults[method];
    return Response.json({ jsonrpc: '2.0', id: 1, result });
  });
  return requests;
}

test('24 distinct real claim snapshots and unique masked hints', () => {
  assert.equal(ROUNDS.length, 8);
  const all = new Set();
  const words = s => s.toLowerCase().match(/[a-z]{4,}/g) || [];
  const mask = word => word.at(0) + word.length + word.at(-1);
  for (const row of ROUNDS) {
    assert.equal(row.choices.length, 3);
    const { title } = row.choices[row.answer];
    assert.equal(row.prompt, title);
    assert.equal(row.read, title.toLowerCase());
    assert.equal(row.source, 'recorded');
    assert.match(row.seed, /^0x[\da-f]{64}$/);
    assert.ok(Number.isSafeInteger(row.block) && row.block > 0);
    assert.ok(RPCS.includes(row.endpoint));
    assert.ok(row.reply.trim());
    const others = new Set();
    row.choices.forEach((c, i) => {
      assert.equal(c.url, 'https://poidh.xyz/base/bounty/' + c.bountyId);
      assert.ok(!all.has(c.claimId));
      all.add(c.claimId);
      if (i !== row.answer) words(c.title).forEach(w => others.add(mask(w)));
    });
    assert.ok(words(title).some(w => !others.has(mask(w))), title);
  }
  assert.equal(all.size, 24);
});

test('ABI response decoder rejects corrupt offsets, missing or truncated fields', () => {
  assert.deepEqual(decodeAnswer(answer), { read: first.read, reply: first.reply, seed: first.seed });
  for (const raw of ['0x', '0xzz', answer.slice(0, -64), '0x' + word(0) + answer.slice(66),
    answer.slice(0, 130) + 'f'.repeat(64) + answer.slice(194)]) {
    assert.throws(() => decodeAnswer(raw));
  }
});

test('chat and replay use exact selectors, model, gas and block, with no write methods', async t => {
  const requests = rpcStub(t);
  const fresh = await liveRound(first);
  assert.equal(fresh.block, 26);
  assert.equal(fresh.source, 'live');
  assert.equal(first.source, 'recorded');
  assert.equal(await verifyRound(fresh, { block: 300 }), true);
  assert.deepEqual(requests.map(r => r.method),
    ['eth_chainId', 'eth_blockNumber', 'eth_call', 'eth_chainId', 'eth_call']);
  assert.deepEqual(requests[2].params, [{
    to: MODEL, gas: '0x1000000', data: '0x5277e753' + word(32) + encodeText(first.prompt)
  }, '0x1a']);
  assert.deepEqual(requests[4].params, [{
    to: MODEL, gas: '0x1000000', data: '0xdc39e370' + word(64) + first.seed.slice(2) + encodeText(first.prompt)
  }, '0x12c']);
  assert.equal(await verifyRound({ ...first, reply: 'tampered' }), false);
});

test('invalid seed, empty or oversized prompt, prompt mismatch and cancellation fail before fetch', async t => {
  const requests = rpcStub(t);
  await assert.rejects(chat(' '));
  await assert.rejects(chat('é'.repeat(81)));
  await assert.rejects(replay('test', undefined));
  await assert.rejects(replay('test', '0x01'));
  await assert.rejects(chat('test', { block: 0 }));
  await assert.rejects(liveRound({ ...first, prompt: 'tampered' }));
  await assert.rejects(liveRound(first, { signal: AbortSignal.abort() }), { name: 'AbortError' });
  assert.equal(requests.length, 0);
});

test('wrong chain and unresponsive providers cannot silently become live rounds', async t => {
  const requests = rpcStub(t, (url, method) => {
    if (url === RPCS[0] && method === 'eth_chainId') return '0x2105';
    if (url === RPCS[1]) throw new TypeError('offline');
  });
  const fresh = await liveRound(first);
  assert.equal(fresh.endpoint, RPCS[2]);
  assert.equal(requests.filter(r => r.method === 'eth_call').length, 1);
});

test('total outage and a mismatched seed reject instead of reusing archived data', async t => {
  rpcStub(t, (_, method) => method === 'eth_call' ? '0x' : undefined);
  await assert.rejects(liveRound(first), AggregateError);
  t.mock.restoreAll();
  rpcStub(t);
  await assert.rejects(replay(first.prompt, '0x' + '0'.repeat(64)), AggregateError);
});
