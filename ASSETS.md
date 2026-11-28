# 에그 마스터 — PixelLab 도트 그림 제작 목록

## v2 (2026-11) — 2.5D · 어두운 게임풍
- 배경 `bg/w1~w10`: PixelLab Pro 256×256, 위에서 비스듬히 본 2.5D 놀이터(가운데 빈 바닥).
- 펫 `pets/<id>` + `walk/<id>`: PixelLab Characters(Pro, 4방향, 64px). `walk/`는 3줄(정면·옆·뒷면) 걷기 시트,
  `walk/rows.json`은 걷기 프레임이 있는 방향(S·E·N). 서쪽은 옆모습을 뒤집어 쓴다. 가져오기: `tools/import_chars.py`.
- UI `ui/*`: PixelLab UI Creator 키트 2장 → `tools/make_ui_skin.py` (9조각 + 색 바꾸기) → `ui/skin.json`.

전체 146장 (필수 144장 + 선택 2장) · PixelLab 완료 144장 · 임시 도트 0장

- ✅ PixelLab 그림 · 🟨 코드로 만든 임시 도트(PixelLab 그림으로 같은 파일명에 덮어쓰면 됨) · ⬜ 아직 없음
- 모든 그림은 **투명 배경 PNG**(배경 그림만 예외)로, 표의 크기 그대로 저장합니다.
- 펫은 **왼쪽을 바라보는 옆모습**. 오른쪽을 보면 좌우 반전해서 저장합니다.
- 황금·무지개·코스믹은 게임이 효과를 입히므로 **펫당 1장**이면 됩니다.
- 먼저 ⭐기준 펫 3장을 뽑아 분위기를 확인한 뒤, 나머지는 기준 그림을 스타일 참고(bitforge)로 뽑습니다.
- 그림을 assets/ 폴더에 넣고 `python3 build.py` 하면 게임에 바로 들어갑니다. 없는 그림은 이모지로 보입니다.

## 공통 스타일 문구

```
cute chibi creature for a kids idle pet game, pixel art, full body, side view facing left, centered, big round head and small body, bright pastel colors, clean single-color dark purple outline (#4b3f72), soft basic shading, readable silhouette, no text, no background
```

## 펫 (66장)

