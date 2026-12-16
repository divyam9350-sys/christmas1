import { Clone, useGLTF } from '@react-three/drei';
import { getTerrainHeight } from './terrainMath';

/**
 * Adds a realistic North Atlantic winter cabin clearing to the existing playable map.
 * Positions are deliberately outside the village, cave, lake, castle and workshop hubs.
 */
export function WinterAssetLandmarks() {
  const cabin = useGLTF('/world/north-atlantic/GLB/Low/SM_Cabin_Assembled_Realistic_Low.glb');
  const leanTo = useGLTF('/world/north-atlantic/GLB/Low/SM_LeanTo_Assembled_Realistic_Low.glb');
  const campfire = useGLTF('/world/north-atlantic/GLB/Low/SM_Campfire_Assembled_Realistic_Low.glb');

  const cabinX = -68;
  const cabinZ = -28;
  const leanToX = -76;
  const leanToZ = -25;
  const fireX = -61;
  const fireZ = -31;

  return (
    <group name="NorthAtlanticCabinClearing">
      <Clone
        object={cabin.scene}
        position={[cabinX, getTerrainHeight(cabinX, cabinZ), cabinZ]}
        rotation={[0, 0.45, 0]}
      />
      <Clone
        object={leanTo.scene}
        position={[leanToX, getTerrainHeight(leanToX, leanToZ), leanToZ]}
        rotation={[0, -0.3, 0]}
      />
      <Clone
        object={campfire.scene}
        position={[fireX, getTerrainHeight(fireX, fireZ) + 0.02, fireZ]}
      />
      <pointLight
        position={[fireX, getTerrainHeight(fireX, fireZ) + 1.5, fireZ]}
        color="#ff9c4a"
        intensity={1.8}
        distance={12}
        decay={2}
      />
    </group>
  );
}
