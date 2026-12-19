#!/usr/bin/env node
// Local loopback bridge for external 3D tools (Blender, Unity, Godot, Unreal Engine).
// Run: npm run bridge   (or: node tools/bridge.mjs [port])
//
// Listens on http://127.0.0.1:47832 with CORS blocked for remote origins.
// Supported JSON RPC calls (POST /call with header "X-Astrobotany: 1"):
//   { "name": "astrobotany_list" }                       -> lists tool schemas and available families
//   { "name": "astrobotany_state" }                      -> current active genome
//   { "name": "astrobotany_set", "args": { genome } }    -> set the active genome (used by Studio or CLI)
//   { "name": "astrobotany_export", "args": {            -> returns binary GLB/FBX/OBJ/ZIP/JSON directly
//       genome?, format?: "glb"|"gltf"|"fbx"|"obj"|"usdz"|"ply"|"stl"|"lods"|"kit",
//       engine?: "blender"|"godot"|"unity"|"unreal"|"threejs",
//       detail?: 0.5, rig?: true, maxBones?: 64, textures?: true, textureSize?: 1024, colliders?: true
//   } }
import { createServer } from 'node:http'
import { FAMILIES, grow, resolve } from '../src/index.js'
import { buildColliders, buildRig } from '../src/pipeline/index.js'
import { exportEngineKit, exportFBX, exportGLB, exportGLTF, exportLODBundle, exportOBJ, exportPLY, exportSTL, exportUSDZ } from '../src/three/export.js'

const PORT = +(process.argv[2] ?? 47832)
let activeGenome = resolve({ family: 'netwood', seed: 25 })

const SCHEMAS = [
  { name: 'astrobotany_list', description: 'List available bridge actions and family count' },
  { name: 'astrobotany_state', description: 'Return the current active plant genome' },
  { name: 'astrobotany_set', description: 'Update the active plant genome', args: { genome: 'partial genome JSON' } },
  { name: 'astrobotany_inspect', description: 'Grow a plant and return triangle count, rig bone summary and collision capsules', args: { genome: 'optional partial genome', detail: '0.06..1', maxBones: '4..256' } },
  { name: 'astrobotany_export', description: 'Export a plant directly as GLB, glTF, FBX, OBJ ZIP, USDZ, PLY, STL, LOD ZIP or Engine Kit ZIP', args: { genome: 'optional partial genome', format: 'glb|gltf|fbx|obj|usdz|ply|stl|lods|kit', engine: 'blender|godot|unity|unreal|threejs', detail: '0.06..1', rig: 'boolean', maxBones: '4..256', textures: 'boolean', textureSize: '512|1024|2048', colliders: 'boolean' } },
]

function isLocalOrigin(origin) {
  if (!origin) return true
  return /^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/i.test(origin)
}

async function handleCall({ name, args = {} }) {
  if (name === 'astrobotany_list') {
    return { type: 'application/json', body: JSON.stringify({ schemas: SCHEMAS, families: FAMILIES.size }) }
  }
  if (name === 'astrobotany_state') {
    return { type: 'application/json', body: JSON.stringify({ genome: activeGenome }) }
  }
  if (name === 'astrobotany_set') {
    activeGenome = resolve(args.genome ?? args)
    return { type: 'application/json', body: JSON.stringify({ ok: true, genome: activeGenome }) }
  }
  if (name === 'astrobotany_inspect') {
    const g = resolve(args.genome ?? activeGenome)
    const d = grow(g, { detail: args.detail ?? 0.35 })
    const rig = buildRig(d, { maxBones: args.maxBones ?? 64 })
    const colliders = buildColliders(d, { rig })
    return {
      type: 'application/json',
      body: JSON.stringify({
        genome: d.genome,
        height: d.height,
        triangles: Math.round(d.triangles),
        vertices: d.count,
        rig: { ...rig.meta, bones: rig.bones.map(b => ({ index: b.index, name: b.name, parent: b.parent, head: b.head, tail: b.tail, radius: b.radius })) },
        colliders,
      }),
    }
  }
  if (name === 'astrobotany_export') {
    const g = resolve(args.genome ?? activeGenome)
    const fmt = String(args.format || 'glb').toLowerCase()
    const opts = {
      detail: args.detail ?? 0.4,
      rig: args.rig ?? true,
      maxBones: args.maxBones ?? 64,
      textures: args.textures ?? true,
      textureSize: args.textureSize ?? 1024,
      normalMap: args.normalMap ?? true,
      animate: args.animate ?? true,
      windClip: args.windClip ?? true,
      colliders: args.colliders ?? true,
      lods: args.lods ?? false,
      engine: args.engine ?? 'blender',
    }
    let blob
    if (fmt === 'glb') blob = await exportGLB(g, opts)
    else if (fmt === 'gltf') blob = await exportGLTF(g, opts)
    else if (fmt === 'fbx') blob = await exportFBX(g, opts)
    else if (fmt === 'obj') blob = await exportOBJ(g, opts)
    else if (fmt === 'usdz') blob = await exportUSDZ(g, opts)
    else if (fmt === 'ply') blob = await exportPLY(g, opts)
    else if (fmt === 'stl') blob = await exportSTL(g, opts)
    else if (fmt === 'lods') blob = await exportLODBundle(g, opts)
    else if (fmt === 'kit') blob = await exportEngineKit(g, opts)
    else throw new Error(`Unknown export format: ${fmt}`)
    return { type: blob.type || 'application/octet-stream', body: Buffer.from(await blob.arrayBuffer()) }
  }
  throw new Error(`Unknown bridge call: ${name}`)
}

export function startBridge(port = PORT) {
  const server = createServer(async (req, res) => {
    const origin = req.headers.origin
    if (!isLocalOrigin(origin)) {
      res.writeHead(403, { 'content-type': 'text/plain' }).end('Forbidden origin')
      return
    }
    if (origin) {
      res.setHeader('access-control-allow-origin', origin)
      res.setHeader('access-control-allow-headers', 'content-type, x-astrobotany')
      res.setHeader('access-control-allow-methods', 'GET, POST, OPTIONS')
    }
    if (req.method === 'OPTIONS') { res.writeHead(204).end(); return }
    if (req.method === 'GET' && req.url === '/health') {
      res.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify({ ok: true, families: FAMILIES.size }))
      return
    }
    if (req.method === 'POST' && (req.url === '/call' || req.url.endsWith('/call'))) {
      if (req.headers['x-astrobotany'] !== '1') {
        res.writeHead(400, { 'content-type': 'application/json' }).end(JSON.stringify({ error: 'Missing X-Astrobotany: 1 header' }))
        return
      }
      try {
        let raw = ''
        for await (const chunk of req) raw += chunk
        const payload = JSON.parse(raw || '{}')
        const out = await handleCall(payload)
        res.writeHead(200, { 'content-type': out.type, 'cache-control': 'no-store' }).end(out.body)
      } catch (e) {
        res.writeHead(400, { 'content-type': 'application/json' }).end(JSON.stringify({ error: e.message }))
      }
      return
    }
    res.writeHead(404, { 'content-type': 'text/plain' }).end('Not found')
  })
  return new Promise(resolveServer => {
    server.listen(port, '127.0.0.1', () => resolveServer({ server, port: server.address().port }))
  })
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const { port } = await startBridge(PORT)
  console.log(`AstrobotanyJS bridge listening on http://127.0.0.1:${port}`)
}
