// The descriptions of every family, on the built site only (tools/split.mjs): a file of their own, so the first plant does not wait for them.
import { ABOUT } from 'split:words'
import { said } from '../src/families/index.js'
for (const [id, ...words] of ABOUT) said.set(id, words)
