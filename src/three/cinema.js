// Shared Cinematic Depth-of-Field wrapper around three-cinematic-dof (Three.js r187 WebGPU + TSL).
// Provides optical presets (Portrait, Macro, Anamorphic, Trailer), live rack-focus updates, and safe half/full-res switching.
import { lensBlur } from 'three-cinematic-dof'
import { LensQuality } from 'three-cinematic-dof/quality'

export const CINEMA_PRESETS = {
  Portrait:   { fStop: 2.0, focalLength: 85,  bladeCount: 7, bladeCurvature: 0.35, anamorphicSqueeze: 1.0,  maxBlur: 0.08, maxNearBlur: 0.14 },
  Macro:      { fStop: 1.4, focalLength: 105, bladeCount: 9, bladeCurvature: 0.5,  anamorphicSqueeze: 1.0,  maxBlur: 0.11, maxNearBlur: 0.18 },
  Anamorphic: { fStop: 1.8, focalLength: 65,  bladeCount: 6, bladeCurvature: 0.15, anamorphicSqueeze: 1.65, maxBlur: 0.10, maxNearBlur: 0.16 },
  Trailer:    { fStop: 2.2, focalLength: 55,  bladeCount: 6, bladeCurvature: 0.3,  anamorphicSqueeze: 1.2,  maxBlur: 0.09, maxNearBlur: 0.15 },
}

/**
 * createCinematicDof(colorNode, viewZNode, camera, opts) -> { node, set(opts), focus(dist), dispose() }.
 * Uses halfResolution: true, kernelRadius: 5 by default for smooth real-time Studio FPS; pass halfResolution: false for offline/hero renders.
 */
export function createCinematicDof(colorNode, viewZNode, camera, opts = {}) {
  const preset = typeof opts.preset === 'string' ? (CINEMA_PRESETS[opts.preset] ?? CINEMA_PRESETS.Portrait) : CINEMA_PRESETS.Portrait
  const cfg = {
    focusDistance: 5,
    worldScale: 1,
    halfResolution: true,
    kernelRadius: 5,
    ...preset,
    ...opts,
  }
  const node = lensBlur(colorNode, viewZNode, camera, cfg)
  return {
    node,
    set(next = {}) {
      const p = typeof next.preset === 'string' ? (CINEMA_PRESETS[next.preset] ?? {}) : {}
      const o = { ...p, ...next }
      if (o.focusDistance != null) node.focusDistance.value = Math.max(0.05, o.focusDistance)
      if (o.fStop != null) node.fStop.value = Math.max(0.7, o.fStop)
      if (o.anamorphicSqueeze != null) node.anamorphicSqueeze.value = Math.max(1, o.anamorphicSqueeze)
      if (o.focalLength != null) node.focalLength = o.focalLength
      if (o.bladeCount != null) node.bladeCount = o.bladeCount
      if (o.bladeCurvature != null) node.bladeCurvature = o.bladeCurvature
      if (o.bladeRotation != null) node.bladeRotation = o.bladeRotation
      if (o.worldScale != null) node.worldScale = o.worldScale
      if (o.maxBlur != null) node.maxBlur = o.maxBlur
      if (o.maxNearBlur != null) node.maxNearBlur = o.maxNearBlur
    },
    focus(distance) {
      if (Number.isFinite(distance) && distance > 0.05) node.focusDistance.value = distance
    },
    dispose() {
      node.dispose?.()
    },
  }
}

export { LensQuality }
