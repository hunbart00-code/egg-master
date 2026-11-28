# 수학 — 개념 문제(손으로 씀) + 계산 문제(만들 때 자동 계산해 정답이 틀릴 일이 없게)
# 분수는 '3/4', 대분수는 '2 1/3'(자연수 뒤 한 칸 띄고 분수)으로 쓴다 → 게임에서 위아래 분수 모양으로 보인다.
from fractions import Fraction as F
from math import gcd

HAND = [
    # 3학년
    (3, '두 점을 곧게 이은 선은?', '선분', '직선', '반직선', '곡선', ''),
    (3, '선분을 양쪽으로 끝없이 늘인 곧은 선은?', '직선', '선분', '반직선', '꺾은선', ''),
    (3, '한 점에서 한쪽으로 끝없이 늘인 곧은 선은?', '반직선', '직선', '선분', '대각선', ''),
    (3, '종이를 반듯하게 두 번 접었을 때 생기는 각은?', '직각', '예각', '둔각', '평각', ''),
    (3, '한 각이 직각인 삼각형은?', '직각삼각형', '정삼각형', '이등변삼각형', '예각삼각형', ''),
    (3, '네 각이 모두 직각인 사각형은?', '직사각형', '사다리꼴', '마름모', '평행사변형', ''),
    (3, '네 각이 모두 직각이고 네 변의 길이가 모두 같은 사각형은?', '정사각형', '직사각형', '사다리꼴', '평행사변형', ''),
    (3, '원의 중심과 원 위의 한 점을 이은 선분은?', '반지름', '지름', '둘레', '대각선', ''),
    (3, '원 위의 두 점을 이은 선분 가운데 원의 중심을 지나는 선분은?', '지름', '반지름', '접선', '호', ''),
    (3, '원의 지름은 반지름의 몇 배일까요?', '2배', '3배', '4배', '같다', ''),
    (3, '1cm를 똑같이 10으로 나눈 한 칸의 길이는?', '1mm', '1m', '1km', '10mm', ''),
    (3, '1km는 몇 m일까요?', '1000m', '100m', '10m', '10000m', ''),
    (3, '1분은 몇 초일까요?', '60초', '100초', '30초', '10초', ''),
    (3, '1L는 몇 mL일까요?', '1000mL', '100mL', '10mL', '10000mL', ''),
    (3, '1kg은 몇 g일까요?', '1000g', '100g', '10g', '10000g', ''),
    (3, '1t은 몇 kg일까요?', '1000kg', '100kg', '10kg', '10000kg', ''),
    (3, '전체를 똑같이 나눈 것 가운데 하나를 나타내는 1/2, 1/3, 1/4 같은 분수는?', '단위분수', '가분수', '대분수', '소수', ''),
    (3, '단위분수는 분모가 클수록 크기가 어떻게 될까요?', '작아진다', '커진다', '똑같다', '알 수 없다', '1/2이 1/5보다 커요'),
    (3, '분모가 같은 분수는 분자가 클수록?', '크다', '작다', '똑같다', '알 수 없다', ''),
    (3, '분자가 분모보다 작은 분수는?', '진분수', '가분수', '대분수', '자연수', ''),
    (3, '분자가 분모와 같거나 분모보다 큰 분수는?', '가분수', '진분수', '대분수', '단위분수', ''),
    (3, '2 1/3처럼 자연수와 진분수로 이루어진 분수는?', '대분수', '가분수', '진분수', '단위분수', ''),
    (3, '0.1이 10개이면 얼마일까요?', '1', '10', '0.10', '100', ''),
    (3, '1/10을 소수로 나타내면?', '0.1', '1.0', '0.01', '10', ''),

    # 4학년
    (4, '직각의 크기는 몇 도일까요?', '90°', '180°', '45°', '360°', ''),
    (4, '0°보다 크고 직각보다 작은 각은?', '예각', '둔각', '평각', '직각', ''),
    (4, '직각보다 크고 180°보다 작은 각은?', '둔각', '예각', '직각', '평각', ''),
    (4, '삼각형의 세 각의 크기를 모두 더하면?', '180°', '360°', '90°', '270°', ''),
    (4, '사각형의 네 각의 크기를 모두 더하면?', '360°', '180°', '270°', '540°', ''),
    (4, '두 변의 길이가 같은 삼각형은?', '이등변삼각형', '직각삼각형', '둔각삼각형', '예각삼각형', ''),
    (4, '세 변의 길이가 모두 같은 삼각형은?', '정삼각형', '직각삼각형', '둔각삼각형', '사다리꼴', ''),
    (4, '정삼각형의 한 각의 크기는?', '60°', '90°', '45°', '120°', ''),
    (4, '한 각이 둔각인 삼각형은?', '둔각삼각형', '예각삼각형', '직각삼각형', '정삼각형', ''),
    (4, '두 직선이 만나서 이루는 각이 직각일 때, 두 직선은 서로 어떤 관계일까요?', '수직', '평행', '대칭', '합동', ''),
    (4, '아무리 길게 늘여도 서로 만나지 않는 두 직선은?', '평행', '수직', '교차', '대각선', ''),
    (4, '평행한 변이 한 쌍이라도 있는 사각형은?', '사다리꼴', '삼각형', '원', '오각형', ''),
    (4, '마주 보는 두 쌍의 변이 서로 평행한 사각형은?', '평행사변형', '삼각형', '원', '반원', ''),
    (4, '네 변의 길이가 모두 같은 사각형은?', '마름모', '사다리꼴', '직사각형', '평행사변형', ''),
    (4, '선분으로만 둘러싸인 도형은?', '다각형', '원', '곡선', '반직선', ''),
    (4, '변의 길이가 모두 같고 각의 크기가 모두 같은 다각형은?', '정다각형', '사다리꼴', '직각삼각형', '평행사변형', ''),
    (4, '사각형에 그을 수 있는 대각선은 몇 개일까요?', '2개', '4개', '1개', '3개', ''),
    (4, '오각형에 그을 수 있는 대각선은 몇 개일까요?', '5개', '10개', '4개', '3개', ''),
    (4, '육각형에 그을 수 있는 대각선은 몇 개일까요?', '9개', '6개', '12개', '8개', ''),
    (4, '하루 동안 기온이 변하는 모습을 나타내기 좋은 그래프는?', '꺾은선그래프', '그림그래프', '막대그래프', '띠그래프', ''),
    (4, '조사한 수를 막대의 길이로 나타낸 그래프는?', '막대그래프', '꺾은선그래프', '원그래프', '그림그래프', ''),
    (4, '도형을 어느 방향으로 밀면 모양은 어떻게 될까요?', '변하지 않는다', '뒤집힌다', '돌아간다', '커진다', ''),
    (4, '도형을 오른쪽으로 뒤집으면 어떻게 바뀔까요?', '왼쪽과 오른쪽이 바뀐다', '위쪽과 아래쪽이 바뀐다', '크기가 커진다', '바뀌지 않는다', ''),
    (4, '1000이 10개인 수는?', '10000', '1000', '100000', '1100', ''),
    (4, '1억은 1000만의 몇 배일까요?', '10배', '100배', '1000배', '10000배', ''),
    (4, '1조는 1억의 몇 배일까요?', '10000배', '1000배', '100배', '10배', ''),
    (4, '분모가 같은 분수끼리 더할 때는 무엇끼리 더할까요?', '분자끼리', '분모끼리', '분자와 분모 모두', '분모와 분자를 곱해서', ''),

    # 5학년
    (5, '어떤 수를 나누어떨어지게 하는 수는?', '약수', '배수', '분수', '소수', ''),
    (5, '어떤 수를 1배, 2배, 3배…… 한 수는?', '배수', '약수', '분모', '나머지', ''),
    (5, '두 수의 공통된 약수 가운데 가장 큰 수는?', '최대공약수', '최소공배수', '공배수', '약분', ''),
    (5, '두 수의 공통된 배수 가운데 가장 작은 수는?', '최소공배수', '최대공약수', '공약수', '통분', ''),
    (5, '분모와 분자를 공약수로 나누어 간단히 하는 것은?', '약분', '통분', '반올림', '어림', ''),
    (5, '분수들의 분모를 같게 만드는 것은?', '통분', '약분', '올림', '버림', ''),
    (5, '분모와 분자의 공약수가 1뿐인 분수는?', '기약분수', '가분수', '대분수', '단위분수', ''),
    (5, '10 이상인 수에 10은 들어갈까요?', '들어간다', '들어가지 않는다', '반만 들어간다', '알 수 없다', ''),
    (5, '10 미만인 수에 10은 들어갈까요?', '들어가지 않는다', '들어간다', '반만 들어간다', '알 수 없다', ''),
    (5, '20 초과인 자연수 가운데 가장 작은 수는?', '21', '20', '19', '22', ''),
    (5, '모양과 크기가 같아서 포개었을 때 완전히 겹치는 두 도형은?', '합동', '대칭', '평행', '수직', ''),
    (5, '한 직선을 따라 접었을 때 완전히 겹치는 도형은?', '선대칭도형', '점대칭도형', '합동', '다각형', ''),
    (5, '한 점을 중심으로 180° 돌렸을 때 처음 도형과 완전히 겹치는 도형은?', '점대칭도형', '선대칭도형', '사다리꼴', '직각삼각형', ''),
    (5, '정사각형의 대칭축은 모두 몇 개일까요?', '4개', '2개', '1개', '8개', ''),
    (5, '직육면체의 면은 모두 몇 개일까요?', '6개', '8개', '12개', '4개', ''),
    (5, '직육면체의 모서리는 모두 몇 개일까요?', '12개', '8개', '6개', '10개', ''),
    (5, '직육면체의 꼭짓점은 모두 몇 개일까요?', '8개', '6개', '12개', '4개', ''),
    (5, '정육면체의 면은 어떤 모양일까요?', '정사각형', '직사각형', '삼각형', '원', ''),
    (5, '직육면체의 겨냥도에서 보이는 모서리는 몇 개일까요?', '9개', '12개', '6개', '3개', '보이지 않는 모서리 3개는 점선'),
    (5, '직사각형의 넓이를 구하는 방법은?', '가로 × 세로', '가로 + 세로', '(가로 + 세로) × 2', '가로 × 세로 ÷ 2', ''),
    (5, '삼각형의 넓이를 구하는 방법은?', '밑변 × 높이 ÷ 2', '밑변 × 높이', '밑변 + 높이', '(밑변 + 높이) × 2', ''),
    (5, '평행사변형의 넓이를 구하는 방법은?', '밑변 × 높이', '밑변 × 높이 ÷ 2', '밑변 + 높이', '밑변 × 2', ''),
    (5, '1m²는 몇 cm²일까요?', '10000cm²', '100cm²', '1000cm²', '1000000cm²', ''),
    (5, '덧셈·곱셈이 섞인 식은 무엇을 먼저 계산할까요?', '곱셈', '덧셈', '앞에서부터 차례로', '아무거나', ''),
    (5, '( )가 있는 식은 무엇을 먼저 계산할까요?', '( ) 안', '곱셈', '덧셈', '맨 뒤', ''),
    (5, '주사위를 한 번 굴릴 때 짝수가 나올 가능성은?', '반반이다', '불가능하다', '확실하다', '~아닐 것 같다', '짝수 2, 4, 6 → 6개 중 3개'),
    (5, '주사위를 한 번 굴릴 때 7이 나올 가능성은?', '불가능하다', '확실하다', '반반이다', '~일 것 같다', ''),
]


