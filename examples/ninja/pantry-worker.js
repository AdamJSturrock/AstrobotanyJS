// Grows and cuts the guests: the same work as worker.js on anything out of the pantry. On the built site a family's code is fetched when a guest
// needs it (studio/load.js), so this one starts small and is only asked for once the title is up.
import { cutWhenLoaded } from '../../studio/load.js'
import { cropOf, wishes } from './crop.js'
import { serveHands } from './serve.js'
const job = async o => (await cutWhenLoaded(o)).d, seeds = new Map()
serveHands({
  name: q => q.item.id, volume: (q, size) => job({ item: q.item, volume: size }), slice: (q, cuts, detail) => job({ item: q.item, cuts, detail, most: cuts.length ? 9000 : 15000 }), dweller: (q, dweller, n, detail) => job({ item: q.item, dweller, n, detail }),
  seed: q => job({ item: { ...q.item, organ: 'seed', id: `${q.item.family}/seed/${q.item.seed}` }, detail: 0.08 }), more: { crop: async q => ({ crop: cropOf(await job({ items: wishes(q.seed, q.n) }), q.n) }) },
})
