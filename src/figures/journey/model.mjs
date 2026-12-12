// Truth model for the transaction-journey diorama.
// Pure: the build (Node) lays the scene out from it and hands the page script
// (src/scripts/txJourneySim.ts) every number it shows through out/scene.json.
import { createHash, createPublicKey, verify } from "node:crypto";

export const SAT_PER_BTC = 100000000;

// The user's transaction (same id and recipient the rest of the page uses).
export const TX_ID = "4b3f…a2d1";
export const TO_ADDR = "bc1qxy…w0en3";
export const VSIZE = 223; // vB
export const AMOUNTS = [0.001, 0.005, 0.02]; // BTC, the hero's MONTO buttons
export const RATES = [6, 12, 24]; // sat/vB, the hero's BAJA / MEDIA / ALTA buttons

export const feeOf = (rate) => rate * VSIZE; // sat
export const btc = (sat) => (sat / SAT_PER_BTC).toFixed(8);

// The rest of the mempool the miner sees: fee rate in sat/vB. The block (a crate) has
// room for a fixed number of transactions; the miner fills it highest fee rate first.
export const OTHERS = [52, 38, 30, 22, 17, 14, 9, 8, 5, 4, 3, 2];
export const BLOCK_SLOTS = 9;

/** The fee-sorted queue with the user's tx in it: [{ id, rate, mine }], highest rate first. */
export function queueOf(rate) {
  const all = OTHERS.map((r, i) => ({ id: i, rate: r, mine: false }));
  all.push({ id: OTHERS.length, rate, mine: true });
  // ties go to the transaction that was already waiting
  return all.sort((a, b) => b.rate - a.rate || (a.mine ? 1 : 0) - (b.mine ? 1 : 0));
}
/** 1-based place of the user's tx in the queue; it is in the block when rank <= BLOCK_SLOTS. */
export const rankOf = (rate) => queueOf(rate).findIndex((t) => t.mine) + 1;


// How high a token floats in the mempool pool: 0 on the floor (1 sat/vB), 1 at the surface
// (48 sat/vB), one equal step per doubling. Dearer ones break the surface.
export const buoyancyOf = (rate) => Math.min(1.02, Math.log2(rate) / Math.log2(48));

// ---- the block ----
export const HEIGHT = 840000;
export const PREV = [839998, 839999];
export const NEXT = [840001, 840002, 840003, 840004, 840005];
// the real hashes of blocks 840,000…840,004: each of NEXT carries the one before it
export const NEXT_PREV_HASH = [
  "0000000000000000000320283a032748cef8227873ff4872689bf23f1cda83a5",
  "00000000000000000001b48a75d5a3077913f3f441eb7e08c13c43f768db2463",
  "00000000000000000002c0cc73626b56fb3ee1ce605b0ce125cc4fb58775a0a9",
  "00000000000000000001cfe8671cb9269dfeded2c4e900e365fffae09b34b119",
  "000000000000000000028458274b1f458d57d817fdce349e31dd5cb51b277d36",
];
export const confirmationsOf = (stacked) => 1 + stacked; // own block counts as the first

// ---- proof of work: the real header of block 840,000 ----
// Every try hashes these 76 bytes plus a 4-byte nonce (double SHA-256, read backwards). The
// block is valid when the hash is not above the target, which here takes 19 leading zeros.
const HEADER =
  "00e05f2aab948491071265ad552351d0ad625745668da54b0172010000000000000000004f89a5d73bd4d4887f25981fe81892ccafda10c27f52d6f3dd28183a7c411b03b707236619420317";
export const NONCE_WIN = 3932395645;
export const WIN_HASH = "0000000000000000000320283a032748cef8227873ff4872689bf23f1cda83a5";
export const TARGET = "034219".padStart(24, "0").padEnd(64, "0"); // from the header's bits, 0x17034219
// bytes 4..36 of the header are the previous block's hash: this is what chains the blocks
export const PREV_HASH = Buffer.from(HEADER.slice(8, 72), "hex").reverse().toString("hex");
export const ZEROS = TARGET.search(/[^0]/);

