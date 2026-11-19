/**
 * 대화창(타자기 효과)과 짧은 보상 토스트.
 */
import { signal } from '@preact/signals';
import { useEffect, useState } from 'preact/hooks';

const queue = signal<{ id: number; text: string }[]>([]);
let msgId = 0;

/** 메시지 창에 문장들을 순서대로 띄운다 */
export function say(...lines: string[]) {
  queue.value = [...queue.value, ...lines.map((text) => ({ id: ++msgId, text }))];
}

export function MessageBox() {
  const msg = queue.value[0];
  const line = msg?.text;
  const [shown, setShown] = useState(0);

  useEffect(() => {
    setShown(0);
    if (!line) return;
    const id = setInterval(() => {
      setShown((n) => {
        if (n >= line.length) {
          clearInterval(id);
          return n;
        }
        return n + 1;
      });
    }, 35);
    return () => clearInterval(id);
  }, [msg?.id]);

  if (!msg || !line) return null;
  const done = shown >= line.length;
  const advance = () => {
    if (!done) setShown(line.length);
    else queue.value = queue.value.slice(1);
  };
  return (
    <div class="msgbox-wrap" onClick={advance}>
      <div class="win msgbox" role="status" aria-live="polite">
        <p>{line.slice(0, shown)}</p>
        {done && <span class="msgbox-next">▼</span>}
      </div>
    </div>
  );
}

interface Toast {
  id: number;
  text: string;
  sub?: string;
  kind: 'gain' | 'loss';
}
const toasts = signal<Toast[]>([]);
let toastId = 0;

export function toast(text: string, kind: Toast['kind'] = 'gain', sub?: string) {
  const t = { id: ++toastId, text, sub, kind };
  toasts.value = [...toasts.value, t];
  setTimeout(() => (toasts.value = toasts.value.filter((x) => x.id !== t.id)), 1800);
}

export function Toasts() {
  return (
    <div class="toasts" aria-live="polite">
      {toasts.value.map((t) => (
        <div key={t.id} class={`toast toast-${t.kind}`}>
          <div>{t.text}</div>
          {t.sub && <div class="toast-sub">{t.sub}</div>}
        </div>
      ))}
    </div>
  );
}
