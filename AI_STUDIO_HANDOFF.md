# Prompt for Google AI Studio — Operation Christmas asset integration

You are editing an existing React + TypeScript + Vite + React Three Fiber game. Do not start a new project.

First inspect the entire project and read README.md and WORLD_README.md.

## Non-negotiable preservation rules
1. Preserve the existing story, quests, zone detection, collisions, player controls, camera, mobile controls, memory universe, sound engine, UI, and romantic scenes.
2. Keep the current `ChristmasScene.tsx` architecture and its existing gameplay regions unless you can prove a change preserves every interaction.
3. Do not mount `ChristmasWorld.tsx` directly alongside the existing `TerrainAndLake`, `ChristmasVillage`, `ChristmasCastle`, `SantasWorkshop`, and `MountainSummit`; it is a reference scene with different coordinates. Do not create a nested second Canvas.
4. Do not delete or overwrite any downloaded assets. Do not rename assets unless every reference is updated.
5. Do not load all 128 GLBs at startup. Load assets on demand; use Low models for distant/repeated scenery and Mid for close-up landmarks.
6. Keep the North Atlantic licence file in the project.

## Asset locations
- Characters: `public/models/characters/`
- Other buildings: `public/world/buildings/`
- Props: `public/world/props/`
- Vegetation: `public/world/vegetation/`
- North Atlantic realistic winter models: `public/world/north-atlantic/GLB/Low/` and `.../Mid/`

## Existing game architecture
Inspect `src/scene/ChristmasScene.tsx`, `src/world/terrainMath.ts`, `src/world/TerrainAndLake.tsx`, `src/world/ChristmasVillage.tsx`, `src/world/ChristmasCastle.tsx`, `src/world/SantasWorkshop.tsx`, `src/world/MountainSummit.tsx`, and `src/player/PlayerAndCamera.tsx` before editing. Preserve the existing zone coordinates and quests.

## Work already added to the original game
- `src/world/TerrainAndLake.tsx` now uses the North Atlantic realistic Low spruce GLBs for the existing forest placement positions; the old six-layer cone trees were removed.
- `src/world/WinterAssetLandmarks.tsx` adds an assembled realistic cabin, lean-to, and campfire in a clearing at the forest edge. The locations use `getTerrainHeight()`.
- `src/scene/ChristmasScene.tsx` mounts `WinterAssetLandmarks` only in the existing overworld Canvas.
Do not add a second copy of these trees or this cabin clearing.

## Remaining optional asset integration
- Review the provided frozen-pond and snow-bank GLBs for a possible enhancement to the existing lake, but do not create a second lake or break the current frozen-ice and bridge collisions.
- Use the downloaded winter palace only if it can enhance the existing castle/summit without obstructing its gate, collider, quest marker, or Santa finale. The current procedural castle is functional and should remain a fallback.
- Add Christmas props sparingly to the existing village, workshop, and summit.
- Keep existing procedural ground/terrain if the GLB snow tiles do not align with current heightfield and collision calculations.

## Character assets
The new Santa, girlfriend and reindeer GLBs contain these clips:
- Santa: `walk`, `run`
- Girlfriend: `walk`, `run`
- Reindeer: `idle`, `graze`, `trot`, `walk`

The Santa and girlfriend GLBs are high-poly (~300k triangles each), and their clips do not include kissing, dancing, or hugging. The existing source already has custom character animation/romantic interactions. Do not remove these interactions. If using the rigged GLBs, build a state-to-clip mapping and keep or recreate the romantic gestures with coordinated procedural poses. Keep an easy fallback to the original procedural characters if frame rate or compatibility becomes poor.

## Performance requirements
- Target the user's low-end Intel i5-6200U, 8 GB RAM, integrated graphics.
- Default to low quality; avoid real-time shadows on every asset, excessive post-processing, huge texture sizes, and hundreds of unique model instances.
- Use frustum culling, LOD, instancing or shared clones, lazy loading, and sensible render-distance limits.
- Do not duplicate a GLB's materials unnecessarily.
- Add graceful loading/error fallbacks.

## Work sequence
1. Produce an asset inventory with file path, model type, dimensions if available, animations, triangle count if available, and suggested use.
2. Map candidate assets onto the existing world coordinates and identify conflicts before coding.
3. Integrate one region at a time while preserving current interactions.
4. Run `npm run build`, fix all TypeScript/build errors, then report anything that cannot be tested in the preview environment.
5. Summarize changed files and give exact local test instructions.

Do not claim the whole world is complete until the scene has actually been rendered and checked in the browser.
