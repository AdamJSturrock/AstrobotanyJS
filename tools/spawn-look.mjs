#!/usr/bin/env node
// Looks at the Spawn mod's own material without Spawn: draws plants with its WGSL on Chrome's software graphics card.
//   node tools/spawn-look.mjs --family netwood --seed 22 --out out/spawn.png
//   --families a,b,c   several   --look day|night   --lod 1..5 or 1,2,3   --times 0,1,2   --size 420x500   --zoom 1   --yaw 0.5   --colour 0
// The lighting round it is ours, not Spawn's, so read it for shape, colour, glow and movement, not for exposure.
import { mkdirSync, readFileSync } from 'node:fs'
import { dirname } from 'node:path'
import { bytesOf, openCard, openHost, wgslOf } from '../test/spawn-host.mjs'
import { STRIDE, levelOf, numberOf, pack, recipeOf, rowOf } from '../plugins/spawn/generator.js'
import { png, sheet } from './raster.mjs'
import { buildSpawn } from './spawn.mjs'

const a = {}; for (let i = 2; i < process.argv.length; i += 2) a[process.argv[i].slice(2)] = process.argv[i + 1]
const posters = JSON.parse(readFileSync(new URL('../studio/posters.json', import.meta.url))), [W, H] = (a.size ?? '420x500').split('x').map(Number), night = a.look === 'night', SS = 2
const list = s => String(s).split(','), jobs = list(a.families ?? a.family ?? 'netwood').flatMap(family => list(a.lod ?? 1).flatMap(lod => list(a.times ?? 0).map(t => ({ family, lod: +lod, t: +t, seed: +(a.seed ?? posters[family] ?? 25) }))))
const { out: folder } = await buildSpawn({ out: new URL('../out/spawn-look', import.meta.url).pathname, sheets: false, forms: false }), host = await openHost(folder), card = await openCard(); if (!card) throw new Error('No Chrome with WebGPU here')
const { tree, detail } = host, code = wgslOf(tree), side = detail.pictures[0].width, b64 = x => Buffer.from(x.buffer, x.byteOffset, x.byteLength).toString('base64'), pics = []
try {
  for (const { family, lod, t, seed } of jobs) {
    const g = recipeOf({ model: numberOf(family), seed, colour: +(a.colour ?? 0) }), d = levelOf(g, lod), p = pack(d), { bytes, wide } = bytesOf(p.data, tree.attributes, STRIDE), row = rowOf(levelOf(g, 2)), styles = new Float32Array(64); styles.set([0.8, 0.6, 1, 1]); styles.set(row, 32)
    const mid = [0, 1, 2].map(k => (d.min[k] + d.max[k]) / 2), R = Math.max(d.max[1] - d.min[1], (d.max[0] - d.min[0]) * H / W, d.max[2] - d.min[2]) / 2, far = R * 3.6 / +(a.zoom ?? 1), yaw = +(a.yaw ?? 0.5), pitch = 0.14
    const eye = [mid[0] + Math.sin(yaw) * Math.cos(pitch) * far, mid[1] + Math.sin(pitch) * far, mid[2] + Math.cos(yaw) * Math.cos(pitch) * far], sub = (x, y) => x.map((v, i) => v - y[i]), unit = v => { const l = Math.hypot(...v); return v.map(x => x / l) }, cross = (x, y) => [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]], dot = (x, y) => x.reduce((s, v, i) => s + v * y[i], 0)
    const z = unit(sub(eye, mid)), x = unit(cross([0, 1, 0], z)), y = cross(z, x), f = 3.1, near = far * 0.05, end = far * 4, A = end / (near - end), B = near * end / (near - end), fx = f * H / W
    const view = [x[0] * fx, y[0] * f, z[0] * A, -z[0], x[1] * fx, y[1] * f, z[1] * A, -z[1], x[2] * fx, y[2] * f, z[2] * A, -z[2], -dot(x, eye) * fx, -dot(y, eye) * f, -dot(z, eye) * A + B, dot(z, eye)]
    const lights = night ? [[-0.4, 0.8, -0.5], [0.05, 0.07, 0.12], [0.03, 0.045, 0.08], [0.01, 0.012, 0.02]] : [[0.55, 0.7, 0.45], [1.5, 1.42, 1.25], [0.42, 0.5, 0.62], [0.2, 0.18, 0.16]]
    const camera = Float32Array.from([...eye, t, ...view, ...unit(lights[0]), 0, ...lights[1], 0, ...lights[2], 0, ...lights[3], 0])
    const out = await card.page.evaluate(async o => {
      const un = s => Uint8Array.from(atob(s), c => c.charCodeAt(0)), D = globalThis.device; D.pushErrorScope('validation')
      const make = (b, usage) => { const q = D.createBuffer({ size: Math.ceil(b.length / 4) * 4, usage: usage | GPUBufferUsage.COPY_DST }); D.queue.writeBuffer(q, 0, b.length % 4 ? new Uint8Array([...b, 0, 0, 0].slice(0, Math.ceil(b.length / 4) * 4)) : b); return q }
      const module = D.createShaderModule({ code: o.code }), info = (await module.getCompilationInfo()).messages.filter(m => m.type === 'error').map(m => `${m.lineNum}: ${m.message}`); if (info.length) return { error: info.join('\n') }
      const tex = D.createTexture({ size: [o.side, o.side, 2], format: 'rgba8unorm', mipLevelCount: 1, usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST }); o.pictures.forEach((p, i) => D.queue.writeTexture({ texture: tex, origin: [0, 0, i] }, un(p), { bytesPerRow: o.side * 4 }, [o.side, o.side]))
      const pipe = D.createRenderPipeline({ layout: 'auto', vertex: { module, entryPoint: 'hostVertex', buffers: [{ arrayStride: o.wide, attributes: o.attributes }] }, fragment: { module, entryPoint: 'hostFragment', targets: [{ format: 'rgba16float' }] }, primitive: { cullMode: 'none' }, depthStencil: { format: 'depth32float', depthWriteEnabled: true, depthCompare: 'less' } })
      const sampler = D.createSampler({ addressModeU: 'repeat', addressModeV: 'repeat', magFilter: 'linear', minFilter: 'linear' })
      const all = [{ binding: 0, resource: { buffer: make(un(o.camera), GPUBufferUsage.UNIFORM) } }, { binding: 1, resource: { buffer: make(new Uint8Array(Float32Array.from([0, 0, 0, 1, 1, 0, 1, 0]).buffer), GPUBufferUsage.UNIFORM) } }, { binding: 2, resource: sampler }, { binding: 4, resource: tex.createView({ dimension: '2d-array' }) }, { binding: 5, resource: { buffer: make(un(o.styles), GPUBufferUsage.STORAGE) } }]
      const bind = D.createBindGroup({ layout: pipe.getBindGroupLayout(0), entries: all }), vb = make(un(o.bytes), GPUBufferUsage.VERTEX), ib = make(un(o.index), GPUBufferUsage.INDEX)
      const size = [o.w, o.h], colour = D.createTexture({ size, format: 'rgba16float', usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.COPY_SRC }), depth = D.createTexture({ size, format: 'depth32float', usage: GPUTextureUsage.RENDER_ATTACHMENT }), stride = Math.ceil(o.w * 8 / 256) * 256, back = D.createBuffer({ size: stride * o.h, usage: GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ })
      const e = D.createCommandEncoder(), r = e.beginRenderPass({ colorAttachments: [{ view: colour.createView(), clearValue: o.clear, loadOp: 'clear', storeOp: 'store' }], depthStencilAttachment: { view: depth.createView(), depthClearValue: 1, depthLoadOp: 'clear', depthStoreOp: 'store' } })
      r.setPipeline(pipe); r.setBindGroup(0, bind); r.setVertexBuffer(0, vb); r.setIndexBuffer(ib, 'uint32'); r.drawIndexed(o.count); r.end(); e.copyTextureToBuffer({ texture: colour }, { buffer: back, bytesPerRow: stride }, size); D.queue.submit([e.finish()])
      const bad = await D.popErrorScope(); if (bad) return { error: bad.message }
      await back.mapAsync(GPUMapMode.READ); const u = new Uint8Array(back.getMappedRange()); let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192)); return { data: btoa(s), stride }
    }, { code, side, pictures: detail.pictures.map(p => b64(p.data)), wide, attributes: (() => { let at = 12; return [{ shaderLocation: 0, offset: 0, format: 'float32x3' }, ...Object.values(tree.attributes).map((format, i) => { const o = { shaderLocation: i + 1, offset: at, format }; at += format.startsWith('float') ? 12 : 4; return o })] })(), camera: b64(camera), styles: b64(styles), bytes: b64(bytes), index: b64(p.index), count: p.index.length, w: W * SS, h: H * SS, clear: night ? [0.006, 0.009, 0.018, 1] : [0.32, 0.4, 0.46, 1] })
    if (out.error) throw new Error(out.error)
    const px = new Uint16Array(new Uint8Array(Buffer.from(out.data, 'base64')).buffer), half = v => { const s = v >> 15 ? -1 : 1, e = v >> 10 & 31, m = v & 1023; return s * (e ? 2 ** (e - 15) * (1 + m / 1024) : m * 2 ** -24) }, rgb = new Uint8Array(W * H * 3), raw = new Float32Array(W * H * 3)
    for (let y = 0; y < H * SS; y++) for (let x = 0; x < W * SS; x++) for (let c = 0; c < 3; c++) raw[(Math.floor(y / SS) * W + Math.floor(x / SS)) * 3 + c] += Math.min(8, half(px[y * out.stride / 2 + x * 4 + c])) / SS / SS
    for (let i = 0; i < raw.length; i++) { const v = raw[i], m = v < 0.6 ? v : 0.6 + 0.4 * (1 - Math.exp(-(v - 0.6) / 0.4)); rgb[i] = Math.round(255 * Math.min(1, m) ** (1 / 2.2)) }
    pics.push({ width: W, height: H, rgb }); console.log(`${family} seed ${seed} level ${lod}: ${d.triangles} triangles, ${(bytes.length / d.count)} bytes a vertex`)
  }
} finally { await card.close(); await host.close() }
const out = a.out ?? 'out/spawn.png'; mkdirSync(dirname(out), { recursive: true }); png(out, sheet(pics, Math.min(+(a.columns ?? 4), pics.length))); console.log('wrote ' + out)
