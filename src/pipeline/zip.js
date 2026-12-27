// Minimal zero-dependency ZIP archive writer (Node.js + browser) for OBJ+MTL+PBR bundles, LOD packs and Engine Kits.
import { crc32 } from './png.js'

const enc = new TextEncoder()

/**
 * buildZip(entries) -> Uint8Array.
 * entries: Array of { name: string, data: Uint8Array | string }.
 * Writes a standard store-mode ZIP archive readable by macOS, Windows, Linux, Unity, Unreal, Godot and Blender.
 */
export function buildZip(entries) {
  const files = entries.map(e => {
    const nameBytes = enc.encode(e.name.replace(/^\/+/, ''))
    const data = typeof e.data === 'string' ? enc.encode(e.data) : (e.data instanceof Uint8Array ? e.data : new Uint8Array(e.data))
    return { nameBytes, data, crc: crc32(data) }
  })

  let total = 22
  for (const f of files) total += 30 + f.nameBytes.length + f.data.length + 46 + f.nameBytes.length
  const out = new Uint8Array(total), view = new DataView(out.buffer)
  const offsets = []
  let p = 0

  // Local file headers + file payloads
  for (const f of files) {
    offsets.push(p)
    view.setUint32(p, 0x04034b50, true) // signature
    view.setUint16(p + 4, 20, true)     // version needed
    view.setUint16(p + 6, 0x0800, true) // UTF-8 flag
    view.setUint16(p + 8, 0, true)      // compression: store
    view.setUint16(p + 10, 0, true)     // mod time
    view.setUint16(p + 12, 0x5421, true)// mod date
    view.setUint32(p + 14, f.crc, true)
    view.setUint32(p + 18, f.data.length, true)
    view.setUint32(p + 22, f.data.length, true)
    view.setUint16(p + 26, f.nameBytes.length, true)
    view.setUint16(p + 28, 0, true)
    p += 30
    out.set(f.nameBytes, p); p += f.nameBytes.length
    out.set(f.data, p); p += f.data.length
  }

  // Central directory
  const cdStart = p
  for (let i = 0; i < files.length; i++) {
    const f = files[i]
    view.setUint32(p, 0x02014b50, true)
    view.setUint16(p + 4, 20, true)
    view.setUint16(p + 6, 20, true)
    view.setUint16(p + 8, 0x0800, true)
    view.setUint16(p + 10, 0, true)
    view.setUint16(p + 12, 0, true)
    view.setUint16(p + 14, 0x5421, true)
    view.setUint32(p + 16, f.crc, true)
    view.setUint32(p + 20, f.data.length, true)
    view.setUint32(p + 24, f.data.length, true)
    view.setUint16(p + 28, f.nameBytes.length, true)
    view.setUint16(p + 30, 0, true)
    view.setUint16(p + 32, 0, true)
    view.setUint16(p + 34, 0, true)
    view.setUint16(p + 36, 0, true)
    view.setUint32(p + 38, 0, true)
    view.setUint32(p + 42, offsets[i], true)
    p += 46
    out.set(f.nameBytes, p); p += f.nameBytes.length
  }
  const cdSize = p - cdStart

  // End of central directory
  view.setUint32(p, 0x06054b50, true)
  view.setUint16(p + 4, 0, true)
  view.setUint16(p + 6, 0, true)
  view.setUint16(p + 8, files.length, true)
  view.setUint16(p + 10, files.length, true)
  view.setUint32(p + 12, cdSize, true)
  view.setUint32(p + 16, cdStart, true)
  view.setUint16(p + 20, 0, true)
  return out
}

/** readZip(bytes) -> Map of name to bytes. Only what buildZip() writes: files stored as they are. */
export function readZip(b) {
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength), out = new Map(), dec = new TextDecoder(); let p = 0
  while (p + 30 <= b.length && v.getUint32(p, true) === 0x04034b50) {
    if (v.getUint16(p + 8, true)) throw new Error('This zip is compressed; readZip only reads stored files.')
    const size = v.getUint32(p + 18, true), n = v.getUint16(p + 26, true), from = p + 30 + n + v.getUint16(p + 28, true)
    out.set(dec.decode(b.subarray(p + 30, p + 30 + n)), b.subarray(from, from + size)); p = from + size
  }
  return out
}