const sha = (bytes) => createHash("sha256").update(bytes).digest();
export function hashOf(nonce) {
  const bytes = Buffer.alloc(80);
  Buffer.from(HEADER, "hex").copy(bytes);
  bytes.writeUInt32LE(nonce, 76);
  return sha(sha(bytes)).reverse().toString("hex");
}
export const zerosOf = (hash) => hash.search(/[^0]/);
export const validOf = (nonce) => hashOf(nonce) <= TARGET;
if (hashOf(NONCE_WIN) !== WIN_HASH || ZEROS !== 19) throw new Error("the header no longer hashes to block 840,000");

// ---- the signature (ECDSA on secp256k1, Bitcoin's curve) ----
// A demo wallet signs "recipient | amount | fee rate", so every choice on the page gets its own
// signature. It stands for the real thing: a wallet signs the digest of the whole transaction.
const FIELD = 2n ** 256n - 2n ** 32n - 977n;
const ORDER = 0xfffffffffffffffffffffffffffffffebaaedce6af48a03bbfd25e8cd0364141n;
const G = [0x79be667ef9dcbbac55a06295ce870b07029bfcdb2dce28d959f2815b16f81798n, 0x483ada7726a3c4655da4fbfc0e1108a8fd17b448a68554199c47d08ffb10d4b8n];
const mod = (a, m) => ((a % m) + m) % m;
function inverse(a, m) {
  let [r0, r1, x0, x1] = [m, mod(a, m), 0n, 1n];
  while (r1) {
    const f = r0 / r1;
    [r0, r1, x0, x1] = [r1, r0 - f * r1, x1, x0 - f * x1];
  }
  return mod(x0, m);
}
function addPoints(a, b) {
  if (!a || !b) return a ?? b;
  if (a[0] === b[0] && a[1] !== b[1]) return null;
  const slope = a[0] === b[0] ? 3n * a[0] * a[0] * inverse(2n * a[1], FIELD) : (b[1] - a[1]) * inverse(b[0] - a[0], FIELD);
  const x = mod(slope * slope - a[0] - b[0], FIELD);
  return [x, mod(slope * (a[0] - x) - a[1], FIELD)];
}
function timesG(n) {
  let sum = null;
  for (let p = G; n; n >>= 1n, p = addPoints(p, p)) if (n & 1n) sum = addPoints(sum, p);
  return sum;
}
const big = (bytes) => BigInt(`0x${bytes.toString("hex")}`);
const hex32 = (n) => n.toString(16).padStart(64, "0");
// made up for this page and derived from public text: never use it for real money
const PRIVATE_KEY = mod(big(sha("tx-terminal demo wallet")), ORDER);
const PUBLIC_KEY = timesG(PRIVATE_KEY);
const b64 = (n) => Buffer.from(hex32(n), "hex").toString("base64url");
const PUBLIC = createPublicKey({ key: { kty: "EC", crv: "secp256k1", x: b64(PUBLIC_KEY[0]), y: b64(PUBLIC_KEY[1]) }, format: "jwk" });

export function signatureOf(amount, rate) {
  const message = Buffer.from(`${TO_ADDR}|${amount}|${rate}`);
  // the nonce comes from the key and the message, so the build always gives the same signature
  const nonce = mod(big(sha(Buffer.concat([Buffer.from(hex32(PRIVATE_KEY), "hex"), message]))), ORDER);
  const r = mod(timesG(nonce)[0], ORDER);
  const s = mod(inverse(nonce, ORDER) * (big(sha(message)) + r * PRIVATE_KEY), ORDER);
  const signature = hex32(r) + hex32(s < ORDER - s ? s : ORDER - s);
  if (!verify("sha256", message, { key: PUBLIC, dsaEncoding: "ieee-p1363" }, Buffer.from(signature, "hex"))) throw new Error("the signature does not verify");
  return signature;
}