| 완료 | 파일 | 이름 | 크기 | 프롬프트(추가 부분) |
|---|---|---|---|---|
| ✅ | `assets/pets/w1_01.png` | ⭐ 풀잎토끼 | 64×64 | small white bunny with a green leaf sprouting from its head, simple and humble design |
| ✅ | `assets/pets/w1_02.png` | 도토리다람쥐 | 64×64 | chubby brown squirrel hugging an acorn, fluffy tail, simple and humble design |
| ✅ | `assets/pets/w1_03.png` | 졸린부엉이 | 64×64 | sleepy round owl with half-closed eyes, brown feathers, charming design with one special detail |
| ✅ | `assets/pets/w1_04.png` | ⭐ 단풍여우 | 64×64 | orange-red fox with maple leaf patterns on its fur, heroic design with bold accessories |
| ✅ | `assets/pets/w1_05.png` | 달빛사슴 | 64×64 | elegant pale blue deer with glowing crescent moon antlers, majestic design with small glowing details |
| ✅ | `assets/pets/w1_06.png` | 숲의 유니콘 | 64×64 | white unicorn with a flower-vine mane and a golden horn, forest spirit, mythical ornate design with sparkling magical accents |
| ✅ | `assets/pets/w2_01.png` | 줄무늬열대어 | 64×64 | round tropical fish with yellow and blue stripes, simple and humble design |
| ✅ | `assets/pets/w2_02.png` | 집게꽃게 | 64×64 | little red crab raising both claws, simple and humble design |
| ✅ | `assets/pets/w2_03.png` | 느림보거북 | 64×64 | slow sea turtle with a green shell and a sleepy smile, charming design with one special detail |
| ✅ | `assets/pets/w2_04.png` | 파도돌고래 | 64×64 | playful blue dolphin with a wave-shaped fin, heroic design with bold accessories |
| ✅ | `assets/pets/w2_05.png` | 번개상어 | 64×64 | small shark with lightning bolt markings, electric blue, majestic design with small glowing details |
| ✅ | `assets/pets/w2_06.png` | 바다왕고래 | 64×64 | giant royal blue whale wearing a coral crown, mythical ornate design with sparkling magical accents |
| ✅ | `assets/pets/w3_01.png` | 모래도마뱀 | 64×64 | sandy yellow lizard with tiny back spikes, simple and humble design |
| ✅ | `assets/pets/w3_02.png` | 꼬마전갈 | 64×64 | tiny cute scorpion, tan color, curled tail, simple and humble design |
| ✅ | `assets/pets/w3_03.png` | 쌍봉낙타 | 64×64 | two-humped camel with a colorful saddle blanket, charming design with one special detail |
| ✅ | `assets/pets/w3_04.png` | 황금코브라 | 64×64 | golden cobra with a jeweled hood, heroic design with bold accessories |
| ✅ | `assets/pets/w3_05.png` | 모래폭풍독수리 | 64×64 | desert eagle with sand-swirl feathers, wings spread, majestic design with small glowing details |
| ✅ | `assets/pets/w3_06.png` | 태양 스핑크스 | 64×64 | lion sphinx with a pharaoh headdress and a sun disk halo, mythical ornate design with sparkling magical accents |
| ✅ | `assets/pets/w4_01.png` | 용암멧돼지 | 64×64 | small boar with glowing lava cracks on dark skin, simple and humble design |
| ✅ | `assets/pets/w4_02.png` | 불씨박쥐 | 64×64 | tiny bat with ember-orange wings and flame tips, simple and humble design |
| ✅ | `assets/pets/w4_03.png` | 마그마악어 | 64×64 | crocodile made of black rock with glowing magma veins, charming design with one special detail |
| ✅ | `assets/pets/w4_04.png` | 화강암코뿔소 | 64×64 | rhino covered in granite stone armor plates, heroic design with bold accessories |
| ✅ | `assets/pets/w4_05.png` | ⭐ 불꽃티라노 | 64×64 | baby t-rex with flaming red scales, majestic design with small glowing details |
| ✅ | `assets/pets/w4_06.png` | 용암 용왕 | 64×64 | lava dragon king with molten wings and a crown of fire, mythical ornate design with sparkling magical accents |
| ✅ | `assets/pets/w5_01.png` | 아기펭귄 | 64×64 | baby penguin wearing a tiny blue scarf, simple and humble design |
| ✅ | `assets/pets/w5_02.png` | 눈송이물범 | 64×64 | white seal pup with snowflake spots, simple and humble design |
| ✅ | `assets/pets/w5_03.png` | 북극곰 | 64×64 | fluffy polar bear cub, charming design with one special detail |
| ✅ | `assets/pets/w5_04.png` | 서리늑대 | 64×64 | frost wolf with icy blue fur and ice crystals on its back, heroic design with bold accessories |
| ✅ | `assets/pets/w5_05.png` | 얼음매머드 | 64×64 | woolly mammoth with icicle tusks, majestic design with small glowing details |
| ✅ | `assets/pets/w5_06.png` | 오로라 고래 | 64×64 | flying whale with glowing aurora-colored stripes, mythical ornate design with sparkling magical accents |
| ✅ | `assets/pets/w6_01.png` | 구름병아리 | 64×64 | yellow chick sitting in a small fluffy cloud, simple and humble design |
| ✅ | `assets/pets/w6_02.png` | 하늘비둘기 | 64×64 | white dove with light blue wingtips, simple and humble design |
| ✅ | `assets/pets/w6_03.png` | 무지개앵무 | 64×64 | parrot with rainbow feathers, charming design with one special detail |
| ✅ | `assets/pets/w6_04.png` | 은빛백조 | 64×64 | silver swan with an elegant curved neck, heroic design with bold accessories |
| ✅ | `assets/pets/w6_05.png` | 천둥공작 | 64×64 | peacock with a storm-cloud tail and lightning eye spots, majestic design with small glowing details |
| ✅ | `assets/pets/w6_06.png` | 천공의 페가수스 | 64×64 | white pegasus with golden feathered wings and a starry mane, mythical ornate design with sparkling magical accents |
| ✅ | `assets/pets/w7_01.png` | 버그봇 | 64×64 | tiny ladybug robot with LED eyes, simple and humble design |
| ✅ | `assets/pets/w7_02.png` | 마우스봇 | 64×64 | robot mouse with a cable tail and an antenna, simple and humble design |
| ✅ | `assets/pets/w7_03.png` | 픽셀몬 | 64×64 | retro 8-bit space-invader style creature, neon green, charming design with one special detail |
| ✅ | `assets/pets/w7_04.png` | 로보펫 | 64×64 | cute robot dog with a metal body and a screen face, heroic design with bold accessories |
| ✅ | `assets/pets/w7_05.png` | UFO냥 | 64×64 | cat riding a small flying saucer, majestic design with small glowing details |
| ✅ | `assets/pets/w7_06.png` | 사이버 드래곤 | 64×64 | cyber dragon with neon circuit lines and chrome scales, mythical ornate design with sparkling magical accents |
| ✅ | `assets/pets/w8_01.png` | 뽀글복어 | 64×64 | puffed-up round pufferfish with tiny spikes, simple and humble design |
| ✅ | `assets/pets/w8_02.png` | 형광새우 | 64×64 | glowing neon pink shrimp, simple and humble design |
| ✅ | `assets/pets/w8_03.png` | 먹물오징어 | 64×64 | small purple squid with ink drops, charming design with one special detail |
| ✅ | `assets/pets/w8_04.png` | 심해문어 | 64×64 | deep-sea octopus with glowing blue spots, heroic design with bold accessories |
| ✅ | `assets/pets/w8_05.png` | 심연해파리 | 64×64 | bioluminescent jellyfish with a translucent bell and glowing tentacles, majestic design with small glowing details |
| ✅ | `assets/pets/w8_06.png` | 심해 수장룡 | 64×64 | plesiosaur sea dragon with glowing deep-sea patterns, mythical ornate design with sparkling magical accents |
| ✅ | `assets/pets/w9_01.png` | 꼬마외계인 | 64×64 | little green alien with big eyes and an antenna, simple and humble design |
| ✅ | `assets/pets/w9_02.png` | 달토끼 | 64×64 | pale yellow moon rabbit holding a small wooden mallet, simple and humble design |
| ✅ | `assets/pets/w9_03.png` | 블랙홀냥이 | 64×64 | black cat with a swirling galaxy pattern on its fur, charming design with one special detail |
| ✅ | `assets/pets/w9_04.png` | 별똥도마뱀 | 64×64 | lizard with a shooting-star tail and starry blue skin, heroic design with bold accessories |
| ✅ | `assets/pets/w9_05.png` | 별빛 유니콘 | 64×64 | lavender starlight unicorn with a constellation mane, majestic design with small glowing details |
| ✅ | `assets/pets/w9_06.png` | 은하수 드래곤 | 64×64 | galaxy dragon with milky way wings and nebula colors, mythical ornate design with sparkling magical accents |
| ✅ | `assets/pets/w10_01.png` | 차원달팽이 | 64×64 | snail with a swirling portal shell, simple and humble design |
| ✅ | `assets/pets/w10_02.png` | 시공나비 | 64×64 | butterfly with clock-face patterns on its wings, simple and humble design |
| ✅ | `assets/pets/w10_03.png` | 시간도도 | 64×64 | dodo bird wearing a pocket watch on a chain, charming design with one special detail |
| ✅ | `assets/pets/w10_04.png` | 차원크라켄 | 64×64 | small purple kraken with tentacles curling out of a portal, heroic design with bold accessories |
| ✅ | `assets/pets/w10_05.png` | 타임티라노 | 64×64 | t-rex with clockwork gear armor, teal and gold, majestic design with small glowing details |
| ✅ | `assets/pets/w10_06.png` | 차원의 지배자 | 64×64 | dimension dragon lord with prism crystal wings and a void crown, mythical ornate design with sparkling magical accents |
| ✅ | `assets/pets/w0_01.png` | 미스터리 판다 | 64×64 | panda wearing a magician top hat, charming design with one special detail |
| ✅ | `assets/pets/w0_02.png` | 마법사 코알라 | 64×64 | koala with a wizard hat and a tiny wand, charming design with one special detail |
| ✅ | `assets/pets/w0_03.png` | 나무늘보 현자 | 64×64 | sloth sage with a long white beard holding a scroll, heroic design with bold accessories |
| ✅ | `assets/pets/w0_04.png` | 개구리 왕자 | 64×64 | frog prince with a small golden crown, heroic design with bold accessories |
| ✅ | `assets/pets/w0_05.png` | 수달 탐험가 | 64×64 | otter explorer with a backpack and goggles, majestic design with small glowing details |
| ✅ | `assets/pets/w0_06.png` | 보물 드래곤 | 64×64 | treasure dragon sitting on gold coins, golden scales, mythical ornate design with sparkling magical accents |

