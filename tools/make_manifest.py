"""PixelLab 제작 목록(assets/manifest.json, ASSETS.md)을 만듭니다.
이미 만든 그림이 assets/ 에 있으면 status 를 'done' 으로 표시합니다.
사용: python3 tools/make_manifest.py
"""
import json
import re
from pathlib import Path

root = Path(__file__).resolve().parent.parent
assets_dir = root / 'assets'

STYLE = {
    'common_prompt': (
        'cute chibi creature for a kids idle pet game, pixel art, full body, side view facing left, centered, '
        'big round head and small body, bright pastel colors, clean single-color dark purple outline (#4b3f72), '
        'soft basic shading, readable silhouette, no text, no background'
    ),
    'negative': 'text, letters, watermark, background scenery, ground, shadow blob, cropped, multiple characters, scary, gore, realistic',
    'item_prompt': (
        'pixel art game item icon, single object centered, bright pastel colors, clean dark purple outline (#4b3f72), '
        'soft basic shading, no text, no background'
    ),
    'bg_prompt': (
        'pixel art side-view game background for a cute kids game, bright pastel colors, no characters, no text, '
        'the lower 45% of the image is open flat walkable ground with no objects, interesting details at the top and edges'
    ),
    'settings': {'outline': 'single color black outline', 'shading': 'basic shading', 'detail': 'medium detail'},
    'grade_flavor': {
        'common': 'simple and humble design',
        'rare': 'charming design with one special detail',
        'epic': 'heroic design with bold accessories',
        'legendary': 'majestic design with small glowing details',
        'mythic': 'mythical ornate design with sparkling magical accents',
    },
}

PETS = {
    'w1_01': 'small white bunny with a green leaf sprouting from its head',
    'w1_02': 'chubby brown squirrel hugging an acorn, fluffy tail',
    'w1_03': 'sleepy round owl with half-closed eyes, brown feathers',
    'w1_04': 'orange-red fox with maple leaf patterns on its fur',
    'w1_05': 'elegant pale blue deer with glowing crescent moon antlers',
    'w1_06': 'white unicorn with a flower-vine mane and a golden horn, forest spirit',
    'w2_01': 'round tropical fish with yellow and blue stripes',
    'w2_02': 'little red crab raising both claws',
    'w2_03': 'slow sea turtle with a green shell and a sleepy smile',
    'w2_04': 'playful blue dolphin with a wave-shaped fin',
    'w2_05': 'small shark with lightning bolt markings, electric blue',
    'w2_06': 'giant royal blue whale wearing a coral crown',
    'w3_01': 'sandy yellow lizard with tiny back spikes',
    'w3_02': 'tiny cute scorpion, tan color, curled tail',
    'w3_03': 'two-humped camel with a colorful saddle blanket',
    'w3_04': 'golden cobra with a jeweled hood',
    'w3_05': 'desert eagle with sand-swirl feathers, wings spread',
    'w3_06': 'lion sphinx with a pharaoh headdress and a sun disk halo',
    'w4_01': 'small boar with glowing lava cracks on dark skin',
    'w4_02': 'tiny bat with ember-orange wings and flame tips',
    'w4_03': 'crocodile made of black rock with glowing magma veins',
    'w4_04': 'rhino covered in granite stone armor plates',
    'w4_05': 'baby t-rex with flaming red scales',
    'w4_06': 'lava dragon king with molten wings and a crown of fire',
    'w5_01': 'baby penguin wearing a tiny blue scarf',
    'w5_02': 'white seal pup with snowflake spots',
    'w5_03': 'fluffy polar bear cub',
    'w5_04': 'frost wolf with icy blue fur and ice crystals on its back',
    'w5_05': 'woolly mammoth with icicle tusks',
    'w5_06': 'flying whale with glowing aurora-colored stripes',
    'w6_01': 'yellow chick sitting in a small fluffy cloud',
    'w6_02': 'white dove with light blue wingtips',
    'w6_03': 'parrot with rainbow feathers',
    'w6_04': 'silver swan with an elegant curved neck',
    'w6_05': 'peacock with a storm-cloud tail and lightning eye spots',
    'w6_06': 'white pegasus with golden feathered wings and a starry mane',
    'w7_01': 'tiny ladybug robot with LED eyes',
    'w7_02': 'robot mouse with a cable tail and an antenna',
    'w7_03': 'retro 8-bit space-invader style creature, neon green',
    'w7_04': 'cute robot dog with a metal body and a screen face',
    'w7_05': 'cat riding a small flying saucer',
    'w7_06': 'cyber dragon with neon circuit lines and chrome scales',
    'w8_01': 'puffed-up round pufferfish with tiny spikes',
    'w8_02': 'glowing neon pink shrimp',
    'w8_03': 'small purple squid with ink drops',
    'w8_04': 'deep-sea octopus with glowing blue spots',
    'w8_05': 'bioluminescent jellyfish with a translucent bell and glowing tentacles',
    'w8_06': 'plesiosaur sea dragon with glowing deep-sea patterns',
    'w9_01': 'little green alien with big eyes and an antenna',
    'w9_02': 'pale yellow moon rabbit holding a small wooden mallet',
    'w9_03': 'black cat with a swirling galaxy pattern on its fur',
    'w9_04': 'lizard with a shooting-star tail and starry blue skin',
    'w9_05': 'lavender starlight unicorn with a constellation mane',
    'w9_06': 'galaxy dragon with milky way wings and nebula colors',
    'w10_01': 'snail with a swirling portal shell',
    'w10_02': 'butterfly with clock-face patterns on its wings',
    'w10_03': 'dodo bird wearing a pocket watch on a chain',
    'w10_04': 'small purple kraken with tentacles curling out of a portal',
    'w10_05': 't-rex with clockwork gear armor, teal and gold',
    'w10_06': 'dimension dragon lord with prism crystal wings and a void crown',
    'w0_01': 'panda wearing a magician top hat',
    'w0_02': 'koala with a wizard hat and a tiny wand',
    'w0_03': 'sloth sage with a long white beard holding a scroll',
    'w0_04': 'frog prince with a small golden crown',
    'w0_05': 'otter explorer with a backpack and goggles',
    'w0_06': 'treasure dragon sitting on gold coins, golden scales',
}

