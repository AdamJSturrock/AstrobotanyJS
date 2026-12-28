#!/usr/bin/env node
// Build the ground's shaders without a screen: node tools/ground-shader.mjs [out/shaders] [press]
// Runs three.js's own code writers for WebGPU (WGSL) and WebGL 2 (GLSL), counts what phones limit, and compiles the GLSL when glslangValidator is installed.
import { spawnSync } from 'node:child_process'
import { mkdirSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { build } from 'esbuild'
const root = fileURLToPath(new URL('..', import.meta.url)), src = join(root, 'node_modules/three/src'), out = resolve(process.argv[2] ?? join(root, 'out/shaders')); mkdirSync(out, { recursive: true })
const code = String.raw`
import {bakeGround,groundSet,groundStains,rootNetwork,groundMask} from './src/index.js'
import * as THREE from 'three/webgpu'
import {groundMaterial,createRoots} from './src/three/ground.js'
import WGSL from './node_modules/three/src/renderers/webgpu/nodes/WGSLNodeBuilder.js'
import GLSL from './node_modules/three/src/renderers/webgl-fallback/nodes/GLSLNodeBuilder.js'
import {createPress} from './src/three/press.js'
const s=groundSet('Ice moon'),set={};for(const k in s)set[k]=bakeGround({...s[k],wet:0.3,film:0.3,wind:0.4},{size:32})
const net=rootNetwork([0,1].map(i=>({x:i*3,z:0,kind:'a',genome:{family:'starbloom',height:2,genes:{},palette:'Verdigris',hue:0}})),()=>0)
const m=groundMaterial(set,{mask:groundMask([],net,{size:10,res:32}),roots:createRoots(net),stains:groundStains({size:10,res:32}),displace:1,press:PRESS?createPress():null})
const scene=new THREE.Scene(),mesh=new THREE.Mesh(new THREE.PlaneGeometry(1,1),m),camera=new THREE.PerspectiveCamera(),sun=new THREE.DirectionalLight();scene.add(mesh,sun)
export const made={}
for(const [name,B] of [['wgsl',WGSL],['glsl',GLSL]]){
  const renderer=new THREE.WebGPURenderer({forceWebGL:name==='glsl',canvas:{addEventListener(){},style:{},width:9,height:9,getContext(){return null}}})
  const be=renderer.backend; be.hasFeature=()=>true; be.getMaxUniformBlockSize??=()=>65536; be.compatibilityMode=false; be.extensions={has:()=>true,get:()=>true}; renderer.hasFeature=()=>true; be.utils={getSampleCountRenderContext:()=>1,getTextureSampleData:()=>({primarySamples:1,isMSAA:false})}; be.getContext=()=>null; be.capabilities={getUniformBufferLimit:()=>65536,getMaxAnisotropy:()=>8}; be.device={limits:{maxUniformBufferBindingSize:65536,maxStorageBufferBindingSize:1e8},features:{has:()=>true}}; be.renderer=renderer
  const nd=()=>({getSharedBindGroup:g=>g,setSharedBindGroup(){},getBindGroupsCache:()=>new WeakMap(),updateGroup:()=>true,library:renderer.library});renderer._nodes=nd();try{renderer._bindings??=nd()}catch{}; const b=new B(mesh,renderer); b.scene=scene;b.material=m;b.camera=camera;b.lightsNode=THREE.TSL.lights([sun]);b.context.material=m;b.context.scene=scene;b.context.camera=camera
  try{b.build();made[name]={ vertex: b.vertexShader, fragment: b.fragmentShader }}catch(e){ made[name]={ error: e } }
}
`.replace('PRESS', process.argv.includes('press'))
await build({ stdin: { contents: code, resolveDir: root, loader: 'js' }, bundle: true, format: 'esm', platform: 'node', outfile: join(out, 'build.mjs'), logLevel: 'error', plugins: [{ name: 'one three', setup(b) { b.onResolve({ filter: /^three(\/webgpu)?$/ }, () => ({ path: join(src, 'Three.WebGPU.js') })); b.onResolve({ filter: /^three\/tsl$/ }, () => ({ path: join(src, 'Three.TSL.js') })) } }] })
const { made } = await import(pathToFileURL(join(out, 'build.mjs')).href); let bad = 0
for (const [name, s] of Object.entries(made)) {
  if (s.error) { bad++; console.log(name, 'FAILED', s.error.stack); continue }
  for (const k of ['vertex', 'fragment']) writeFileSync(join(out, `${k}.${name}`), s[k])
  if (name === 'wgsl') { const through = (s.fragment.match(/@location\( \d+ \) \w+ :/g) ?? []).length, pictures = (s.fragment.match(/: texture_/g) ?? []).length, lists = (s.fragment.match(/var<uniform>/g) ?? []).length; if (through > 16 || pictures > 16 || lists > 12) bad++; console.log(`wgsl: ${through} values from vertex to fragment (16 allowed), ${pictures} textures (16 allowed), ${lists} uniform buffers (12 allowed)`) } else for (const [k, ext] of [['vertex', 'vert'], ['fragment', 'frag']]) { const f = join(out, `glsl.${ext}`); writeFileSync(f, s[k]); const r = spawnSync('glslangValidator', [f], { encoding: 'utf8' }); if (r.error) console.log(`glsl ${k}: written, not compiled (no glslangValidator)`); else { bad += r.status ? 1 : 0; console.log(`glsl ${k}: ${r.status ? 'DOES NOT COMPILE\n' + r.stdout.slice(0, 1500) : 'compiles'}`) } }
}
process.exit(bad ? 1 : 0)
