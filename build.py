"""src/ 와 assets/ 를 한 개의 HTML(dist/egg-master.html)로 묶습니다.

- assets/ 아래 PNG는 'pets/w1_01' 같은 키로 ASSETS 객체에 들어갑니다 (없으면 이모지로 대체).
- assets/icons/coin.png 처럼 HUD 아이콘이 있으면 CSS 그림 아이콘을 자동으로 바꿉니다.
- assets/ui/panel.png, ui/modal.png 테두리 그림이 있으면 카드·창 테두리를 그 그림으로 바꿉니다(선택).
- assets/fonts/*.woff2 가 있으면 글꼴로 넣습니다 (예: Galmuri11.woff2 → 'Galmuri11').

사용: python3 build.py            (기본: ./assets)
      ASSET_DIR=다른폴더 python3 build.py
"""
import base64
import json
import os
from pathlib import Path

root = Path(__file__).parent
src = root / 'src'
asset_dir = Path(os.environ.get('ASSET_DIR', root / 'assets'))


def data_uri(path: Path, mime: str) -> str:
    return f'data:{mime};base64,' + base64.b64encode(path.read_bytes()).decode()


assets = {}
if asset_dir.exists():
    MIME = {'.png': 'image/png', '.webp': 'image/webp', '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4', '.ogg': 'audio/ogg', '.wav': 'audio/wav'}
    for p in sorted(q for ext in MIME for q in asset_dir.rglob('*' + ext)):
        rel = p.relative_to(asset_dir)
        if rel.parts[0].startswith('_'):          # _raw, _drafts 같은 작업 폴더는 제외
            continue
        assets[rel.with_suffix('').as_posix()] = data_uri(p, MIME[p.suffix])

extra_css = []

# 글꼴
font_dir = asset_dir / 'fonts'
if font_dir.exists():
    for f in sorted(font_dir.glob('*.woff2')):
        fam, wt = (f.stem[:-5], 700) if f.stem.endswith('-Bold') else (f.stem, 400)
        extra_css.append(
            f"@font-face{{font-family:'{fam}';src:url({data_uri(f, 'font/woff2')}) format('woff2');font-weight:{wt};font-display:swap;}}")

# 진화 장식(임시 진화 모습: 날개·왕관) — evo/<펫>_e2.png 처럼 진짜 진화 그림이 있으면 그 펫은 장식을 안 씀
for key, sel in {'fx/wing2': '.pv-wing.w2', 'fx/wing3': '.pv-wing.w3', 'fx/crown3': '.pv-crown3'}.items():
    if key in assets:
        extra_css.append(f"{sel}{{background-image:url({assets[key]});}}")

# HUD 재화 아이콘
ICON_CSS = {
    'icons/coin': '.i-coin',
    'icons/gem': '.i-gem',
    'icons/token': '.i-token',
}
for key, sel in ICON_CSS.items():
    if key in assets:
        extra_css.append(
            f"{sel}{{background:url({assets[key]}) center/contain no-repeat!important;box-shadow:none!important;"
            f"border-radius:0!important;clip-path:none!important;transform:none!important;image-rendering:pixelated;}}")

