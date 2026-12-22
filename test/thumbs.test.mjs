import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { FAMILIES } from '../src/index.js'
import { PART, partPic } from '../studio/parts.js'

// The Studio only asks for pictures listed in index.json, by full file name, so a wrong name there hides the picture.
const dir = new URL('../studio/thumbs/', import.meta.url)
const listed = new Set(JSON.parse(readFileSync(new URL('index.json', dir))))

test('the thumbnail list names every family', () => {
  assert.deepEqual([...FAMILIES.keys()].map(id => `family-${id}`).filter(n => !listed.has(n)), [])
})

test('the thumbnail list names exactly the pictures on disk', () => {
  const files = readdirSync(dir).filter(f => f.endsWith('.webp')).map(f => f.slice(0, -5))
  assert.deepEqual([...listed].sort(), files.sort())
})

test('every listed part picture belongs to an option the editor offers', () => {
  const offered = new Set(Object.entries(PART).flatMap(([k, [, table]]) => Object.keys(table).map(o => partPic(k, o))))
  assert.deepEqual([...listed].filter(n => n.startsWith('part-') && !offered.has(n)), [])
})
