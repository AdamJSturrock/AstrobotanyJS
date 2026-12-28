#!/usr/bin/env node
// Is the npm package fit to publish?   node tools/pack-check.mjs   (npm runs it before every publish)
// Packs it, installs the tarball in an empty folder as a stranger would, and runs every JavaScript block of the README,
// AGENTS.md and the guides in docs/ there, so the first code people copy is code that works. Publishes nothing. Needs the network, for three.js.
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
const root = resolve(fileURLToPath(new URL('..', import.meta.url))), read = f => readFileSync(join(root, f), 'utf8'), pkg = JSON.parse(read('package.json')), three = pkg.devDependencies.three, bad = []
const need = (ok, what) => { if (!ok) bad.push(what) }

need(/^\d+\.\d+\.\d+$/.test(pkg.version), `version ${pkg.version} is not a release`)
need(read('CHANGELOG.md').includes(`\n## ${pkg.version}`), `CHANGELOG.md says nothing about ${pkg.version}`)
need(JSON.parse(read('package-lock.json')).version === pkg.version, 'package-lock.json holds another version')

const dir = mkdtempSync(join(tmpdir(), 'astro-pack-')), run = (cmd, args, cwd) => execFileSync(cmd, args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] })
try {
  // npm_config_dry_run: under `npm publish --dry-run` npm hands its flag down, and pack would then write no file.
  const [pack] = JSON.parse(run('npm', ['pack', '--json', '--ignore-scripts', '--dry-run=false', '--pack-destination', dir], root)), files = pack.files.map(f => f.path)
  // The Apache text goes with src/ground/press.js, which is adapted from GroundsJS: its licence asks for it.
  for (const f of ['package.json', 'README.md', 'LICENSE', 'THIRD_PARTY.md', 'CHANGELOG.md', 'AGENTS.md', 'docs/API.md', ...Object.values(pkg.exports).filter(f => !f.includes('*')).map(f => f.slice(2)), 'src/three/index.js', 'src/three/export.js', 'src/ground/LICENSE-APACHE-2.0.txt']) need(files.includes(f), `${f} is missing from the package`)
  for (const f of files) need(/^(src\/.*\.js|src\/ground\/LICENSE-APACHE-2\.0\.txt|docs\/API\.md|[A-Z_]+(\.md)?|package\.json)$/.test(f), `${f} should not be in the package`)

  const app = join(dir, 'app'); run('mkdir', [app]); writeFileSync(join(app, 'package.json'), '{ "private": true }')
  run('npm', ['install', '--dry-run=false', '--no-audit', '--no-fund', '--ignore-scripts', join(dir, pack.filename), `three@${three}`], app)
  // What the blocks take as given: a scene, a camera, and a renderer that stands still, for there is no screen here.
  writeFileSync(join(app, 'given.mjs'), `import * as THREE from 'three/webgpu'
Object.assign(globalThis, { scene: new THREE.Scene(), camera: new THREE.PerspectiveCamera(), renderer: { backend: {}, getDrawingBufferSize() {}, setAnimationLoop() {} } })
process.on('exit', code => { if (!code && process.argv[2] === 'adds' && !scene.children.length) { console.error('nothing was added to the scene'); process.exitCode = 1 } })\n`)
  let n = 0
  for (const doc of ['README.md', 'AGENTS.md', 'docs/GETTING-STARTED.md', 'docs/GAMES.md', 'docs/EXPORT.md']) for (const [, code] of read(doc).matchAll(/^```js\n([\s\S]*?)^```/gm)) {
    const file = `block${++n}.mjs`; writeFileSync(join(app, file), code)
    try { run(process.execPath, ['--import', './given.mjs', file, code.includes('scene.add') ? 'adds' : 'plain'], app) } catch (e) { bad.push(`${doc}, the block starting "${code.split('\n')[0]}": ${(e.stderr || e.message).trim().split('\n').slice(0, 6).join('\n    ')}`) }
  }
  need(n >= 8, `only ${n} blocks of code found in the docs`)
  console.log(`${pack.name} ${pack.version}: ${files.length} files, ${(pack.size / 1e6).toFixed(1)} MB packed, ${(pack.unpackedSize / 1e6).toFixed(1)} MB unpacked; ${n} blocks of code run`)
} finally { rmSync(dir, { recursive: true, force: true }) }
if (bad.length) { console.error('Not ready:\n- ' + bad.join('\n- ')); process.exit(1) }
console.log('Ready to publish.')