## 알 (11장)

| 완료 | 파일 | 이름 | 크기 | 프롬프트(추가 부분) |
|---|---|---|---|---|
| ✅ | `assets/eggs/w1.png` | 1번 월드 알 | 64×64 | a big cute egg standing upright, light green shell with dark green spots and a small leaf on top |
| ✅ | `assets/eggs/w2.png` | 2번 월드 알 | 64×64 | a big cute egg standing upright, light blue shell with wave patterns and bubble spots |
| ✅ | `assets/eggs/w3.png` | 3번 월드 알 | 64×64 | a big cute egg standing upright, sandy yellow shell with an orange zigzag band |
| ✅ | `assets/eggs/w4.png` | 4번 월드 알 | 64×64 | a big cute egg standing upright, dark red shell with glowing orange lava cracks |
| ✅ | `assets/eggs/w5.png` | 5번 월드 알 | 64×64 | a big cute egg standing upright, icy white-blue shell with frost crystal patterns |
| ✅ | `assets/eggs/w6.png` | 6번 월드 알 | 64×64 | a big cute egg standing upright, cream shell with two tiny white wings and cloud spots |
| ✅ | `assets/eggs/w7.png` | 7번 월드 알 | 64×64 | a big cute egg standing upright, chrome cyan shell with neon magenta circuit lines |
| ✅ | `assets/eggs/w8.png` | 8번 월드 알 | 64×64 | a big cute egg standing upright, deep navy shell with glowing teal dots |
| ✅ | `assets/eggs/w9.png` | 9번 월드 알 | 64×64 | a big cute egg standing upright, dark purple shell with yellow stars and a tiny ringed planet |
| ✅ | `assets/eggs/w10.png` | 10번 월드 알 | 64×64 | a big cute egg standing upright, pink-purple shell with a swirling portal pattern |
| ✅ | `assets/eggs/mystery.png` | 미스터리 알 | 64×64 | a big cute egg standing upright, rainbow pastel shell with a big white question mark |