# PixelLab UI 스킨 (tools/make_ui_skin.py 가 만든 assets/ui/skin.json)
#   이름: [(선택자, 배율, 채우기, 레이아웃 테두리 px), ...]
SKIN = {
    'dwin':     [('.panel', 2, True, 22), ('.modal', 2, True, 22), ('.stage', 2, False, 20), ('.login-box', 2, True, 22), ('.tdash-box', 2, True, 22)],
    'banner':   [('.ptitle h2', 2, True, 2)],
    'dtab':     [('.card', 2, True, 4), ('.choice', 2, True, 4), ('.seg button', 1, True, 2), ('.fchip', 1, True, 2),
                 ('.res', 1, True, 2), ('.world-chip', 1, True, 2), ('.stage-cps', 1, True, 2), ('.combo-chip', 1, True, 2),
                 ('.chip', 1, True, 2), ('select.sel', 1, True, 2), ('.kv div', 1, True, 2), ('.pd-stats div', 1, True, 2),
                 ('.pd-trait', 1, True, 2), ('.ms', 1, True, 2), ('.q-explain', 1, True, 2), ('.trait-pill', 1, True, 2),
                 ('.slot', 1, True, 2), ('.dex-cell', 1, True, 2), ('.mini', 1, True, 2), ('.up-ico', 1, True, 2),
                 ('.fuse-hint span', 1, True, 2), ('.tag.tr', 1, True, 1)],
    'dtab_on':  [('.seg button.on', 1, True, 2), ('.fchip.on', 1, True, 2)],
    'dibtn':    [('.icon-btn', 1, True, 2), ('.modal-x', 1, True, 2), ('.wc-btn', 1, True, 2)],
    'btn_green': [('.btn', 2, True, 4), ('.choice.right', 2, True, 4)],
    'btn_blue':  [('.btn-blue', 2, True, 4)],
    'btn_orange': [('.btn-orange', 2, True, 4)],
    'btn_pink':  [('.btn-pink', 2, True, 4)],
    'btn_purple': [('.btn-purple', 2, True, 4)],
    'btn_red':   [('.btn-red', 2, True, 4), ('.choice.wrong', 2, True, 4)],
    'btn_gray':  [('.btn-gray', 2, True, 4)],
    'btn_white': [('.btn-white', 2, True, 4)],
    'woodtab':  [('.tab', 2, True, 4)],
    'woodtab_on': [('.tab.on', 2, True, 4)],
    'woodbar':  [('.tabs', 2, True, 8)],
    'bar':      [('.bar', 1, True, 3)],
    'card_common': [('.pcard.g-common', 2, True, 4), ('.reveal.g-common', 2, True, 4), ('.slot.g-common', 1, True, 2), ('.mini.g-common', 1, True, 2), ('.dex-cell.g-common', 1, True, 2)],
    'card_rare': [('.pcard.g-rare', 2, True, 4), ('.reveal.g-rare', 2, True, 4), ('.slot.g-rare', 1, True, 2), ('.mini.g-rare', 1, True, 2), ('.dex-cell.g-rare', 1, True, 2)],
    'card_epic': [('.pcard.g-epic', 2, True, 4), ('.reveal.g-epic', 2, True, 4), ('.slot.g-epic', 1, True, 2), ('.mini.g-epic', 1, True, 2), ('.dex-cell.g-epic', 1, True, 2)],
    'card_legendary': [('.pcard.g-legendary', 2, True, 4), ('.reveal.g-legendary', 2, True, 4), ('.slot.g-legendary', 1, True, 2), ('.mini.g-legendary', 1, True, 2), ('.dex-cell.g-legendary', 1, True, 2)],
    'card_mythic': [('.pcard.g-mythic', 2, True, 4), ('.reveal.g-mythic', 2, True, 4), ('.slot.g-mythic', 1, True, 2), ('.mini.g-mythic', 1, True, 2), ('.dex-cell.g-mythic', 1, True, 2)],
}
skin_path = asset_dir / 'ui' / 'skin.json'
UI_SKIN = False   # True: PixelLab 나무·금속 틀(예전), False: 깔끔한 기본 테마
if UI_SKIN and skin_path.exists():
    skin = json.loads(skin_path.read_text(encoding='utf-8'))
    order = list(SKIN)
    rules = []
    for name in order:
        key = 'ui/' + name
        if key not in assets or name not in skin:
            continue
        t, r, b, l = skin[name]['slice']
        for sel, k, fill, bw in SKIN[name]:
            rules.append(
                f"{sel}{{border:{bw}px solid transparent!important;"
                f"border-image:url({assets[key]}) {t} {r} {b} {l}{' fill' if fill else ''} / {t*k}px {r*k}px {b*k}px {l*k}px stretch!important;"
                f"{'background:none!important;' if fill else ''}box-shadow:none!important;image-rendering:pixelated;}}")
    # 같은 그림을 여러 번 넣지 않도록 CSS 변수로 한 번만 정의
    extra_css.append('/* PixelLab UI 스킨 */')
    extra_css.extend(rules)
    # 작은 화면(폰 세로·낮은 가로)에서는 두꺼운 틀을 1배로 줄여 공간 확보
    COMPACT = {
        'dwin': [('.panel', 1, True, 12), ('.modal', 1, True, 12), ('.stage', 1, False, 10), ('.tdash-box', 1, True, 12)],
        'woodbar': [('.tabs', 1, True, 6)],
        'woodtab': [('.tab', 1, True, 3)], 'woodtab_on': [('.tab.on', 1, True, 3)],
        'banner': [('.ptitle h2', 1, True, 2)],
        'dtab': [('.card', 1, True, 3), ('.choice', 1, True, 3)],
    }
    for g in ['common', 'rare', 'epic', 'legendary', 'mythic']:
        COMPACT[f'card_{g}'] = [(f'.pcard.g-{g}', 1, True, 3), (f'.reveal.g-{g}', 1, True, 3)]
    comp = []
    for name, rows in COMPACT.items():
        key = 'ui/' + name
        if key not in assets or name not in skin:
            continue
        t, r, b_, l = skin[name]['slice']
        for sel, k, fill, bw in rows:
            comp.append(f"{sel}{{border-width:{bw}px!important;border-image-width:{t*k}px {r*k}px {b_*k}px {l*k}px!important;}}")
    # 작은 버튼·칩은 어디서나 1배 틀(글씨가 틀 위로 튀어나오지 않게)
    if 'ui/btn_green' in assets:
        t_, r_, b2, l_ = skin['btn_green']['slice']
        extra_css.append(f".btn.sm{{border-width:2px!important;border-image-width:{t_}px {r_}px {b2}px {l_}px!important;}}")
        comp.append(f".btn{{border-width:2px!important;border-image-width:{t_}px {r_}px {b2}px {l_}px!important;}}")
    if 'ui/dtab' in assets:
        t_, r_, b2, l_ = skin['dtab']['slice']
        extra_css.append(f".fever{{border:2px solid transparent!important;border-image:url({assets['ui/dtab']}) {t_} {r_} {b2} {l_} fill / {t_}px {r_}px {b2}px {l_}px stretch!important;background:none!important;box-shadow:none!important;image-rendering:pixelated;}}")
    extra_css.append('@media (max-width: 600px), (orientation: landscape) and (max-height: 620px) {' + ''.join(comp) + '}')
    # 낮은 가로 화면: 왼쪽 세로 메뉴는 나무 바 대신 금속 틀
    if 'ui/dwin' in assets:
        t, r, b_, l = skin['dwin']['slice']
        extra_css.append(f"@media (orientation: landscape) and (max-height: 620px) and (min-width: 600px) {{.tabs{{border-image:url({assets['ui/dwin']}) {t} {r} {b_} {l} fill / {t}px {r}px {b_}px {l}px stretch!important;}}}}")
    if 'ui/bgtile' in assets:
        extra_css.append(f"body{{background-image:radial-gradient(ellipse at 50% 40%, rgba(80,95,140,.18), rgba(0,0,0,.55) 100%),url({assets['ui/bgtile']})!important;background-size:100% 100%,64px 64px!important;background-attachment:fixed;image-rendering:pixelated;}}")
    extra_css.append('.btn:active:not(:disabled),.choice:active:not(:disabled),.icon-btn:active,.wc-btn:active,.tab:active{box-shadow:none!important;transform:translateY(2px);}')

