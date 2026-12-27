#!/usr/bin/env node
// Any plants, each in its own tile, on one sheet: node tools/tiles.mjs out.png columns 316x497 studio|night detail family:seed[:yaw:pitch:zoom:x,y,z] ...
import { grow } from '../src/index.js'
import { png, render, sheet } from './raster.mjs'
const [out, columns, tile, look, detail, ...picks] = process.argv.slice(2), size = tile.split('x').map(Number)
png(out, sheet(picks.map(p => { const [family, seed, yaw = 0.5, pitch = 0.12, zoom = 1, target] = p.split(':'); return render(grow({ family, seed: +seed }, { detail: +detail }), { size, look, yaw: +yaw, pitch: +pitch, zoom: +zoom, target: target?.split(',').map(Number) }) }), +columns))
