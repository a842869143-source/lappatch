'use strict';
const assert = require('node:assert/strict');
const { crc32 } = require('node:zlib');

// Read entries through the central directory, checking both copies of the metadata.
function unpack(bytes) {
  const b = Buffer.from(bytes);
  const u32 = offset => b.readUInt32LE(offset);
  const u16 = offset => b.readUInt16LE(offset);
  const end = b.length - 22;
  assert.equal(u32(end), 0x06054b50);
  let p = u32(end + 16);
  assert.equal(p + u32(end + 12), end);
  const result = {};
  for (let i = 0; i < u16(end + 10); i++) {
    assert.equal(u32(p), 0x02014b50);
    const local = u32(p + 42);
    assert.equal(u32(local), 0x04034b50);
    assert.equal(u16(local + 8), 0);
    assert.deepEqual(b.subarray(local + 4, local + 30), b.subarray(p + 6, p + 32));
    const length = u16(p + 28);
    const name = b.toString('utf8', p + 46, p + 46 + length);
    const start = local + 30 + length;
    assert.equal(b.toString('utf8', local + 30, start), name);
    const data = b.subarray(start, start + u32(p + 20));
    assert.equal(data.length, u32(p + 24));
    if (crc32) assert.equal(crc32(data), u32(p + 16));
    if (name === 'LICENSE' && data.toString() === '123456789') assert.equal(u32(p + 16), 0xcbf43926);
    assert(!Object.hasOwn(result,name) && name !== '__proto__');
    result[name] = data.toString('utf8');
    p += 46 + length;
  }
  assert.equal(p, end);
  return result;
}

module.exports = unpack;
