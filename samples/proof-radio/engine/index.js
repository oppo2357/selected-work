import { chat, replay } from './chatevm.js';
export { MODEL, RPCS, chat, replay } from './chatevm.js';
export { ROUNDS } from './rounds.js';

function titleFor(round) {
  const title = round.choices?.[round.answer]?.title;
  if (!title || title !== round.prompt) throw new Error('Claim title does not match prompt');
  return title;
}

// Fetch a new transmission for this exact poidh claim. Never counterfeit a
// live result from an archive if the network is unavailable.
export async function liveRound(round, options) {
  const fresh = await chat(titleFor(round), options);
  if (fresh.read !== round.read) throw new Error('ChatEVM read a different title');
  return { ...round, ...fresh, source: 'live' };
}

// Replay at the current head. No access to historical RPC state is required.
export async function verifyRound(round, options) {
  const result = await replay(titleFor(round), round.seed, options);
  return result.read === round.read && result.reply === round.reply && result.seed === round.seed;
}
