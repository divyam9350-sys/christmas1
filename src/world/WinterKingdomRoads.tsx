import { useEffect, useMemo, useRef } from 'react';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { buildWinterRoadLayout, type RoadInstance } from './roadLayout';

interface ExtractedPart {
  geometry: THREE.BufferGeometry;
  material: THREE.Material;
  localMatrix: THREE.Matrix4;
}

/** Extracts child meshes from a loaded GLB with their baked local transform preserved. */
function extractSceneParts(root: THREE.Object3D): ExtractedPart[] {
  root.updateMatrixWorld(true);
  const parts: ExtractedPart[] = [];
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh || !mesh.geometry) return;
    const mat = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material;
    const clonedMat = mat.clone();
    // Ensure crisp shading on low-poly stone & snow models without dark blown-out reflections
    if (clonedMat instanceof THREE.MeshStandardMaterial) {
      clonedMat.roughness = Math.max(0.55, clonedMat.roughness);
      clonedMat.metalness = Math.min(0.15, clonedMat.metalness);
    }
    parts.push({
      geometry: mesh.geometry,
      material: clonedMat,
      localMatrix: mesh.matrixWorld.clone(),
    });
  });
  return parts;
}

/**
 * Renders an array of placements for a single downloaded GLB using one InstancedMesh
 * per GLB sub-primitive (minimal draw calls for 60 FPS).
 */
function InstancedGLBGroup({
  url,
  instances,
  castShadow = false,
  receiveShadow = true,
  tint,
}: {
  url: string;
  instances: RoadInstance[];
  castShadow?: boolean;
  receiveShadow?: boolean;
  tint?: string;
}) {
  const gltf = useGLTF(url);
  const parts = useMemo(() => {
    const extracted = extractSceneParts(gltf.scene);
    if (tint) {
      for (const p of extracted) {
        if (p.material instanceof THREE.MeshStandardMaterial) {
          p.material.color.multiply(new THREE.Color(tint));
        }
      }
    }
    return extracted;
  }, [gltf.scene, tint]);

  const meshRefs = useRef<Array<THREE.InstancedMesh | null>>([]);

  useEffect(() => {
    return () => {
      for (const p of parts) {
        p.material.dispose();
      }
    };
  }, [parts]);

  useEffect(() => {
    if (instances.length === 0) return;
    const dummy = new THREE.Object3D();
    const worldMat = new THREE.Matrix4();
    const finalMat = new THREE.Matrix4();

    parts.forEach((part, partIdx) => {
      const im = meshRefs.current[partIdx];
      if (!im) return;
      for (let i = 0; i < instances.length; i++) {
        const inst = instances[i];
        dummy.position.set(inst.x, inst.y, inst.z);
        dummy.rotation.order = 'YXZ';
        dummy.rotation.set(inst.pitch, inst.yaw, inst.roll);
        dummy.scale.set(inst.sx, inst.sy, inst.sz);
        dummy.updateMatrix();
        worldMat.copy(dummy.matrix);
        finalMat.multiplyMatrices(worldMat, part.localMatrix);
        im.setMatrixAt(i, finalMat);
      }
      im.instanceMatrix.needsUpdate = true;
      im.computeBoundingSphere();
    });
  }, [instances, parts]);

  if (instances.length === 0) return null;

  return (
    <group>
      {parts.map((part, idx) => (
        <instancedMesh
          key={`${url}-${idx}`}
          ref={(el) => {
            meshRefs.current[idx] = el;
          }}
          args={[part.geometry, part.material, instances.length]}
          castShadow={castShadow}
          receiveShadow={receiveShadow}
          frustumCulled={false}
        />
      ))}
    </group>
  );
}

/**
 * Full Winter Kingdom 3D road network built from real downloaded Polyfork GLB models:
 * cobblestone lanes, snow-cleared stone slabs, plaza paving, sculpted ploughed snowbanks,
 * candy-cane path markers, low stone curbing walls, and organic transition flagstones.
 */
export function WinterKingdomRoads() {
  const layout = useMemo(() => buildWinterRoadLayout(), []);

  return (
    <group name="WinterKingdomRoads">
      <InstancedGLBGroup
        url="/world/downloaded/north-pole-lane-tile.glb"
        instances={layout.northPoleLane}
        receiveShadow
        castShadow={false}
      />
      <InstancedGLBGroup
        url="/world/downloaded/cleared-stone-path-tile.glb"
        instances={layout.clearedStone}
        receiveShadow
        castShadow={false}
      />
      <InstancedGLBGroup
        url="/world/downloaded/plaza-paving-tile.glb"
        instances={layout.plazaPaving}
        receiveShadow
        castShadow={false}
        tint="#d8dde8"
      />
      <InstancedGLBGroup
        url="/world/downloaded/ploughed-snowbank-run.glb"
        instances={layout.snowbank}
        receiveShadow
        castShadow={false}
      />
      <InstancedGLBGroup
        url="/world/downloaded/candy-cane-path-markers.glb"
        instances={layout.candyMarkers}
        receiveShadow
        castShadow
      />
      <InstancedGLBGroup
        url="/world/downloaded/low-stone-wall.glb"
        instances={layout.lowStoneWall}
        receiveShadow
        castShadow
      />
      <InstancedGLBGroup
        url="/world/downloaded/path-stone-a.glb"
        instances={layout.pathStoneA}
        receiveShadow
        castShadow={false}
        tint="#cfd3dc"
      />
      <InstancedGLBGroup
        url="/world/downloaded/path-stone-b.glb"
        instances={layout.pathStoneB}
        receiveShadow
        castShadow={false}
        tint="#b8bfcc"
      />
    </group>
  );
}

useGLTF.preload('/world/downloaded/north-pole-lane-tile.glb');
useGLTF.preload('/world/downloaded/cleared-stone-path-tile.glb');
useGLTF.preload('/world/downloaded/plaza-paving-tile.glb');
useGLTF.preload('/world/downloaded/ploughed-snowbank-run.glb');
useGLTF.preload('/world/downloaded/candy-cane-path-markers.glb');
useGLTF.preload('/world/downloaded/low-stone-wall.glb');
useGLTF.preload('/world/downloaded/path-stone-a.glb');
useGLTF.preload('/world/downloaded/path-stone-b.glb');
