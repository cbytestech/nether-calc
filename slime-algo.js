// Desktop/Projects/nether-calc/slime-algo.js
// Pure slime-chunk math, no DOM. Loaded by the browser (global SlimeAlgo) and by node for tests.
const SlimeAlgo = (function () {
  // ---- Java edition: java.util.Random seeded from the world seed and chunk coords ----
  function javaSeed(str) {
    str = String(str).trim(); if (!str) return null;
    if (/^-?\d+$/.test(str)) return BigInt.asUintN(64, BigInt(str));
    let h = 0; for (let i = 0; i < str.length; i++) h = (Math.imul(31, h) + str.charCodeAt(i)) | 0; // String.hashCode()
    return BigInt.asUintN(64, BigInt(h));
  }
  // 48-bit LCG step (0x5DEECE66D, 0xB) done in two 24-bit halves so it stays in exact double range
  function step(s) {
    const sl = s % 16777216, sh = Math.floor(s / 16777216);
    const lo = sl * 0xECE66D + 0xB, nl = lo % 16777216, c = Math.floor(lo / 16777216);
    const nh = (sh * 0xECE66D + sl * 0x5DE + c) % 16777216;
    return nh * 16777216 + nl;
  }
  function javaSlime(sb, x, z) {
    const t = sb + BigInt(Math.imul(Math.imul(x, x), 0x4c1906)) + BigInt(Math.imul(x, 0x5ac0db)) +
      BigInt(Math.imul(z, z)) * 0x4307a7n + BigInt(Math.imul(z, 0x5f24f));
    let s = Number(BigInt.asUintN(48, t ^ 0x3ad8025fn ^ 0x5DEECE66Dn)); // new Random(seed ^ 0x3ad8025f)
    for (;;) { // nextInt(10)
      s = step(s);
      const bits = Math.floor(s / 131072), val = bits % 10;
      if (bits - val + 9 < 2147483648) return val === 0;
    }
  }
  // ---- Bedrock edition: MT19937 seeded from chunk coords only (world seed is not used) ----
  function mtFirst(seed) {
    const mt = new Uint32Array(398); mt[0] = seed >>> 0;
    for (let i = 1; i < 398; i++) { const p = (mt[i - 1] ^ (mt[i - 1] >>> 30)) >>> 0; mt[i] = (Math.imul(1812433253, p) + i) >>> 0; }
    const y = ((mt[0] & 0x80000000) | (mt[1] & 0x7fffffff)) >>> 0;
    let r = (mt[397] ^ (y >>> 1) ^ ((y & 1) ? 0x9908b0df : 0)) >>> 0;
    r = (r ^ (r >>> 11)) >>> 0; r = (r ^ ((r << 7) & 0x9d2c5680)) >>> 0; r = (r ^ ((r << 15) & 0xefc60000)) >>> 0; r = (r ^ (r >>> 18)) >>> 0;
    return r;
  }
  function bedrockSlime(x, z) { return mtFirst((Math.imul(x, 522133279) ^ z) >>> 0) % 10 === 0; }

  return { javaSeed, step, javaSlime, mtFirst, bedrockSlime };
})();
if (typeof module !== "undefined") module.exports = SlimeAlgo;
