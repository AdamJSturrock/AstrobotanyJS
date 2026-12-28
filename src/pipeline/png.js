// Pure-JS PNG encoder that works identically in Node.js and browsers with zero external dependencies.
// Uses node:zlib in Node, native CompressionStream('deflate') in modern browsers, and falls back to
// valid uncompressed zlib stored blocks if neither is available.

const CRC_TABLE = (() => {
  const t = new Uint32Array(256)
  for (let n = 0; n < 256; n++) {
    let c = n
    for (let k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1)
    t[n] = c >>> 0
  }
  return t
})()

export function crc32(bytes) {
  let c = 0xffffffff
  for (let i = 0; i < bytes.length; i++) c = CRC_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8)
  return (c ^ 0xffffffff) >>> 0
}

function adler32(bytes) {
  let a = 1, b = 0
  for (let i = 0; i < bytes.length; i++) {
    a = (a + bytes[i]) % 65521
    b = (b + a) % 65521
  }
  return ((b << 16) | a) >>> 0
}

function zlibStored(raw) {
  const maxBlock = 65535
  const blocks = Math.max(1, Math.ceil(raw.length / maxBlock))
  const out = new Uint8Array(2 + raw.length + blocks * 5 + 4)
  out[0] = 0x78; out[1] = 0x01
  let p = 2, off = 0
  for (let b = 0; b < blocks; b++) {
    const len = Math.min(maxBlock, raw.length - off)
    const last = b === blocks - 1 ? 1 : 0
    out[p++] = last
    out[p++] = len & 0xff; out[p++] = (len >> 8) & 0xff
    const nlen = (~len) & 0xffff
    out[p++] = nlen & 0xff; out[p++] = (nlen >> 8) & 0xff
    out.set(raw.subarray(off, off + len), p)
    p += len; off += len
  }
  const ad = adler32(raw)
  out[p++] = (ad >>> 24) & 0xff; out[p++] = (ad >>> 16) & 0xff; out[p++] = (ad >>> 8) & 0xff; out[p++] = ad & 0xff
  return out
}

async function zlibDeflate(raw) {
  if (typeof CompressionStream === 'function') {
    try {
      const cs = new CompressionStream('deflate')
      const writer = cs.writable.getWriter()
      writer.write(raw)
      writer.close()
      const chunks = []
      const reader = cs.readable.getReader()
      let total = 0
      for (;;) {
        const { done, value } = await reader.read()
        if (done) break
        chunks.push(value); total += value.length
      }
      const out = new Uint8Array(total)
      let at = 0
      for (const c of chunks) { out.set(c, at); at += c.length }
      return out
    } catch { /* fall through to stored blocks */ }
  }
  return zlibStored(raw)
}

function chunk(type, data) {
  const out = new Uint8Array(12 + data.length)
  const v = new DataView(out.buffer)
  v.setUint32(0, data.length)
  for (let i = 0; i < 4; i++) out[4 + i] = type.charCodeAt(i)
  out.set(data, 8)
  v.setUint32(8 + data.length, crc32(out.subarray(4, 8 + data.length)))
  return out
}

/** encodeGrey(values, width, height) -> Promise<Uint8Array>: a greyscale PNG, 8 bits deep from bytes, 16 from a Uint16Array (heights need the steps). */
export async function encodeGrey(values, width, height) {
  const deep = values.BYTES_PER_ELEMENT === 2 ? 2 : 1, stride = width * deep, raw = new Uint8Array((stride + 1) * height)
  for (let y = 0, o = 0; y < height; y++) { raw[o++] = 1; let hi = 0, lo = 0; for (let x = 0; x < width; x++) { const v = values[y * width + x]; if (deep === 2) { raw[o++] = (v >> 8) - hi; hi = v >> 8 } raw[o++] = (v & 255) - lo; lo = v & 255 } }
  return packPNG(raw, width, height, deep * 8, 0)
}

/**
 * encodePNG(rgba, width, height) -> Promise<Uint8Array>.
 * Encodes an RGBA Uint8Array (width * height * 4 bytes) as a valid 8-bit RGBA PNG using Sub filtering.
 */
export async function encodePNG(rgba, width, height) {
  const stride = width * 4
  const raw = new Uint8Array((stride + 1) * height)
  for (let y = 0; y < height; y++) {
    const rowOut = y * (stride + 1), rowIn = y * stride
    raw[rowOut] = 1 // PNG Sub filter for much better compression of smooth gradients
    for (let x = 0; x < stride; x++) {
      const left = x >= 4 ? rgba[rowIn + x - 4] : 0
      raw[rowOut + 1 + x] = (rgba[rowIn + x] - left) & 0xff
    }
  }
  return packPNG(raw, width, height, 8, 6)
}
async function packPNG(raw, width, height, bits, type) {
  const ihdr = new Uint8Array(13), dv = new DataView(ihdr.buffer)
  dv.setUint32(0, width); dv.setUint32(4, height)
  ihdr[8] = bits; ihdr[9] = type; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0
  const idat = await zlibDeflate(raw)
  const sig = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10])
  const c1 = chunk('IHDR', ihdr), c2 = chunk('IDAT', idat), c3 = chunk('IEND', new Uint8Array(0))
  const out = new Uint8Array(sig.length + c1.length + c2.length + c3.length)
  let at = 0
  for (const part of [sig, c1, c2, c3]) { out.set(part, at); at += part.length }
  return out
}