## 유물 (15장)

| 완료 | 파일 | 이름 | 크기 | 프롬프트(추가 부분) |
|---|---|---|---|---|
| ✅ | `assets/relics/art_coin_pouch.png` | 낡은 동전 주머니 | 64×64 | ancient treasure relic, worn brown leather coin pouch with gold coins peeking out |
| ✅ | `assets/relics/art_wood_shield.png` | 나무 방패 | 64×64 | ancient treasure relic, small round wooden shield with an iron rim |
| ✅ | `assets/relics/art_thermometer.png` | 부화기 온도계 | 64×64 | ancient treasure relic, egg incubator thermometer with red liquid |
| ✅ | `assets/relics/art_quill.png` | 마법 깃펜 | 64×64 | ancient treasure relic, magic feather quill pen with sparkles |
| ✅ | `assets/relics/art_hourglass.png` | 피버 모래시계 | 64×64 | ancient treasure relic, golden hourglass with glowing orange sand |
| ✅ | `assets/relics/art_pickaxe.png` | 황금 곡괭이 | 64×64 | ancient treasure relic, shiny golden pickaxe |
| ✅ | `assets/relics/art_glasses.png` | 현자의 안경 | 64×64 | ancient treasure relic, wise round glasses with a sparkle on the lens |
| ✅ | `assets/relics/art_clover.png` | 네잎클로버 | 64×64 | ancient treasure relic, glowing bright green four-leaf clover |
| ✅ | `assets/relics/art_giant_ring.png` | 거인의 반지 | 64×64 | ancient treasure relic, giant's heavy gold ring with a big red gem |
| ✅ | `assets/relics/art_feather.png` | 환생의 깃털 | 64×64 | ancient treasure relic, phoenix rebirth feather with an orange-pink flame gradient |
| ✅ | `assets/relics/art_golden_crown.png` | 황금 왕관 | 64×64 | ancient treasure relic, golden royal crown with colorful jewels |
| ✅ | `assets/relics/art_dragon_heart.png` | 용의 심장 | 64×64 | ancient treasure relic, dragon heart crystal burning with red flames |
| ✅ | `assets/relics/art_golden_nest.png` | 황금 알 둥지 | 64×64 | ancient treasure relic, straw bird nest holding a shining golden egg |
| ✅ | `assets/relics/art_compass.png` | 우주의 나침반 | 64×64 | ancient treasure relic, cosmic compass with a starry dial |
| ✅ | `assets/relics/art_time_clock.png` | 시간의 시계 | 64×64 | ancient treasure relic, ornate golden pocket watch with glowing hands |

## 배경 (10장)

