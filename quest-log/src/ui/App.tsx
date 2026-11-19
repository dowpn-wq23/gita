import { useEffect, useState } from 'preact/hooks';
import { appearanceTier } from '../core/leveling';
import { FLAG_LABELS } from '../core/rewards';
import { loaded, onGameEvents, state } from '../store/store';
import { HUD } from './HUD';
import { MessageBox, say, toast, Toasts } from './messages';
import { CharacterScreen } from './screens/CharacterScreen';
import { QuestScreen } from './screens/QuestScreen';
import { SettingsScreen } from './screens/SettingsScreen';

type Tab = 'quest' | 'character' | 'settings';
const TABS: { id: Tab; label: string; icon: string }[] = [
  { id: 'quest', label: '퀘스트', icon: '☰' },
  { id: 'character', label: '캐릭터', icon: '☺' },
  { id: 'settings', label: '설정', icon: '⚙' },
];

export function App() {
  const [tab, setTab] = useState<Tab>('quest');

  useEffect(
    () =>
      onGameEvents((events) => {
        for (const ev of events) {
          if (ev.type === 'reward') {
            toast(`+${ev.exp} EXP  +${ev.gold} G`, 'gain', ev.flags.map((f) => FLAG_LABELS[f]).join(' · ') || undefined);
          } else if (ev.type === 'refund') {
            toast(`-${ev.exp} EXP  -${ev.gold} G`, 'loss');
          } else if (ev.type === 'levelUp') {
            const name = state.value.player.name;
            const lines = [`${name}의 레벨이 올랐다!`, `Lv.${ev.from} → Lv.${ev.to}`];
            const before = appearanceTier(ev.from);
            const after = appearanceTier(ev.to);
            if (before.id !== after.id) lines.push(`${name}은(는) '${after.name}'(으)로 성장했다!`);
            say(...lines);
          } else if (ev.type === 'levelDown') {
            toast(`레벨 하락 Lv.${ev.to}`, 'loss');
          }
        }
      }),
    [],
  );

  if (!loaded.value) return <div class="loading">불러오는 중…</div>;

  return (
    <div class="app">
      <HUD />
      <main class="content">
        {tab === 'quest' && <QuestScreen />}
        {tab === 'character' && <CharacterScreen />}
        {tab === 'settings' && <SettingsScreen />}
      </main>
      <Toasts />
      <MessageBox />
      <nav class="tabbar">
        {TABS.map((t) => (
          <button key={t.id} class={tab === t.id ? 'on' : ''} onClick={() => setTab(t.id)}>
            <span class="tab-icon">{t.icon}</span>
            {t.label}
          </button>
        ))}
      </nav>
    </div>
  );
}
