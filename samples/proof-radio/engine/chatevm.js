// IChatModel on Ethereum. The only RPC methods used below are reads.
export const MODEL = '0x3165ad535cfde975687fcb1999a7b6f8e9b1c6d0';
export const RPCS = Object.freeze([
  'https://ethereum-rpc.publicnode.com',
  'https://eth.drpc.org',
  'https://rpc.mevblocker.io'
]);

const word = n => n.toString(16).padStart(64, '0');
const toHex = bytes => Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('');
const utf8 = new TextDecoder('utf-8', { fatal: true });

function encode(prompt, seed) {
  if (typeof prompt !== 'string' || !prompt.trim()) throw new TypeError('Empty claim title');
  const bytes = new TextEncoder().encode(prompt);
  if (bytes.length > 160) throw new RangeError('ChatEVM accepts up to 160 bytes');
  const tail = word(bytes.length) + toHex(bytes).padEnd(64 * Math.ceil(bytes.length / 32), '0');
  if (seed === undefined) return '0x5277e753' + word(32) + tail; // chat(bytes)
  if (typeof seed !== 'string' || !/^0x[\da-f]{64}$/i.test(seed)) throw new TypeError('Invalid seed');
  return '0xdc39e370' + word(64) + seed.slice(2) + tail; // replay(bytes,bytes32)
}

// ABI return value: a single dynamic tuple (bytes read, bytes reply, bytes32 seed).
export function decodeAnswer(hex) {
  if (typeof hex !== 'string' || hex.length > 4098 || !/^0x(?:[\da-f]{64}){6,}$/i.test(hex)) {
    throw new Error('Invalid ChatEVM result');
  }
  const bytes = Uint8Array.from(hex.slice(2).match(/../g), pair => parseInt(pair, 16));
  const offset = i => {
    if (i + 32 > bytes.length || bytes.subarray(i, i + 28).some(Boolean)) throw new Error('Invalid ABI offset');
    return new DataView(bytes.buffer).getUint32(i + 28);
  };
  const text = data => {
    const length = offset(data);
    if (!length || length > bytes.length - data - 32) throw new Error('Invalid ABI string');
    return utf8.decode(bytes.subarray(data + 32, data + 32 + length));
  };
  const base = offset(0);
  if (base !== 32 || offset(base) !== 96) throw new Error('Invalid ChatEVM tuple');
  const read = text(base + 96);
  const replyOffset = offset(base + 32);
  if (replyOffset !== 128 + Math.ceil(offset(base + 96) / 32) * 32) throw new Error('Invalid reply offset');
  const reply = text(base + replyOffset);
  const seed = '0x' + toHex(bytes.subarray(base + 64, base + 96));
  return { read, reply, seed };
}

async function rpc(endpoint, method, params, signal) {
  const response = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }),
    credentials: 'omit', referrerPolicy: 'no-referrer', redirect: 'error', signal
  });
  if (!response.ok) throw new Error('RPC HTTP ' + response.status);
  const json = await response.json();
  if (json.error || json.id !== 1 || json.jsonrpc !== '2.0' || typeof json.result !== 'string') {
    throw new Error('RPC rejected ' + method);
  }
  return json.result;
}

async function query(prompt, seed, { signal, block, timeoutMs = 4500 } = {}) {
  const data = encode(prompt, seed);
  if (block !== undefined && (!Number.isSafeInteger(block) || block <= 0)) throw new RangeError('Invalid block');
  const failures = [];
  for (const endpoint of RPCS) {
    signal?.throwIfAborted();
    const controller = new AbortController();
    const cancel = () => controller.abort();
    const timer = setTimeout(cancel, timeoutMs);
    signal?.addEventListener('abort', cancel, { once: true });
    try {
      const request = (method, params = []) => rpc(endpoint, method, params, controller.signal);
      if (await request('eth_chainId') !== '0x1') throw new Error('Unexpected chain');
      const tag = block === undefined ? await request('eth_blockNumber') : '0x' + block.toString(16);
      if (!/^0x[\da-f]{1,12}$/i.test(tag)) throw new Error('Invalid block tag');
      const raw = await request('eth_call', [{ to: MODEL, gas: '0x1000000', data }, tag]);
      const result = decodeAnswer(raw);
      if (seed !== undefined && result.seed !== seed.toLowerCase()) throw new Error('Unexpected reply seed');
      return { ...result, block: Number(tag), endpoint };
    } catch (err) {
      signal?.throwIfAborted();
      failures.push(err);
    } finally {
      clearTimeout(timer);
      signal?.removeEventListener('abort', cancel);
    }
  }
  throw new AggregateError(failures, 'ChatEVM could not be reached on Ethereum mainnet');
}

export function chat(prompt, options) {
  return query(prompt, undefined, options);
}

export async function replay(prompt, seed, options) {
  if (seed === undefined) throw new TypeError('Missing seed');
  return query(prompt, seed, options);
}
