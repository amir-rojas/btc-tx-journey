// Derives real Bitcoin keys and addresses from a recovery phrase (BIP-39, BIP-32, BIP-44/49/84/86).
// Runs only while the site is built: the page ships the results, not this code.
// The phrases used are the public BIP-39 test vectors. `node src/lib/keys.test.mjs` checks the output.

import { createECDH, createHash, createHmac, pbkdf2Sync } from 'node:crypto';

const P = 2n ** 256n - 2n ** 32n - 977n;
const N = 0xfffffffffffffffffffffffffffffffebaaedce6af48a03bbfd25e8cd0364141n;
const mod = (a, m = P) => ((a % m) + m) % m;
const power = (base, exp) => {
	let out = 1n;
	for (let b = mod(base), e = exp; e > 0n; e >>= 1n, b = mod(b * b)) if (e & 1n) out = mod(out * b);
	return out;
};
const toInt = (buf) => BigInt(`0x${buf.toString('hex')}`);
const to32 = (n) => Buffer.from(n.toString(16).padStart(64, '0'), 'hex');
const sha256 = (b) => createHash('sha256').update(b).digest();
const hash160 = (b) => createHash('ripemd160').update(sha256(b)).digest();

/** Public key of a private key: 04 || x || y. */
const pointOf = (priv) => {
	const ec = createECDH('secp256k1');
	ec.setPrivateKey(priv);
	const raw = ec.getPublicKey();
	return { x: toInt(raw.subarray(1, 33)), y: toInt(raw.subarray(33)) };
};
const compressed = ({ x, y }) => Buffer.concat([Buffer.from([y & 1n ? 3 : 2]), to32(x)]);

const child = ({ priv, chain }, index, hardened = false) => {
	const i = Buffer.alloc(4);
	i.writeUInt32BE(hardened ? index + 0x80000000 : index);
	const data = hardened ? Buffer.concat([Buffer.from([0]), priv, i]) : Buffer.concat([compressed(pointOf(priv)), i]);
	const h = createHmac('sha512', chain).update(data).digest();
	return { priv: to32(mod(toInt(h.subarray(0, 32)) + toInt(priv), N)), chain: h.subarray(32) };
};

const B58 = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
const base58check = (version, payload) => {
	const body = Buffer.concat([Buffer.from([version]), payload]);
	const full = Buffer.concat([body, sha256(sha256(body)).subarray(0, 4)]);
	let out = '';
	for (let n = toInt(full); n > 0n; n /= 58n) out = B58[Number(n % 58n)] + out;
	for (const byte of full) {
		if (byte) break;
		out = `1${out}`;
	}
	return out;
};

const B32 = 'qpzry9x8gf2tvdw0s3jn54khce6mua7l';
const polymod = (values) => {
	const gen = [0x3b6a57b2, 0x26508e6d, 0x1ea119fa, 0x3d4233dd, 0x2a1462b3];
	let chk = 1;
	for (const v of values) {
		const top = chk >>> 25;
		chk = ((chk & 0x1ffffff) << 5) ^ v;
		gen.forEach((g, i) => {
			if ((top >> i) & 1) chk ^= g;
		});
	}
	return chk;
};
/** bech32 for witness version 0, bech32m for later ones. */
const segwit = (version, program) => {
	const words = [version];
	let acc = 0;
	let bits = 0;
	for (const byte of program) {
		acc = (acc << 8) | byte;
		bits += 8;
		while (bits >= 5) words.push((acc >> (bits -= 5)) & 31);
		acc &= (1 << bits) - 1;
	}
	if (bits) words.push((acc << (5 - bits)) & 31);
	const chk = polymod([3, 3, 0, 2, 3, ...words, 0, 0, 0, 0, 0, 0]) ^ (version ? 0x2bc830a3 : 1);
	return `bc1${[...words, ...[0, 1, 2, 3, 4, 5].map((i) => (chk >>> (5 * (5 - i))) & 31)].map((w) => B32[w]).join('')}`;
};

/** Taproot output key: the public key plus a tweak made from itself. */
const taproot = ({ x, y }) => {
	const tag = sha256(Buffer.from('TapTweak'));
	const t = pointOf(sha256(Buffer.concat([tag, tag, to32(x)])));
	const evenY = y & 1n ? P - y : y;
	const slope = mod((t.y - evenY) * power(t.x - x, P - 2n));
	return to32(mod(slope * slope - x - t.x));
};

const FORMATS = {
	legacy: { purpose: 44, address: (pub) => base58check(0x00, hash160(compressed(pub))) },
	p2sh: { purpose: 49, address: (pub) => base58check(0x05, hash160(Buffer.concat([Buffer.from([0x00, 0x14]), hash160(compressed(pub))]))) },
	segwit: { purpose: 84, address: (pub) => segwit(0, hash160(compressed(pub))) },
	taproot: { purpose: 86, address: (pub) => segwit(1, taproot(pub)) },
};

/** The first `count` receiving keys of a phrase, with the address each format gives at that position. */
export function walletOf(phrase, count) {
	const seed = pbkdf2Sync(phrase, 'mnemonic', 2048, 64, 'sha512');
	const root = createHmac('sha512', 'Bitcoin seed').update(seed).digest();
	const master = { priv: root.subarray(0, 32), chain: root.subarray(32) };
	const branches = Object.entries(FORMATS).map(([id, { purpose, address }]) => {
		const account = child(child(child(master, purpose, true), 0, true), 0, true);
		return { id, address, receive: child(account, 0) };
	});
	return {
		phrase,
		keys: Array.from({ length: count }, (_, i) => {
			const own = branches.map((b) => ({ ...b, priv: child(b.receive, i).priv }));
			const main = own.find((b) => b.id === 'segwit');
			return {
				private: main.priv.toString('hex'),
				public: compressed(pointOf(main.priv)).toString('hex'),
				addresses: Object.fromEntries(own.map((b) => [b.id, b.address(pointOf(b.priv))])),
			};
		}),
	};
}
