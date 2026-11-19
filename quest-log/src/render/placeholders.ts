/**
 * 에셋 파일이 없을 때 쓰는 '코드로 그린' 플레이스홀더.
 * 실제 에셋과 같은 크기·기준점(DESIGN.md §6)으로 그려서, 나중에 이미지로 바꿔도 위치가 맞는다.
 */
import { PALETTE as P } from './palette';
import { PixelGrid } from './pixelgrid';

export const SPRITE_SIZE = 32;

interface TierLook {
  tunic: string;
  tunicLight: string;
  pants: string;
  hair: string;
  trim?: string;
  cape?: string;
  scarf?: string;
  pads?: string;
}

const TIER_LOOKS: Record<string, TierLook> = {
  novice: { tunic: P.leather, tunicLight: P.hairLight, pants: P.slate, hair: P.hair },
  adventurer: { tunic: P.green, tunicLight: P.lime, pants: P.leatherDark, hair: P.hair, scarf: P.red },
  veteran: { tunic: P.blue, tunicLight: P.sky, pants: P.navy, hair: P.hairDark, pads: P.steel },
  hero: { tunic: P.red, tunicLight: P.orange, pants: P.shadow, hair: P.hairDark, trim: P.gold, pads: P.gold },
  legend: { tunic: P.purple, tunicLight: P.pink, pants: P.plum, hair: P.hairLight, trim: P.gold, cape: P.wine, pads: P.gold },
};

/** 기본 몸: 32×32, 발바닥 y=30, 중심 x=16 */
function drawBase(tier: string): PixelGrid {
  const L = TIER_LOOKS[tier] ?? TIER_LOOKS.novice;
  const g = new PixelGrid(SPRITE_SIZE, SPRITE_SIZE);

  if (L.cape) g.rect(9, 14, 14, 14, L.cape);

  // 다리 · 신발
  g.mirrorRect(12, 24, 3, 5, L.pants);
  g.mirrorRect(11, 29, 4, 2, P.leatherDark);
  // 몸통
  g.rect(11, 14, 10, 10, L.tunic);
  g.rect(12, 15, 2, 5, L.tunicLight); // 하이라이트
  g.rect(11, 21, 10, 1, P.leatherDark); // 벨트
  g.rect(15, 21, 2, 1, P.gold); // 버클
  if (L.trim) {
    g.rect(11, 23, 10, 1, L.trim);
    g.rect(14, 14, 4, 1, L.trim);
  }
  // 팔 · 손 (손 위치: x 8~10 / 21~23, y 21~22 → 무기·보조 장비 기준점)
  g.mirrorRect(8, 15, 3, 6, L.tunic);
  g.mirrorRect(8, 21, 3, 2, P.skin);
  if (L.pads) g.mirrorRect(8, 14, 4, 2, L.pads);
  // 머리
  g.rect(10, 4, 12, 10, P.skin);
  g.rect(10, 12, 12, 2, P.skinShade); // 턱 그림자
  g.rect(12, 2, 8, 1, L.hair);
  g.rect(10, 3, 12, 4, L.hair);
  g.mirrorRect(10, 7, 2, 4, L.hair);
  if (tier === 'hero' || tier === 'legend') {
    g.rect(13, 1, 2, 1, L.hair);
    g.rect(18, 1, 2, 1, L.hair);
  }
  // 눈
  g.mirrorRect(13, 9, 1, 2, P.ink);
  if (L.scarf) {
    g.rect(11, 14, 10, 2, L.scarf);
    g.rect(19, 16, 2, 3, L.scarf);
  }
  return g.outline();
}

export const RARITY_COLORS: Record<string, [string, string]> = {
  common: [P.stone, P.mist],
  uncommon: [P.green, P.lime],
  rare: [P.blue, P.sky],
  epic: [P.purple, P.pink],
  legendary: [P.orange, P.gold],
};

/** 장비 레이어 플레이스홀더: 부위별 고정 위치, 등급 색 */
function drawEquip(slot: string, rarity: string): PixelGrid {
  const [main, light] = RARITY_COLORS[rarity] ?? RARITY_COLORS.common;
  const g = new PixelGrid(SPRITE_SIZE, SPRITE_SIZE);
  switch (slot) {
    case 'head':
      g.rect(10, 1, 12, 6, main).rect(12, 2, 3, 2, light).rect(9, 6, 14, 1, main);
      break;
    case 'body':
      g.rect(11, 14, 10, 7, main).rect(12, 15, 3, 3, light).mirrorRect(8, 14, 4, 2, main);
      break;
    case 'weapon': // 손잡이가 이미지 왼쪽 손(x 8~10, y 21~22)에 오도록
      g.rect(8, 8, 2, 13, light).rect(6, 20, 6, 1, main).rect(8, 22, 2, 3, P.leather);
      break;
    case 'offhand':
      g.rect(21, 17, 6, 8, main).rect(22, 18, 4, 6, light).rect(23, 20, 2, 2, main);
      break;
    default:
      return g;
  }
  return g.outline();
}

/** 배경 플레이스홀더: 80×48 들판 */
function drawField(): PixelGrid {
  const W = 80;
  const H = 48;
  const g = new PixelGrid(W, H);
  g.rect(0, 0, W, 20, P.sky);
  g.rect(0, 0, W, 6, P.ice);
  // 구름
  g.rect(8, 6, 10, 2, P.white).rect(10, 5, 6, 1, P.white);
  g.rect(54, 9, 12, 2, P.white).rect(57, 8, 6, 1, P.white);
  // 먼 언덕
  for (let x = 0; x < W; x++) {
    const h = Math.round(3 + 2 * Math.sin(x / 7) + Math.sin(x / 3));
    g.rect(x, 20 - h, 1, h, P.teal);
  }
  g.rect(0, 20, W, H - 20, P.green);
  // 풀 무늬 (결정적 패턴)
  for (let y = 22; y < H; y += 3)
    for (let x = (y * 7) % 5; x < W; x += 9) {
      g.set(x, y, P.lime);
      g.set(x + 1, y - 1, P.lime);
    }
  // 길
  for (let y = 30; y < H; y++) {
    const w = 6 + Math.floor((y - 30) * 0.9);
    g.rect(40 - Math.floor(w / 2), y, w, 1, P.hairLight);
  }
  return g;
}

function drawUnknown(id: string, size = SPRITE_SIZE): PixelGrid {
  let h = 0;
  for (const ch of id) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const colors = Object.values(P);
  const g = new PixelGrid(size, size);
  const m = Math.floor(size / 4);
  g.rect(m, m, size - m * 2, size - m * 2, colors[h % colors.length]);
  return g.outline();
}

/**
 * 에셋 ID 규칙
 * - char.base.<tier>             기본 몸 (novice/adventurer/veteran/hero/legend)
 * - equip.<slot>.<rarity>[.*]    장비 외형 레이어 (slot: head/body/weapon/offhand)
 * - bg.field                     배경
 */
export function drawPlaceholder(id: string): HTMLCanvasElement {
  const parts = id.split('.');
  if (parts[0] === 'char' && parts[1] === 'base') return drawBase(parts[2]).toCanvas();
  if (parts[0] === 'equip') return drawEquip(parts[1], parts[2]).toCanvas();
  if (id === 'bg.field') return drawField().toCanvas();
  return drawUnknown(id).toCanvas();
}
