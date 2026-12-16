import { christmasConfig, type MemoryItemConfig } from '../config/christmasConfig';

export interface MemoryFrameNode {
  memory: MemoryItemConfig;
  position: [number, number, number];
  rotationY: number;
  accentColor: string;
}

export function getMemoryFrameLayout(): MemoryFrameNode[] {
  const nodes: MemoryFrameNode[] = [];
  christmasConfig.memoryCategories.forEach((cat) => {
    const items = christmasConfig.memories.filter((m) => m.category === cat.id);
    const [cx, , cz] = cat.portalPosition;
    const angleToCenter = Math.atan2(-cx, -cz);

    items.forEach((mem, idx) => {
      const spread = (idx - (items.length - 1) / 2) * 5.2;
      const perpX = Math.cos(angleToCenter) * spread;
      const perpZ = -Math.sin(angleToCenter) * spread;
      nodes.push({
        memory: mem,
        position: [cx + perpX, 2.35, cz + perpZ],
        rotationY: angleToCenter,
        accentColor: cat.accentColor,
      });
    });
  });
  return nodes;
}