# ---------- 도트 UI 틀(v4): assets/pixui/*.png 를 9칸 늘이기로 입힘 ----------
PIXUI = {
    # 이름: [(선택자, 배율, 가운데 채움)]
    'panel': [('.panel', 2, True)],
    'modal': [('.modal', 2, True), ('.login-box', 2, True), ('.tdash-box', 2, True)],
    'stage': [('.stage', 2, False)],
    'card': [('.card', 2, True)],
    'cell': [('.kv div', 2, True), ('.pd-stats div', 2, True), ('.pd-trait', 2, True), ('.ms', 2, True), ('.q-explain', 2, True), ('.dex-cell', 1, True)],
    'choice': [('.choice', 2, True)],
    'choice_hover': [('.choice:hover:not(:disabled)', 2, True)],
    'choice_right': [('.choice.right', 2, True)],
    'choice_wrong': [('.choice.wrong', 2, True)],
    'btn_green': [('.btn', 2, True)], 'btn_green_p': [('.btn:active:not(:disabled)', 2, True)],
    'btn_blue': [('.btn.btn-blue', 2, True)], 'btn_blue_p': [('.btn.btn-blue:active:not(:disabled)', 2, True)],
    'btn_orange': [('.btn.btn-orange', 2, True)], 'btn_orange_p': [('.btn.btn-orange:active:not(:disabled)', 2, True)],
    'btn_pink': [('.btn.btn-pink', 2, True)], 'btn_pink_p': [('.btn.btn-pink:active:not(:disabled)', 2, True)],
    'btn_purple': [('.btn.btn-purple', 2, True)], 'btn_purple_p': [('.btn.btn-purple:active:not(:disabled)', 2, True)],
    'btn_red': [('.btn.btn-red', 2, True)], 'btn_red_p': [('.btn.btn-red:active:not(:disabled)', 2, True)],
    'btn_gray': [('.btn.btn-gray', 2, True), ('.btn.btn-white', 2, True), ('.kp', 2, True)],
    'btn_gray_p': [('.btn.btn-gray:active:not(:disabled)', 2, True), ('.btn.btn-white:active:not(:disabled)', 2, True), ('.kp:active', 2, True)],
    'btn_gold': [('.kp.kp-ok', 2, True), ('.btn.btn-gold', 2, True)], 'btn_gold_p': [('.kp.kp-ok:active', 2, True)],
    'chip': [('.res', 2, True), ('.fever', 2, True), ('.chip', 2, True), ('.world-chip', 2, True), ('.stage-cps', 2, True),
             ('.icon-btn', 2, True), ('.modal-x', 2, True), ('.fchip', 2, True), ('.toast', 2, True)],
    'chip_on': [('.fchip.on', 2, True)],
    'inset': [('.lg-f input', 2, True), ('.seg', 2, True), ('.slot', 2, True), ('.modal input[type=password]', 2, True)],
    'tab_on': [('.tab.on', 2, True), ('.seg button.on', 2, True)],
    'bar': [('.tabs', 2, True)],
    'hudbar': [('.hud', 2, True)],
}
for g in ['common', 'rare', 'epic', 'legendary', 'mythic']:
    PIXUI['g_' + g] = [(f'.pcard.g-{g}', 2, True), (f'.reveal.g-{g}', 2, True), (f'.mini.g-{g}', 1, True), (f'.slot.g-{g}', 1, True), (f'.dex-cell.g-{g}', 1, True)]
