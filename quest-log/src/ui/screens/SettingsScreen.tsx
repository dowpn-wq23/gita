import { useRef, useState } from 'preact/hooks';
import { addCategory, deleteCategory, updateCategory } from '../../core/actions';
import { BackupError } from '../../core/migrate';
import type { StatKey } from '../../core/types';
import { commit, exportBackup, importBackup, resetAll, state, storageError } from '../../store/store';
import { Win } from '../components';
import { say } from '../messages';

const STATS: { key: StatKey; label: string }[] = [
  { key: 'STR', label: '힘' },
  { key: 'INT', label: '지능' },
  { key: 'DEX', label: '민첩' },
  { key: 'WIL', label: '정신' },
];

const BACKUP_REMIND_DAYS = 7;

export function SettingsScreen() {
  const s = state.value;
  const fileRef = useRef<HTMLInputElement>(null);
  const [newCat, setNewCat] = useState('');
  const [newStat, setNewStat] = useState<StatKey>('WIL');

  const last = s.settings.lastExportAt ? new Date(s.settings.lastExportAt) : null;
  const daysSince = last ? Math.floor((Date.now() - last.getTime()) / 86_400_000) : null;
  const needBackup = s.tasks.length > 0 && (daysSince == null || daysSince >= BACKUP_REMIND_DAYS);

  const onImport = async (e: Event) => {
    const input = e.currentTarget as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    if (!confirm('백업 파일로 현재 데이터를 덮어쓸까요?\n(현재 데이터는 기기에 한 번 보관됩니다)')) return;
    try {
      await importBackup(await file.text());
      say('백업을 불러왔다!');
    } catch (err) {
      alert(err instanceof BackupError ? err.message : '불러오기에 실패했습니다.');
    }
  };

  const onReset = async () => {
    if (!confirm('모든 데이터를 지우고 처음부터 시작할까요?')) return;
    if (!confirm('정말요? 백업을 내보내지 않았다면 되돌릴 수 없습니다.')) return;
    await resetAll();
    say('새로운 모험이 시작되었다.');
  };

  return (
    <div class="screen">
      <Win title="백업">
        {storageError.value && <p class="warn">{storageError.value}</p>}
        <p class="small">
          데이터는 이 기기의 브라우저에만 저장됩니다. 기기를 바꾸거나 브라우저 데이터를 지우기 전에 꼭 내보내 두세요.
        </p>
        <p class={`small ${needBackup ? 'warn' : ''}`}>
          마지막 내보내기: {last ? `${last.toLocaleDateString('ko-KR')} (${daysSince}일 전)` : '없음'}
        </p>
        <div class="row">
          <button class="btn primary" onClick={exportBackup}>
            내보내기 (JSON)
          </button>
          <button class="btn" onClick={() => fileRef.current?.click()}>
            가져오기
          </button>
          <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={onImport} />
        </div>
      </Win>

      <Win title="분류 ↔ 능력치">
        <ul class="cat-list">
          {s.categories.map((c) => (
            <li key={c.id} class="row">
              <input
                type="color"
                value={c.color}
                onChange={(e) => commit(updateCategory(state.value, c.id, { color: e.currentTarget.value }))}
                aria-label="색"
              />
              <input
                class="grow"
                value={c.name}
                maxLength={10}
                onChange={(e) => commit(updateCategory(state.value, c.id, { name: e.currentTarget.value }))}
              />
              <select
                value={c.stat}
                onChange={(e) =>
                  commit(updateCategory(state.value, c.id, { stat: e.currentTarget.value as StatKey }))
                }
              >
                {STATS.map((st) => (
                  <option key={st.key} value={st.key}>
                    {st.label}
                  </option>
                ))}
              </select>
              <button
                class="btn small danger"
                disabled={s.categories.length <= 1}
                onClick={() => {
                  if (confirm(`'${c.name}' 분류를 삭제할까요? 이 분류의 퀘스트는 다른 분류로 옮겨집니다.`))
                    commit(deleteCategory(state.value, c.id));
                }}
              >
                ✕
              </button>
            </li>
          ))}
        </ul>
        <form
          class="row"
          onSubmit={(e) => {
            e.preventDefault();
            commit(addCategory(state.value, { name: newCat, stat: newStat, color: '#8c7850' }));
            setNewCat('');
          }}
        >
          <input class="grow" placeholder="새 분류 이름" value={newCat} maxLength={10} onInput={(e) => setNewCat(e.currentTarget.value)} />
          <select value={newStat} onChange={(e) => setNewStat(e.currentTarget.value as StatKey)}>
            {STATS.map((st) => (
              <option key={st.key} value={st.key}>
                {st.label}
              </option>
            ))}
          </select>
          <button class="btn small" disabled={!newCat.trim()}>
            추가
          </button>
        </form>
      </Win>

      <Win title="게임 설정">
        <label class="toggle">
          <input
            type="checkbox"
            checked={s.settings.quickCheckPenalty}
            onChange={(e) =>
              commit({ ...state.value, settings: { ...state.value.settings, quickCheckPenalty: e.currentTarget.checked } })
            }
          />
          <span>
            방금 만든 퀘스트를 바로 완료하면 보상 감소
            <small>이미 끝낸 일을 기록만 할 때는 꺼도 됩니다.</small>
          </span>
        </label>
      </Win>

      <Win title="기타">
        <button class="btn danger" onClick={onReset}>
          모든 데이터 초기화
        </button>
        <p class="small credits">
          폰트: Galmuri by Lee Minseo (SIL Open Font License 1.1) ·{' '}
          <a href={`${import.meta.env.BASE_URL}fonts/Galmuri-LICENSE.txt`} target="_blank" rel="noreferrer">
            라이선스
          </a>
        </p>
      </Win>
    </div>
  );
}
