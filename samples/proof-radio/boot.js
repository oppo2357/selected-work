import {ROUNDS, verifyRound, liveRound} from './engine/index.js';
import {adapt} from './bridge.js';
window.PROOF_RADIO = adapt(ROUNDS, verifyRound);
window.PROOF_RADIO.fresh = round => liveRound(round, {signal:AbortSignal.timeout(15000)});
await import('./app.js');
