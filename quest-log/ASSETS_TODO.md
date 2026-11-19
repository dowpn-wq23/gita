# 에셋 목록 & Higgsfield 프롬프트

에셋이 하나도 없어도 게임은 코드 플레이스홀더로 동작한다. 아래 항목을 하나씩 만들어 `public/assets/`에 넣고 `manifest.json`에 등록하면, 그 항목만 이미지로 바뀐다.

- 체크: ☐ 미작업 / ☑ 완료
- **원작(아이모·바람의나라·포켓몬 등)의 캐릭터·몬스터·이름을 프롬프트에 넣지 말 것.** 분위기 단어만 쓴다.

---

## 0. 작업 방식 (레이어 합성용 — 중요)

외형이 **부위별 레이어 합성(D2)** 방식이라서, 모든 캐릭터 레이어가 **같은 32×32 캔버스·같은 포즈·같은 위치**여야 한다. AI 이미지는 그대로는 이 조건을 못 맞추므로 아래 순서를 따른다.

1. **마스터 기준 이미지 1장** (§1의 `REF-0`)을 먼저 만든다. 정면, 차렷 자세, 팔을 몸에서 조금 띄운 포즈, 단색 크로마키 배경(#FF00FF 마젠타).
2. 이후 모든 캐릭터 이미지는 **REF-0을 이미지 레퍼런스(이미지-투-이미지 / 캐릭터 레퍼런스)로 넣고** "same pose, same framing, same character"를 붙여서 생성한다.
3. 장비 레이어는 "**REF-0이 그 장비를 착용한 전신 이미지**"로 생성한다. 그 다음 후처리 스크립트(Phase 4)의 `extract-layer`가 `(착용 이미지 − 기본 몸 이미지)` 차이만 남겨서 레이어 PNG를 만든다.
4. 후처리 공통 단계: 32×32로 nearest-neighbor 축소 → 공통 팔레트(32색, `src/render/palette.ts`) 양자화 → 마젠타 배경 투명화 → 규칙대로 이름 붙여 저장.
5. **현실적인 기대치**: AI가 포즈를 1~2px씩 틀리게 그리는 경우가 많다. 차이 추출 결과는 Aseprite·Piskel 같은 도트 에디터에서 **5~10분 손보정**하는 것을 전제로 한다. 32×32라 보정 부담은 크지 않다.

### 공통 프롬프트 조각
- **STYLE** = `pixel art game sprite, 32x32 pixel grid upscaled 16x with hard edges, early-2000s Korean MMORPG and handheld RPG feel, clean 1px dark outline, limited palette, flat shading with one highlight, no anti-aliasing, no gradients, no text`
- **BG** = `solid flat magenta background (#FF00FF), no shadow on background, centered`
- **POSE** = `front-facing, standing straight, arms slightly away from body, feet at bottom edge, full body visible, chibi proportions (head about 1/3 of height)`
- 권장 생성 크기: **1024×1024** (정사각형)

### 캐릭터 레이어 기준점 (`DESIGN.md` §6)
32×32 기준: 발바닥 y=30, 몸 중심 x=16, 머리 y≈2~13, 손 위치 x 8~10 / 21~23, y 21~22.

---

## 1. 캐릭터 기본 몸 (base) — 32×32

| 상태 | ID | 내용 | 프롬프트 (STYLE, BG, POSE 앞에 붙임) |
|---|---|---|---|
| ☐ | `REF-0` (마스터, 게임에는 미사용) | 성별 중립 기본 마네킹 | `a young adventurer with short brown hair and simple plain clothes, neutral expression, original character design` |
| ☐ | `char.base.novice` | Lv1~9 견습생 | `[REF-0 reference] same character, same pose, wearing a plain brown cloth tunic with a rope belt and grey trousers, simple leather shoes` |
| ☐ | `char.base.adventurer` | Lv10~24 모험가 | `[REF-0 reference] same character, same pose, green traveler tunic, red scarf, brown leather trousers and boots` |
| ☐ | `char.base.veteran` | Lv25~49 숙련자 | `[REF-0 reference] same character, same pose, blue padded gambeson with small steel shoulder plates, navy trousers, slightly darker hair` |
| ☐ | `char.base.hero` | Lv50~74 영웅 | `[REF-0 reference] same character, same pose, crimson tunic with gold trim, golden shoulder guards, confident expression, spiky hair` |
| ☐ | `char.base.legend` | Lv75+ 전설 | `[REF-0 reference] same character, same pose, royal purple tunic with gold embroidery, long dark red cape behind, light glowing hair` |

> 기본 몸에는 **장비(투구·갑옷·무기·방패)를 그리지 않는다.** 장비 레이어가 그 위에 올라간다.

---

## 2. 장비 외형 레이어 — 32×32 (투명 배경, 기본 몸 위에 겹침)

부위 4종 × 등급 5종 = 20장. 처음엔 등급별로 한 디자인씩만 만들고, 나중에 늘린다.
- 파일 ID 규칙: `equip.<slot>.<rarity>.<name>` (예: `equip.weapon.rare.frost_blade`)
- 생성 방법: `[REF-0 + char.base.novice 레퍼런스] same character, same pose, now equipped with <장비 설명>` → `extract-layer`로 차이만 추출
- 등급 색 가이드: 일반=회색·철, 고급=초록, 희귀=파랑, 영웅=보라, 전설=금·주황 + 빛

| 상태 | 부위 | 일반 common | 고급 uncommon | 희귀 rare | 영웅 epic | 전설 legendary |
|---|---|---|---|---|---|---|
| ☐ | **head** 머리 | `simple iron cap` | `green feathered leather hat` | `blue steel helmet with visor slit` | `purple horned helm with gems` | `golden winged crown helm, faint glow` |
| ☐ | **body** 몸통 | `dented iron chest plate` | `green scale vest` | `polished blue knight breastplate` | `purple runed armor with glowing lines` | `ornate golden armor with sun emblem` |
| ☐ | **weapon** 무기 (이미지 왼쪽 손, 칼날 위로) | `short iron sword held upright` | `green wooden staff with leaf` | `blue frost longsword` | `purple crystal greatsword` | `golden flame sword with sparkle` |
| ☐ | **offhand** 보조 (이미지 오른쪽 손) | `round wooden buckler` | `green leaf shield` | `blue kite shield with star` | `purple spellbook floating` | `golden sun shield` |

---

## 3. 장비 아이콘 — 16×16 (인벤토리용)

- 위 20개 장비 + 장신구 5개(외형 없음): `equip icon of <장비 설명>, single item centered, 3/4 view` + STYLE(16x16로 바꿔서) + BG
- 장신구 예시: 일반 `copper ring` / 고급 `green clover charm` / 희귀 `blue pendant` / 영웅 `purple eye amulet` / 전설 `golden phoenix feather`
- ID: `icon.<slot>.<rarity>.<name>`
- 상태: ☐ (총 25장)

---

## 4. 보스 — 64×64 (Phase 3)

전부 오리지널 몬스터다. "미루기·게으름" 같은 생활 속 적을 의인화했다.
공통 프롬프트: `pixel art monster sprite, 64x64 pixel grid upscaled 16x, front-facing, menacing but cute, ` + STYLE + BG

| 상태 | ID | 이름 | 설명 프롬프트 |
|---|---|---|---|
| ☐ | `boss.mirumi` | 미루미 (미루기 슬라임) | `a lazy purple slime blob lying half-melted, sleepy half-closed eyes, holding a tiny 'later' flag, drooping` |
| ☐ | `boss.snooze_golem` | 스누즈 골렘 | `a stone golem with an old alarm clock embedded in its chest, nightcap on head, yawning` |
| ☐ | `boss.scroll_wraith` | 스크롤 망령 | `a ghostly wraith made of glowing phone-screen light, endless scrolling ribbon for a tail, hypnotic spiral eyes` |
| ☐ | `boss.dust_drake` | 먼지 드레이크 | `a small grey dragon made of dust bunnies and lint, sneezing cloud, messy socks stuck on its spikes` |
| ☐ | `boss.deadline_knight` | 마감 기사 | `a dark armored knight with an hourglass for a head, sand pouring, wielding a giant calendar-page blade` |
| ☐ | `boss.lethargy_giant` | 무기력 거인 (최종) | `a huge heavy grey giant slumped like a couch, blanket cape, chains of to-do lists, glowing tired eyes` |

---

## 5. 배경 — 80×48 (화면에서 ×4 = 320×192)

공통: `pixel art background scene, 80x48 pixel grid upscaled, top-down 3/4 view RPG field, no characters, ` + STYLE (BG 제외)

| 상태 | ID | 용도 | 프롬프트 |
|---|---|---|---|
| ☐ | `bg.field` | 캐릭터 화면 | `peaceful grass field with a dirt path in the center, distant teal hills, blue sky with two small clouds` |
| ☐ | `bg.town` | (선택) 레벨 단계별 배경 | `small village square with wooden houses and a well, warm afternoon` |
| ☐ | `bg.boss_arena` | 보스 처치 연출 | `dark rocky arena with purple fog, torches on both sides, ominous` |

---

## 6. UI 프레임 — 9-slice (선택, Phase 5)

현재 UI 창은 CSS로 그린다. 이미지 프레임으로 바꾸고 싶을 때만 만든다.

| 상태 | ID | 크기 | 프롬프트 |
|---|---|---|---|
| ☐ | `ui.frame` | 24×24 (모서리 8px) | `pixel art UI window frame, 24x24, cream inner area, dark ink outer border, thin gold and brown inner border, rounded pixel corners, 9-slice ready` + BG |
| ☐ | `ui.cursor` | 8×8 | `pixel art right-pointing triangle menu cursor, dark ink, 8x8` + BG |

---

## 7. manifest.json 등록 예시

```json
{
  "version": 1,
  "assets": {
    "char.base.novice": "char/base_novice.png",
    "equip.weapon.rare.frost_blade": "equip/weapon_rare_frost_blade.png",
    "boss.mirumi": "boss/mirumi.png",
    "bg.field": "bg/field.png"
  }
}
```
경로는 `public/assets/` 기준이다. 후처리 스크립트(Phase 4)가 이 파일을 자동으로 갱신하게 만들 예정이다.
