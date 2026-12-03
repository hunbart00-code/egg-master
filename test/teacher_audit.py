"""교사 화면 넘침 검사 + 캡처: 학생 19명(기록·푼 문제 포함)을 넣고 탭 6개와 학생 상세 창을 봄
   python3 test/teacher_audit.py [가로] [세로] [접두어]   → shots/teacher/<접두어>_<탭>.png, 넘친 곳 목록"""
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright
root = Path(__file__).resolve().parent.parent
url = (root / 'dist' / 'egg-master.html').as_uri()
W, H = (int(sys.argv[1]), int(sys.argv[2])) if len(sys.argv) > 2 else (1366, 657)
pre = sys.argv[3] if len(sys.argv) > 3 else 'ta'
out = root / 'shots' / 'teacher'; out.mkdir(parents=True, exist_ok=True)
# 글자(텍스트 노드)가 가장 가까운 '상자'(테두리·배경·넘침 숨김) 밖으로 나가는지
AUD = r"""(scope) => {
  const res = [], R = document.querySelector(scope); if (!R) return res;
  const boxy = cs => cs.borderTopWidth !== '0px' || cs.borderImageSource !== 'none' || cs.backgroundColor !== 'rgba(0, 0, 0, 0)' || cs.backgroundImage !== 'none' || cs.overflow !== 'visible';
  const w = document.createTreeWalker(R, NodeFilter.SHOW_TEXT); let n; const seen = new Set();
  while ((n = w.nextNode())) {
    if (!n.textContent.trim()) continue;
    const p = n.parentElement; if (!p || p.closest('script,style,[hidden]')) continue;
    const cs = getComputedStyle(p); if (cs.display === 'none' || cs.visibility === 'hidden') continue;
    if (cs.textOverflow === 'ellipsis' || (cs.webkitLineClamp && cs.webkitLineClamp !== 'none')) continue;
    const rg = document.createRange(); rg.selectNodeContents(n); const rr = rg.getBoundingClientRect();
    if (!rr.width || !rr.height) continue;
    let a = p, box = null;
    for (let i = 0; i < 5 && a && a !== R.parentElement; i++, a = a.parentElement) { const c = getComputedStyle(a); if (boxy(c)) { box = a; break; } }
    if (!box) continue;
    const bc = getComputedStyle(box);
    if (['auto', 'scroll'].includes(bc.overflowY) && rr.top >= box.getBoundingClientRect().top - 2 && rr.left >= box.getBoundingClientRect().left - 2 && rr.right <= box.getBoundingClientRect().right + 2) continue;
    const b = box.getBoundingClientRect();
    const bl = parseFloat(bc.borderLeftWidth) || 0, br = parseFloat(bc.borderRightWidth) || 0;
    const fs = parseFloat(cs.fontSize), lh = parseFloat(cs.lineHeight) || fs * 1.2, sl = Math.max(0, (lh - fs) / 2);
    const over = Math.max(b.left + bl - rr.left, rr.right - (b.right - br), b.top - (rr.top + sl), (rr.bottom - sl) - b.bottom);
    const k = (box.className || box.tagName) + '|' + n.textContent.trim().slice(0, 10);
    if (over > 2 && !seen.has(k)) { seen.add(k); res.push(`${Math.round(over)}px [${String(box.className || box.tagName).slice(0, 34)}] ${n.textContent.trim().slice(0, 22)}`); }
  }
  for (const e of R.querySelectorAll('*')) {
    const cs = getComputedStyle(e); if (cs.display === 'none') continue;
    if (e.scrollWidth > e.clientWidth + 2 && ['visible'].includes(cs.overflowX) && e.children.length === 0 && e.textContent.trim())
      res.push(`글자넘침 [${String(e.className || e.tagName).slice(0, 30)}] ${e.textContent.trim().slice(0, 20)}`);
  }
  return res;
}"""
SEED = r"""async () => {
  const names = '김민수 이지아 박하늘 최서준 정하윤 강도윤 조은서 윤지호 장서연 임하준 한유나 오시우 서지민 신예린 권태양 황보다은 안나래 송민재 전하람'.split(' ');
  await Auth.bulkCreate('테스트반', names.map((n, i) => ({ no: i + 1, name: n })), '0000');
  const bank = DEFAULT_QUESTIONS;
  names.forEach((n, i) => {
    const s = EM.newState(n); s.coins = 1e6 * (i + 1) * 37; s.gems = 30 + i * 7; s.totalSolved = 40 + i * 23; s.totalAnswered = s.totalSolved + 10 + i * 3; s.bestCombo = 5 + i;
    s.unlockedWorld = 1 + (i % 6); s.lastActiveAt = Date.now() - i * 3600e3;
    EM.hatch(s, 1, 10);
    s.qlog = [];
    for (let k = 0; k < 40; k++) { const q = bank[(i * 41 + k * 13) % bank.length]; const ok = (k + i) % 4 !== 0; EM.logQ(s, q, ok ? q.a : (q.a + 1) % 4, ok, k % 5 ? 'q' : 'd', Date.now() - (40 - k) * 90e3); }
    localStorage.setItem(`eggMaster_save_테스트반_${i + 1}`, EM.serialize(s));
  });
}"""
with sync_playwright() as p:
    b = p.chromium.launch(args=['--no-sandbox'])
    pg = b.new_page(viewport={'width': W, 'height': H})
    errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.route('**/fonts.googleapis.com/**', lambda r: r.abort())
    pg.goto(url); pg.wait_for_timeout(400)
    pg.evaluate('() => { CONFIG.FIREBASE = null; }')
    pg.evaluate('EggMaster.testTeacher()'); pg.wait_for_timeout(300)
    pg.evaluate(SEED); pg.wait_for_timeout(200)
    total = 0
    for tab in ['students', 'roster', 'quiz', 'boss', 'play', 'settings']:
        pg.evaluate(f"document.querySelector('[data-act=tTab][data-v={tab}]').click()"); pg.wait_for_timeout(400)
        pg.evaluate("document.querySelectorAll('#teacherRoot details').forEach(d => d.open = true)"); pg.wait_for_timeout(150)
        pg.screenshot(path=str(out / f'{pre}_{tab}.png'))
        r = pg.evaluate(AUD, '#teacherRoot')
        for x in r[:12]: print(tab, x)
        total += len(r)
    # 학생 상세
    pg.evaluate("document.querySelector('[data-act=tTab][data-v=students]').click()"); pg.wait_for_timeout(300)
    if pg.query_selector('[data-act=tStu]'):
        pg.click('[data-act=tStu] >> nth=2'); pg.wait_for_timeout(900)
        pg.screenshot(path=str(out / f'{pre}_stu.png'))
        r = pg.evaluate(AUD, '.modal'); total += len(r)
        for x in r[:12]: print('stu', x)
        if pg.query_selector('[data-act=sdWrong]'):
            pg.click('[data-act=sdWrong][data-v="1"]'); pg.wait_for_timeout(300)
            pg.evaluate("document.querySelector('.sd').scrollTop = 420"); pg.wait_for_timeout(200)
            pg.screenshot(path=str(out / f'{pre}_stu_wrong.png'))
            r = pg.evaluate(AUD, '.modal'); total += len(r)
            for x in r[:12]: print('stu2', x)
    print('합계', total, '오류', errs)
    b.close()