# ---------------- 표기 도우미 ----------------
def fs(x):
    """Fraction → '3/4', '2 1/3', '5'"""
    x = F(x)
    if x.denominator == 1:
        return str(x.numerator)
    w, r = divmod(x.numerator, x.denominator)
    return f'{w} {r}/{x.denominator}' if w else f'{r}/{x.denominator}'


def fimp(x):
    """가분수 그대로 '7/3'"""
    x = F(x)
    return str(x.numerator) if x.denominator == 1 else f'{x.numerator}/{x.denominator}'


def num(n):
    return f'{n:,}' if isinstance(n, int) and abs(n) >= 10000 else str(n)


def dec(x, nd=3):
    s = f'{x:.{nd}f}'.rstrip('0').rstrip('.')
    return s if s else '0'


def pick(rng, correct, cands):
    """오답 3개: 정답과 다르고 서로 다른 것"""
    out = []
    for c in cands:
        c = str(c)
        if c != str(correct) and c not in out and not c.startswith('-'):
            out.append(c)
    rng.shuffle(out)
    return out[:3]


def gen(rng):
    Q = []

    def add(g, q, correct, cands, e=''):
        d = pick(rng, correct, cands)
        if len(d) == 3:
            Q.append((g, q, str(correct), d[0], d[1], d[2], e))

    # ===== 3학년 =====
    for _ in range(6):
        a, b = rng.randint(120, 689), rng.randint(110, 309)
        s = a + b
        add(3, f'{a} + {b} 는 얼마일까요?', s, [s + 10, s - 10, s + 100, s - 1, s + 1, a + b - 100])
    for _ in range(6):
        a, b = rng.randint(400, 950), rng.randint(115, 389)
        s = a - b
        add(3, f'{a} − {b} 는 얼마일까요?', s, [s + 10, s - 10, s + 100, s - 100, s + 1])
    for _ in range(5):
        a, b = rng.randint(12, 49), rng.randint(3, 9)
        s = a * b
        add(3, f'{a} × {b} 는 얼마일까요?', s, [s + b, s - b, s + 10, s - 10, a + b])
    for _ in range(3):
        a, b = rng.randint(112, 340), rng.randint(2, 4)
        s = a * b
        add(3, f'{a} × {b} 는 얼마일까요?', s, [s + 10, s - 10, s + 100, s + b])
    for _ in range(3):
        a, b = rng.randint(12, 29), rng.randint(11, 25)
        s = a * b
        add(3, f'{a} × {b} 는 얼마일까요?', s, [s + 10, s - 10, s + a, s - b, a * (b % 10) + a])
    for _ in range(5):
        b, q = rng.randint(3, 9), rng.randint(3, 9)
        a = b * q
        add(3, f'{a} ÷ {b} 는 얼마일까요?', q, [q + 1, q - 1, q + 2, b])
    for _ in range(4):
        b, q, r = rng.randint(3, 8), rng.randint(3, 9), 0
        r = rng.randint(1, b - 1)
        a = b * q + r
        add(3, f'{a} ÷ {b} 의 몫과 나머지는?', f'몫 {q}, 나머지 {r}',
            [f'몫 {q + 1}, 나머지 {r}', f'몫 {q}, 나머지 {r + 1}', f'몫 {q - 1}, 나머지 {r + b}' if r + b < 2 * b else f'몫 {r}, 나머지 {q}',
             f'몫 {r}, 나머지 {q}'], f'{b} × {q} = {b * q}, {a} − {b * q} = {r}')
    for _ in range(3):
        d = rng.randint(4, 9); n = rng.randint(2, d - 1)
        add(3, f'전체를 똑같이 {d}부분으로 나눈 것 중 {n}부분을 분수로 나타내면?', f'{n}/{d}', [f'{d}/{n}', f'{n}/{d + 1}', f'1/{d}', f'{n - 1}/{d}' if n > 1 else f'{n}/{d - 1}'])
    for _ in range(3):
        a, b = rng.sample(range(2, 10), 2)
        big = min(a, b)
        add(3, f'1/{a} 과 1/{b} 중 더 큰 수는?', f'1/{big}', [f'1/{max(a, b)}', '둘이 같다', f'{big}/1'], '단위분수는 분모가 작을수록 커요')
    for _ in range(3):
        d = rng.randint(3, 7); w = rng.randint(1, 3); r = rng.randint(1, d - 1)
        n = w * d + r
        add(3, f'가분수 {n}/{d} 를 대분수로 나타내면?', f'{w} {r}/{d}', [f'{w + 1} {r}/{d}', f'{w} {d - r}/{d}' if d - r != r else f'{w} {r}/{d + 1}', f'{r} {w}/{d}' if w < d else f'{w} {r}/{n}'])
    for _ in range(3):
        d = rng.randint(3, 7); w = rng.randint(1, 3); r = rng.randint(1, d - 1)
        n = w * d + r
        add(3, f'대분수 {w} {r}/{d} 를 가분수로 나타내면?', f'{n}/{d}', [f'{w * r + d}/{d}', f'{n + 1}/{d}', f'{w + r}/{d}', f'{n}/{w * d}'])
    for _ in range(2):
        k = rng.randint(2, 9)
        add(3, f'0.1이 {k}개이면 얼마일까요?', f'0.{k}', [f'{k}', f'0.0{k}', f'{k}.1', f'1.{k}'])
    for _ in range(3):
        a, b = rng.randint(2, 9), rng.randint(1, 9)
        add(3, f'{a}cm {b}mm는 몇 mm일까요?', f'{a * 10 + b}mm', [f'{a + b}mm', f'{a * 100 + b}mm', f'{a * 10 + b + 10}mm', f'{b * 10 + a}mm'])
    for _ in range(3):
        a, b = rng.randint(1, 5), rng.randint(1, 9) * 100
        add(3, f'{a}km {b}m는 몇 m일까요?', f'{a * 1000 + b}m', [f'{a * 100 + b}m', f'{a + b}m', f'{a * 1000 + b // 10}m', f'{a * 10000 + b}m'])
    for _ in range(3):
        a, b = rng.randint(1, 4), rng.randint(5, 55)
        add(3, f'{a}분 {b}초는 몇 초일까요?', f'{a * 60 + b}초', [f'{a * 100 + b}초', f'{a + b}초', f'{a * 60 + b + 10}초', f'{a * 10 + b}초'])
    for _ in range(2):
        h, m, plus = rng.randint(1, 9), rng.choice([20, 30, 35, 40, 45]), rng.choice([25, 30, 40, 50])
        t = h * 60 + m + plus
        add(3, f'{h}시 {m}분에서 {plus}분이 지나면 몇 시 몇 분일까요?', f'{t // 60}시 {t % 60}분',
            [f'{h}시 {(m + plus) % 100}분' if (m + plus) < 100 else f'{h + 2}시 {t % 60}분', f'{t // 60 + 1}시 {t % 60}분', f'{t // 60}시 {(t % 60 + 10) % 60}분', f'{h}시 {plus}분'])
    for _ in range(2):
        a, b = rng.randint(1, 5), rng.randint(1, 9) * 100
        add(3, f'{a}L {b}mL는 몇 mL일까요?', f'{a * 1000 + b}mL', [f'{a * 100 + b}mL', f'{a + b}mL', f'{a * 10000 + b}mL'])
    for _ in range(2):
        a, b = rng.randint(1, 6), rng.randint(1, 9) * 100
        add(3, f'{a}kg {b}g은 몇 g일까요?', f'{a * 1000 + b}g', [f'{a * 100 + b}g', f'{a + b}g', f'{a * 10000 + b}g'])
    for _ in range(2):
        r = rng.randint(3, 12)
        add(3, f'반지름이 {r}cm인 원의 지름은?', f'{2 * r}cm', [f'{r}cm', f'{r // 2 if r % 2 == 0 else r + 1}cm', f'{3 * r}cm', f'{4 * r}cm'])

    # ===== 4학년 =====
    for _ in range(3):
        a, b, c = rng.randint(1, 9), rng.randint(1, 9), rng.randint(1, 9)
        n = a * 10000 + b * 1000 + c * 100
        add(4, f'10000이 {a}개, 1000이 {b}개, 100이 {c}개인 수는?', num(n), [num(a * 1000 + b * 100 + c * 10), num(n * 10), f'{a}{b}{c}', num(a * 10000 + c * 1000 + b * 100)])
    for _ in range(2):
        k = rng.randint(2, 9)
        add(4, f'1억이 {k}개인 수를 숫자로 쓰면?', num(k * 10**8), [num(k * 10**7), num(k * 10**9), num(k * 10**4)])
    for _ in range(4):
        a, b = rng.randint(30, 80), rng.randint(30, 80)
        c = 180 - a - b
        add(4, f'삼각형의 두 각이 {a}°, {b}°일 때 나머지 한 각은?', f'{c}°', [f'{c + 10}°', f'{c - 10}°' if c > 10 else f'{c + 20}°', f'{360 - a - b}°', f'{a + b}°'], '삼각형의 세 각의 합은 180°')
    for _ in range(3):
        a, b, c = rng.randint(60, 110), rng.randint(60, 110), rng.randint(60, 110)
        d = 360 - a - b - c
        if d <= 0 or d >= 180:
            continue
        add(4, f'사각형의 세 각이 {a}°, {b}°, {c}°일 때 나머지 한 각은?', f'{d}°', [f'{d + 10}°', f'{abs(180 - a - b - c) or 30}°', f'{d - 10}°', f'{d + 20}°'], '사각형의 네 각의 합은 360°')
    for _ in range(3):
        a, b = rng.randint(25, 140), rng.randint(15, 120)
        add(4, f'{a}° + {b}° 는?', f'{a + b}°', [f'{a + b + 10}°', f'{a + b - 10}°', f'{abs(a - b)}°', f'{a + b + 1}°'])
    for _ in range(4):
        a, b = rng.randint(120, 480), rng.randint(12, 45)
        s = a * b
        add(4, f'{a} × {b} 는 얼마일까요?', num(s), [num(s + a), num(s - a), num(s + 100), num(a * (b // 10) * 10)])
    for _ in range(4):
        b, q = rng.randint(12, 35), rng.randint(11, 29)
        a = b * q
        add(4, f'{a} ÷ {b} 는 얼마일까요?', q, [q + 1, q - 1, q + 10, q - 10])
    for _ in range(3):
        b, q = rng.randint(13, 32), rng.randint(12, 28)
        r = rng.randint(1, b - 1)
        a = b * q + r
        add(4, f'{a} ÷ {b} 의 나머지는?', r, [r + 1, r - 1 if r > 1 else r + 2, q, b - r if b - r != r else r + 3])
    for _ in range(6):
        d = rng.randint(5, 12); a = rng.randint(1, d - 2); b = rng.randint(1, d - 1 - a)
        add(4, f'{a}/{d} + {b}/{d} 는?', f'{a + b}/{d}', [f'{a + b}/{2 * d}', f'{a * b}/{d}', f'{a + b + 1}/{d}', f'{a + b}/{d + d // 2}'], '분모는 그대로, 분자끼리 더해요')
    for _ in range(5):
        d = rng.randint(5, 12); a = rng.randint(3, d - 1); b = rng.randint(1, a - 1)
        add(4, f'{a}/{d} − {b}/{d} 는?', f'{a - b}/{d}', [f'{a - b}/0' if False else f'{a + b}/{d}', f'{a - b + 1}/{d}', f'{a - b}/{d - 1}', f'{b}/{d}' if b != a - b else f'{a}/{d}'], '분모는 그대로, 분자끼리 빼요')
    for _ in range(3):
        d = rng.randint(4, 9); w1, w2 = rng.randint(1, 3), rng.randint(1, 3)
        a = rng.randint(1, d - 1); b = rng.randint(1, d - 1)
        x = F(w1 * d + a, d) + F(w2 * d + b, d)
        add(4, f'{w1} {a}/{d} + {w2} {b}/{d} 는?', fs(x), [fs(x + 1), fs(x - F(1, d)), fs(x - 1), f'{w1 + w2} {a + b}/{d + d}'], '자연수끼리, 분수끼리 더해요')
    for _ in range(6):
        a = round(rng.uniform(0.5, 9.5), 2); b = round(rng.uniform(0.2, 5.5), 2)
        if rng.random() < 0.5:
            s = round(a + b, 2)
            add(4, f'{dec(a)} + {dec(b)} 는?', dec(s), [dec(s + 0.1), dec(s - 0.1), dec(s + 1), dec(round(s * 10, 2))])
        else:
            a, b = max(a, b), min(a, b)
            s = round(a - b, 2)
            if s <= 0:
                continue
            add(4, f'{dec(a)} − {dec(b)} 는?', dec(s), [dec(s + 0.1), dec(round(s + 1, 2)), dec(round(a + b, 2)), dec(round(abs(s - 0.01), 2))])
    for _ in range(3):
        start, step = rng.randint(2, 20), rng.randint(3, 12)
        seq = [start + step * i for i in range(5)]
        add(4, f'규칙에 따라 빈칸에 알맞은 수는?  {seq[0]}, {seq[1]}, {seq[2]}, {seq[3]}, □', seq[4], [seq[4] + step, seq[4] - 1, seq[4] + 1, seq[3] + 2 * step + 1], f'{step}씩 커져요')

    # ===== 5학년 =====
    for _ in range(5):
        a, b, c = rng.randint(2, 20), rng.randint(2, 9), rng.randint(2, 9)
        form = rng.randint(0, 2)
        if form == 0:
            v, wrong = a + b * c, (a + b) * c
            add(5, f'{a} + {b} × {c} 는?', v, [wrong, v + 1, a * b + c, v - c], '곱셈을 먼저 계산해요')
        elif form == 1:
            v, wrong = (a + b) * c, a + b * c
            add(5, f'({a} + {b}) × {c} 는?', v, [wrong, v + c, v - 1, a * b * c], '( ) 안을 먼저 계산해요')
        else:
            a = a + b * c + 10
            v = a - b * c
            add(5, f'{a} − {b} × {c} 는?', v, [(a - b) * c, v + 1, v - 2, v + c], '곱셈을 먼저 계산해요')
    for _ in range(3):
        n = rng.choice([12, 16, 18, 20, 24, 28, 30, 36])
        cnt = sum(1 for k in range(1, n + 1) if n % k == 0)
        add(5, f'{n}의 약수는 모두 몇 개일까요?', f'{cnt}개', [f'{cnt + 1}개', f'{cnt - 1}개', f'{cnt + 2}개', f'{n // 2}개'])
    for _ in range(4):
        g = rng.randint(2, 9); a, b = g * rng.randint(2, 7), g * rng.randint(2, 7)
        if a == b:
            continue
        G = gcd(a, b)
        add(5, f'{a}, {b}의 최대공약수는?', G, [G * 2, a * b // G, max(G // 2, 1), G + 1])
    for _ in range(4):
        a, b = rng.randint(3, 12), rng.randint(3, 12)
        if a == b:
            continue
        L = a * b // gcd(a, b)
        add(5, f'{a}, {b}의 최소공배수는?', L, [L * 2, gcd(a, b), a * b if a * b != L else L + a, L + 1])
    for _ in range(5):
        d0 = rng.randint(3, 9); n0 = rng.randint(1, d0 - 1)
        if gcd(n0, d0) != 1:
            continue
        k = rng.randint(2, 5)
        add(5, f'분수 {n0 * k}/{d0 * k} 를 기약분수로 나타내면?', f'{n0}/{d0}', [f'{n0 * k}/{d0}', f'{n0}/{d0 * k}', f'{n0 + 1}/{d0}' if n0 + 1 < d0 else f'{n0}/{d0 + 1}', f'{d0}/{n0}'])
    for _ in range(3):
        a, b = rng.sample([F(1, 2), F(2, 3), F(3, 4), F(3, 5), F(5, 6), F(4, 7), F(5, 8), F(7, 10), F(2, 5), F(3, 8)], 2)
        big = max(a, b)
        add(5, f'{fimp(a)} 과 {fimp(b)} 중 더 큰 수는?', fimp(big), [fimp(min(a, b)), '둘이 같다', fimp(big + F(1, big.denominator))], '통분해서 비교해요')
    for _ in range(6):
        d1, d2 = rng.sample([2, 3, 4, 5, 6, 8, 10], 2)
        n1, n2 = rng.randint(1, d1 - 1), rng.randint(1, d2 - 1)
        x, y = F(n1, d1), F(n2, d2)
        if rng.random() < 0.6:
            s = x + y
            add(5, f'{n1}/{d1} + {n2}/{d2} 는?', fs(s), [f'{n1 + n2}/{d1 + d2}', fs(s + F(1, s.denominator)), fs(abs(x - y)) if x != y else '1', fs(s - F(1, s.denominator * 2))], '통분한 뒤 분자끼리 더해요')
        else:
            x, y = max(x, y), min(x, y)
            if x == y:
                continue
            s = x - y
            add(5, f'{fimp(x)} − {fimp(y)} 는?', fs(s), [fs(x + y), f'{abs(x.numerator - y.numerator)}/{abs(x.denominator - y.denominator) or 1}', fs(s + F(1, s.denominator)), fs(s * 2)], '통분한 뒤 분자끼리 빼요')
    for _ in range(5):
        a = F(rng.randint(1, 4), rng.randint(5, 9)); bd = rng.randint(2, 6); b = F(rng.randint(1, bd - 1), bd)
        if rng.random() < 0.4:
            k = rng.randint(2, 9)
            s = a * k
            add(5, f'{fimp(a)} × {k} 는?', fs(s), [fs(a + k), f'{a.numerator * k}/{a.denominator * k}', fs(s + 1), fs(s * 2)])
        else:
            s = a * b
            add(5, f'{fimp(a)} × {fimp(b)} 는?', fs(s), [fimp(F(a.numerator + b.numerator, a.denominator + b.denominator)), fs(a + b), fs(s * 2), fs(a / b) if a / b != s else fs(s + 1)], '분자끼리, 분모끼리 곱해요')
    for _ in range(5):
        a = round(rng.uniform(0.2, 9.5), 1); b = rng.choice([2, 3, 4, 5, 6, 0.2, 0.3, 0.4, 0.5, 1.5, 2.5])
        s = round(a * b, 2)
        add(5, f'{dec(a)} × {dec(b)} 는?', dec(s), [dec(round(s * 10, 2)), dec(round(s / 10, 3)), dec(round(s + 0.1, 2)), dec(round(a + b, 2))])
    for _ in range(2):
        w, h = rng.randint(4, 15), rng.randint(3, 12)
        add(5, f'가로 {w}cm, 세로 {h}cm인 직사각형의 넓이는?', f'{w * h}cm²', [f'{(w + h) * 2}cm²', f'{w + h}cm²', f'{w * h // 2}cm²' if w * h % 2 == 0 else f'{w * h + 1}cm²'])
    for _ in range(2):
        w, h = rng.randint(4, 15), rng.randint(3, 12)
        add(5, f'가로 {w}cm, 세로 {h}cm인 직사각형의 둘레는?', f'{(w + h) * 2}cm', [f'{w * h}cm', f'{w + h}cm', f'{(w + h) * 4}cm'])
    for _ in range(2):
        b, h = rng.randint(4, 14), rng.randint(2, 12) * 2
        add(5, f'밑변 {b}cm, 높이 {h}cm인 삼각형의 넓이는?', f'{b * h // 2}cm²', [f'{b * h}cm²', f'{b + h}cm²', f'{(b + h) * 2}cm²'])
    for _ in range(2):
        b, h = rng.randint(4, 14), rng.randint(3, 12)
        add(5, f'밑변 {b}cm, 높이 {h}cm인 평행사변형의 넓이는?', f'{b * h}cm²', [f'{b * h // 2}cm²' if b * h % 2 == 0 else f'{b * h + 2}cm²', f'{b + h}cm²', f'{(b + h) * 2}cm²'])
    for _ in range(2):
        s = rng.randint(3, 12)
        add(5, f'한 변이 {s}cm인 정사각형의 넓이는?', f'{s * s}cm²', [f'{4 * s}cm²', f'{s * 2}cm²', f'{s * s + s}cm²'])
    for _ in range(3):
        k = rng.randint(3, 5)
        vals = [rng.randint(6, 20) * 5 for _ in range(k)]
        tot = sum(vals)
        if tot % k:
            vals[-1] += k - tot % k
            tot = sum(vals)
        m = tot // k
        add(5, f'{", ".join(map(str, vals))} 의 평균은?', m, [tot, m + 5, m - 5, max(vals)], f'모두 더해 {k}로 나눠요')
    for _ in range(3):
        n = rng.randint(1201, 9898)
        mode = rng.choice(['올림', '버림', '반올림'])
        unit = rng.choice([10, 100])
        name = '십' if unit == 10 else '백'
        if mode == '올림':
            v = -(-n // unit) * unit
        elif mode == '버림':
            v = n // unit * unit
        else:
            v = (n + unit // 2) // unit * unit
        other = n // unit * unit if mode == '올림' else -(-n // unit) * unit
        add(5, f'{mode}하여 {name}의 자리까지 나타내면?  {n}', v, [other, v + unit, v - unit, v + 2 * unit, n])
    for _ in range(2):
        a = rng.randint(10, 40); b = a + rng.randint(5, 9)
        add(5, f'{a} 이상 {b} 미만인 자연수 가운데 가장 큰 수는?', b - 1, [b, a, b - 2, b + 1])
    return Q
