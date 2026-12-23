import { Suspense, useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import {
  CABIN_CENTER,
  FOREST_CENTER,
  GATE_CENTER,
  LAKE_CENTER,
  PALACE_CENTER,
  TOWN_CENTER,
  getPathFactor,
  getTerrainHeight,
} from './terrainMath';
import { ModelErrorBoundary, useExtendedGLTF } from './WorldModel';

interface TreeInstance {
  x: number;
  y: number;
  z: number;
  scale: number;
  rotY: number;
}

interface SubMeshData {
  geometry: THREE.BufferGeometry;
  material: THREE.Material | THREE.Material[];
  localMatrix: THREE.Matrix4;
}

function extractSubMeshes(scene: THREE.Object3D): SubMeshData[] {
  scene.updateMatrixWorld(true);
  const rootInv = new THREE.Matrix4().copy(scene.matrixWorld).invert();
  const list: SubMeshData[] = [];
  scene.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      const m = obj as THREE.Mesh;
      const localMatrix = new THREE.Matrix4().multiplyMatrices(rootInv, m.matrixWorld);
      list.push({
        geometry: m.geometry,
        material: m.material,
        localMatrix,
      });
    }
  });
  return list;
}

function InstancedTreeBatch({
  src,
  instances,
  castShadow = true,
}: {
  src: string;
  instances: TreeInstance[];
  castShadow?: boolean;
}) {
  const gltf = useExtendedGLTF(src);
  const subMeshes = useMemo(() => extractSubMeshes(gltf.scene), [gltf.scene]);
  const meshRefs = useRef<Array<THREE.InstancedMesh | null>>([]);

  useLayoutEffect(() => {
    if (instances.length === 0) return;
    const dummy = new THREE.Object3D();
    const finalMat = new THREE.Matrix4();

    subMeshes.forEach((sub, subIdx) => {
      const instMesh = meshRefs.current[subIdx];
      if (!instMesh) return;
      for (let i = 0; i < instances.length; i++) {
        const t = instances[i];
        dummy.position.set(t.x, t.y, t.z);
        dummy.rotation.set(0, t.rotY, 0);
        dummy.scale.setScalar(t.scale);
        dummy.updateMatrix();
        finalMat.multiplyMatrices(dummy.matrix, sub.localMatrix);
        instMesh.setMatrixAt(i, finalMat);
      }
      instMesh.instanceMatrix.needsUpdate = true;
      instMesh.computeBoundingSphere();
    });
  }, [instances, subMeshes]);

  if (instances.length === 0) return null;

  return (
    <group>
      {subMeshes.map((sub, idx) => (
        <instancedMesh
          key={idx}
          ref={(el) => {
            meshRefs.current[idx] = el;
          }}
          args={[sub.geometry, sub.material, instances.length]}
          castShadow={castShadow}
          receiveShadow
        />
      ))}
    </group>
  );
}

const TREE_SOURCES = [
  '/world/north-atlantic/GLB/Low/SM_Spruce_L_Realistic_Low.glb',
  '/world/north-atlantic/GLB/Low/SM_Spruce_M_Realistic_Low.glb',
  '/world/north-atlantic/GLB/Low/SM_Pine_L_Realistic_Low.glb',
  '/world/north-atlantic/GLB/Low/SM_Pine_M_Realistic_Low.glb',
  '/world/north-atlantic/GLB/Low/SM_Oak_M_Realistic_Low.glb',
  '/world/downloaded/snow-laden-spruce.glb',
] as const;

function InstancedForestInner() {
  const buckets = useMemo<TreeInstance[][]>(() => {
    const grouped: TreeInstance[][] = TREE_SOURCES.map(() => []);
    let seed = 8843;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    const totalTarget = 190;
    let placed = 0;

    for (let attempt = 0; attempt < 2200 && placed < totalTarget; attempt++) {
      // Bias ~45% of trees into the Enchanted Pine Forest (-85, 15) and flanks, rest across snowy hills
      let x: number;
      let z: number;
      if (attempt < 450) {
        const ang = rand() * Math.PI * 2;
        const rad = 6 + rand() * 52;
        x = FOREST_CENTER[0] + Math.cos(ang) * rad;
        z = FOREST_CENTER[1] + Math.sin(ang) * rad;
      } else {
        x = (rand() - 0.5) * 260;
        z = -182 + rand() * 320;
      }

      if (x < -134 || x > 134 || z < -184 || z > 138) continue;
      if (getPathFactor(x, z) > 0.14) continue;
      if (Math.hypot(x - GATE_CENTER[0], z - GATE_CENTER[1]) < 18) continue;
      if (Math.hypot(x - 0, z - 125) < 16) continue;
      if (x > -39 && x < 24 && z > 52 && z < 134) continue;
      if (Math.hypot(x - TOWN_CENTER[0], z - TOWN_CENTER[1]) < 26) continue;
      if (Math.hypot(x - LAKE_CENTER[0], z - LAKE_CENTER[1]) < 24) continue;
      if (Math.hypot(x - CABIN_CENTER[0], z - CABIN_CENTER[1]) < 19) continue;
      if (Math.hypot(x - PALACE_CENTER[0], z - PALACE_CENTER[1]) < 34) continue;
      if (z < -105 && z > -160 && Math.abs(x) < 20) continue;

      const y = getTerrainHeight(x, z);
      if (y < 0.05 || y > 18) continue;

      const roll = rand();
      const variant =
        roll < 0.24 ? 0 : roll < 0.44 ? 1 : roll < 0.62 ? 2 : roll < 0.74 ? 3 : roll < 0.82 ? 4 : 5;
      grouped[variant].push({
        x,
        y: y - 0.08,
        z,
        scale:
          variant === 4
            ? 0.65 + rand() * 0.35
            : variant === 5
              ? 2.2 + rand() * 1.4
              : 0.8 + rand() * 0.65,
        rotY: rand() * Math.PI * 2,
      });
      placed++;
    }

    return grouped;
  }, []);

  return (
    <group name="InstancedWinterForest">
      {TREE_SOURCES.map((src, idx) => (
        <InstancedTreeBatch key={src} src={src} instances={buckets[idx]} castShadow={false} />
      ))}
    </group>
  );
}

export function InstancedForest() {
  return (
    <ModelErrorBoundary fallback={null}>
      <Suspense fallback={null}>
        <InstancedForestInner />
      </Suspense>
    </ModelErrorBoundary>
  );
}
