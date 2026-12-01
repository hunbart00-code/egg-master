"""문제 은행 만들기: tools/qbank_alpha.py → src/questions.js
   python3 tools/make_questions.py
   지금은 알파벳을 막 익히는 아이용 영어 문제만 넣어요(1단계 알파벳 · 2단계 첫 낱말).
   예전 3~5학년 영어·수학·사회·과학 은행(tools/qbank_english·math·social·science.py)은 남겨 두었고 쓰지 않아요.
   형식: { s: 과목, g: 단계, q: 문제, c: [정답, 오답, 오답, 오답], a: 0, e: 해설 }  (게임이 보기 순서를 섞어요)"""
import json, random, sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parent))
from qbank_alpha import build
from qbank_english import WORDS   # 3~5학년 교과서 낱말(조금씩 섞기)

rng = random.Random(20261201)
out = []

def add(subj, row):
    g, q, *choices, e = row
    c = [str(x).strip() for x in choices]
    assert len(c) == 4, (subj, q)
    assert len(set(c)) == 4, ('보기 중복', subj, q, c)
    assert all(c), ('빈 보기', subj, q)
    out.append({'s': subj, 'g': g, 'q': q, 'c': c, 'a': 0, **({'e': e} if e else {})})

for r in build(rng): add('영어', r)

def josa(word):
    ch = word.rstrip(')').rstrip()[-1]
    if '가' <= ch <= '힣':
        return '을' if (ord(ch) - 0xAC00) % 28 else '를'
    if ch.isdigit():
        return '을' if ch in '013678' else '를'
    return '를'

# 3~5학년 낱말 — 단계 13·14·15 (예전 저장의 3·4·5학년 설정과 겹치지 않게 번호를 따로 씀)
# 낱말 하나에 한 문제(뜻 고르기 / 영어 고르기 번갈아), 오답은 같은 주제에서
for g, topics in WORDS.items():
    lv = 10 + g
    for topic, words in topics.items():
        if topic == '과거형':
            continue
        for i, (en, ko) in enumerate(words):
            ds = rng.sample([w for w in words if w[0] != en and not {en, w[0]} in ({'small', 'short'}, {'big', 'tall'})], 3)
            if topic == '숫자':
                add('영어', (lv, f"'{en}' — 숫자로 쓰면?", ko, *[d[1] for d in ds], f'{en} = {ko}'))
            elif i % 2 == 0:
                add('영어', (lv, f"'{en}'의 뜻은?", ko, *[d[1] for d in ds], f'{en} = {ko}'))
            else:
                add('영어', (lv, f"'{ko}'{josa(ko)} 영어로 하면?", en, *[d[0] for d in ds], f'{ko} = {en}'))

seen, uniq = set(), []
for x in out:
    k = (x['s'], x['q'], x['c'][0])
    if k in seen: continue
    seen.add(k); uniq.append(x)
uniq.sort(key=lambda x: x['g'])
lines = [json.dumps(x, ensure_ascii=False, separators=(',', ':')) for x in uniq]
body = ',\n'.join('  ' + l for l in lines)
js = f"""/* =========================================================
   퀴즈 문제 은행 — 영어 기초(알파벳·첫 낱말) + 3~5학년 낱말 조금 ({len(uniq)}문제)
   tools/make_questions.py 로 만든 파일입니다. 고칠 때는 tools/qbank_alpha.py 를 고치고 다시 실행하세요.
   형식: {{ s: 과목, g: 단계(1 알파벳 · 2 첫 낱말 · 13~15 3~5학년 낱말), q: 문제, c: [보기 4개], a: 정답 번호(0부터), e: 해설(선택) }}
   ========================================================= */
'use strict';

const SUBJECTS = ['영어'];
const GRADES_Q = [1, 2, 13, 14, 15];
const QLEVEL = {{ 1: '알파벳', 2: '첫 낱말', 13: '3학년 낱말', 14: '4학년 낱말', 15: '5학년 낱말' }};
const DEFAULT_QUESTIONS = [
{body}
];
"""
Path(__file__).parent.parent.joinpath('src/questions.js').write_text(js, encoding='utf-8')
from collections import Counter
cnt = Counter(x['g'] for x in uniq)
print('총', len(uniq), ' '.join(f'단계{k}:{v}' for k, v in sorted(cnt.items())))