pix_meta = asset_dir / 'pixui' / 'pixui.json'
PIXUI_ON = False   # v4 어두운 틀 — v5 밝은 스킨(아래)으로 바뀌어 끔
if PIXUI_ON and pix_meta.exists():
    pm = json.loads(pix_meta.read_text(encoding='utf-8'))
    extra_css.append('/* 도트 UI 틀 */')
    small = []
    for name, rows in PIXUI.items():
        key = 'pixui/' + name
        if key not in assets or name not in pm:
            continue
        t, r, b_, l = pm[name]['slice']
        for sel, k, fl in rows:
            if k > 1:   # 작은 화면에서는 틀을 1배로(글씨·아이콘이 틀 밖으로 안 나가게)
                small.append(f"{sel}{{border-width:{t}px {r}px {b_}px {l}px!important;border-image-width:{t}px {r}px {b_}px {l}px!important;}}")
            w = f'{t*k}px {r*k}px {b_*k}px {l*k}px'
            extra_css.append(
                f"{sel}{{border-style:solid!important;border-color:transparent!important;border-width:{w}!important;"
                f"border-image:url({assets[key]}) {t} {r} {b_} {l}{' fill' if fl else ''} / {w} {'round' if name in ('panel', 'modal', 'stage') else 'stretch'}!important;"
                f"{'background:none!important;' if fl else ''}box-shadow:none!important;image-rendering:pixelated;}}")
    extra_css.append('@media (max-width: 820px), (orientation: landscape) and (max-height: 620px) {' + ''.join(small) + '}')

