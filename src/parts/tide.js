// Team tide: soft bodies that stream. Each family's parts live in their own file and register themselves here.
import { FORMS } from '../core/skeleton.js'
import { STEMS } from './stems.js'
import { COVERS } from './covers.js'
import { GROWTHS } from './growths.js'
import { heads } from './tide-kit.js'
import { anemoneOptions } from './tide-anemone.js'

/** The stock order of work, with tips that carry their own head size and plan-aware head options. */
export function buildAnemone(ctx, m) {
  const sk = FORMS[ctx.genome.form](ctx.fork('form').rng, { ...ctx.g, height: ctx.height })
  if (sk.plan) ctx.once('anemone', rng => anemoneOptions(rng, ctx.g, sk.plan, ctx.family.anemone, sk.tips.length))
  STEMS[ctx.genome.stem](ctx.fork('stem'), m, sk)
  m.at().flex(0).glow(); COVERS[ctx.genome.cover](ctx.fork('cover'), m, sk)
  m.at().flex(0).glow(); GROWTHS[ctx.genome.growth](ctx.fork('growth'), m, sk)
  heads(ctx, m, sk)
}
