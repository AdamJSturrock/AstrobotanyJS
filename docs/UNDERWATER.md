# Under-water Atmosphere

[← README](../README.md) · [All docs](README.md)

<p align="center"><img src="media/underwater.jpg" alt="A jelly-like plant adrift under water"></p>

`studio/underwater.js` brings the under-water look from [Asteria](https://github.com/AdamJSturrock/asteria) (MIT) into AstrobotanyJS's Studio **Reef** view, ocean planets in Grow/Hybrid mode, and ocean worlds (or the Reef scene) in the **Field**.

Everything runs in three.js WebGPU / TSL (`three/tsl`) with zero edits to `src/` plant shaders, zero new vertex outputs on `plantMaterial` (which sits at WebGPU's 16-output limit when instanced with `vary`), no animation faster than `0.25 Hz` (well below the 1 Hz photosensitive limit), and a GPU cost under 1 ms per frame at 1080p.

## What it does

1. **Depth-tinted water column (`backgroundNode`)**
   Replaces the flat Studio vignette (or mixes smoothly with the Field's air sky across the waterline) with a 3D directional water column: turquoise near the surface (`#139795`), cerulean-teal in mid-water (`#086c93`), and deep navy at depth (`#03152e`), darkened looking down and lifted looking up (`clamp(1 + 0.56 * ray.y, 0.32, 1.65)`), plus a soft refracted solar aureole overhead.

2. **Spectral Beer-Lambert absorption, subtle overhead caustic play, and silhouette fog (`fogNode`)**
   Runs at the end of every fog-enabled fragment shader through `scene.fogNode` (the same hook `studio/field.js` already uses for atmospheric haze), reading only `positionWorld`, `cameraPosition`, screen-space derivatives `dFdx`/`dFdy`, and `output`:
   - **Red falls off first, then green, then blue** (`1.0 : 0.275 : 0.15`), over both view path distance and vertical depth below the surface.
   - A gentle quadratic visibility curve (`exp(-sigma * d - (fogDensity * d)^2)`) preserves clear, legible plant silhouettes in the foreground and mid-ground while dissolving distant ridges smoothly into the directional water background.
   - Reuses the Studio's moving caustic web (`causticNet`, two slow counter-drifting layers of `detailTexture().z`) to cast subtle dappled caustic light onto upward-facing plant surfaces, in addition to the moving caustics on the Studio Reef floor and Ocean Field seabed.

3. **Visible surface ceiling with Snell's window (`meshes.ceiling`)**
   A radially graded wave mesh anchored in world XZ at `surfaceY` that follows the camera horizontally:
   - **Looking up from underwater (`BackSide`)**: computes refraction across the water-to-air boundary (`n = 1.333`, critical cosine `0.6613`, ~48.6° from zenith) through a seamless 128×128 mip-filtered ripple normal map. Inside the critical cone opens **Snell's window** with refracted sky and solar disc/aureole attenuated by path absorption; outside the cone, total internal reflection mirrors the darker sea depths with silvery-cyan glints along the critical rim.
   - **Looking down from above in the Field (`FrontSide`, e.g. `300 m` / `3 km`)**: shades the ocean surface with Fresnel sky reflection, mip-filtered solar glitter, and translucent shallows so the submerged reef canopy remains visible beneath the waves.
   - In Studio Reef mode, `surfaceY` floats above the plant crown (and stays above the camera in `Camera -> Above`) while `controls.maxPolarAngle` relaxes slightly so orbiting upward or choosing `Camera -> Below` reveals Snell's window cleanly.
   - In Ocean Field mode, the surface sits at `OCEAN_SURFACE_Y = 60 m` (clearing all rolling hills and canopy): `Walk`, `Close`, and `30 m` are submerged (`immersion = 1`), `300 m` and `3 km` look down from above (`immersion = 0`), and flying across `y = 60 m` transitions smoothly through the waterline.

4. **Soft volumetric light shafts (`meshes.shafts`)**
   Two depth-tested `BackSide` shells around the camera (`AdditiveBlending`, 1 instanced draw call, 4 unrolled ray samples per layer projecting back to the moving wave plane along the refracted sun vector). Layer 0 draws a gentle near veil in front of the plant; layer 1 streams behind the plant and canopy so silhouettes carve crepuscular rays cleanly.

5. **Drifting suspended particles (`meshes.motes`)**
   A single instanced draw call (`650` flecks in Studio, `1400` in Field) of camera-wrapping soft Gaussian billboards in aqua and seafoam green. Because particle wrapping uses `cameraPosition`, orbiting or swimming through the Field produces genuine 3D parallax; particles clip smoothly below `surfaceY` so none appear in air.

## Knobs (`WATER_DEFAULTS` and `underwater.setKnobs(...)`)

Both `stage.underwater` (Studio Reef / ocean planet) and `field.underwater` (Ocean Field) expose `knobs`, `u` (TSL uniforms), and `setKnobs(partial)`:

| Knob | Default | Meaning |
| --- | --- | --- |
| `shallowColor` | `'#139795'` | Sunlit shallow turquoise-cyan water tint |
| `midColor` | `'#086c93'` | Mid-water cerulean-teal tint |
| `deepColor` | `'#03152e'` | Deep abyssal blue tint |
| `absorption` | `[1.0, 0.275, 0.15]` | Relative Beer-Lambert attenuation for `[R, G, B]` |
| `ior` | `1.333` | Refractive index of seawater (sets Snell's window angle & refracted sun) |
| `shallowDepth` | `28` | Depth scale (m) over which shallow turquoise transitions to mid-water |
| `halfDepth` | `95` | Depth (m) where downwelling light drops by half |
| `deepStart` / `deepEnd` | `120` / `360` | Depth fade window (m) into abyssal water |
| `density` | `0.015` | Red-channel spectral absorption coefficient (`m^-1`, scaled to plant size in Studio) |
| `fogDensity` | `0.0038` | Gentle quadratic silhouette-preserving fog factor (`m^-1`) |
| `depthAbsorb` | `0.22` | Share of vertical depth column tinting submerged surfaces |
| `shafts` | `0.72` | Volumetric light shaft intensity (`0` disables) |
| `caustics` | `0.55` | Floor / seabed moving caustic strength |
| `surfaceCaustics` | `0.26` | Soft overhead caustic play projected onto submerged plants (`0` disables) |
| `particles` | `0.75` | Drifting marine snow / plankton opacity (`0` disables) |
| `ceiling` | `1.0` | Surface ceiling & Snell's window opacity (`0` disables) |
| `daylight` | `1.0` | Ambient daylight multiplier (automatically dimmed in Field Night scene) |
| `storm` | `0.0` | Surface chop & sky attenuation (`0..1`) |

Pure-math functions exported for testing and reuse: `criticalCosine`, `snellWindow`, `refractSun`, `waterTransmission`, `depthTint`, `absorptionCurve`, `backgroundLift`, `applyUnderwater`, `causticNet`, `rippleTexture`.

## What came from Asteria

Ported from Asteria's MIT-licensed WebGPU/TSL sources (`examples/jsm/asteria/`), stripped of planetary curvature, flight physics, coastline depth buffers, and splash physics:

- **`AsteriaSky.js`**:
  - Water depth palette (`0x139795` shallows, `0x086c93` open water, `0x03152e` deep blue), rational + smoothstep downwelling transmission curve, and vertical background dome lift (`dot(ray, up) * 0.56 + 1`).
  - Snell refraction of the sun vector (`refractSun`).
  - Two-layer depth-tested `BackSide` volumetric light shafts (`coastalShafts` / `scatterWater`) projecting samples along the refracted sun ray to the moving wave plane, ported from raw `wgslFn` + 3D noise texture to pure TSL + AstrobotanyJS's shared 2D `detailTexture()`.
  - Camera-wrapping instanced `plankton` billboards with continuous per-mote wrap span, slow drift + sinusoidal bob, radial focus fade, and Gaussian disc falloff.
- **`AsteriaWater.js`**:
  - Seamless 18-wave integer-vector mipmapped ripple texture (`createRipples` -> `rippleTexture`).
  - Underside surface shading with Snell's window (`refract`, `smoothstep(0.6615, 0.76, -dot(normal, view))`), analytic refracted sky + solar aureole, Beer-Lambert spectral transmission ratios (`0.008 : 0.0022 : 0.0012` -> `1.0 : 0.275 : 0.15`), and total internal reflection.
  - Topside `oceanColour` analytic Fresnel sky reflection and mip-filtered solar glitter for elevated Ocean Field views (`300 m`, `3 km`).
- **`AsteriaFlight.js`**:
  - Smooth waterline immersion blend (`submergence` / `immersion` crossing `surfaceY`) used when moving between submerged and aerial views in an Ocean Field.
- **AstrobotanyJS reuse**:
  - The Studio's existing moving floor caustics (`detailTexture().z` counter-drifting `min(a, b)^3`) are extracted into `causticNet` and shared across the Studio Reef floor, Ocean Field seabed, and subtle overhead caustic play.
