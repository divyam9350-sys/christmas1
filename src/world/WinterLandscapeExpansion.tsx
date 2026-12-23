import { useMemo } from 'react';
import { ICE_LEVEL, getTerrainHeight } from './terrainMath';
import { WorldModel } from './WorldModel';

interface Placement {
  pos: [number, number, number];
  rotY: number;
  scale?: number;
  targetHeight?: number;
  targetFootprint?: number;
}

/**
 * Expands the Winter Kingdom with large-scale downloaded 3D mountain/valley terrains,
 * hilltop castles, medieval tower walls, frozen waterfalls, a covered alpine bridge,
 * rocky outcrop clusters, extra Christmas shops, and festive North Pole props.
 */
export function WinterLandscapeExpansion() {
  const rockPlacements = useMemo<Placement[]>(() => {
    const specs: Array<[number, number, number, number]> = [
      // Dramatic cliffs flanking the entrance avenue hills
      [-36, 98, 0.4, 8.5],
      [34, 96, -0.6, 9.2],
      [-42, 74, 1.1, 10.5],
      [38, 72, -1.2, 8.8],
      // Sculpted valley rocks breaking up flat stretches near Town & Forest
      [-34, 34, 0.8, 6.2],
      [32, 16, 2.1, 5.8],
      [-58, -8, 1.6, 7.6],
      [-74, -46, 0.2, 8.4],
      [44, -22, 2.5, 9.0],
      [38, -68, 0.9, 10.2],
      [-34, -108, 1.4, 7.8],
      [32, -112, -0.7, 8.2],
      // Frozen waterfall & carnival rocky shore cliffs
      [114, 58, -0.9, 12.5],
      [118, 42, -1.5, 9.8],
      [104, 72, 0.3, 8.6],
      [62, 62, 1.2, 7.4],
      // Grand Palace mountain ridge cliffs
      [-26, -182, 0.5, 14.0],
      [26, -182, -0.5, 14.0],
      [-46, -166, 0.9, 13.5],
      [46, -166, -0.9, 13.5],
    ];
    return specs.map(([x, z, rotY, targetHeight]) => ({
      pos: [x, getTerrainHeight(x, z) - 0.5, z],
      rotY,
      targetHeight,
    }));
  }, []);

  const boulderPlacements = useMemo<Placement[]>(() => {
    const specs: Array<[number, number, number, number]> = [
      [-19, 114, 0.2, 4.2],
      [18.5, 112, 1.4, 4.0],
      [-22, 52, 0.8, 4.6],
      [22, 48, 2.2, 4.8],
      [58, 24, 0.6, 4.5],
      [96, 68, 1.7, 5.2],
      [-50, -66, 0.3, 4.4],
      [-24, -138, 1.1, 4.6],
      [24, -138, -1.1, 4.6],
    ];
    return specs.map(([x, z, rotY, targetFootprint]) => ({
      pos: [x, getTerrainHeight(x, z) - 0.25, z],
      rotY,
      targetFootprint,
    }));
  }, []);

  const fencePlacements = useMemo<Placement[]>(() => {
    const specs: Array<[number, number, number]> = [
      [-8.6, 108, Math.PI / 2],
      [8.6, 108, Math.PI / 2],
      [-8.6, 68, Math.PI / 2],
      [8.6, 68, Math.PI / 2],
      [-9.0, 50, Math.PI / 2],
      [9.0, 50, Math.PI / 2],
      [-12.0, -136, Math.PI / 2],
      [12.0, -136, Math.PI / 2],
    ];
    return specs.map(([x, z, rotY]) => ({
      pos: [x, getTerrainHeight(x, z), z],
      rotY,
      targetFootprint: 4.5,
    }));
  }, []);

  const candyArchY = getTerrainHeight(0, 44);
  const lakeFallbackY = ICE_LEVEL + 0.08;

  return (
    <group name="WinterLandscapeExpansion">
      {/* === 1. MASSIVE OUTER ALPINE TERRAIN RANGES (25k-27k tri downloaded terrain maps) === */}
      {/* North towering snow valley range behind the Grand Christmas Palace */}
      <WorldModel
        src="/world/downloaded/christmas-village-terrain.glb"
        position={[0, -4, -278]}
        rotation={[0, 0, 0]}
        scale={[2.6, 3.4, 1.85]}
        groundToZero
        castShadow={false}
        receiveShadow
      />
      {/* West alpine ridge range behind Enchanted Forest & Memory Gallery Castle */}
      <WorldModel
        src="/world/downloaded/christmas-village-terrain.glb"
        position={[-220, -4, -25]}
        rotation={[0, Math.PI / 2, 0]}
        scale={[2.4, 3.1, 1.75]}
        groundToZero
        castShadow={false}
        receiveShadow
      />
      {/* East mountain range framing the Starlight Ice Carnival & Frozen Lake */}
      <WorldModel
        src="/world/downloaded/campground-lake-terrain.glb"
        position={[235, -5, 28]}
        rotation={[0, Math.PI * 0.5, 0]}
        scale={[1.85, 2.5, 1.65]}
        groundToZero
        castShadow={false}
        receiveShadow
      />
      {/* South scenic mountain horizon behind spawn */}
      <WorldModel
        src="/world/downloaded/campground-lake-terrain.glb"
        position={[-35, -5, 245]}
        rotation={[0, 0.15, 0]}
        scale={[1.7, 2.2, 1.5]}
        groundToZero
        castShadow={false}
        receiveShadow
      />

      {/* === 2. GRAND HILLTOP CASTLES & MEDIEVAL WALLS === */}
      {/* Monumental West Ridge Castle overlooking the Enchanted Forest */}
      <group position={[-122, getTerrainHeight(-122, -32) + 2, -32]} rotation={[0, 1.05, 0]}>
        <WorldModel
          src="/world/downloaded/chapultepec-castle.glb"
          targetFootprint={44}
          castShadow={false}
          receiveShadow
        />
        <WorldModel
          src="/world/downloaded/castle-round-tower.glb"
          position={[-18, 0, 12]}
          targetHeight={22}
          castShadow={false}
          receiveShadow
        />
        <WorldModel
          src="/world/downloaded/castle-round-tower.glb"
          position={[18, 0, 12]}
          targetHeight={20}
          castShadow={false}
          receiveShadow
        />
      </group>

      {/* East Highland Citadel silhouette across the Frozen Lake */}
      <group position={[148, getTerrainHeight(148, -18) + 4, -18]} rotation={[0, -1.25, 0]}>
        <WorldModel
          src="/world/downloaded/fairy-tale-palace-keep.glb"
          targetHeight={36}
          castShadow={false}
          receiveShadow
        />
        <WorldModel
          src="/world/downloaded/fairy-tale-castle-wall.glb"
          position={[-11, 0, 8]}
          rotation={[0, 0.15, 0]}
          targetFootprint={10}
          castShadow={false}
          receiveShadow
        />
        <WorldModel
          src="/world/downloaded/fairy-tale-castle-wall.glb"
          position={[11, 0, 8]}
          rotation={[0, -0.15, 0]}
          targetFootprint={10}
          castShadow={false}
          receiveShadow
        />
      </group>

      {/* Royal flanking round towers & stone walls embracing the Grand Christmas Palace */}
      <WorldModel
        src="/world/downloaded/castle-round-tower.glb"
        position={[-22, getTerrainHeight(-22, -162), -162]}
        targetHeight={17.5}
      />
      <WorldModel
        src="/world/downloaded/castle-round-tower.glb"
        position={[22, getTerrainHeight(22, -162), -162]}
        targetHeight={17.5}
      />
      <WorldModel
        src="/world/downloaded/fairy-tale-castle-wall.glb"
        position={[-18.5, getTerrainHeight(-18.5, -165), -165]}
        rotation={[0, 0.45, 0]}
        targetFootprint={7.2}
      />
      <WorldModel
        src="/world/downloaded/fairy-tale-castle-wall.glb"
        position={[18.5, getTerrainHeight(18.5, -165), -165]}
        rotation={[0, -0.45, 0]}
        targetFootprint={7.2}
      />

      {/* Charming castle drawbridge apron ornament beside Memory Gallery Castle entrance */}
      <WorldModel
        src="/world/downloaded/castle-drawbridge.glb"
        position={[-85, getTerrainHeight(-85, -75.8) - 0.18, -75.8]}
        rotation={[0, 0, 0]}
        targetFootprint={5.4}
        castShadow={false}
      />

      {/* === 3. FROZEN WATERFALLS, COVERED BRIDGE & ICE RINK ACCENTS === */}
      {/* Towering frozen waterfall behind Starlight Ice Carnival */}
      <WorldModel
        src="/world/downloaded/frozen-waterfall.glb"
        position={[118, getTerrainHeight(118, 52) - 0.4, 52]}
        rotation={[0, -1.25, 0]}
        targetHeight={15}
        castShadow={false}
      />
      {/* Second frozen waterfall flanking the Grand Palace cliffs */}
      <WorldModel
        src="/world/downloaded/frozen-waterfall.glb"
        position={[-30, getTerrainHeight(-30, -176) - 0.3, -176]}
        rotation={[0, 0.32, 0]}
        targetHeight={17}
        castShadow={false}
      />
      {/* Picturesque covered wooden alpine bridge overlooking the southern frozen cove */}
      <WorldModel
        src="/world/downloaded/covered-wooden-bridge.glb"
        position={[76, lakeFallbackY + 0.1, 66]}
        rotation={[0, 0.65, 0]}
        targetFootprint={13.5}
      />
      {/* Rink boards & glossy ice rink accents framing the Starlight Ice Carnival */}
      <WorldModel
        src="/world/downloaded/rink-board-run.glb"
        position={[88, lakeFallbackY, 64]}
        rotation={[0, 0, 0]}
        targetFootprint={6.5}
        castShadow={false}
      />
      <WorldModel
        src="/world/downloaded/rink-board-run.glb"
        position={[94.2, lakeFallbackY, 63.2]}
        rotation={[0, 0.25, 0]}
        targetFootprint={6.5}
        castShadow={false}
      />
      <WorldModel
        src="/world/downloaded/ice-rink-tile.glb"
        position={[82, lakeFallbackY - 0.4, 55]}
        targetFootprint={6.0}
        castShadow={false}
        receiveShadow
      />

      {/* === 4. EXTRA SHOPS, ALPINE CABINS & CHRISTMAS VILLAGE LANDMARKS === */}
      {/* Iconic Candy Cane Arch bridging the Snowfall Gate promenade into Christmas Town */}
      <WorldModel
        src="/world/downloaded/candy-cane-arch.glb"
        position={[0, candyArchY, 44]}
        rotation={[0, 0, 0]}
        targetHeight={7.6}
      />
      {/* Gingerbread House, Elf Workyard Shelter & Tree Lot Stand around Christmas Town */}
      <WorldModel
        src="/world/downloaded/gingerbread-house.glb"
        position={[-14.5, getTerrainHeight(-14.5, 22), 22]}
        rotation={[0, 0.95, 0]}
        targetFootprint={5.8}
      />
      <WorldModel
        src="/world/downloaded/elf-workyard-shelter.glb"
        position={[23.5, getTerrainHeight(23.5, -2.5), -2.5]}
        rotation={[0, -1.55, 0]}
        targetFootprint={8.2}
      />
      <WorldModel
        src="/world/downloaded/tree-lot-stand.glb"
        position={[-22.5, getTerrainHeight(-22.5, -16), -16]}
        rotation={[0, 0.72, 0]}
        targetFootprint={5.6}
      />
      {/* Scattered alpine refuge huts & hay barns across outer hills so the map feels inhabited */}
      <WorldModel
        src="/world/downloaded/mountain-refuge-hut.glb"
        position={[-52, getTerrainHeight(-52, 36), 36]}
        rotation={[0, 0.85, 0]}
        targetFootprint={7.8}
      />
      <WorldModel
        src="/world/downloaded/alpine-hay-barn.glb"
        position={[-64, getTerrainHeight(-64, -34), -34]}
        rotation={[0, 0.4, 0]}
        targetFootprint={9.2}
      />
      <WorldModel
        src="/world/downloaded/mountain-refuge-hut.glb"
        position={[56, getTerrainHeight(56, -42), -42]}
        rotation={[0, -0.75, 0]}
        targetFootprint={7.8}
      />
      <WorldModel
        src="/world/downloaded/alpine-hay-barn.glb"
        position={[48, getTerrainHeight(48, 78), 78]}
        rotation={[0, -1.15, 0]}
        targetFootprint={9.2}
      />
      <WorldModel
        src="/world/downloaded/christmas-lights-shop.glb"
        position={[32, getTerrainHeight(32, 58), 58]}
        rotation={[0, -0.85, 0]}
        targetFootprint={8.2}
      />

      {/* === 5. FESTIVE PROPS: REINDEER, MAILBOX, SIGNPOST, SNOWMEN & PRESENTS === */}
      <WorldModel
        src="/world/downloaded/north-pole-sign-post.glb"
        position={[4.6, getTerrainHeight(4.6, 97.2), 97.2]}
        rotation={[0, -0.4, 0]}
        targetHeight={3.2}
      />
      <WorldModel
        src="/world/downloaded/letters-to-santa-mailbox.glb"
        position={[-4.5, getTerrainHeight(-4.5, 97.2), 97.2]}
        rotation={[0, 0.45, 0]}
        targetHeight={1.85}
      />
      <WorldModel
        src="/world/downloaded/light-up-reindeer.glb"
        position={[-6.8, getTerrainHeight(-6.8, 102.4), 102.4]}
        rotation={[0, 0.85, 0]}
        targetHeight={2.1}
      />
      <WorldModel
        src="/world/downloaded/light-up-reindeer.glb"
        position={[6.8, getTerrainHeight(6.8, 102.4), 102.4]}
        rotation={[0, -0.85, 0]}
        targetHeight={2.1}
      />
      <WorldModel
        src="/world/downloaded/wrapped-present-pile.glb"
        position={[3.4, getTerrainHeight(3.4, 2.2), 2.2]}
        targetFootprint={2.2}
      />
      <WorldModel
        src="/world/downloaded/wrapped-present-pile.glb"
        position={[-3.2, getTerrainHeight(-3.2, -2.5), -2.5]}
        rotation={[0, 1.2, 0]}
        targetFootprint={2.0}
      />
      <WorldModel
        src="/world/downloaded/snowman-poly.glb"
        position={[-6.8, getTerrainHeight(-6.8, 107.2), 107.2]}
        rotation={[0, 0.55, 0]}
        targetHeight={1.95}
      />
      <WorldModel
        src="/world/downloaded/snowman-poly.glb"
        position={[11.2, getTerrainHeight(11.2, -148.5), -148.5]}
        rotation={[0, -0.7, 0]}
        targetHeight={2.05}
      />

      {/* === 6. SCULPTED ROCK OUTCROPS, BOULDERS & ALPINE SNOW FENCES === */}
      {rockPlacements.map((r, i) => (
        <WorldModel
          key={`rock-${i}`}
          src="/world/downloaded/rock-outcrop.glb"
          position={r.pos}
          rotation={[0, r.rotY, 0]}
          targetHeight={r.targetHeight}
          castShadow={false}
          receiveShadow
        />
      ))}
      {boulderPlacements.map((b, i) => (
        <WorldModel
          key={`boulder-${i}`}
          src="/world/downloaded/boulder-field-cluster.glb"
          position={b.pos}
          rotation={[0, b.rotY, 0]}
          targetFootprint={b.targetFootprint}
          castShadow={false}
          receiveShadow
        />
      ))}
      {fencePlacements.map((f, i) => (
        <WorldModel
          key={`fence-${i}`}
          src="/world/downloaded/snow-fence-run.glb"
          position={f.pos}
          rotation={[0, f.rotY, 0]}
          targetFootprint={f.targetFootprint}
          castShadow={false}
          receiveShadow
        />
      ))}
    </group>
  );
}