# ---------- v5 밝은 스킨 4종(설정에서 고름): assets/skin/s1~s4 (tools/make_skins.py) ----------
skin5 = []
sk_meta_p = asset_dir / 'skin' / 'meta.json'
if sk_meta_p.exists():
    sm = json.loads(sk_meta_p.read_text(encoding='utf-8'))
    SKIN5 = {   # 조각: [(선택자, 테두리 두께 px, 가운데 채움)]
        'top': [('.topbar', 6, True)], 'dock': [('.dock', 8, True)],
        'win_o': [('.panel::after', 14, False)],
        'win': [('.modal', 14, True), ('.login-box', 14, True), ('.tdash-box', 14, True), ('.stage', 12, False)],

        'btn': [('.world-chip', 4, True), ('.stage-cps', 4, True)],
        'ib1': [('.icon-btn', 1, True), ('.side-btn .sb-ico', 1, True), ('.tb-ava', 1, True), ('.modal-x', 1, True), ('.back-btn', 1, True)],
        'big': [('.tab.tab-big', 1, True)],
    }
    small = []
    for k, m in sm.items():
        sc = m['scale']
        for piece, rows in SKIN5.items():
            key = f'skin/s{k}/{piece}'
            if key not in assets: continue
            t, r, b_, l = m[piece]['slice']
            for sel, bw, fl in rows:
                iw = f'{round(t*sc)}px {round(r*sc)}px {round(b_*sc)}px {round(l*sc)}px'
                skin5.append(f"body.sk{k} {sel}{{border-style:solid!important;border-color:transparent!important;border-width:{bw}px!important;"
                             f"border-image:url({assets[key]}) {t} {r} {b_} {l}{' fill' if fl else ''} / {iw} stretch!important;"
                             f"{'background:none!important;' if fl else ''}box-shadow:none!important;image-rendering:pixelated;}}")
                if piece in ('win', 'win_o', 'top', 'dock', 'card', 'ans1') and sc > 1:
                    s2 = max(1, sc / 2)
                    small.append(f"body.sk{k} {sel}{{border-image-width:{round(t*s2)}px {round(r*s2)}px {round(b_*s2)}px {round(l*s2)}px!important;}}")
        # 메뉴 화면 틀 두께(내용이 틀 밑으로 안 들어가게)
        if 'band' in m.get('win_o', {}):
            bt_, br_, bb_, bl_ = (round(v * sc) for v in m['win_o']['band'])
            skin5.append(f"body.sk{k} .panel{{--fbt:{bt_}px;--fbr:{br_}px;--fbb:{bb_}px;--fbl:{bl_}px;}}")
            s2_ = max(1, sc / 2)
            small.append(f"body.sk{k} .panel{{--fbt:{round(m['win_o']['band'][0] * s2_)}px;--fbr:{round(m['win_o']['band'][1] * s2_)}px;--fbb:{round(m['win_o']['band'][2] * s2_)}px;--fbl:{round(m['win_o']['band'][3] * s2_)}px;}}")
        # 막대 양끝 장식 위에 글자·버튼이 올라가지 않게 안쪽 여백 = 끝 장식 너비
        for piece, sel in (('top', '.topbar'), ('dock', '.dock')):
            t, r, b_, l = m[piece]['slice']
            pl, pr = max(14, round(l * sc) - 8), max(14, round(r * sc) - 8)
            pv = max(4, round(t * sc * 0.55) - 8) if piece == 'dock' else 4
            skin5.append(f"body.sk{k} {sel}{{padding-left:{pl}px!important;padding-right:{pr}px!important;padding-top:{pv}px!important;padding-bottom:{pv}px!important;}}")
            s2 = max(1, sc / 2)
            small.append(f"body.sk{k} {sel}{{padding-left:{max(8, round(l * s2) - 6)}px!important;padding-right:{max(8, round(r * s2) - 6)}px!important;padding-top:{max(2, round(t * s2 * 0.55) - 8) if piece == 'dock' else 2}px!important;padding-bottom:{max(2, round(t * s2 * 0.55) - 8) if piece == 'dock' else 2}px!important;}}")
    skin5.append('@media (max-width: 700px), (orientation: landscape) and (max-height: 620px) {' + ''.join(small) + '}')

