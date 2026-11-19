import type { ComponentChildren } from 'preact';
import { useEffect, useRef } from 'preact/hooks';
import { composeLayers } from '../render/assets';
import { characterLayers } from '../render/character';
import type { Difficulty, Repeat } from '../core/types';
import { WEEKDAY_LABELS } from '../core/date';

/** 테두리 있는 도트 창 */
export function Win(props: { title?: string; class?: string; children: ComponentChildren }) {
  return (
    <section class={`win ${props.class ?? ''}`}>
      {props.title && <h2 class="win-title">{props.title}</h2>}
      {props.children}
    </section>
  );
}

/** 여러 레이어를 합성해 그리는 픽셀 캔버스. 표시 크기 = size × scale (정수배) */
export function LayeredSprite(props: { ids: string[]; size?: number; height?: number; scale: number; class?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const w = props.size ?? 32;
  const h = props.height ?? w;
  const key = props.ids.join('|');
  useEffect(() => {
    const ctx = ref.current?.getContext('2d');
    if (ctx) void composeLayers(props.ids, ctx);
  }, [key]);
  return (
    <canvas
      ref={ref}
      width={w}
      height={h}
      class={`pixel ${props.class ?? ''}`}
      style={{ width: `${w * props.scale}px`, height: `${h * props.scale}px`, '--s': props.scale }}
    />
  );
}

export function CharacterSprite(props: { level: number; scale: number; idle?: boolean }) {
  return (
    <LayeredSprite
      ids={characterLayers({ level: props.level })}
      scale={props.scale}
      class={props.idle === false ? '' : 'idle'}
    />
  );
}

export function Bar(props: { value: number; max: number; kind?: 'exp' | 'hp' }) {
  const pct = props.max > 0 ? Math.min(100, (props.value / props.max) * 100) : 100;
  return (
    <div class={`bar bar-${props.kind ?? 'exp'}`}>
      <div class="bar-fill" style={{ width: `${pct}%` }} />
    </div>
  );
}

export const DIFFICULTY_LABELS: Record<Difficulty, string> = { easy: '쉬움', normal: '보통', hard: '어려움' };

export function DifficultyStars(props: { d: Difficulty }) {
  const n = { easy: 1, normal: 2, hard: 3 }[props.d];
  return (
    <span class={`stars stars-${props.d}`} aria-label={DIFFICULTY_LABELS[props.d]}>
      {'★'.repeat(n)}
      <span class="stars-off">{'★'.repeat(3 - n)}</span>
    </span>
  );
}

export function repeatLabel(r: Repeat): string | null {
  if (r.kind === 'daily') return '매일';
  if (r.kind === 'weekly') {
    if (r.days.length === 7) return '매일';
    if (r.days.join() === '1,2,3,4,5') return '평일';
    if (r.days.join() === '0,6') return '주말';
    return r.days.map((d) => WEEKDAY_LABELS[d]).join('·');
  }
  return null;
}

export function Modal(props: { onClose: () => void; children: ComponentChildren }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && props.onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
  return (
    <div class="modal-backdrop" onClick={(e) => e.target === e.currentTarget && props.onClose()}>
      <div class="modal">{props.children}</div>
    </div>
  );
}