| 완료 | 파일 | 이름 | 크기 | 프롬프트(추가 부분) |
|---|---|---|---|---|
| ✅ | `assets/bg/w1.png` | 1번 월드 배경 | 256×256 | sunny forest meadow with round trees, flowers and a bright blue sky |
| ✅ | `assets/bg/w2.png` | 2번 월드 배경 | 256×256 | sunny beach with a sea horizon, palm tree at the edge and soft sand ground |
| ✅ | `assets/bg/w3.png` | 3번 월드 배경 | 256×256 | desert with sand dunes, cacti at the edges and a big sun |
| ✅ | `assets/bg/w4.png` | 4번 월드 배경 | 256×256 | volcano land with a smoking volcano far away, lava rivers at the edges and a dark red sky, rocky ground |
| ✅ | `assets/bg/w5.png` | 5번 월드 배경 | 256×256 | glacier land with icebergs, snowy ground and a pale blue sky |
| ✅ | `assets/bg/w6.png` | 6번 월드 배경 | 256×256 | floating sky island above the clouds, fluffy cloud floor, golden sunlight |
| ✅ | `assets/bg/w7.png` | 7번 월드 배경 | 256×256 | cyber city at night with neon buildings far away and a glowing grid floor |
| ✅ | `assets/bg/w8.png` | 8번 월드 배경 | 256×256 | deep sea floor with kelp at the edges, glowing bubbles and sandy seabed |
| ✅ | `assets/bg/w9.png` | 9번 월드 배경 | 256×256 | moon surface with craters, a ringed planet and stars in a dark purple sky |
| ✅ | `assets/bg/w10.png` | 10번 월드 배경 | 256×256 | dimension rift world with floating crystals, swirling portals and a pink-purple sky |

## 아이콘 (24장)

| 완료 | 파일 | 이름 | 크기 | 프롬프트(추가 부분) |
|---|---|---|---|---|
| ✅ | `assets/icons/coin.png` | coin | 32×32 | small UI icon, shiny gold coin, very simple shapes, thick outline |
| ✅ | `assets/icons/gem.png` | gem | 32×32 | small UI icon, pink faceted gem diamond, very simple shapes, thick outline |
| ✅ | `assets/icons/token.png` | token | 32×32 | small UI icon, purple hexagon crystal token, very simple shapes, thick outline |
| ✅ | `assets/icons/key.png` | key | 32×32 | small UI icon, ancient golden key, very simple shapes, thick outline |
| ✅ | `assets/icons/power.png` | power | 32×32 | small UI icon, two crossed swords, very simple shapes, thick outline |
| ✅ | `assets/icons/settings.png` | settings | 32×32 | small UI icon, grey gear cog, very simple shapes, thick outline |
| ✅ | `assets/icons/fever.png` | fever | 32×32 | small UI icon, orange fire flame, very simple shapes, thick outline |
| ✅ | `assets/icons/luck.png` | luck | 32×32 | small UI icon, green four-leaf clover, very simple shapes, thick outline |
| ✅ | `assets/icons/lock.png` | lock | 32×32 | small UI icon, closed padlock, very simple shapes, thick outline |
| ✅ | `assets/icons/unlock.png` | unlock | 32×32 | small UI icon, open padlock, very simple shapes, thick outline |
| ✅ | `assets/icons/star.png` | star | 32×32 | small UI icon, yellow star, very simple shapes, thick outline |
| ✅ | `assets/icons/trophy.png` | trophy | 32×32 | small UI icon, golden trophy cup, very simple shapes, thick outline |
| ✅ | `assets/icons/news.png` | news | 32×32 | small UI icon, red megaphone, very simple shapes, thick outline |
| ✅ | `assets/icons/egg.png` | egg | 32×32 | small UI icon, white egg with spots, very simple shapes, thick outline |
| ✅ | `assets/icons/fuse.png` | fuse | 32×32 | small UI icon, three merging sparkles, very simple shapes, thick outline |
| ✅ | `assets/icons/enchant.png` | enchant | 32×32 | small UI icon, purple crystal ball, very simple shapes, thick outline |
| ✅ | `assets/icons/paw.png` | paw | 32×32 | small UI icon, pink paw print, very simple shapes, thick outline |
| ✅ | `assets/icons/rebirth.png` | rebirth | 32×32 | small UI icon, swirling phoenix flame, very simple shapes, thick outline |
| ✅ | `assets/icons/auto.png` | auto | 32×32 | small UI icon, yellow lightning bolt, very simple shapes, thick outline |
| ✅ | `assets/icons/broom.png` | broom | 32×32 | small UI icon, wooden broom, very simple shapes, thick outline |
| ✅ | `assets/icons/map.png` | map | 32×32 | small UI icon, rolled treasure map, very simple shapes, thick outline |
| ✅ | `assets/icons/warning.png` | warning | 32×32 | small UI icon, yellow warning triangle, very simple shapes, thick outline |
| ✅ | `assets/icons/dice.png` | dice | 32×32 | small UI icon, white dice, very simple shapes, thick outline |
| ✅ | `assets/icons/sparkle.png` | sparkle | 32×32 | small UI icon, yellow four-point sparkle, very simple shapes, thick outline |

