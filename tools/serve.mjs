#!/usr/bin/env node
// Static files, no cache.   node tools/serve.mjs 5190
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { extname, join, normalize } from 'node:path'
import { fileURLToPath } from 'node:url'
const root = process.argv[3] ?? fileURLToPath(new URL('..', import.meta.url)), types = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml' }
createServer(async (q, s) => { const p = normalize(decodeURIComponent(new URL(q.url, 'http://x').pathname)), f = join(root, p.endsWith('/') ? p + 'index.html' : p); try { const b = await readFile(f); s.writeHead(200, { 'content-type': types[extname(f)] ?? 'application/octet-stream', 'cache-control': 'no-store' }); s.end(b) } catch { s.writeHead(404); s.end('not found') } }).listen(+(process.argv[2] ?? 5190), '127.0.0.1', () => console.log('http://localhost:' + (process.argv[2] ?? 5190)))