# 꾸밈 조각(픽셀랩 키트 → tools/slice_decor.py): CSS 변수 --u2-<이름> 으로 (skin.css가 border-image/배경으로 씀)
u2 = [f"--u2-{k.split('/')[1]}:url({v})" for k, v in assets.items() if k.startswith('ui2/')] + [f"--o-{k.split('/')[1]}:url({v})" for k, v in assets.items() if k.startswith('obj/')] + [f"--m-{k.split('/')[1]}:url({v})" for k, v in assets.items() if k.startswith('mode/')] + [f"--e-{k.split('/')[1]}:url({v})" for k, v in assets.items() if k.startswith('elbg/')]
if u2: skin5.append(':root{' + ';'.join(u2) + '}')
# 메뉴 화면 배경 그림: assets/scene/<화면>.png (tools/pixelize.py 로 제미나이 그림을 도트로)
for f in sorted((asset_dir / 'scene').glob('*.png')) if (asset_dir / 'scene').exists() else []:
    k = 'scene/' + f.stem
    if k in assets: skin5.append(f".pscene.sc-{f.stem}{{background-image:url({assets[k]})!important;}}")

html = (src / 'index.html').read_text(encoding='utf-8')
css = (src / 'style.css').read_text(encoding='utf-8') + '\n/* ===== assets ===== */\n' + '\n'.join(extra_css)
css += '\n/* ===== v5 스킨 ===== */\n' + (src / 'skin.css').read_text(encoding='utf-8') + '\n' + '\n'.join(skin5)
# 폰 화면(12/10): 제미나이 아이콘 assets/ico2/ → --i2-<이름>, 막대·단추 틀 assets/mob/ → --mb-<이름>, 그 뒤 src/mobile.css
mob_vars = [f"--i2-{k.split('/')[1]}:url({v})" for k, v in assets.items() if k.startswith('ico2/')] + [f"--mb-{k.split('/')[1]}:url({v})" for k, v in assets.items() if k.startswith('mob/')] + [f"--u3-{k.split('/')[1]}:url({v})" for k, v in assets.items() if k.startswith('ui3/')]
if mob_vars: css += '\n:root{' + ';'.join(mob_vars) + '}'
if (src / 'mobile.css').exists(): css += '\n/* ===== 폰 화면 ===== */\n' + (src / 'mobile.css').read_text(encoding='utf-8')
if (src / 'look.css').exists(): css += '\n/* ===== 안쪽 칸 새 디자인 ===== */\n' + (src / 'look.css').read_text(encoding='utf-8')
# 걷기 시트: 3줄(S·E·N) × 칸 수
sprite_cols = {}
walk_dir = asset_dir / 'walk'
if walk_dir.exists():
    from PIL import Image
    for f in sorted(walk_dir.glob('*.png')):
        w, h = Image.open(f).size
        sprite_cols[f.stem] = max(1, round(w / (h / 3)))
sprite_rows = {}
if (walk_dir / 'rows.json').exists():
    sprite_rows = json.loads((walk_dir / 'rows.json').read_text())
