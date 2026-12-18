#!/usr/bin/env node
// Static files, no cache.   node tools/serve.mjs 5190
// POST /__shot?name=a with an image data URL as the body saves out/shots/a.webp, for checking the page without a screen.
import { createServer } from 'node:http'
import { appendFile, mkdir, readFile, writeFile } from 'node:fs/promises'
import { extname, join, normalize } from 'node:path'
import { fileURLToPath } from 'node:url'
const root = process.argv[3] ?? fileURLToPath(new URL('..', import.meta.url)), types = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml' }
createServer(async (q, s) => { if (q.method === 'POST' && q.url.startsWith('/__shot')) { let b = ''; for await (const c of q) b += c; const n = (new URL(q.url, 'http://x').searchParams.get('name') ?? 'shot').replace(/[^\w-]/g, ''); await mkdir(join(root, 'out/shots'), { recursive: true }); await writeFile(join(root, `out/shots/${n}.webp`), Buffer.from(b.split(',')[1], 'base64')); s.writeHead(200); return s.end('saved') }
  // Verdicts from the Review wall, one JSON line each, so they can be worked through later.
  if (q.method === 'POST' && q.url === '/__review') { let b = ''; for await (const c of q) b += c; JSON.parse(b); await mkdir(join(root, 'review'), { recursive: true }); await appendFile(join(root, 'review/verdicts.jsonl'), b.replace(/\n/g, ' ') + '\n'); s.writeHead(200); return s.end('saved') }
  const p = normalize(decodeURIComponent(new URL(q.url, 'http://x').pathname)), f = join(root, p.endsWith('/') ? p + 'index.html' : p); try { const b = await readFile(f); s.writeHead(200, { 'content-type': types[extname(f)] ?? 'application/octet-stream', 'cache-control': 'no-store' }); s.end(b) } catch { s.writeHead(404); s.end('not found') } }).listen(+(process.argv[2] ?? 5190), '127.0.0.1', () => console.log('http://localhost:' + (process.argv[2] ?? 5190)))
