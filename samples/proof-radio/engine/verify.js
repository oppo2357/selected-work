// Optional, read-only network audit. Run with Node 20+.
import assert from 'node:assert/strict';
import { ROUNDS, chat, verifyRound } from './index.js';

const bounties = new Map();
const historical = process.argv.includes('--historical');
for (const round of ROUNDS) {
  for (const choice of round.choices) {
    const url = 'https://poidh.xyz/base/bounty/' + choice.bountyId;
    assert.equal(choice.url, url);
    if (!bounties.has(url)) {
      const res = await fetch(url + '/data', {
        credentials: 'omit', redirect: 'error', signal: AbortSignal.timeout(12000)
      });
      assert.ok(res.ok, url + ' HTTP ' + res.status);
      bounties.set(url, await res.json());
    }
    const bounty = bounties.get(url);
    assert.equal(bounty.chainId, 8453);
    assert.equal(bounty.id, choice.bountyId);
    assert.equal(bounty.title, choice.bountyTitle);
    const actual = bounty.claims.find(c => c.claimId === choice.claimId);
    assert.equal(actual?.title, choice.title, 'Mismatch at ' + url + ', claim ' + choice.claimId);
  }
  assert.equal(await verifyRound(round), true, 'Replay mismatch for round ' + round.id);
  if (historical) {
    const original = await chat(round.prompt, { block: round.block });
    for (const key of ['seed','read','reply','block']) assert.equal(original[key], round[key]);
  }
  console.log('Verified #' + round.id, round.prompt, '=>', round.reply);
}
console.log(ROUNDS.length, 'replays,', bounties.size, 'poidh bounties,',
  ROUNDS.reduce((n, r) => n + r.choices.length, 0), 'claim titles,',
  historical ? ROUNDS.length : 0, 'historical calls.');
