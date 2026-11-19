/**
 * 에셋 로더: public/assets/manifest.json 의 ID → 경로를 읽어 이미지를 불러오고,
 * 항목이 없거나 로드에 실패하면 플레이스홀더를 돌려준다.
 */
import { drawPlaceholder } from './placeholders';

export type SpriteSource = HTMLCanvasElement | HTMLImageElement;

interface Manifest {
  version: number;
  assets: Record<string, string>;
}

let manifestPromise: Promise<Manifest> | null = null;
const cache = new Map<string, Promise<SpriteSource>>();

function loadManifest(): Promise<Manifest> {
  if (!manifestPromise) {
    manifestPromise = fetch(`${import.meta.env.BASE_URL}assets/manifest.json`, { cache: 'no-cache' })
      .then((r) => (r.ok ? r.json() : { version: 1, assets: {} }))
      .catch(() => ({ version: 1, assets: {} }));
  }
  return manifestPromise;
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

export function getSprite(id: string): Promise<SpriteSource> {
  let p = cache.get(id);
  if (!p) {
    p = loadManifest().then(async (m) => {
      const path = m.assets[id];
      if (path) {
        try {
          return await loadImage(`${import.meta.env.BASE_URL}assets/${path}`);
        } catch {
          console.warn(`[assets] '${id}' 로드 실패 → 플레이스홀더 사용 (${path})`);
        }
      }
      return drawPlaceholder(id);
    });
    cache.set(id, p);
  }
  return p;
}

/** 여러 레이어를 같은 캔버스에 순서대로 겹친다 (모든 레이어는 같은 크기·기준점) */
export async function composeLayers(ids: string[], ctx: CanvasRenderingContext2D): Promise<void> {
  const sources = await Promise.all(ids.map(getSprite));
  ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  ctx.imageSmoothingEnabled = false;
  for (const s of sources) ctx.drawImage(s, 0, 0, ctx.canvas.width, ctx.canvas.height);
}
