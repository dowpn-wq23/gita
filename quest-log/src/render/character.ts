import { appearanceTier } from '../core/leveling';

/** 레이어 순서 (뒤 → 앞). DESIGN.md §6 */
export const LAYER_ORDER = ['aura_back', 'base', 'body', 'head', 'offhand', 'weapon', 'aura_front'] as const;
export type LayerSlot = (typeof LAYER_ORDER)[number];

export interface Appearance {
  level: number;
  /** 부위 → 에셋 ID (Phase 3에서 장착 장비로 채워짐) */
  equipment?: Partial<Record<Exclude<LayerSlot, 'base'>, string>>;
}

export function characterLayers(a: Appearance): string[] {
  const layers: string[] = [];
  for (const slot of LAYER_ORDER) {
    if (slot === 'base') layers.push(`char.base.${appearanceTier(a.level).id}`);
    else {
      const id = a.equipment?.[slot];
      if (id) layers.push(id);
    }
  }
  return layers;
}
