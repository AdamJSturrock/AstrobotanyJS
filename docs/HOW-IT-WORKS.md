# How it works

[← README](../README.md) · [All docs](README.md)

```
seed ──► genome ──► skeleton ──► stem ──► covering ──► heads ──► roots ──► mesh
           │                                                            │
        planet                                               motion, light and life
     (colour, who, shape)                                     in the vertex shader
```

## 1. Genome

A small JSON object that describes one species. Anything you leave out is drawn from the seed, so `{ seed: 7 }` is a whole species, and the same seed always gives the same plant. That is why a link or a short code can hold a plant.

## 2. Body

First comes a skeleton of limbs: a vase, a spire, tiers, an umbrella, a fan, or a form that belongs to one family.

A stem builder clothes it with tubes, ribs, cords, joints, scales, or clear glass with lit vessels inside. It can also melt the limbs into one netted, porous body made from a distance field.

Coverings, heads and roots follow, each from its own library. A family can replace any step with its own anatomy, and most do.

## 3. Paint

Colours come from palettes mixed in OKLab, a colour space that keeps blends vivid. On top come markings, fine detail from one small tiling texture, soft light through thin tissue, pearl and gloss.

## 4. Life

Every point of the mesh knows its pivot, its axis, how far it may sway, where it sits along its arm, and its rhythm. One small set of functions turns those, plus time, into breathing, beating, swaying, travelling light, growth, seasons and wandering.

The same functions run on the graphics card and in node, so still pictures and exports match the live plant.

## What it costs

There are no textures, models or animation clips to load. Half the plant families grow in under 75 ms at full detail, and nine in ten in about half a second. [Choose the detail](GETTING-STARTED.md#choose-the-detail) has the figures.

## Read further

- [How AstrobotanyJS is put together](CONTRACTS.md): the parts, the mesh brush and the rules
- [Matter](MATTER.md): lava, frost, crystal and the rest
- [Pairing engines](PAIRING.md): hybrids and invented body plans
- [Kin](KIN.md): how Earth's trees are turned alien
- [Asteria](https://github.com/AdamJSturrock/asteria): builds worlds from the periodic table. Our planets use the same format, so its worlds work here
