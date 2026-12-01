# 영어 기초 — 알파벳을 막 익히는(가끔 까먹는) 아이용 문제 은행
#  1단계 '알파벳': 대문자·소문자 짝, 순서(앞·뒤·빈칸), 읽는 소리, 대문자/소문자 구별
#  2단계 '첫 낱말': 그림 낱말의 첫 글자·빈칸 글자, 그림 ↔ 낱말
# 형식: (단계, 문제, 정답, 오답1, 오답2, 오답3, 해설)
import random

ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'
abc = ABC.lower()
NAME = dict(zip(ABC, ['에이', '비', '씨', '디', '이', '에프', '쥐', '에이치', '아이', '제이', '케이', '엘', '엠',
                      '엔', '오', '피', '큐', '알', '에스', '티', '유', '브이', '더블유', '엑스', '와이', '지']))
# 헷갈리기 쉬운 글자(오답에 섞어요)
LOOK = {
    'a': 'eod', 'b': 'dpq', 'c': 'eoa', 'd': 'bpq', 'e': 'cao', 'f': 'tjk', 'g': 'qpy', 'h': 'nkb', 'i': 'jtr',
    'j': 'igy', 'k': 'hxf', 'l': 'tif', 'm': 'nwu', 'n': 'mhu', 'o': 'cae', 'p': 'qbd', 'q': 'pgd', 'r': 'nvt',
    's': 'zce', 't': 'fli', 'u': 'vnw', 'v': 'uwy', 'w': 'mvu', 'x': 'kyz', 'y': 'vgj', 'z': 'sxn',
}
LOOK_UP = {
    'A': 'HRV', 'B': 'DPR', 'C': 'GOQ', 'D': 'BOP', 'E': 'FBH', 'F': 'EPT', 'G': 'CQO', 'H': 'NAK', 'I': 'JTL',
    'J': 'ILU', 'K': 'XHR', 'L': 'TJE', 'M': 'NWH', 'N': 'MHZ', 'O': 'QCD', 'P': 'RBF', 'Q': 'OGC', 'R': 'PBK',
    'S': 'ZCG', 'T': 'IFL', 'U': 'VJO', 'V': 'UWY', 'W': 'MVN', 'X': 'KYZ', 'Y': 'VXT', 'Z': 'SNX',
}
# 그림 낱말: (영어, 뜻, 그림)
WORDS = [
    ('apple', '사과', '🍎'), ('ant', '개미', '🐜'), ('bag', '가방', '🎒'), ('ball', '공', '⚽'), ('banana', '바나나', '🍌'),
    ('bear', '곰', '🐻'), ('bird', '새', '🐦'), ('book', '책', '📖'), ('bus', '버스', '🚌'), ('cat', '고양이', '🐱'),
    ('car', '자동차', '🚗'), ('cake', '케이크', '🎂'), ('cow', '소', '🐮'), ('cup', '컵', '🥤'), ('dog', '개', '🐶'),
    ('duck', '오리', '🦆'), ('door', '문', '🚪'), ('egg', '달걀', '🥚'), ('elephant', '코끼리', '🐘'), ('eye', '눈', '👁️'),
    ('fish', '물고기', '🐟'), ('fox', '여우', '🦊'), ('frog', '개구리', '🐸'), ('flower', '꽃', '🌸'), ('girl', '여자아이', '👧'),
    ('goat', '염소', '🐐'), ('grape', '포도', '🍇'), ('hat', '모자', '🎩'), ('hand', '손', '✋'), ('horse', '말', '🐴'),
    ('house', '집', '🏠'), ('ice cream', '아이스크림', '🍦'), ('juice', '주스', '🧃'), ('jet', '제트기', '✈️'),
    ('kite', '연', '🪁'), ('king', '왕', '🤴'), ('key', '열쇠', '🔑'), ('lion', '사자', '🦁'), ('leg', '다리', '🦵'),
    ('lemon', '레몬', '🍋'), ('milk', '우유', '🥛'), ('moon', '달', '🌙'), ('monkey', '원숭이', '🐵'), ('nose', '코', '👃'),
    ('nut', '땅콩', '🥜'), ('net', '그물', '🥅'), ('orange', '오렌지', '🍊'), ('owl', '부엉이', '🦉'), ('pig', '돼지', '🐷'),
    ('pen', '펜', '🖊️'), ('pizza', '피자', '🍕'), ('queen', '여왕', '👸'), ('rabbit', '토끼', '🐰'), ('rain', '비', '🌧️'),
    ('ring', '반지', '💍'), ('robot', '로봇', '🤖'), ('sun', '해', '☀️'), ('star', '별', '⭐'), ('snake', '뱀', '🐍'),
    ('sock', '양말', '🧦'), ('tiger', '호랑이', '🐯'), ('tree', '나무', '🌳'), ('train', '기차', '🚆'), ('tomato', '토마토', '🍅'),
    ('umbrella', '우산', '☂️'), ('van', '승합차', '🚐'), ('violin', '바이올린', '🎻'), ('water', '물', '💧'),
    ('watch', '손목시계', '⌚'), ('box', '상자', '📦'), ('yo-yo', '요요', '🪀'), ('zebra', '얼룩말', '🦓'),
]
# 그림이 서로 헷갈리는 낱말끼리는 오답 보기로 함께 내지 않아요(우유 ↔ 컵, 새 ↔ 오리, 소녀 ↔ 여왕 …)
CONFUSE = [{'cup', 'milk', 'juice', 'water'}, {'cat', 'tiger', 'lion'}, {'bird', 'duck', 'owl'}, {'car', 'van', 'bus', 'train', 'jet'},
           {'girl', 'queen', 'king'}, {'hat', 'king'}, {'horse', 'zebra', 'goat'}, {'rain', 'umbrella', 'water'}, {'house', 'door'},
           {'lemon', 'banana', 'orange', 'sun', 'star'}, {'apple', 'tomato'}, {'net', 'ball'}, {'flower', 'tree'}, {'dog', 'fox'}]