EGGS = {
    'w1': 'light green shell with dark green spots and a small leaf on top',
    'w2': 'light blue shell with wave patterns and bubble spots',
    'w3': 'sandy yellow shell with an orange zigzag band',
    'w4': 'dark red shell with glowing orange lava cracks',
    'w5': 'icy white-blue shell with frost crystal patterns',
    'w6': 'cream shell with two tiny white wings and cloud spots',
    'w7': 'chrome cyan shell with neon magenta circuit lines',
    'w8': 'deep navy shell with glowing teal dots',
    'w9': 'dark purple shell with yellow stars and a tiny ringed planet',
    'w10': 'pink-purple shell with a swirling portal pattern',
    'mystery': 'rainbow pastel shell with a big white question mark',
}

RELICS = {
    'art_coin_pouch': 'worn brown leather coin pouch with gold coins peeking out',
    'art_wood_shield': 'small round wooden shield with an iron rim',
    'art_thermometer': 'egg incubator thermometer with red liquid',
    'art_quill': 'magic feather quill pen with sparkles',
    'art_hourglass': 'golden hourglass with glowing orange sand',
    'art_pickaxe': 'shiny golden pickaxe',
    'art_glasses': 'wise round glasses with a sparkle on the lens',
    'art_clover': 'glowing bright green four-leaf clover',
    'art_giant_ring': "giant's heavy gold ring with a big red gem",
    'art_feather': 'phoenix rebirth feather with an orange-pink flame gradient',
    'art_golden_crown': 'golden royal crown with colorful jewels',
    'art_dragon_heart': 'dragon heart crystal burning with red flames',
    'art_golden_nest': 'straw bird nest holding a shining golden egg',
    'art_compass': 'cosmic compass with a starry dial',
    'art_time_clock': 'ornate golden pocket watch with glowing hands',
}

BACKGROUNDS = {
    'w1': 'sunny forest meadow with round trees, flowers and a bright blue sky',
    'w2': 'sunny beach with a sea horizon, palm tree at the edge and soft sand ground',
    'w3': 'desert with sand dunes, cacti at the edges and a big sun',
    'w4': 'volcano land with a smoking volcano far away, lava rivers at the edges and a dark red sky, rocky ground',
    'w5': 'glacier land with icebergs, snowy ground and a pale blue sky',
    'w6': 'floating sky island above the clouds, fluffy cloud floor, golden sunlight',
    'w7': 'cyber city at night with neon buildings far away and a glowing grid floor',
    'w8': 'deep sea floor with kelp at the edges, glowing bubbles and sandy seabed',
    'w9': 'moon surface with craters, a ringed planet and stars in a dark purple sky',
    'w10': 'dimension rift world with floating crystals, swirling portals and a pink-purple sky',
}

