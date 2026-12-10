"""문제 은행 만들기: tools/qbank_words.py → src/questions.js
   python3 tools/make_questions.py
   12/3부터: 영어 낱말 위주 + 문장 조금, 모든 낱말·문장에 한글 읽는 소리. 알파벳·첫 글자 문제는 뺌(tools/qbank_alpha.py는 그림 낱말 목록만 빌려 씀).
   예전 3~5학년 영어·수학·사회·과학 은행(tools/qbank_english·math·social·science.py)은 남겨 두었고, 영어 낱말 목록(WORDS)만 씀.
   형식: { s: 과목, g: 단계, q: 문제, c: [정답, 오답, 오답, 오답], a: 0, e: 해설 }  (게임이 보기 순서를 섞어요)"""
import json, random, sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parent))
from qbank_words import build, glosses   # 12/3: 낱말 위주 + 문장 조금 + 한글 읽는 소리 (알파벳·첫 글자 문제는 뺌)

rng = random.Random(20261203)
out = []

def add(subj, row):
    g, q, a, w1, w2, w3, e, kind, extra = row
    c = [str(x).strip() for x in (a, w1, w2, w3)]
    assert len(c) == 4, (subj, q)
    assert len(set(c)) == 4, ('보기 중복', subj, q, c)
    assert all(c), ('빈 보기', subj, q)
    assert e, ('해설 없음', q)
    x = glosses(kind, c) if kind else ['', '', '', '']   # 보기마다 뜻풀이(틀렸을 때 '고른 답' 풀이), 없으면 ''
    # 새 종류(12/10): t = say 듣고 고르기(say 읽을 글, sp 소리를 못 낼 때 보일 한글 소리) · spell 철자 · order 문장 순서
    out.append({'s': subj, 'g': g, 'q': q, 'c': c, 'a': 0, 'e': e, **({'x': x} if any(x[1:]) else {}), **(extra or {})})

for r in build(rng): add('영어', r)

seen, uniq = set(), []
for x in out:
    k = (x['s'], x['q'], x['c'][0])   # 새 종류는 문제 글이 같아도 정답이 달라 따로 남음
    if k in seen: continue
    seen.add(k); uniq.append(x)
uniq.sort(key=lambda x: x['g'])
lines = [json.dumps(x, ensure_ascii=False, separators=(',', ':')) for x in uniq]
body = ',\n'.join('  ' + l for l in lines)
js = f"""/* =========================================================
   퀴즈 문제 은행 — 영어 낱말 위주 + 문장 조금, 한글 읽는 소리 ({len(uniq)}문제)
   tools/make_questions.py 로 만든 파일입니다. 고칠 때는 tools/qbank_words.py 를 고치고 다시 실행하세요.
   형식: {{ s: 과목, g: 단계(2 그림 낱말 · 13~15 3~5학년 낱말 · 20 문장), q: 문제, c: [보기 4개], a: 정답 번호(0부터), e: 해설, x: 보기마다 뜻풀이(틀렸을 때) }}
   ========================================================= */
'use strict';

const SUBJECTS = ['영어'];
const GRADES_Q = [2, 13, 14, 15, 20];
const QLEVEL = {{ 2: '그림 낱말', 13: '3학년 낱말', 14: '4학년 낱말', 15: '5학년 낱말', 20: '문장' }};
const DEFAULT_QUESTIONS = [
{body}
];
"""
Path(__file__).parent.parent.joinpath('src/questions.js').write_text(js, encoding='utf-8')
from collections import Counter
cnt = Counter(x['g'] for x in uniq)
print('총', len(uniq), ' '.join(f'단계{k}:{v}' for k, v in sorted(cnt.items())))