def clash(a, b):
    return any(a in g and b in g for g in CONFUSE)

# 가운데 글자 빈칸(세 글자 낱말)
CVC = ['cat', 'dog', 'pig', 'sun', 'bus', 'hat', 'cup', 'pen', 'box', 'fox', 'bag', 'net', 'leg', 'jet', 'nut', 'van',
       'cow', 'ant', 'egg', 'owl', 'key', 'car']


SAME = set('COSVWXZUPKJY')   # 대문자·소문자 모양이 거의 같은 글자(구별 문제에서 뺌)


def josa(word):
    ch = word[-1]
    if '가' <= ch <= '힣':
        return '을' if (ord(ch) - 0xAC00) % 28 else '를'
    return '를'


def build(rng):
    out = []
    add = lambda *r: out.append(r)

    def pick(correct, pool, n=3, avoid=()):
        pool = [x for x in dict.fromkeys(pool) if x != correct and x not in avoid]
        return rng.sample(pool, n)

    def snippet(i, up=True):
        s = ABC if up else abc
        a, b = max(0, i - 2), min(26, i + 3)
        return ' '.join(s[a:b])

    # ---------- 1단계: 알파벳 ----------
    for i, L in enumerate(ABC):
        l = L.lower()
        near = list(LOOK[l]) + [x for x in abc if x != l]
        ds = list(dict.fromkeys(LOOK[l][:2] + ''.join(rng.sample([x for x in abc if x not in LOOK[l] + l], 4))))[:3]
        add(1, f'대문자 {L}의 소문자는?', l, *ds, f'{L}({NAME[L]}) ↔ {l}')
        dsU = list(dict.fromkeys(LOOK_UP[L][:2] + ''.join(rng.sample([x for x in ABC if x not in LOOK_UP[L] + L], 4))))[:3]
        add(1, f'소문자 {l}의 대문자는?', L, *dsU, f'{l} ↔ {L}({NAME[L]})')
        # 짝 맞는 것 고르기
        wrong = []
        for _ in range(20):
            a = rng.choice(ABC); b = rng.choice(LOOK[a.lower()])
            if a in 'IL' or b in 'il': continue
            p = a + b
            if p not in wrong: wrong.append(p)
            if len(wrong) == 3: break
        add(1, '대문자와 소문자 짝이 맞는 것은?', L + l, *wrong, f'{L}의 소문자는 {l}')
        # 읽는 소리
        GZ = {'G': ('Z',), 'Z': ('G',)}.get(L, ())
        others = pick(L, list(LOOK_UP[L]) + list(ABC), avoid=GZ)
        add(1, f"소리가 '{NAME[L]}'인 글자는?", L, *others, f'{L} = {NAME[L]}')
        on = pick(NAME[L], [NAME[x] for x in LOOK_UP[L]] + list(NAME.values()), avoid=tuple(NAME[x] for x in GZ))
        add(1, f'{L} 읽는 소리는?', NAME[L], *on, f'{L} = {NAME[L]}')
        # 다음 · 앞
        if i < 25:
            nx = ABC[i + 1]
            add(1, f'{L} 다음에 오는 글자는?', nx, *pick(nx, [ABC[i - 1] if i else 'Z', ABC[(i + 2) % 26], ABC[(i + 3) % 26]] + list(ABC), avoid=(L,)), snippet(i + 1))
            add(1, f'{l} 다음에 오는 글자는?', nx.lower(), *pick(nx.lower(), [abc[i - 1] if i else 'z', abc[(i + 2) % 26]] + list(LOOK[nx.lower()]) + list(abc), avoid=(l,)), snippet(i + 1, False))
        if i > 0:
            pv = ABC[i - 1]
            add(1, f'{L} 앞에 오는 글자는?', pv, *pick(pv, [ABC[(i + 1) % 26], ABC[i - 2] if i > 1 else 'Z', ABC[(i + 2) % 26]] + list(ABC), avoid=(L,)), snippet(i - 1))
    # 빈칸 채우기(네 글자 중 하나)
    for st in range(0, 23):
        for up in (True, False):
            s = ABC if up else abc
            seg = list(s[st:st + 4]); k = rng.randrange(4); ans = seg[k]; seg[k] = '□'
            look = LOOK[ans.lower()] if not up else LOOK_UP[ans]
            add(1, '□에 들어갈 글자는?  ' + ' '.join(seg), ans, *pick(ans, list(look) + list(s), avoid=tuple(x for x in seg if x != '□')), ' '.join(s[st:st + 4]))
    # 대문자 · 소문자 구별
    OK = [x for x in ABC if x not in SAME and x not in 'IL']
    for L in OK:
        add(1, '다음 중 대문자는?', L, *rng.sample([x.lower() for x in OK if x != L], 3), f'대문자 {L} · 소문자 {L.lower()}')
        l = L.lower()
        add(1, '다음 중 소문자는?', l, *rng.sample([x for x in OK if x != L], 3), f'소문자 {l} · 대문자 {L}')
    add(1, '알파벳의 첫 번째 글자는?', 'A', 'B', 'Z', 'O', 'A B C D …')
    add(1, '알파벳의 마지막 글자는?', 'Z', 'Y', 'X', 'A', '… W X Y Z')
    add(1, '알파벳은 모두 몇 글자일까요?', '26', '24', '20', '30', 'A부터 Z까지 26글자')

    # ---------- 2단계: 첫 낱말 ----------
    seen = set(); words = []
    for w in WORDS:
        if w[0] in seen: continue
        seen.add(w[0]); words.append(w)
    for en, ko, pic in words:
        f = en[0]
        add(2, f'{pic} {en} — 첫 글자는?', f, *pick(f, list(LOOK[f]) + list(abc)), f'{en}의 첫 글자: {f}({NAME[f.upper()]})')
        add(2, f'{pic} {ko} — 첫 글자는?  □{en[1:]}', f, *pick(f, list(LOOK[f]) + list(abc)), en)
        # 그림 → 낱말 (첫 글자가 다른 낱말로)
        ow = [w for w in words if w[0][0] != f and not clash(w[0], en)]
        ds = rng.sample(ow, 3)
        add(2, f'{pic} {ko}{josa(ko)} 영어로 하면?', en, *[d[0] for d in ds], f'{pic} {en}')
        ds2 = rng.sample([w for w in words if w[0] != en and w[2] != pic and not clash(w[0], en)], 3)
        add(2, f'{en} — 어떤 그림일까요?', pic, *[d[2] for d in ds2], f'{en} = {pic} {ko}')
    for en in CVC:
        w = next(x for x in words if x[0] == en)
        mid = en[1]
        add(2, f'{w[2]} {en[0]} □ {en[2]} — □에 들어갈 글자는?', mid, *pick(mid, list(LOOK[mid]) + list(abc)), en)
        up = en.upper()
        bad = up[0] + LOOK_UP[up[1]][0] + up[2:]
        add(2, f'{w[2]} {en} — 대문자로 쓰면?', up, up[0] + up[1:].lower(), en[0] + up[1:], bad, f'{en} → {up}')
    return out
