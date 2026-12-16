# Winter Kingdom reference scene

The project contains a first-pass 3D environment component in `src/world/ChristmasWorld.tsx`, plus the asset library under `public/world/` and `public/models/`.

This reference scene demonstrates a connected snowy landscape, distant mountain silhouettes, forest distribution, snowy route, frozen pond, cabin clearing, Christmas town props, palace approach, and snowfall.

**It is not wired into the main game yet.** The existing game has its own terrain, quest, collision, and character coordinates. The reference scene uses a different map coordinate layout. Integrate selected models into the existing world components rather than mounting the entire reference scene on top of the current world.

See `AI_STUDIO_HANDOFF.md` for the safe integration brief.
