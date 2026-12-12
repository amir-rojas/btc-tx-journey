// Run with `node src/lib/keys.test.mjs`. Expected values: the examples in BIP-84 and BIP-86, and the
// first BIP-44 and BIP-49 addresses any wallet shows for the same phrase.
import assert from 'node:assert/strict';
import { walletOf } from './keys.mjs';

const { keys } = walletOf(`${'abandon '.repeat(11)}about`, 2);
assert.equal(keys[0].public, '0330d54fd0dd420a6e5f8d3624f5f3482cae350f79d5f0753bf5beef9c2d91af3c');
assert.deepEqual(keys[0].addresses, {
	legacy: '1LqBGSKuX5yYUonjxT5qGfpUsXKYYWeabA',
	p2sh: '37VucYSaXLCAsxYyAPfbSi9eh4iEcbShgf',
	segwit: 'bc1qcr8te4kr609gcawutmrza0j4xv80jy8z306fyu',
	taproot: 'bc1p5cyxnuxmeuwuvkwfem96lqzszd02n6xdcjrs20cac6yqjjwudpxqkedrcr',
});
assert.equal(keys[1].addresses.segwit, 'bc1qnjg0jd8228aq7egyzacy8cys3knf9xvrerkf9g');
assert.equal(keys[1].addresses.taproot, 'bc1p4qhjn9zdvkux4e44uhx8tc55attvtyu358kutcqkudyccelu0was9fqzwh');
console.log('keys: ok');
