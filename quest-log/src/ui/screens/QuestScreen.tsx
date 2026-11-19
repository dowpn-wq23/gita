import { useState } from 'preact/hooks';
import { toggleComplete } from '../../core/actions';
import { formatKey } from '../../core/date';
import { FLAG_LABELS } from '../../core/rewards';
import { todayEntries, upcomingTasks, type TodayEntry } from '../../core/schedule';
import type { Category, Task } from '../../core/types';
import { commit, state, today } from '../../store/store';
import { DifficultyStars, repeatLabel, Win } from '../components';
import { TaskForm } from '../TaskForm';

type View = 'today' | 'all';

export function QuestScreen() {
  const [view, setView] = useState<View>('today');
  const [editing, setEditing] = useState<Task | 'new' | null>(null);
  const s = state.value;
  const catMap = new Map(s.categories.map((c) => [c.id, c]));

  return (
    <div class="screen">
      <div class="seg tabs-inline">
        <button class={view === 'today' ? 'on' : ''} onClick={() => setView('today')}>
          오늘
        </button>
        <button class={view === 'all' ? 'on' : ''} onClick={() => setView('all')}>
          전체 퀘스트
        </button>
      </div>

      {view === 'today' ? (
        <TodayView catMap={catMap} onEdit={setEditing} />
      ) : (
        <AllView catMap={catMap} onEdit={setEditing} />
      )}

      <button class="btn primary fab" onClick={() => setEditing('new')}>
        ＋ 퀘스트 추가
      </button>

      {editing && <TaskForm task={editing === 'new' ? undefined : editing} onClose={() => setEditing(null)} />}
    </div>
  );
}

function TodayView(props: { catMap: Map<string, Category>; onEdit: (t: Task) => void }) {
  const s = state.value;
  const entries = todayEntries(s.tasks, s.completions, today.value);
  const open = entries.filter((e) => !e.completion);
  const done = entries.filter((e) => e.completion);
  const upcoming = upcomingTasks(s.tasks, s.completions, today.value);
  const [showUpcoming, setShowUpcoming] = useState(false);

  return (
    <>
      <Win title={`${formatKey(today.value)}의 퀘스트`}>
        <div class="progress-line">
          완료 {done.length} / {entries.length}
          {entries.length > 0 && open.length === 0 && <span class="clear-badge">ALL CLEAR!</span>}
        </div>
        {entries.length === 0 && <p class="empty">아직 퀘스트가 없다. 아래 버튼으로 오늘의 퀘스트를 등록하자!</p>}
        <ul class="task-list">
          {open.map((e) => (
            <TaskRow key={e.task.id} entry={e} cat={props.catMap.get(e.task.categoryId)} onEdit={props.onEdit} />
          ))}
        </ul>
        {done.length > 0 && (
          <>
            <div class="divider">완료</div>
            <ul class="task-list">
              {done.map((e) => (
                <TaskRow key={e.task.id} entry={e} cat={props.catMap.get(e.task.categoryId)} onEdit={props.onEdit} />
              ))}
            </ul>
          </>
        )}
      </Win>

      {upcoming.length > 0 && (
        <Win>
          <button class="link" onClick={() => setShowUpcoming(!showUpcoming)}>
            {showUpcoming ? '▼' : '▶'} 예정된 퀘스트 ({upcoming.length})
          </button>
          {showUpcoming && (
            <ul class="task-list">
              {upcoming.map((t) => (
                <PlainRow key={t.id} task={t} cat={props.catMap.get(t.categoryId)} onEdit={props.onEdit} />
              ))}
            </ul>
          )}
        </Win>
      )}
    </>
  );
}

function TaskRow(props: { entry: TodayEntry; cat?: Category; onEdit: (t: Task) => void }) {
  const { task, completion, overdue } = props.entry;
  const done = !!completion;
  const toggle = () => {
    const r = toggleComplete(state.value, task.id, new Date());
    commit(r.state, r.events);
  };
  return (
    <li class={`task ${done ? 'done' : ''}`}>
      <button
        class={`check ${done ? 'on' : ''}`}
        onClick={toggle}
        aria-label={done ? '완료 취소' : '완료'}
        aria-pressed={done}
      >
        {done ? '✓' : ''}
      </button>
      <button class="task-body" onClick={() => props.onEdit(task)}>
        <div class="task-title">{task.title}</div>
        <TaskMeta task={task} cat={props.cat} overdue={overdue} />
        {completion && (
          <div class="task-reward">
            +{completion.exp} EXP · +{completion.gold} G
            {completion.flags.map((f) => (
              <span key={f} class="flag">
                {FLAG_LABELS[f]}
              </span>
            ))}
          </div>
        )}
      </button>
    </li>
  );
}

function TaskMeta(props: { task: Task; cat?: Category; overdue?: boolean }) {
  const { task, cat } = props;
  const rep = repeatLabel(task.repeat);
  return (
    <div class="task-meta">
      {cat && (
        <span class="cat" style={{ '--chip': cat.color }}>
          {cat.name}
        </span>
      )}
      <DifficultyStars d={task.difficulty} />
      {rep && <span class="tag">↻ {rep}</span>}
      {task.dueDate && <span class={`tag ${props.overdue ? 'overdue' : ''}`}>{props.overdue ? '기한 지남 ' : ''}~{task.dueDate.slice(5).replace('-', '/')}</span>}
    </div>
  );
}

function PlainRow(props: { task: Task; cat?: Category; onEdit: (t: Task) => void }) {
  return (
    <li class="task">
      <button class="task-body" onClick={() => props.onEdit(props.task)}>
        <div class="task-title">{props.task.title}</div>
        <TaskMeta task={props.task} cat={props.cat} />
      </button>
    </li>
  );
}

function AllView(props: { catMap: Map<string, Category>; onEdit: (t: Task) => void }) {
  const s = state.value;
  const doneOneOff = new Set(s.completions.map((c) => c.taskId));
  const tasks = s.tasks.filter((t) => !t.archived);
  const groups: [string, Task[]][] = [
    ['반복 퀘스트', tasks.filter((t) => t.repeat.kind !== 'none')],
    ['일반 퀘스트', tasks.filter((t) => t.repeat.kind === 'none' && !doneOneOff.has(t.id))],
    ['완료한 일반 퀘스트', tasks.filter((t) => t.repeat.kind === 'none' && doneOneOff.has(t.id))],
  ];
  return (
    <>
      {groups.map(([title, list]) => (
        <Win key={title} title={`${title} (${list.length})`}>
          {list.length === 0 ? (
            <p class="empty">없음</p>
          ) : (
            <ul class="task-list">
              {list.map((t) => (
                <PlainRow key={t.id} task={t} cat={props.catMap.get(t.categoryId)} onEdit={props.onEdit} />
              ))}
            </ul>
          )}
        </Win>
      ))}
    </>
  );
}
