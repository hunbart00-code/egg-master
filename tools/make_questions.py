"""문제 은행 만들기: tools/qbank_*.py → src/questions.js
   python3 tools/make_questions.py
   형식: { s: 과목, g: 학년, q: 문제, c: [정답, 오답, 오답, 오답], a: 0, e: 해설 }  (게임이 보기 순서를 섞어요)"""
import json, random, sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parent))
from qbank_social import SOCIAL
from qbank_science import SCIENCE
from qbank_english import WORDS, EXPR
from qbank_math import HAND as MATH_HAND, gen as math_gen

rng = random.Random(20261128)

def josa(word):
    """받침 있으면 '을', 없으면 '를'"""
    ch = word.rstrip(')').rstrip()[-1]
    if '가' <= ch <= '힣':
        return '을' if (ord(ch) - 0xAC00) % 28 else '를'
    return '을(를)'

out = []

def add(subj, row):
    g, q, *choices, e = row
    c = [str(x).strip() for x in choices]
    assert len(c) == 4, (subj, q)
    assert len(set(c)) == 4, ('보기 중복', subj, q, c)
    assert all(c), ('빈 보기', subj, q)
    out.append({'s': subj, 'g': g, 'q': q, 'c': c, 'a': 0, **({'e': e} if e else {})})

for r in SOCIAL: add('사회', r)
for r in SCIENCE: add('과학', r)
for r in MATH_HAND: add('수학', r)
for r in math_gen(rng): add('수학', r)
for r in EXPR: add('영어', r)

# 영어 낱말: 뜻 고르기 + 영어 고르기
for g, topics in WORDS.items():
    for topic, words in topics.items():
        for i, (en, ko) in enumerate(words):
            others = [w for w in words if w[0] != en]
            ds = rng.sample(others, 3)
            if topic in ('숫자',):
                add('영어', (g, f"다음 낱말이 나타내는 숫자는?  {en}", ko, *[d[1] for d in ds], ''))
                continue
            if topic == '과거형':
                add('영어', (g, f"다음 낱말은 어떤 낱말의 과거형일까요?  {en}", ko, *[d[1] for d in ds], ''))
                continue
            if i % 2 == 0:
                add('영어', (g, f"'{en}'의 뜻은?", ko, *[d[1] for d in ds], ''))
            else:
                add('영어', (g, f"'{ko}'{josa(ko)} 영어로 하면?", en, *[d[0] for d in ds], ''))

# 3학년 알파벳
ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'
for i in rng.sample(range(1, 25), 8):
    L = ABC[i]
    ds = [ABC[i - 1], ABC[(i + 2) % 26], ABC[(i + 5) % 26]]
    add('영어', (3, f'알파벳 순서에서 {L} 다음에 오는 글자는?', ABC[i + 1], *ds, ''))
for i in rng.sample(range(26), 8):
    L = ABC[i]
    ds = rng.sample([x.lower() for x in ABC if x != L], 3)
    add('영어', (3, f'대문자 {L}의 소문자는?', L.lower(), *ds, ''))

# 같은 문제가 두 번 나오지 않게
seen, uniq = set(), []
for x in out:
    k = (x['s'], x['q'])
    if k in seen: continue
    seen.add(k); uniq.append(x)

order = {'영어': 0, '수학': 1, '사회': 2, '과학': 3}
uniq.sort(key=lambda x: (order[x['s']], x['g']))
lines = [json.dumps(x, ensure_ascii=False, separators=(',', ':')) for x in uniq]
body = ',\n'.join('  ' + l for l in lines)
js = f"""/* =========================================================
   퀴즈 문제 은행 — 3~5학년 영어·수학·사회(역사)·과학 ({len(uniq)}문제)
   tools/make_questions.py 로 만든 파일입니다. 고칠 때는 tools/qbank_*.py 를 고치고 다시 실행하세요.
   형식: {{ s: 과목, g: 학년, q: 문제, c: [보기 4개], a: 정답 번호(0부터), e: 해설(선택) }}
   분수는 3/4, 대분수는 2 1/3 처럼 쓰면 게임에서 위아래 분수 모양으로 보여요.
   ========================================================= */
'use strict';

const SUBJECTS = ['영어', '수학', '사회', '과학'];
const GRADES_Q = [3, 4, 5];
const DEFAULT_QUESTIONS = [
{body}
];
"""
Path(__file__).parent.parent.joinpath('src/questions.js').write_text(js, encoding='utf-8')
from collections import Counter
cnt = Counter((x['s'], x['g']) for x in uniq)
print('총', len(uniq))
for s in order:
    print(s, ' '.join(f"{g}학년 {cnt[(s, g)]}" for g in (3, 4, 5)))
