import { renamePlayer } from '../../core/actions';
import { appearanceTier, totalExpForLevel } from '../../core/leveling';
import { BALANCE } from '../../config/balance';
import { commit, levelInfo, state } from '../../store/store';
import { Bar, CharacterSprite, LayeredSprite, Win } from '../components';

export function CharacterScreen() {
  const s = state.value;
  const lv = levelInfo.value;
  const tier = appearanceTier(lv.level);
  const nextTier = BALANCE.appearanceTiers.find((t) => t.minLevel > lv.level);

  const rename = () => {
    const name = prompt('캐릭터 이름 (최대 12자)', s.player.name);
    if (name != null) commit(renamePlayer(s, name));
  };

  const daysPlayed = new Set(s.completions.map((c) => c.date)).size;

  return (
    <div class="screen">
      <Win class="scene-win">
        <div class="scene">
          <LayeredSprite ids={['bg.field']} size={80} height={48} scale={4} class="scene-bg" />
          <div class="scene-char">
            <CharacterSprite level={lv.level} scale={4} />
          </div>
        </div>
        <div class="scene-caption">
          <button class="link name" onClick={rename} title="이름 바꾸기">
            {s.player.name} ✎
          </button>
          <span class="tier">{tier.name}</span>
        </div>
      </Win>

      <Win title="상태">
        <dl class="stats">
          <dt>레벨</dt>
          <dd>Lv.{lv.level}</dd>
          <dt>EXP</dt>
          <dd>
            <Bar value={lv.current} max={lv.needed} />
            <small>{lv.isMax ? 'MAX' : `${lv.current} / ${lv.needed} (다음 레벨까지 ${lv.needed - lv.current})`}</small>
          </dd>
          <dt>누적 EXP</dt>
          <dd>{s.player.totalExp.toLocaleString()}</dd>
          <dt>골드</dt>
          <dd class="gold">{s.player.gold.toLocaleString()} G</dd>
          <dt>완료한 퀘스트</dt>
          <dd>{s.completions.length}개 · 활동 {daysPlayed}일</dd>
          {nextTier && (
            <>
              <dt>다음 외형</dt>
              <dd>
                Lv.{nextTier.minLevel} {nextTier.name}{' '}
                <small>(누적 {totalExpForLevel(nextTier.minLevel).toLocaleString()} EXP)</small>
              </dd>
            </>
          )}
        </dl>
      </Win>

      <Win title="능력치">
        <p class="empty">힘·지능·민첩·정신 능력치는 다음 업데이트(Phase 2)에서 열립니다.</p>
      </Win>
    </div>
  );
}