## 탭 아이콘 (5장)

| 완료 | 파일 | 이름 | 크기 | 프롬프트(추가 부분) |
|---|---|---|---|---|
| ✅ | `assets/tabs/quiz.png` | quiz | 32×32 | small UI icon, pencil on a quiz paper sheet, very simple shapes, thick outline |
| ✅ | `assets/tabs/shop.png` | shop | 32×32 | small UI icon, egg in a straw nest, very simple shapes, thick outline |
| ✅ | `assets/tabs/pets.png` | pets | 32×32 | small UI icon, cute red backpack, very simple shapes, thick outline |
| ✅ | `assets/tabs/battle.png` | battle | 32×32 | small UI icon, sword and round shield, very simple shapes, thick outline |
| ✅ | `assets/tabs/dex.png` | dex | 32×32 | small UI icon, open book with a paw mark, very simple shapes, thick outline |

## 특성 아이콘 (7장)

| 완료 | 파일 | 이름 | 크기 | 프롬프트(추가 부분) |
|---|---|---|---|---|
| ✅ | `assets/traits/swift.png` | swift | 32×32 | small UI icon, light blue wind gust swirl, very simple shapes, thick outline |
| ✅ | `assets/traits/sturdy.png` | sturdy | 32×32 | small UI icon, blue shield, very simple shapes, thick outline |
| ✅ | `assets/traits/midas.png` | midas | 32×32 | small UI icon, golden glove hand, very simple shapes, thick outline |
| ✅ | `assets/traits/genius.png` | genius | 32×32 | small UI icon, graduation cap, very simple shapes, thick outline |
| ✅ | `assets/traits/giant.png` | giant | 32×32 | small UI icon, green mountain, very simple shapes, thick outline |
| ✅ | `assets/traits/berserk.png` | berserk | 32×32 | small UI icon, red anger mark, very simple shapes, thick outline |
| ✅ | `assets/traits/cosmos.png` | cosmos | 32×32 | small UI icon, golden crown with a rainbow glow, very simple shapes, thick outline |

## 업그레이드 아이콘 (5장)

| 완료 | 파일 | 이름 | 크기 | 프롬프트(추가 부분) |
|---|---|---|---|---|
| ✅ | `assets/upgrades/coinMultLv.png` | coinMultLv | 32×32 | small UI icon, money bag full of coins, very simple shapes, thick outline |
| ✅ | `assets/upgrades/luckLv.png` | luckLv | 32×32 | small UI icon, purple crystal ball amulet, very simple shapes, thick outline |
| ✅ | `assets/upgrades/multiHatchLv.png` | multiHatchLv | 32×32 | small UI icon, three eggs together, very simple shapes, thick outline |
| ✅ | `assets/upgrades/slotLv.png` | slotLv | 32×32 | small UI icon, wicker basket, very simple shapes, thick outline |
| ✅ | `assets/upgrades/autoSell.png` | autoSell | 32×32 | small UI icon, broom with sparkles, very simple shapes, thick outline |

## UI (1장)

| 완료 | 파일 | 이름 | 크기 | 프롬프트(추가 부분) |
|---|---|---|---|---|
| ✅ | `assets/ui/urn.png` | 유물 제단 항아리 | 128×128 | ancient clay treasure urn with gold trim and a soft magic glow |

## UI(선택) (2장)

| 완료 | 파일 | 이름 | 크기 | 프롬프트(추가 부분) |
|---|---|---|---|---|
| ⬜ | `assets/ui/panel.png` | 카드 테두리 9조각 | 48×48 | pixel art UI panel frame for a cute game, cream parchment fill, rounded pixel corners, dark purple 3px outline, pastel, symmetric, empty center, 16px corners, no text |
| ⬜ | `assets/ui/modal.png` | 창 테두리 9조각 | 48×48 | pixel art UI dialog window frame, light cream fill, pastel blue border with dark purple outline, symmetric, empty center, 16px corners, no text |