ICONS = {
    'icons/coin': 'shiny gold coin', 'icons/gem': 'pink faceted gem diamond', 'icons/token': 'purple hexagon crystal token',
    'icons/key': 'ancient golden key', 'icons/power': 'two crossed swords', 'icons/settings': 'grey gear cog',
    'icons/fever': 'orange fire flame', 'icons/luck': 'green four-leaf clover', 'icons/lock': 'closed padlock',
    'icons/unlock': 'open padlock', 'icons/star': 'yellow star', 'icons/trophy': 'golden trophy cup',
    'icons/news': 'red megaphone', 'icons/egg': 'white egg with spots', 'icons/fuse': 'three merging sparkles',
    'icons/enchant': 'purple crystal ball', 'icons/paw': 'pink paw print', 'icons/rebirth': 'swirling phoenix flame',
    'icons/auto': 'yellow lightning bolt', 'icons/broom': 'wooden broom', 'icons/map': 'rolled treasure map',
    'icons/warning': 'yellow warning triangle', 'icons/dice': 'white dice', 'icons/sparkle': 'yellow four-point sparkle',
    'tabs/quiz': 'pencil on a quiz paper sheet', 'tabs/shop': 'egg in a straw nest', 'tabs/pets': 'cute red backpack',
    'tabs/battle': 'sword and round shield', 'tabs/dex': 'open book with a paw mark',
    'traits/swift': 'light blue wind gust swirl', 'traits/sturdy': 'blue shield', 'traits/midas': 'golden glove hand',
    'traits/genius': 'graduation cap', 'traits/giant': 'green mountain', 'traits/berserk': 'red anger mark',
    'traits/cosmos': 'golden crown with a rainbow glow',
    'upgrades/coinMultLv': 'money bag full of coins', 'upgrades/luckLv': 'purple crystal ball amulet',
    'upgrades/multiHatchLv': 'three eggs together', 'upgrades/slotLv': 'wicker basket', 'upgrades/autoSell': 'broom with sparkles',
}

# 등급(config.js에서 읽기)
cfg = (root / 'src' / 'config.js').read_text(encoding='utf-8')
grade_of, name_of = {}, {}
for m in re.finditer(r"\['(w\d+_\d+)','([^']+)','[^']+','(\w+)'", cfg):
    grade_of[m.group(1)] = m.group(3)
    name_of[m.group(1)] = m.group(2)
relic_name = dict(re.findall(r"id: '(art_\w+)',\s+name: '([^']+)'", cfg))
assert set(PETS) == set(grade_of), set(PETS) ^ set(grade_of)
assert set(RELICS) == set(relic_name), set(RELICS) ^ set(relic_name)

items = []
code_made = set(json.loads((assets_dir / '_code_generated.json').read_text())) if (assets_dir / '_code_generated.json').exists() else set()


def add(key, group, name_ko, size, prompt, tool='pixflux', priority=2, **extra):
    f = assets_dir / f'{key}.png'
    items.append({'key': key, 'file': f'assets/{key}.png', 'group': group, 'name_ko': name_ko, 'size': size,
                  'tool': tool, 'no_background': group != '배경', 'prompt': prompt, 'priority': priority,
                  'status': ('temp' if key in code_made else 'done') if f.exists() else 'todo', **extra})


# 스타일 기준(먼저 3장 뽑아 선생님께 확인)
ANCHORS = ['w1_01', 'w1_04', 'w4_05']
for pid in sorted(PETS, key=lambda k: (int(k[1:k.index('_')]) or 99, k)):
    g = grade_of[pid]
    world = int(pid[1:pid.index('_')])
    add(f'pets/{pid}', '펫', name_of[pid], [64, 64],
        f"{STYLE['common_prompt']}, {PETS[pid]}, {STYLE['grade_flavor'][g]}",
        tool='pixflux' if pid in ANCHORS else 'bitforge(style=assets/_style/pet_anchor.png)',
        priority=0 if pid in ANCHORS else 1, grade=g, world=world)
for k, d in EGGS.items():
    add(f'eggs/{k}', '알', ('미스터리 알' if k == 'mystery' else f'{k[1:]}번 월드 알'), [64, 64],
        f"{STYLE['item_prompt']}, a big cute egg standing upright, {d}", priority=1)
for k, d in RELICS.items():
    add(f'relics/{k}', '유물', relic_name[k], [64, 64], f"{STYLE['item_prompt']}, ancient treasure relic, {d}", priority=2)
