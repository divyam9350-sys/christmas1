# Operation Christmas — complete project handoff

This folder combines the original React/Vite game source with the newly supplied public files and downloaded 3D assets.

## What was preserved

- The supplied `src/` folder and its existing game systems are preserved. Three deliberate world-integration edits were made: `TerrainAndLake.tsx` now uses the downloaded realistic low-detail spruce GLBs for the existing forest placements; `WinterAssetLandmarks.tsx` adds a North Atlantic cabin/lean-to/campfire clearing; `ChristmasScene.tsx` mounts that small landmark layer in the existing overworld. All other original source files remain unchanged.
- The supplied `public/` folder's original icons are preserved.
- Original root project files (`package.json`, lockfile, Vite config, TypeScript configs, HTML, and ignore/lint config) are included.
- No `node_modules`, `.env`, or stale `dist` output is included.

## Added assets

- `public/models/characters/`: rigged Santa, Christmas elf girl, and reindeer.
- `public/world/buildings/`: downloaded cabin, palace, and shop models.
- `public/world/props/`: Christmas props and decorations.
- `public/world/vegetation/`: branch and pine-cone assets.
- `public/world/north-atlantic/GLB/Low/`: 55 low-detail realistic winter models.
- `public/world/north-atlantic/GLB/Mid/`: 55 mid-detail realistic winter models.
- `public/world/north-atlantic/`: source README and licence for that pack.

The North Atlantic GLB files contain their own embedded images/material textures. Keep each GLB intact.

## Important integration note

The existing playable game already has a world architecture in `src/scene/ChristmasScene.tsx`, including:
- `TerrainAndLake`
- `ChristmasVillage`
- `ChristmasCastle`
- `SantasWorkshop`
- `MountainSummit`
- `QuestCollectibles`
- `FlyingSleighCutscene`
- `PlayerAndCamera`

These components share terrain coordinates, quest locations, collision logic, and story progression. They have intentionally **not** been replaced.

`src/world/ChristmasWorld.tsx` is an optional first-pass environment reference assembled from the new assets. It is **not connected to the running scene**, because its standalone map coordinates differ from the existing gameplay map. Do not simply add it beside all existing world components or create a second nested Canvas. Ask the coding AI to integrate selected assets into the existing map while preserving the working quest/interactions.

## Animation inventory checked from GLB metadata

- `santa-claus-rigged.glb`: `run`, `walk`
- `girlfriend-christmas-elf-rigged.glb`: `run`, `walk`
- `reindeer-v1-lod1.glb`: `idle`, `graze`, `trot`, `walk`

The existing procedural Santa/female character code contains additional custom interactions. The rigged Santa and female GLBs are high-poly (about 300,000 triangles each according to their embedded metadata) and only contain walk/run clips. Do not blindly replace the current character systems: preserve their romantic interaction state machine and test the rigged models' memory/performance before switching. A fallback to the existing procedural characters should remain available.

## Running locally

Install Node.js (prefer Node 22 LTS), then in this project folder run:

```bash
npm install
npm run dev
```

For a production build:

```bash
npm run build
```

`node_modules/` is recreated by `npm install`; it is not included in this archive.

## Asset licensing

The North Atlantic Winter Pack licence permits use in personal or commercial projects, including as part of a game's project files, but prohibits redistributing the assets as a standalone asset pack. Keep the licence file at `public/world/north-atlantic/LICENSE.txt`; do not publish the downloaded assets by themselves. Credit is appreciated but not required.

Check the licence embedded in each other asset's source listing before publicly distributing a finished game.
