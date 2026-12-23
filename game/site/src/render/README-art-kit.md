# Procedural art kit

Everything under `render/asset-kit.js` and `render/region-kit.js` is original
geometry, canvas pigment, and shader-free Three.js material work. No reference
plate, concept image, stock model, remote font, CDN, or downloaded texture is
used by the game.

## Entry points

- `createPainterlyMaterials()` — reusable wet stone, brick, moss, wood, brass,
  water, glass, cloth, luminous, and regional mineral materials.
- `createPurl()` — the 0.82 m stationkeeper with named rig pivots, five-part
  feelers, brass receiver, and animated swallowtail flag. Its
  `userData.animate(time, speed, airborne)` is deterministic.
- `createResident(id)` — Ilex, Fen, Sedge, Spindle, Rill, and Oru.
- `createCreature(species)` — Sailback, Keelback, velvet awl, tile crab, mirror
  moth, cuff beetle, stove diver, piston limpet, turnleaf, milk kite,
  cartographer snail, and Bridle.
- `buildRegion(id, { quality })` — returns the assembled group, interaction
  anchors, playable bounds, camera framing, a deterministic `update`, and a
  `dispose` helper.

The modules import Three.js only; texture canvases are created inside material
creation, never at module evaluation, so every export is safe to import in
Node-based simulation tests.

## Anchors by district

- `station` — `flag`, `bench`, `cup`, `plant`, `gutter`, `drawer`, `beds`,
  `kettle`, `greenhouse`, `shelter`, `wardGate`, `canopyGate`, `benchTest`,
  `kitchenLamp`, `calibration`, `mapBoard`, `ferry`
- `ward` — `bell`, `tray`, `fen`, `ledge`, `ferry`, `stones`, `liftDial`
- `canopy` — `prints`, `bridle`, `refuge`, `fence`, `winch`, `shelter`,
  `report`, `rill`
- `lungworks` — `mine`, `vent`, `rubbing`, `heat`, `drum`, `table`,
  `assembly`, `bypass`
- `salt` — `mosaic`, `echo`, `negative`, `bench`, `cast`, `gallery`, `chair`
- `orchard` — `casts`, `tuner`, `bench`, `bloom`, `drawers`, `stand`,
  `sedgespot`
- `engine` — `model`, `levers`, `summit`, `gallery`, `oru`, `lens`, `shutter`,
  `invariantApproach`
- `sound` — `mooring`, `feeding`, `lead`, `panel`
- `northIce` — `mast`, `lead`, `panel`, `mooring`
- `southCoast` — `rookery`, `panel`, `tunnel`, `mooring`

Each returned anchor is `{ position: THREE.Vector3, label, radius }`.
`camera` is the closer play framing; `vistaCamera` is the wider establishing
shot. `surfaceY` is the nominal ground height for actors on the walked path.
`environment` includes both numeric colors and ready-to-copy `THREE.Color`
values (`background`, `fogColor`, `sunColor`, `hemiSky`, `hemiGround`).

Creatures, residents, lamps, trees, and plants accept an optional
`{ materials }` object so a scene can share one `createPainterlyMaterials()`
kit. Regions do this automatically. `region.dispose()` releases every owned
geometry, material, render target-free canvas texture, and child reference.
