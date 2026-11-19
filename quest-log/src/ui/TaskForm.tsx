import { useState } from 'preact/hooks';
import { addTask, deleteTask, updateTask, type TaskInput } from '../core/actions';
import { WEEKDAY_LABELS } from '../core/date';
import type { Difficulty, Repeat, Task } from '../core/types';
import { BALANCE } from '../config/balance';
import { commit, state, today } from '../store/store';
import { DIFFICULTY_LABELS, Modal } from './components';

type RepeatMode = 'none' | 'daily' | 'weekly';

export function TaskForm(props: { task?: Task; onClose: () => void }) {
  const t = props.task;
  const cats = state.value.categories;
  const [title, setTitle] = useState(t?.title ?? '');
  const [note, setNote] = useState(t?.note ?? '');
  const [categoryId, setCategoryId] = useState(
    t && cats.some((c) => c.id === t.categoryId) ? t.categoryId : cats[0].id,
  );
  const [difficulty, setDifficulty] = useState<Difficulty>(t?.difficulty ?? 'normal');
  const [mode, setMode] = useState<RepeatMode>(t?.repeat.kind ?? 'none');
  const [days, setDays] = useState<number[]>(t?.repeat.kind === 'weekly' ? t.repeat.days : [1, 2, 3, 4, 5]);
  const [dueDate, setDueDate] = useState(t?.dueDate ?? '');

  const valid = title.trim().length > 0 && (mode !== 'weekly' || days.length > 0);

  const save = (e: Event) => {
    e.preventDefault();
    if (!valid) return;
    const repeat: Repeat = mode === 'weekly' ? { kind: 'weekly', days } : { kind: mode };
    const input: TaskInput = {
      title,
      note,
      categoryId,
      difficulty,
      repeat,
      dueDate: mode === 'none' && dueDate ? dueDate : undefined,
    };
    commit(t ? updateTask(state.value, t.id, input) : addTask(state.value, input, new Date()));
    props.onClose();
  };

  const remove = () => {
    if (!t) return;
    if (!confirm(`'${t.title}' 퀘스트를 삭제할까요?\n(이미 받은 보상은 그대로 유지됩니다)`)) return;
    commit(deleteTask(state.value, t.id));
    props.onClose();
  };

  const toggleDay = (d: number) =>
    setDays((cur) => (cur.includes(d) ? cur.filter((x) => x !== d) : [...cur, d].sort()));

  return (
    <Modal onClose={props.onClose}>
      <form class="win form" onSubmit={save}>
        <h2 class="win-title">{t ? '퀘스트 수정' : '새 퀘스트'}</h2>

        <label class="field">
          <span>이름</span>
          <input
            value={title}
            onInput={(e) => setTitle(e.currentTarget.value)}
            placeholder="예: 30분 걷기"
            maxLength={60}
            autoFocus
          />
        </label>

        <div class="field">
          <span>분류</span>
          <div class="chips">
            {cats.map((c) => (
              <button
                type="button"
                key={c.id}
                class={`chip ${categoryId === c.id ? 'on' : ''}`}
                style={{ '--chip': c.color }}
                onClick={() => setCategoryId(c.id)}
              >
                {c.name}
                <small> {c.stat}</small>
              </button>
            ))}
          </div>
        </div>

        <div class="field">
          <span>난이도</span>
          <div class="seg">
            {(['easy', 'normal', 'hard'] as Difficulty[]).map((d) => (
              <button type="button" key={d} class={difficulty === d ? 'on' : ''} onClick={() => setDifficulty(d)}>
                {DIFFICULTY_LABELS[d]}
                <small>{BALANCE.rewards[d].exp}EXP</small>
              </button>
            ))}
          </div>
        </div>

        <div class="field">
          <span>반복</span>
          <div class="seg">
            {(
              [
                ['none', '안 함'],
                ['daily', '매일'],
                ['weekly', '요일'],
              ] as [RepeatMode, string][]
            ).map(([m, label]) => (
              <button type="button" key={m} class={mode === m ? 'on' : ''} onClick={() => setMode(m)}>
                {label}
              </button>
            ))}
          </div>
          {mode === 'weekly' && (
            <div class="seg days">
              {WEEKDAY_LABELS.map((label, d) => (
                <button type="button" key={d} class={days.includes(d) ? 'on' : ''} onClick={() => toggleDay(d)}>
                  {label}
                </button>
              ))}
            </div>
          )}
        </div>

        {mode === 'none' && (
          <label class="field">
            <span>기한 (선택)</span>
            <div class="row">
              <input type="date" class="grow" value={dueDate} onInput={(e) => setDueDate(e.currentTarget.value)} />
              <button type="button" class="btn small" onClick={() => setDueDate(today.value)}>
                오늘
              </button>
              {dueDate && (
                <button type="button" class="btn small" onClick={() => setDueDate('')}>
                  없음
                </button>
              )}
            </div>
          </label>
        )}

        <label class="field">
          <span>메모 (선택)</span>
          <textarea rows={2} value={note} onInput={(e) => setNote(e.currentTarget.value)} maxLength={300} />
        </label>

        <div class="form-actions">
          {t && (
            <button type="button" class="btn danger" onClick={remove}>
              삭제
            </button>
          )}
          <span class="spacer" />
          <button type="button" class="btn" onClick={props.onClose}>
            취소
          </button>
          <button type="submit" class="btn primary" disabled={!valid}>
            저장
          </button>
        </div>
      </form>
    </Modal>
  );
}