for k, d in BACKGROUNDS.items():
    add(f'bg/{k}', '배경', f'{k[1:]}번 월드 배경', [256, 256], f"{STYLE['bg_prompt']}, {d}", priority=2)
for k, d in ICONS.items():
    grp = {'icons': '아이콘', 'tabs': '탭 아이콘', 'traits': '특성 아이콘', 'upgrades': '업그레이드 아이콘'}[k.split('/')[0]]
    add(k, grp, k.split('/')[1], [32, 32], f"{STYLE['item_prompt']}, small UI icon, {d}, very simple shapes, thick outline", priority=3)
add('ui/urn', 'UI', '유물 제단 항아리', [128, 128], f"{STYLE['item_prompt']}, ancient clay treasure urn with gold trim and a soft magic glow", priority=2)
add('ui/panel', 'UI(선택)', '카드 테두리 9조각', [48, 48],
    'pixel art UI panel frame for a cute game, cream parchment fill, rounded pixel corners, dark purple 3px outline, '
    'pastel, symmetric, empty center, 16px corners, no text', priority=9, slice=16, optional=True)
add('ui/modal', 'UI(선택)', '창 테두리 9조각', [48, 48],
    'pixel art UI dialog window frame, light cream fill, pastel blue border with dark purple outline, symmetric, empty center, '
    '16px corners, no text', priority=9, slice=16, optional=True)

manifest = {
    'about': '에그 마스터 도트 그림 제작 목록 (PixelLab). key = 게임 안에서 쓰는 이름, file = 저장 위치.',
    'style': STYLE,
    'anchors': [f'pets/{a}' for a in ANCHORS],
    'assets': items,
}
(assets_dir / 'manifest.json').write_text(json.dumps(manifest, ensure_ascii=False, indent=1), encoding='utf-8')

# 사람이 보는 목록
groups = {}
for it in items:
    groups.setdefault(it['group'], []).append(it)
done = sum(1 for it in items if it['status'] == 'done')
temp = sum(1 for it in items if it['status'] == 'temp')
lines = [
    '# 에그 마스터 — PixelLab 도트 그림 제작 목록', '',
    f'전체 {len(items)}장 (필수 {sum(1 for i in items if not i.get("optional"))}장 + 선택 {sum(1 for i in items if i.get("optional"))}장) · PixelLab 완료 {done}장 · 임시 도트 {temp}장', '',
    '- ✅ PixelLab 그림 · 🟨 코드로 만든 임시 도트(PixelLab 그림으로 같은 파일명에 덮어쓰면 됨) · ⬜ 아직 없음', 
    '- 모든 그림은 **투명 배경 PNG**(배경 그림만 예외)로, 표의 크기 그대로 저장합니다.',
    '- 펫은 **왼쪽을 바라보는 옆모습**. 오른쪽을 보면 좌우 반전해서 저장합니다.',
    '- 황금·무지개·코스믹은 게임이 효과를 입히므로 **펫당 1장**이면 됩니다.',
    '- 먼저 ⭐기준 펫 3장을 뽑아 분위기를 확인한 뒤, 나머지는 기준 그림을 스타일 참고(bitforge)로 뽑습니다.',
    '- 그림을 assets/ 폴더에 넣고 `python3 build.py` 하면 게임에 바로 들어갑니다. 없는 그림은 이모지로 보입니다.', '',
    '## 공통 스타일 문구', '', '```', STYLE['common_prompt'], '```', '',
]
for grp, its in groups.items():
    lines += [f'## {grp} ({len(its)}장)', '', '| 완료 | 파일 | 이름 | 크기 | 프롬프트(추가 부분) |', '|---|---|---|---|---|']
    for it in its:
        extra = it['prompt']
        for pre in (STYLE['common_prompt'] + ', ', STYLE['item_prompt'] + ', ', STYLE['bg_prompt'] + ', '):
            extra = extra.replace(pre, '')
        star = '⭐ ' if it['key'] in manifest['anchors'] else ''
        lines.append(f"| {dict(done='✅', temp='🟨').get(it['status'], '⬜')} | `{it['file']}` | {star}{it['name_ko']} | {it['size'][0]}×{it['size'][1]} | {extra} |")
    lines.append('')
(root / 'ASSETS.md').write_text('\n'.join(lines), encoding='utf-8')
print(f'manifest: {len(items)}개 (PixelLab 완료 {done}, 임시 도트 {temp})')
for grp, its in groups.items():
    print(f'  {grp}: {len(its)}')
