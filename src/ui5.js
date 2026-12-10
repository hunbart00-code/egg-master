/* ===== 폰 화면 (12/10) — 휴대폰으로만 하는 학생을 위해
   세로 폰(가로 600 이하)이면 body.phone:
   · 위 막대 한 줄: 내 펫 얼굴 · 코인 · 보석 · 전투력 · 미션 · [☰](속성표·배경음악·설정)
   · 홈: 놀이터를 화면 가득, 탐험·꾸미기 / 유물·환생·반 보스 단추는 놀이터 양옆 위에 떠 있음
   · 아래 메뉴: 큰 아이콘 + 읽기 쉬운 글자, 가운데 배틀은 둥글게 솟음 (모양은 mobile.css)
   그림: assets/ico2/*(제미나이 아이콘 16개) · assets/mob/*(제미나이 막대·단추 틀) */
(() => {
  // 예전 아이콘 이름 → 제미나이 새 아이콘(제목·작은 아이콘까지 모두 같은 모양으로)
  const ALIAS = { 'tabs/quiz': 'quiz', 'tabs/shop': 'egg', 'tabs/battle': 'battle', 'tabs/pets': 'pets', 'tabs/dex': 'dex',
    'icons/mission': 'mission', 'icons/settings': 'settings', 'icons/heart': 'friends', 'icons/backpack': 'map', 'icons/deco': 'deco',
    'ui/urn': 'relic', 'icons/rebirth': 'rebirth' };
  if (typeof ASSET_URL !== 'undefined') for (const [k, v] of Object.entries(ALIAS)) if (ASSET_URL['ico2/' + v]) ASSET_URL[k] = ASSET_URL['ico2/' + v];

  const X = window.UIX; if (!X) return;
  const { ACT } = X;
  const $ = (q, r = document) => r.querySelector(q);

  const mq = matchMedia('(max-width: 600px) and (orientation: portrait)');
  const setPhone = () => {
    document.body.classList.toggle('phone', mq.matches);
    if (!mq.matches) closeMenu();
  };
  if (mq.addEventListener) mq.addEventListener('change', setPhone); else mq.addListener(setPhone);
  setPhone();

  // 홈 화면으로 '추가'해서 열었는지(주소창 없는 앱 모양)
  const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  document.body.classList.toggle('app-mode', !!standalone);

  /* ----- [☰] 메뉴 ----- */
  function closeMenu() { const m = $('#tbMenu'); if (m) m.remove(); const b = $('.tb-more'); if (b) b.classList.remove('on'); }
  function menuHTML() {
    const bgmOff = $('.bgm-btn') && $('.bgm-btn').classList.contains('off');
    const row = (act, icon, label, extra = '') => `<button class="tm-row" data-act="${act}">${ico('ico2/' + icon, '', 30)}<span>${label}</span>${extra}</button>`;
    return row('elOpen', 'elem', '속성표')
      + row('bgm', 'sound', '배경음악', `<i class="tm-sw ${bgmOff ? '' : 'on'}"></i>`)
      + row('settings', 'settings', '설정');
  }
  ACT.tbMore = el => {
    if ($('#tbMenu')) return closeMenu();
    const m = document.createElement('div');
    m.id = 'tbMenu'; m.className = 'tb-menu';
    m.innerHTML = menuHTML();
    document.body.appendChild(m);
    if (el) el.classList.add('on');
    // 메뉴 안 단추를 누르면 그 일을 하고 닫힘(배경음악은 켜짐 표시만 바꾸고 잠깐 보여 줌)
    m.addEventListener('click', ev => {
      const b = ev.target.closest('[data-act]'); if (!b) return;
      if (b.dataset.act === 'bgm') { setTimeout(() => { if ($('#tbMenu')) $('#tbMenu').innerHTML = menuHTML(); }, 60); setTimeout(closeMenu, 650); }
      else setTimeout(closeMenu, 0);
    });
  };
  document.addEventListener('pointerdown', ev => {
    const m = $('#tbMenu'); if (!m) return;
    if (m.contains(ev.target) || ev.target.closest('[data-act=tbMore]')) return;
    closeMenu();
  }, true);
  window.addEventListener('resize', () => { if (!mq.matches) closeMenu(); });

  // 두 번 눌러 확대는 mobile.css 의 touch-action: manipulation 으로 막음(빠른 연속 터치는 그대로 됨)
})();
