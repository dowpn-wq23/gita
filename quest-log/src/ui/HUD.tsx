import { levelInfo, state } from '../store/store';
import { Bar, CharacterSprite } from './components';

export function HUD() {
  const p = state.value.player;
  const lv = levelInfo.value;
  return (
    <header class="win hud">
      <div class="hud-avatar">
        <CharacterSprite level={lv.level} scale={2} />
      </div>
      <div class="hud-info">
        <div class="hud-row">
          <span class="hud-name">{p.name}</span>
          <span class="hud-lv">Lv.{lv.level}</span>
        </div>
        <div class="hud-row small">
          <span class="label">EXP</span>
          <Bar value={lv.current} max={lv.needed} />
        </div>
        <div class="hud-row small">
          <span>{lv.isMax ? 'MAX' : `${lv.current} / ${lv.needed}`}</span>
          <span class="gold">● {p.gold.toLocaleString()} G</span>
        </div>
      </div>
    </header>
  );
}
