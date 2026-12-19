import { Component, Suspense, useMemo, type ReactNode } from 'react';
import { useThree } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { KTX2Loader, type GLTFLoader } from 'three-stdlib';

export const DRACO_DECODER_PATH = '/draco/';
useGLTF.setDecoderPath(DRACO_DECODER_PATH);

const ktx2Cache = new WeakMap<THREE.WebGLRenderer, KTX2Loader>();

export function getKTX2Loader(gl: THREE.WebGLRenderer): KTX2Loader {
  let loader = ktx2Cache.get(gl);
  if (!loader) {
    loader = new KTX2Loader().setTranscoderPath('/basis/').detectSupport(gl);
    ktx2Cache.set(gl, loader);
  }
  return loader;
}

/**
 * Loads any GLB with self-hosted Draco, Meshopt, and KTX2/Basis Universal support enabled.
 */
export function useExtendedGLTF(src: string) {
  const gl = useThree((s) => s.gl);
  return useGLTF(src, DRACO_DECODER_PATH, true, (loader: GLTFLoader) => {
    loader.setKTX2Loader(getKTX2Loader(gl));
  });
}

/**
 * Preloads a GLB with the exact same Draco/Meshopt/KTX2 extensions into drei's cache.
 */
export function preloadExtendedGLTF(src: string, gl: THREE.WebGLRenderer) {
  useGLTF.preload(src, DRACO_DECODER_PATH, true, (loader: GLTFLoader) => {
    loader.setKTX2Loader(getKTX2Loader(gl));
  });
}

interface ErrorBoundaryProps {
  fallback: ReactNode;
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ModelErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  override render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}

export interface WorldModelProps {
  src: string;
  position?: [number, number, number];
  rotation?: [number, number, number];
  scale?: number | [number, number, number];
  /** Uniformly scale the model so its height equals targetHeight (in metres). */
  targetHeight?: number;
  /** Uniformly scale the model so its footprint width (max of X, Z) equals targetWidth. */
  targetFootprint?: number;
  /** Shift bottom of bounding box to local y = 0 (default true). */
  groundToZero?: boolean;
  /** Center X and Z around local origin (default true). */
  centerXZ?: boolean;
  castShadow?: boolean;
  receiveShadow?: boolean;
  fallback?: ReactNode;
}

function WorldModelInner({
  src,
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  scale = 1,
  targetHeight,
  targetFootprint,
  groundToZero = true,
  centerXZ = true,
  castShadow = true,
  receiveShadow = true,
}: Omit<WorldModelProps, 'fallback'>) {
  const gltf = useExtendedGLTF(src);

  const { cloned, offset, autoScale } = useMemo(() => {
    const c = gltf.scene.clone(true);
    c.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        mesh.castShadow = castShadow;
        mesh.receiveShadow = receiveShadow;
      }
    });

    c.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(c);
    const size = new THREE.Vector3();
    box.getSize(size);

    let computedScale = 1;
    if (targetHeight && size.y > 0.001) {
      computedScale = targetHeight / size.y;
    } else if (targetFootprint && Math.max(size.x, size.z) > 0.001) {
      computedScale = targetFootprint / Math.max(size.x, size.z);
    }

    const ox = centerXZ ? -((box.min.x + box.max.x) * 0.5) : 0;
    const oy = groundToZero ? -box.min.y : 0;
    const oz = centerXZ ? -((box.min.z + box.max.z) * 0.5) : 0;

    return {
      cloned: c,
      offset: [ox, oy, oz] as [number, number, number],
      autoScale: computedScale,
    };
  }, [gltf.scene, castShadow, receiveShadow, targetHeight, targetFootprint, groundToZero, centerXZ]);

  const finalScale: [number, number, number] = Array.isArray(scale)
    ? [scale[0] * autoScale, scale[1] * autoScale, scale[2] * autoScale]
    : [scale * autoScale, scale * autoScale, scale * autoScale];

  return (
    <group position={position} rotation={rotation}>
      <group scale={finalScale}>
        <primitive object={cloned} position={offset} />
      </group>
    </group>
  );
}

export function WorldModel({ fallback = null, ...props }: WorldModelProps) {
  return (
    <ModelErrorBoundary fallback={fallback}>
      <Suspense fallback={fallback}>
        <WorldModelInner {...props} />
      </Suspense>
    </ModelErrorBoundary>
  );
}
