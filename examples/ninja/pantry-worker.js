// Grows and cuts the guests: the same work as worker.js, with every family of plants behind it. A bigger file, so it is fetched once the title is up.
import { cropOf } from './crop.js'
import { growItem } from '../../src/pantry/grow.js'
import { bodyOf } from '../../src/pantry/grow.js'
import { serveHands } from './worker.js'
serveHands({ body: q => bodyOf(q.item), more: { crop: q => ({ crop: cropOf(q.seed, q.n) }) }, seed: q => growItem({ ...q.item, organ: 'seed', id: `${q.item.family}/seed/${q.item.seed}` }, { detail: 0.08 }) })