# 움직임 띠(2·3단계): anim/<키>.png + meta.json {키: [프레임 수, 칸/정지그림 비율]}
anim_meta = {}
if (asset_dir / 'anim' / 'meta.json').exists():
    anim_meta = {k: v for k, v in json.loads((asset_dir / 'anim' / 'meta.json').read_text()).items() if f'anim/{k}' in assets}
side_meta = {}
if (asset_dir / 'side' / 'meta.json').exists():
    side_meta = {k: v for k, v in json.loads((asset_dir / 'side' / 'meta.json').read_text()).items() if f'side/{k}' in assets}
idle_meta = {}
if (asset_dir / 'idle' / 'meta.json').exists():
    idle_meta = {k: v for k, v in json.loads((asset_dir / 'idle' / 'meta.json').read_text()).items() if f'idle/{k}' in assets}
# 머리 꼭대기 위치(왕관 자리): {그림키: [x비율, y비율, 칸 크기px]}
head = {}
def _head(im):
    import numpy as _np
    a = _np.array(im.convert('RGBA'))[..., 3] > 100
    ys = _np.nonzero(a.any(1))[0]
    if not len(ys): return None
    top = int(ys[0]); band = a[top:top + 4]
    xs = _np.nonzero(band.any(0))[0]
    return [round((xs.min() + xs.max() + 1) / 2 / a.shape[1], 4), round(top / a.shape[0], 4), a.shape[1]]
from PIL import Image as _I
for sub in ['pets', 'evo', 'face']:
    for f in sorted((asset_dir / sub).glob('*.png')):
        h = _head(_I.open(f))
        if h: head[f'{sub}/{f.stem}'] = h
for f in sorted((asset_dir / 'walk').glob('*.png')):
    im = _I.open(f); c = im.height // 3
    h = _head(im.crop((0, 0, c, c)))
    if h: head[f'walk/{f.stem}'] = h
for sub in ['anim', 'idle', 'side']:
    for f in sorted((asset_dir / sub).glob('*.png')):
        im = _I.open(f); c = im.height
        h = _head(im.crop((0, 0, c, c)))
        if h: head[f'{sub}/{f.stem}'] = h
import hashlib as _hl
BUILD_ID = None  # 아래에서 코드·그림 내용으로 정함
scripts = [f'/* ===== assets ({len(assets)}) ===== */\nconst ASSETS = {json.dumps(assets)};\nconst SPRITE_COLS = {json.dumps(sprite_cols)};\nconst SPRITE_ROWS = {json.dumps(sprite_rows)};\nconst ANIM_META = {json.dumps(anim_meta)};\nconst IDLE_META = {json.dumps(idle_meta)};\nconst SIDE_META = {json.dumps(side_meta)};\nconst HEAD = {json.dumps(head)};']
for name in ['config.js', 'questions.js', 'engine.js', 'content.js', 'auth.js', 'ui.js', 'ui2.js', 'plaza_map.js', 'ui3.js', 'ui4.js', 'ui5.js']:
    code = (src / name).read_text(encoding='utf-8')
    scripts.append(f'/* ===== {name} ===== */\n{code}')
js = '\n'.join(scripts).replace('</script', '<\\/script')
BUILD_ID = _hl.sha1((js + css).encode('utf-8')).hexdigest()[:10]
js = f"const BUILD_ID = '{BUILD_ID}';\n" + js
out = html.replace('/*__STYLE__*/', css).replace('/*__SCRIPTS__*/', js)
(root / 'dist').mkdir(exist_ok=True)
(root / 'dist' / 'egg-master.html').write_text(out, encoding='utf-8')
(root / 'dist' / 'version.json').write_text(json.dumps({'v': BUILD_ID}), encoding='utf-8')
print(f'built dist/egg-master.html — {len(out) / 1024:.0f} KB, 그림 {len(assets)}개, 추가 CSS {len(extra_css)}개')
