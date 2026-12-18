#!/usr/bin/env node
// The trailer's music (docs/TRAILER.md): one Suno call (sunoapi.org, the same API as Songs of Stone's tools/generate_music.js),
// model V6 with a duration. It costs 12 credits and returns two takes, saved as out/music/take0.mp3 and take1.mp3: listen, copy
// the better one to trailer/music.mp3, then run tools/trailer-beats.py.
//   SUNO_API_KEY=... node tools/trailer-music.mjs [--seconds 70]      submit and wait
//   SUNO_API_KEY=... node tools/trailer-music.mjs --task <taskId>      wait for one already submitted
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const args = process.argv.slice(2), opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d }
const out = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'out/music'), KEY = process.env.SUNO_API_KEY
if (!KEY) { console.error('SUNO_API_KEY is not set'); process.exit(1) }
const api = (p, body) => fetch('https://api.sunoapi.org/api/v1' + p, { method: body ? 'POST' : 'GET', headers: { Authorization: `Bearer ${KEY}`, 'Content-Type': 'application/json' }, body: body && JSON.stringify(body) }).then(r => r.json())
export const MUSIC = {
  title: 'Seeds of Other Worlds', model: 'V6', instrumental: true,
  style: 'Instrumental ethereal sci-fi space ambient trailer music, airy synth pads, shimmering arpeggios, deep sub swells, slow build to a huge cinematic lift at 0:48, clean ending, no vocals',
}
fs.mkdirSync(out, { recursive: true })
let task = opt('--task')
if (!task) {
  const credits = await api('/generate/credit'); console.log('credits', credits.data)
  if (credits.data < 12) { console.error('Not enough credits: one call needs 12'); process.exit(1) }
  const r = await api('/generate', { customMode: true, ...MUSIC, duration: +opt('--seconds', 70), callBackUrl: 'https://localhost/no-callback' })
  if (r.code !== 200) { console.error(JSON.stringify(r)); process.exit(1) }
  task = r.data.taskId; console.log('task', task)
}
for (let i = 0; i < 40; i++) {
  await new Promise(r => setTimeout(r, 20000))
  const d = (await api(`/generate/record-info?taskId=${task}`)).data ?? {}; console.log(d.status)
  if (d.status === 'SUCCESS') {
    for (const [k, t] of (d.response?.sunoData ?? []).entries()) { const f = path.join(out, `take${k}.mp3`); fs.writeFileSync(f, Buffer.from(await (await fetch(t.audioUrl ?? t.audio_url)).arrayBuffer())); console.log(f, `${t.duration} s`) }
    process.exit(0)
  }
  if (/FAIL|ERROR/.test(d.status ?? '')) process.exit(1)
}
process.exit(1)
