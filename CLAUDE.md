# 에그 마스터 — Claude Code 작업 지침

## 이 프로젝트
- 초등학교 학급(20~30명)이 한 학기 동안 하는 **퀴즈 + 방치형 펫 수집 게임**. 교사(사용자)가 학생 크롬북에 배포한다.
- 원본 명세: `docs/spec.md`(본편), `docs/spec-relics.md`(고대 유물 추가 명세).
- 현재 상태: **Phase 1 완료**(코어 엔진·로컬 저장) + 고대 유물 시스템. 화면은 밝은 파스텔 **도트 UI**로 바뀌었고, 그림이 없는 자리는 이모지로 임시 표시된다.
- **지금 할 일: PixelLab으로 도트 그림 146장(필수 144 + 선택 2)을 만들어 `assets/`에 넣기.** 목록은 `ASSETS.md`(사람용)와 `assets/manifest.json`(작업용).
- `assets/`에는 이미 **코드로 만든 임시 도트 144장**이 들어 있다(이모지를 도트로 변환 + 알·코인·배경 직접 그림, `tools/make_code_art.py`).
  목록은 `assets/_code_generated.json`. PixelLab 그림을 **같은 파일명으로 덮어쓰면** 교체되고, `make_manifest.py`가 ✅로 표시한다.
  `make_code_art.py`는 PixelLab 그림을 덮어쓰지 않는다(`--force` 제외).

## 사용자와 일하는 방식 (꼭 지키기)
- 진행 설명·질문·요약까지 **모두 한국어**로 말한다. 영어가 섞이면 불편해한다.
- 게임 화면 글자는 전부 한글. 크롬북(1366×768)에서 UI가 깨지지 않는 것이 가장 중요하다.
- 사용자는 개발자가 아니라 초등 교사다. 명령어는 복사해 붙일 수 있게, 설명은 짧게.
- PixelLab은 크레딧이 든다. 많이 뽑기 전에 확인을 받는다.

## 폴더
```
src/            게임 코드 (config.js 설정·데이터 / questions.js 문제 / engine.js 로직 / ui.js 화면 / style.css)
assets/         도트 그림 PNG (pets/ eggs/ relics/ bg/ icons/ tabs/ traits/ upgrades/ ui/ fonts/)
assets/_style/  스타일 기준 그림 등 작업용 (빌드에 안 들어감, 밑줄로 시작하는 폴더는 제외)
tools/          make_manifest.py(목록 갱신) · check_assets.py(그림 검사·반전·크기 맞춤)
test/           engine.test.js(로직 테스트) · sim.js(밸런스 시뮬) · shots.py / quickshot.py(브라우저 캡처)
dist/           빌드 결과 egg-master.html (이 파일 하나만 배포하면 됨)
docs/           명세서
```

## 빌드·확인
```bash
python3 build.py                 # assets/ 의 PNG를 묶어 dist/egg-master.html 생성
node test/engine.test.js         # 로직 테스트 (14개 통과해야 함)
python3 tools/check_assets.py    # 그림 크기·투명 배경 검사
python3 tools/make_manifest.py   # ASSETS.md 표시 갱신 (✅ PixelLab · 🟨 임시 도트 · ⬜ 없음)
python3 tools/make_code_art.py   # 임시 도트 다시 만들기 (배경 원본은 tools/render_bg.py)
python3 test/quickshot.py 이름   # 화면 캡처 → shots/ (playwright 필요: pip install playwright && playwright install chromium)
```
브라우저로 `dist/egg-master.html`을 직접 열어 봐도 된다.

## PixelLab 연결 (사용자가 한 번 설정)
추천: 그림을 파일로 바로 저장하고 스타일 맞추기(bitforge)가 되는 npm 버전.
```bash
npm install -g pixellab-mcp
claude mcp add pixellab -- npx pixellab-mcp --secret=여기에_PixelLab_토큰
```
대안(호스팅 버전, 캐릭터 위주 도구):
```bash
claude mcp add --transport http pixellab https://api.pixellab.ai/mcp --header "Authorization: Bearer 여기에_PixelLab_토큰"
```
연결 확인은 Claude Code 안에서 `/mcp`. 도구 이름·인자는 실제 연결된 서버의 목록을 먼저 확인하고 그에 맞춘다
(npm 버전 기준: `generate_image_pixflux`, `generate_image_bitforge`, `rotate`, `inpaint`, `get_balance` …, `save_to_file`로 저장).

## 그림 작업 순서
0. `get_balance`로 크레딧 확인 → 남은 양과 146장 계획을 사용자에게 알린다.
1. **기준 펫 3장**(`manifest.anchors`: 풀잎토끼·단풍여우·불꽃티라노)을 `generate_image_pixflux`로 각 2~3개 후보씩 뽑아
   `show_image`로 보여 주고 사용자가 고르게 한다. 고른 것을 `assets/pets/<id>.png`에 저장하고,
   대표 1장을 `assets/_style/pet_anchor.png`로 복사한다. **여기서 사용자 확인 전에는 다음 단계로 가지 않는다.**
2. 나머지 펫 63장: `generate_image_bitforge`(style_image_path=`assets/_style/pet_anchor.png`, style_strength 40~60)
   + manifest의 prompt, `no_background: true`, 64×64 → `assets/pets/<id>.png`.
   **월드 단위(6장)** 로 뽑고, 매번 `check_assets.py` → `build.py` → 화면 캡처 → 사용자에게 보여 준다.
3. 알 11장 → 유물 15장 → 배경 10장(320×240, 배경 있음) → 아이콘·탭·특성·업그레이드 41장(32×32) → `ui/urn`.
   묶음마다 첫 장을 기준으로 bitforge 스타일을 맞춘다.
4. 선택: `ui/panel`, `ui/modal`(9조각 테두리, slice 16). CSS 도트 테두리보다 예쁠 때만 넣는다.
5. 글꼴(선택): 한글 도트 글꼴 **갈무리(Galmuri, OFL)** `Galmuri11.woff2`를 `assets/fonts/`에 넣으면 자동 적용된다
   (npm `galmuri` 패키지의 `dist/` 등에서 구함). 없으면 Jua 글꼴로 보인다.

## 현재 그림 방식 (2026-11, v2 — 어두운 게임풍 + 2.5D)
- **UI**: PixelLab UI Creator로 뽑은 키트 2장(`assets/_pixellab/v2/eggmaster_ui_dark_a.png`, `_b.png`) →
  `python3 tools/make_ui_skin.py` → `assets/ui/*.png` + `assets/ui/skin.json`. `build.py`의 `SKIN` 표가
  선택자별로 CSS `border-image`(배율 1·2배, 최근접)를 입힌다. 색 변형(버튼 색·등급 카드)은 make_ui_skin.py의 recolor.
  스타일 기준: 사용자가 보여 준 몬스터 수집 RPG 편성 화면 — 어두운 남색 금속 틀 패널, 나무판+초록 리본 제목,
  등급색 두꺼운 카드 틀(위 Lv 띠·아래 이름 띠), 나무 바 하단 메뉴, 초록·주황 버튼.
- **배경**: 2.5D 위에서 비스듬히 본 지도(256×256), 가운데 넓은 빈 바닥. `assets/bg/w1~w10.png`.
- **펫**: PixelLab Characters(Custom · Pro · 4방향 · 64px · Low Top-Down) + Walking 애니(PixMiniMax, 방향마다 따로 생성).
  캐릭터 페이지에서 Export → ZIP(all frames) → `python3 tools/import_chars.py *.zip`
  → `assets/walk/<id>.png`(3줄 S·E·N × [정지 + 걷기 8칸]), `assets/walk/rows.json`(걷기가 있는 방향), `assets/pets/<id>.png`(정면, 카드용).
  서쪽(W)은 게임에서 옆모습을 뒤집는다. 설명문 ↔ 펫ID 표: `tools/pet_prompts.json`.
- PixelLab Tier 1은 **동시 작업 3개**까지(캐릭터·애니 합산). 브라우저에서 자동 큐를 돌릴 때 숨은 탭은 타이머가 느려지니 Worker 타이머를 쓴다.
- 예전 파스텔 UI·옆모습 배경은 `assets/_pixellab/ui_pastel_old`, `bg_side_old`에 보관(빌드 제외).

## 로그인 · 화면 모양 (2026-11-28)
- `src/auth.js`: 학급 코드 + 번호 + 비밀번호 4자리. 계정은 localStorage `eggMaster_accounts_v1`, 기록은 `eggMaster_save_{학급}_{번호}`.
  `CONFIG.FIREBASE`(또는 교사 도구에서 붙여넣은 설정)가 있으면 Firestore `classes/{학급}/students/{번호}`에 1분마다 저장.
  자세한 안내: `로그인·온라인저장.md`. 검사: `python3 test/login_flow.py`, `python3 test/teacher_flow.py`.
- 선생님 계정: localStorage `eggMaster_teachers_v1`(학급별), 온라인 `classes/{학급}`.teacher. 교사 화면(#teacherRoot): 학생 현황·일괄 등록·퀴즈 문제(학급 공유)·학급 설정.
  선생님 테스트 계정은 번호 0(학생 목록·온라인 저장 제외). TEACHER_PIN 은 관리자 비밀번호(잊었을 때 복구용).
- ui.js 시작 흐름: init()(이벤트만 연결) → 로그인 화면 → startGame(). S가 null인 동안 HUD·무대 루프는 멈춘다.
- 화면 모양: 폰 세로(≤600px) 한 줄 HUD·낮은 무대, 낮은 가로(높이 ≤620px) 왼쪽 세로 메뉴, 태블릿 세로는 위 무대·아래 패널.
  작은 화면에서는 build.py COMPACT 규칙이 두꺼운 틀을 1배로 줄인다. 검사: `python3 test/sizes.py 접두어`.
- 입체감: make_ui_skin.py의 bevel()(윗줄 빛·아랫줄 그림자), 돌벽 배경 `ui/bgtile`, 큰 틀 그림자·안쪽 오목함, 카드 등급 빛·전설/신화 반짝임, 놀이터 가장자리 어둡게.

## 그림 기준 (초등학생용)
- 펫: 귀엽고 무섭지 않게, 한눈에 무슨 동물인지. 64px 캔버스, 진한 외곽선, 밝은 색.
- 황금·무지개·코스믹 진화는 **CSS 효과**로 입히므로 펫당 1벌만 만든다.
- 그림은 절대 흐리게 늘리지 않는다(최근접만). 게임은 `image-rendering: pixelated`로 확대한다.

## 코드에서 그림이 쓰이는 곳 (키 = assets/ 아래 경로에서 .png 뺀 것)
- `renderPetVisual(pet, {walker})` (src/ui.js): 놀이터에서는 `walk/<petId>` 시트(SPRITE_COLS·SPRITE_ROWS), 그 밖은 `pets/<petId>`.
  무대 루프(stageFrame)가 이동 방향으로 줄(정면·옆·뒷면)을 고르고 105ms마다 걷기 칸을 넘긴다. 위쪽일수록 살짝 작게(원근).
- `eggHTML(w)`: `eggs/w1`~`w10`, `eggs/mystery` / `sceneSVG(w)`: `bg/w1`~`w10`
- `ico(key, 대체이모지, 크기)`: `icons/*`, `tabs/*`, `traits/*`, `upgrades/*`, `ui/urn`
- 특성 리롤은 **코인 전용**(일반 = 알값×3, 고급 = 알값×15, 고급은 희귀 이상만). 보석은 알·미스터리·행운·유물에 쓴다.

## 그 다음 (명세 로드맵)
- Phase 2: 1:1 자동 배틀(거대화·치명타 연출), 로컬 월드 보스 레이드 — 이때 배틀 이펙트 도트 그림 추가.
- Phase 3: Firebase 실시간 연동(랭킹 4종·전광판·보스 5초 배치 전송·교사 관리자 패널).
- Phase 4: 효과음(Web Audio), 파티클·화면 흔들림.
- 밸런스 숫자는 전부 `src/config.js`의 CONFIG에 있다. 바꾸면 `node test/sim.js`로 월드 도달 시간을 다시 확인한다
  (현재: 시간당 정답 16개 기준 W2 1h · W4 5.2h · W6 14.5h · W9 37.8h — 명세 목표와 거의 같음).

## 3단 진화 · 문제 은행 · 분수 (2026-11-28)
- **진화**: 예전 황금·무지개·코스믹 합성은 없어지고, 펫마다 1→2→3단계 진화(포켓몬처럼 이름·모습이 바뀜). 코인으로 진화.
  - config.js: `TIERS`(e1·e2·e3, 수익 ×1·×4·×15), `EVO_NAMES`(66종 × 2·3단계 이름), `EVO_COST`·`EVO_GRADE_MULT`(비용 = 알값 × 단계 × 등급), `evoName(펫ID, 단계)`.
  - engine.js: `evolveCost`, `evolveTargets`, `evolve`. 예전 저장은 normalize에서 golden→e2, rainbow·cosmic→e3로 이어받음(TIER_MIGRATE).
  - 그림: `assets/evo/<펫ID>_e2.png`·`_e3.png`(정면, 카드용), 걷기 시트는 `assets/walk/<펫ID>_e2.png`(+ SPRITE_COLS 키 `<펫ID>_e2`).
    **진화 그림이 없으면** 1단계 그림에 임시 장식(색 바꿈·빛·날개 `fx/wing2`·`fx/wing3`, 왕관 `fx/crown3`)을 씌워 보여 줌.
  - PixelLab 설명문: `tools/evo_prompts.json`(132개). 컴퓨터가 연결되면 이걸로 진화 그림을 뽑아 위 경로에 넣으면 자동 교체.
- **문제 은행(12/1 바뀜)**: 지금은 **영어 기초만** — `tools/qbank_alpha.py`(알파벳을 막 익히는 아이용) → `python3 tools/make_questions.py` → `src/questions.js`.
  `g`는 학년이 아니라 단계: 1 알파벳(대·소문자 짝, 앞·뒤·빈칸 글자, 읽는 소리, 대·소문자 구별) · 2 첫 낱말(그림 낱말 첫 글자·빈칸, 그림↔낱말, 대문자로 쓰기). `QLEVEL`이 이름, `SUBJECTS = ['영어']`.
  + 3~5학년 교과서 낱말(`qbank_english.py`의 WORDS, 과거형 제외)을 단계 13·14·15로 조금 섞음(787문제). 그림 문제는 `CONFUSE` 묶음끼리 오답으로 안 냄(우유↔컵, 새↔오리 …).
  학급 퀴즈 설정은 `v: QV(2)`가 붙은 것만 단계 선택을 따름(예전 3·4·5학년 선택이 새 단계를 막지 않게). 칠판 문제의 영어 글자는 `EnLetters`(Arial 굵게, 영문자만) 글꼴.
  검사: 위 '다음/앞 글자·대소문자·짝·빈칸·첫 글자' 정답을 다시 계산해 맞는지 보는 스크립트로 0건 확인.
  보기가 글자·그림 하나면 `.choices.big`(크게, 보통 글꼴), 짧은 영어 낱말이면 `.mid`. 예전 3~5학년 영어·수학·사회·과학 은행(`qbank_english/math/social/science.py`)은 파일만 남김.
- **학급 퀴즈 설정**: 교사 화면 [퀴즈 문제]에서 학년·과목 칩을 고르면 바로 저장(`Auth.saveClassQcfg`, localStorage `eggMaster_qcfg_{학급}`, 온라인 `classes/{학급}.qcfg`).
  직접 넣은 문제는 '섞어서' 또는 '이 문제만'. 학생은 로그인할 때 `Auth.loadClassQcfg`로 받아 `buildBank()`.
- **분수 표시**: ui.js `mtext()` — `3/4`는 위아래 분수, `2 1/3`은 대분수. 문제·보기·해설·교사 미리 보기에 적용.
- 검사: `node test/engine.test.js`(21개) · `python3 test/teacher_flow.py` · `python3 test/evo_shot.py`(진화 화면) · `python3 test/frac_shot.py`(분수) · `python3 test/teacher_shots.py`(교사 화면 4탭) · `python3 test/audit.py 접두어`.

### 진화 그림 만드는 법 (PixelLab, 2026-11-28)
- PixelLab 웹 Creator → Create image(Pro), 참고 그림 2장(펫A·펫B 1단계 정면 = 캐릭터 south 회전 그림), 스타일 그림 128×128(A,A,B,B 2x2),
  배경 제거, 설명은 "2x2 sprite sheet … Top-left: 펫A 2단계 … Bottom-right: 펫B 3단계". 결과 256×256(칸마다 128) → 1번에 10회 사용, 4장.
- 펫 ↔ PixelLab 캐릭터 ID: `tools/char_ids.json`, 짝 순서: `tools/evo_pairs.json`, 설명문: `tools/evo_prompts.json`.
- 가져오기: `python3 tools/import_evo_atlas.py 모음.png all`(8열 모음) 또는 `python3 tools/import_evo.py 그림.png 펫A 펫B`.
  128칸 그림은 도트 규칙(외곽선 우선)으로 절반으로 줄여 1단계(64px)와 도트 크기를 맞춘다.

## 진짜 진화 그림 v2 (2026-11-28)
- 1~9월드 + 스페셜(w0) 60종의 2·3단계를 "몸 모양부터 다른 생물"로 다시 그림. 설명·이름은 tools/evo_v2.json ([2단계 설명, 3단계 설명, 2단계 이름, 3단계 이름]), 순서는 tools/evo_v2_pairs.json.
- PixelLab 방법: Creator Pro, 출력 128x128(2x2 = 256 그림), 배경 제거 켬, **스타일 그림 없음**(스타일 그림에 1단계를 넣으면 모양이 따라가서 장식만 붙음), 참고 그림 2장 = 두 펫의 1단계 south 그림. 설명문은 "completely new body shape … keeping only the color palette" + 2단계는 "cool and confident teen form", 3단계는 "gorgeous, majestic and powerful".
- 들여오기: `python3 tools/import_evo_v2.py <아틀라스.png> all` (256 칸을 가로 8개씩).
- 10월드(w10_01~06)도 v2로 교체 완료 — 66종 전부 진짜 진화(아틀라스 2048×1280, 칸 30~32).

## 움직임 띠 · 알 깨기 프레임 · 진화 컷신 (11/28)
- **2·3단계 움직임**: 픽셀랩 Animate with text(V3, 8프레임 → 시트 3×3, 첫 칸 = 원본)로 132종. `python3 tools/import_anim.py <시트.png> <펫_단계> ...`
  → `assets/anim/<키>.png`(가로 띠, 무손실 팔레트 PNG) + `assets/anim/meta.json {키: [프레임 수, 칸/정지그림 비율]}`. build.py가 `ANIM_META`로 넣음.
  - 무대: 날기·헤엄·둥둥·해파리는 늘 움직이고, 걷는 종류는 걸을 때만 프레임 재생(`ALWAYS_ANIM`). 펫 상세·진화 카드는 CSS로 자동 재생(`opt.anim`).
  - 프롬프트: MOVE 종류별 동작 + evo_v2.json 설명 + "Special parts keep animating"(블랙홀 회전·파도·불꽃).
- **알 깨기**: 픽셀랩 16프레임 시트 → `python3 tools/import_egg_fx.py <시트> <월드>` → `assets/eggfx/w{n}.png`(금 가기 직전~끝). pixelEgg가 '펑' 때 이 프레임을 12fps로 재생.
- **진화 컷신**: `evoCutscene()` — v3(3D 도트, 아래 'v8 진화 연출' 참고). 터치로 넘김.
- **등급 배율**: 기본 수익 = 월드 최저 × 0.45 × (1·3·9·27·81) × (1~1.1). 예전 펫은 normalize에서 statVer 2로 다시 계산.
- **연차**: 코인 알 1·10·100연차 기본 제공(동시 부화 업그레이드 삭제, 산 토큰 환불). 100연차는 bulkReveal.
- 픽셀랩 주의: "Smoothed pixel art detected" 창이 뜨면 'Use anyway'를 눌러야 생성됨. 계정 동시 3개, 나머지는 줄 서서 자동 처리.
- **메인화면 알 터짐**: 배경 그림의 알 자리를 원본 도트 크기로 잘라(세로 208, 가로 136 정사각) 픽셀랩으로 13프레임 → `assets/title/eggfx_{port,land}.png`. `TITLE_FX`에 자르기 위치. 맨 밑에 마지막(빈 받침대) 프레임, 위에 지금 프레임을 타원 가림(도트 가장자리)으로 겹치고 칸 단위로 흔듦.
- **부화 때 펫 등장**: eggfx 터진 뒤 프레임에서 가운데 큰 빛 덩어리(노른자처럼 보이던 것)는 지움. 펑 순간부터 가장 좋은 펫 그림이 하얀 실루엣 → 색으로 튀어나옴(`pixelEgg opt.pet`).
- **왕관(우주 최강)**: 이모지 대신 15×10 도트 왕관(`ui/crown_px`). build.py가 그림마다 머리 꼭대기 위치를 `HEAD`로 넣고 그 자리에 펫과 같은 점 크기로 얹음.
- **알 카드**: 1개·10개·100개 버튼이 카드마다 바로 있음.
- **배경음악**: 잔잔한 곡(A장조, 약 86BPM, 오르골·마림바). 크롬 자동재생 막힘 → 터치·클릭·키 입력 때마다 재생될 때까지 다시 시도. 스피커 버튼으로 끄면 기억.

## 온라인(Firebase) · 깃허브
- Firebase 프로젝트 `egg-master-eb78e` (Firestore 서울, 익명 로그인, 규칙 `firebase/firestore.rules`) — 설정값은 `src/config.js` FIREBASE
- 깃허브 `hunbart00-code/egg-master` (main) → 깃허브 페이지 https://hunbart00-code.github.io/egg-master/ (온라인 저장은 이 주소에서만; claude.ai 아티팩트는 외부 연결 차단)
- 배포할 때마다: `python3 build.py` → `cp dist/egg-master.html index.html && cp dist/version.json version.json` → 커밋·`git push` (version.json이 바뀌면 열려 있던 게임이 스스로 새 주소로 다시 열림)

## 밸런스 (2026-11-29 조정)
- 목표: 게임한 시간 기준 보통 학생(시간당 정답 120) 차원 월드 ~25h, 빠른 학생(300) ~15h, 천천히(60) ~48h, 도감(궁극·초월) 채우기는 50h+.
- 확인: `node tools/sim2.js [slow|normal|fast]` — 봇이 퀴즈·부화·진화·합성·환생을 하며 월드 도달 시간을 찍음(40~60분 접속, 미접속 수익 포함).
- 손잡이: WORLDS.req(퀴즈 관문), WORLDS.price(월드마다 ×60, 수익은 ×20~50이라 뒤로 갈수록 알이 비쌈), CONFIG.UNLOCK_FEE(월드별 해금비 = 알 가격 × 값), EVO_SEC(진화비 = 진화 뒤 그 펫 수익 × 초), COIN_MULT_ADD(+10%/단계), OFFLINE_RATE 0.5, 유물 코인 효과 낮춤.

## 추가 콘텐츠 (2026-11-29) — src/content.js(규칙) + src/ui2.js(화면)
- **content.js (CT)**: 속성 10종(월드마다, 물→불→얼음→풀→땅→전기→물, 빛↔어둠, 시간은 모두에 ×1.2) · 일일/주간 미션(3개씩, 모두 완료 보상) · 업적 29개 → 칭호 ·
  황금 펫(접속 중 4~9분마다) · 탐험(장착 안 한 펫 3마리, 30분~4시간, 6월드부터 3자리) · 배틀(3마리, 퀴즈 정답 = 필살기 ×5 + 회복) ·
  스테이지(월드마다 10칸, 세기는 `WORLD_POW` 표 = sim3 로 잰 '그 월드 들어올 때 팀 힘') · 무한의 탑(층마다 ×1.33, 월요일 초기화, 힘 3배 이하 층은 '빠르게 오르기') ·
  아레나(친구 팀 스냅샷과 자동 대결, 하루 승리 보상 5번, 져도 손해 없음) · 꾸미기(모자 12 · 가구 12종×4모양, 놀이터 4자리) · `showcase()` = 친구에게 보이는 요약.
  저장 상태: s.mis · s.ach · s.title · s.exp · s.bt{team,stage,tower,arena} · s.deco{own,hat,place} · s.social(응원·반 목표·모둠 보상 받은 기록). normalize 끝에서 CT.ensure.
- **ui2.js**: window.UIX(ui.js가 공개한 내부 도구)와 HOOK(answer·commit·frame·second·start·alerts·bossWin·evoFlash)에 끼어듦. SUB.battle·SUB.friends·SUB.exp·SUB.deco·SUB.teacherPlay.
  효과음 SFX: 진화·희귀·승리는 assets/sfx/*.ogg(힉스필드), 나머지는 WebAudio 칩튠. 설정 창에 켜기/끄기(localStorage eggMaster_sfx).
- **학급 문서(classes/{학급})** 새 칸: cg{wk,n}(반 목표) · opts{arena,cgGoal} · tower{wk,best,name}(반 최고층) · groups{n,map{번호:모둠}} · gw{id,start,end,pts{g0..}}(모둠 대항전) · bossPlan{on,days,at,min,lv,hp}(보스 정기 출현).
  Auth.classData / classPatch(set, inc — 온라인 실패면 안 바꾸고 false) / cheer / myCheers / classmates. 학생 기록 문서에는 cheers(받은 응원 수).
- 교사 화면 [🎲 함께 하기]: 반 목표 · 아레나 켜기/끄기 · 보스 정기 출현 · 모둠 나누기와 대항전 시작/끝.
- 그림(픽셀랩): `python3 tools/slice_content.py <모음폴더> assets` → icons/el_*·mission·backpack·swords·tower·heart·medal, deco/h_*·f_*, battlefx/*(가로 띠, 칸 수는 ui2.js FX_N).
  원본 모음은 assets/_pixellab/content/.
- 밸런스: `node tools/sim3.js normal` (콘텐츠 보상 포함) / `--base`(없이) / `--pow`(월드별 팀 힘). 보통 학생 W10 ≈ 25h(퀴즈 관문이 결정), 스테이지 10칸은 다음 월드 갈 무렵에 깸.
- 검사: `node test/engine.test.js`(19개) · `python3 test/content_shot.py`(새 화면 캡처).

## v5 화면 · 밝은 스킨 4종 · 보석 규칙 (2026-11-29)
- **화면 구조**: 위 막대(.topbar: 내 펫 얼굴·이름/칭호·재화·미션·소리·설정) · 가운데 · 아래 메뉴(.dock: 홈 퀴즈 알 [배틀] 펫 도감 친구).
  홈 = 놀이터만 + 양옆 버튼(왼쪽 탐험·꾸미기 / 오른쪽 유물·환생·반 보스). 다른 메뉴는 **각자 화면 전체**(놀이터 위에 띄우지 않음).
  탐험·꾸미기·유물·환생·미션은 ◀ 뒤로 머리줄이 있는 화면. 화면 바꾸기: `UIX.setScreen(tab, sub)` → body.scr-home / data-scr, HOOK.screen.
- **스킨**: 픽셀랩 UI Creator 키트 4장 `assets/_pixellab/skins/kit1~4.png` → `python3 tools/make_skins.py` → `assets/skin/s1~s4/*.png` + `meta.json`.
  build.py가 `body.sk1~sk4` 9조각 테두리 규칙을 만들고(막대 양끝 장식만큼 안쪽 여백 자동), `src/skin.css`(배치·색·버튼)를 맨 끝에 붙임.
  1 하늘 · 2 민트 · 3 햇살 · 4 라벤더. 설정 창에서 고름 → `S.settings.skin` + localStorage `eggMaster_skin`(로그인 화면에도 적용).
  예전 어두운 v4 틀(PIXUI)은 `PIXUI_ON = False`로 끔.
- **돈 단위**: `EM.fmt` = 만·억·조·경·해… (1만 미만은 1,234처럼 쉼표).
- **보석(퀴즈 정답 +3)이 꼭 드는 곳** — `CONFIG.GEM_COST`, `EM.gemCost(kind, x)`:
  알 **1개마다 1**(10개 = 10 · 100개 = 100, 12/1 사용자 요청. sim3 보통 W10 26h → 40h) / 월드 **처음** 열 때 10~150(`EM.unlockGems`, 환생 뒤 다시 열 땐 코인만) / 진화 1·2 / 합성 5·12 / 칸 늘리기 20·40·80 / 특성 바꾸기 1·3.
  화면 버튼은 코인·보석을 함께 보여 주고 `data-cost`·`data-gems`로 둘 다 모자라면 꺼짐. sim3 결과: 보통 W10 24.7h · 천천히 50h · 빠름 16h.
  시험: `GEM_COST='{"egg":{"1":1,"10":1,"100":3}}' node tools/sim3.js normal`
- **미스터리 알 부화 연출**: `showHatch`가 `ctx.kind === 'mystery'`이면 `eggs/mystery`·`eggfx/mystery`를 씀(예전엔 숲 알이 나옴).
- 검사: `python3 test/ui5_shot.py 접두어 가로 세로 1,2,3,4`(화면 캡처) · `python3 test/ui5_audit.py 가로 세로`(글자·그림이 상자 밖으로 나가는 곳, 0이어야 함)
  · `python3 test/ui5_modals.py`(부화·진화·배틀 창). 크롬북 실제 크기는 1366×657 안팎(주소창 제외).

## v6 메뉴 화면 디자인 (2026-11-29) — 화면마다 배경 그림 + 게임식 배치
- **패널 구조**: `#panel` = `.pscene`(배경 그림, 고정) + `.pbody`(내용, 스크롤) + `::after`(스킨 틀 `win_o` = 가운데를 비운 틀, 맨 위).
  틀 두께는 make_skins.py가 `band`로 재서 build.py가 `--fbt/--fbr/--fbb/--fbl`로 넣음(내용이 틀 밑으로 안 들어감).
- **배경 그림(제미나이)**: 16:9 도트 장면 → `python3 tools/pixelize.py 원본.png assets/scene/<화면>.png`(가로 352로 줄이고 48색, 오른쪽 아래 제미나이 표시 지움).
  화면: quiz(교실) shop(알 가게) pets(펫 방) battle(콜로세움) dex(도서관) missions(게시판) friends(운동장) exp(세계 지도) deco(옷가게) relic(신전) rebirth(불사조 제단).
  원본은 `assets/_gemini/`(빌드 제외). 제미나이 프롬프트 틀: "16:9 wide pixel art game background, crisp large pixels, clean dark outlines, bright pastel … The CENTER is empty (space for game UI). No text".
- **배틀 모드 카드 그림**: 제미나이 한 장에 세로 그림 4칸 → `assets/mode/{stage,tower,arena,boss}.png`(CSS 변수 `--m-*`).
- **물건 그림(제미나이, 마젠타 바탕)**: `python3 tools/slice_objects.py assets/_gemini/objects.png pedestal,trophy,chest,chest_open,pin,scroll,gem,heart --scale 8` → `assets/obj/*`(CSS `--o-*`).
- **꾸밈 조각(픽셀랩 UI Creator)**: `assets/_pixellab/decor/decor1.png` → `python3 tools/slice_decor.py` → `assets/ui2/`(CSS `--u2-*`):
  ribbon(화면 제목 리본) · tab(폴더 탭 = `.seg button`) · board+tray(퀴즈 칠판) · note+pin(미션 쪽지) · cardf(배틀 카드 금테) · plank · bar · badge.
- **화면별**: 퀴즈 = 칠판 + 색깔 답 4개 + 다음 월드 길 / 알 = 알 줄 + 받침대 위 큰 알 배너(`UI.shopW`, 0 = 미스터리) /
  배틀 = 모드 카드 4장(`UI.btSub` 없음 = 고르기, 아래 메뉴로 오면 항상 고르기부터, ◀로 돌아옴) / 펫 = 방 바닥에 선 내 팀 + 폴더 탭 + `.tabbody` /
  도감 = 책갈피(월드, `UI.dexW`) + 책 쪽 / 미션 = 게시판 쪽지 + 보물 상자 / 친구 = 트로피 + 보물 상자 길(반 목표) + 친구 카드 /
  탐험 = 지도 위 원정 카드 / 유물 = 신전 위 떠 있는 항아리 + 큰 버튼 / 환생 = 불사조 제단 + 조건 쪽지 + 토큰 상점.
- 모든 화면 검사: `python3 test/ui5_audit.py 1366 657`(0건) · `ALL=1 python3 test/ui5_shot.py 접두어 1366 657 1,2,3,4`.
- **융합(예전 '갈갈이')**: 펫 탭 하위 탭 이름은 '융합', 재화 이름은 '별가루'(아이콘 = 반짝 별). 연출은 맷돌 대신 마법진 + 빛기둥(`drawMill`/`grindFx`, 코드 키는 그대로 grind·dust).
  초등학생용이라 '갈다·가루' 같은 말은 화면에 쓰지 않는다.
- **속성이 보이는 펫 사진 칸**: 제미나이 한 장(5×2칸) → `assets/elbg/{fire,water,grass,earth,ice,electric,light,dark,time,none}.png`(CSS `--e-*`).
  ui.js `elc(펫ID)` = `el-<속성>` 클래스, `elBadge(펫ID)` = 구석 속성 아이콘, `elChip` = 펫 상세의 '○ 속성' 칩.
  바탕이 들어가는 곳: 가방 카드(`.pc-art`)·펫 상세(`.pd-vis`)·도감 칸·부화 결과(`.rv-art`)·100연차 칸·마법 부여소 고르기·진화 단계 줄·배틀 팀 칸·팀 편성/탐험 고르기. 등급은 테두리 색 그대로.
- **속성표(상성) 화면**: 위 막대 미션 버튼 옆 `.el-btn`(data-act `elOpen`) → `setScreen('elem')`, ui2.js `SUB.elem`.
  고리(물→불→얼음→풀→땅→전기) SVG 화살표 + 빛⇄어둠 · 시간→모두 카드. 속성을 누르면(`UI.elSel`) 이겨요/약해요/조심 줄과 고리 색이 바뀜. 배경 `assets/scene/elem.png`(속성 신전, 제미나이).

## v7 배틀 (2026-11-29) — 큰 결투장 + 타격감
- **결투장 그림(제미나이)**: 2x2 모음 3장(흰 줄로 나뉨, 옆에서 본 결투장 + 왼쪽·오른쪽 빈 받침대) → `python3 tools/slice_grid.py assets/_gemini/arena_setN.png assets/arena 이름1,이름2,이름3,이름4`
  (오른쪽 아래 칸의 제미나이 별 표시는 마름모로 지우고 메움). `assets/arena/w1~w10.png`(월드) · `tower.png`(무한의 탑) · `arena.png`(친구 아레나). 원본 `assets/_gemini/arena_*`.
- **ui2.js 배틀**: `openBattle` → `fitField()`가 결투장 크기로 펫 크기 `--us`와 자리를 정함(배경 그림의 받침대 = 가로 23.7%·76.3%, 위에서 75% 위에 앞 펫, 뒤 펫은 비스듬히 뒤).
  좁은 화면(가로 560 미만)은 포켓몬처럼 우리 편 왼쪽 아래 한 줄, 상대 오른쪽 위 한 줄.
  펫 한 마리 = `.bu`(`.bu-hud` 체력바(늦게 줄어드는 노란 띠 `.lag`)·공격력, `.bu-body` 돌진/넉백, `.bu-pv` 숨쉬기, `.bu-sh` 그림자).
  한 번 때리기 `strike()`: 물·불·얼음·전기·빛·어둠·시간은 발사체, 풀·땅·무속성은 돌진 → 맞는 순간 하얀 번쩍·넉백·battlefx 그림·도트 파편(캔버스 `#btCv`, 점 3px)·별빛·화면 흔들림·큰 피해 숫자(치명타/약점/반감 꼬리표).
  치명타·필살기는 히트스톱(공격자 80ms 멈춤)·고리·화면 번쩍. 체력 0이면 깜빡이며 사라짐(`ko`).
  필살기(퀴즈 정답) `skillFx`: 어두워짐 + 속성색 사선 띠 컷인(큰 펫 + '필살기!') → 힘 모으기 → 적 모두에게 큰 공격 → 회복.
  턴 진행은 애니메이션 길이에 맞춰 다음 턴(`loop`), 속도 ×1·×2·×3. 끝: 리본 배너(승리/패배), 보상·버튼은 아래 퀴즈 칸에.
- 검사: `python3 test/ui5_modals.py 1366 657`(배틀 포함) · 배틀만 따로 찍기는 셸에서 stGo 버튼을 만들어 누르면 됨(예: 월드 2 스테이지 7).

## v8 진화 연출 (2026-11-29) — 3D 도트(디지몬식)
- `evoCutscene()`(ui.js): 낮은 해상도 캔버스(가로 320, 폰 세로 180)에 점 단위로 직접 그려 화면에 키움.
  ① 진화 받침 원판(`assets/evofx/plat.png`, 위에서 본 제미나이 그림)을 모드7로 눕혀 빙글 + 하늘 빛살 + 빛 고리, 펫이 하얗게 빛남
  ② 데이터 터널(`assets/evofx/tunnel.png` 128×128, 제미나이 무늬를 원통 벽에 입힘, 거울 반복) 속에서 홀로그램 실루엣(어두운 몸+청록 격자)이 3D로 빙글빙글 —
     반 바퀴마다 옛↔새 모습, 점점 빨라짐 + 3D 데이터 고리 3개 + 무지개 데이터 점 구슬(피보나치 구)이 모여 껍질 + 빛기둥
  ③ 하얀 섬광 + 점들이 화면 앞으로 터짐 + 바닥 충격파(`HOOK.evoFlash` 소리)
  ④ 원판 위 새 모습: 하얀 몸에 스캔선이 위→아래로 지나가며 색 + 반짝이(`evofx/spark`) + 단계 이름·새 이름
  실패: 지지직(가로 띠 밀기)·점이 떨어짐·보라 연기(`evofx/smoke`) → 어두운 원판 위 옛 모습. 빠른 연출(fastHatch)은 0.55배 시간.
- 예전 연출 그림(circle·vortex·burst)은 `assets/_old_evofx/`(빌드 제외). `evofx/room`은 무한의 탑 카드 배경에 아직 씀.
- 시험: 콘솔에서 `EggMaster.testEvo('w4_06', 'e1', 'e2', false)`(마지막 true = 실패 연출).

## 경기장(광장) — 쯔꾸르식 맵 + 친구 퀴즈 대결 (2026-11-29)
- **맵**: 배치·충돌은 `python3 tools/make_plaza.py` → `src/plaza_map.js`. 그림 `assets/plaza/map.png`는 그 배치 그림을 제미나이에 붙여 넣고 "같은 배치로 쯔꾸르풍으로 다시 그려 줘"로 받은 것(원본 `assets/_gemini/plaza_v1.png`, 768×432로 줄여 64색 → 2배). 겹쳐 보기 `python3 tools/plaza_check.py`(48×27칸, 칸 32px)(`PLAZA_MAP` 충돌 칸 rows '#'·출발 자리 spawn·대결 자리 pads).
  배치: 가운데 모래 경기장(울타리, 문 4곳) · 양옆 관중석 · 위 전광판 건물 · 아래 입구 · 분수·꽃밭·가로등·나무 테두리. 배틀 카드 그림 `assets/mode/plaza.png`(맵 가운데를 자름).
- **화면**: `src/ui3.js` — 배틀 메뉴 맨 앞 '경기장' 카드(`data-act="plazaOpen"`) → 전체 화면 `#plaza`(캔버스, 화면 배율 1.5/1.25/1).
  캐릭터 = 내 배틀 팀 첫 펫(오른쪽 위 버튼으로 바꿈, `s.bt.plazaPet`). 1단계는 걷기 시트(4방향), 2·3단계는 움직임 띠.
  이동: 방향키·WASD(칸 단위, 190ms/칸) · 화면 누르기(길찾기) · 폰은 십자 버튼. 친구가 2칸 안이면 머리 위 '⚔ 대결' 버튼 · 스페이스/엔터.
  감정 표현 6개(말풍선) + **채팅**(엔터 또는 💬, 40자, 1.5초에 한 번, 말풍선 6초 + 왼쪽 아래 기록 6줄). `cleanChat()`이 나쁜 말(BAD 목록, 사이에 띄어쓰기·숫자를 넣어도 잡음)·전화번호·주소를 ♡로 가림.
  접속 정보 `c: "글|시각"`(20초 지난 건 안 보임). 선생님 [함께 하기]에서 켜기/끄기(학급 문서 `opts.chat`).
- **대결(퀴즈 속도 대결)**: 신청(12초) → 받기/거절(10초) → 받은 사람이 문제를 골라 `d/{id}`에 올리고 둘 다 같은 순서로 풂. 맞히면 지금 나온 펫이 공격, 틀리면 1.5초 쉼(능력치·교체는 아래 'v2').
  공격 기록은 키(서버 순서)로 다시 계산해 두 화면 결과가 같음. 연출은 v7 배틀 그대로(ui2.js가 `window.BTFX`로 공개).
  보상(하루 10번): 이김 보석 5·트로피 5 / 짐 1 / 비김 2 / 로봇에게 이김 2. 기록 `s.bt.plaza{day,n,w}`.
- **연결**: Firebase Realtime Database(싱가포르, `CONFIG.FIREBASE.databaseURL`, 규칙 `firebase/database.rules.json` — 콘솔 '규칙'에 붙여 넣고 게시).
  `plaza/{학급}/p/{번호}` = {n 이름, p 펫, t 단계, q "x,y,방향"(0.28초에 한 번까지), s 대결중, e 감정} · onDisconnect로 나가면 지워짐 · 20초마다 다시 씀.
  `i/{받는번호}/{보낸번호}` 대결 신청 · `d/{대결}` {a, b, q 문제, h 공격 기록}. 연결 안 되면 '연습' 모드(로봇 5마리 + 연습 로봇).
- **트레이너(11/29 v2)**: 맵에서는 트레이너(사람)가 걷고 데리고 다니는 첫 펫이 뒤를 따라옴(지나간 길을 34px 뒤에서). 트레이너 그림 `assets/trainer/t0~t5.png`(칸 40×60, 3칸×4줄 = 아래·왼쪽·오른쪽·위, 키 54px).
  제미나이 걷기 시트(4줄×3칸, 마젠타 바탕) → `python3 tools/slice_trainer.py 원본 assets/trainer/tN.png [--hue="띠시작,띠끝,돌릴각,최소채도"]`(오른쪽 줄은 왼쪽 줄을 뒤집어 만듦, 색 바꿈으로 변형). 원본 `assets/_gemini/trainer_a.png`(남) · `trainer_b.png`(여).
  모습은 `s.bt.trainer`(없으면 번호로 정함), 접속 정보 `k`.
- **대결 v2 — 고유 능력치 · 3마리 · 교체**: `CT.duelStats(펫, 단계, 특성)` → HP·공격·방어·속도(종마다 장점 +18·약점 -12·±8, 등급 ×1·1.18·1.38·1.6·1.85 · 단계 ×1·1.25·1.55·1.8·2.1 · 월드 · 특성, 전체 ^0.7).
  피해 `CT.duelDmg` = 42 × (공격/방어)^0.75 × 상성 × 빠름 1.2 × 치명타 1.6(광폭화 25%·우주최강 12%·기본 5%). 빠른 공격 시간 `CT.duelFastMs` = 1.5초 + 속도×25ms.
  평균 몇 대에 쓰러뜨리나(/tmp/ds2.js 방식): 일반1단계끼리 3.3 · 신화1단계→일반1단계 2.5, 반대 5.7 · 신화3단계→일반1단계 2.0, 반대 9.4.
  데리고 갈 펫 최대 3마리(오른쪽 위 버튼 → 고르기 창, `s.bt.plazaParty`, 첫째가 따라다님). 대결 중 왼쪽 위 내 펫 3마리를 누르면 교체(그 문제 한 턴을 씀, 그 뒤 10초 동안 다시 못 바꿈 — 칸이 반투명 + 줄어드는 막대 `DUEL.swCd`), 쓰러지면 다음 펫이 자동으로 나옴. 탐험 나간 펫은 못 데려감.
  대결에서 맞힌 문제도 정답 수(월드 관문·미션·업적)에 들어가고 보석 +1(`DUEL.gemPer`, 퀴즈 탭은 +3).
  기록 `{s, f 빠름, c 치명타}`(공격) · `{s, w 교체}` → `replay()`가 키 순서로 다시 계산(두 화면 같음), `pump()`가 하나씩 연출. 시간 2분 30초·문제 40개, 끝나면 남은 체력 비율 합으로 비교.
  펫 상세 창에 대결 능력치 막대(`duelBars`).
- **마주 보기**: 배틀·대결의 펫은 오른쪽을 보는 옆모습 `assets/face/<펫>_<단계>.png`(상대는 CSS로 뒤집음). `python3 tools/make_face.py` — 1단계는 walk 동쪽 줄, side/가 있으면 첫 칸,
  나머지 111종은 제미나이(3×3 모음을 붙여 넣고 "오른쪽을 보는 옆모습으로") → `python3 tools/cut_face_grid.py 그림 m|g 키,…` → `assets/_gemini/face_raw/`(깃 제외) → make_face가 정면 그림 크기·팔레트에 맞춤. 원본 모음 `assets/_gemini/face_bNN.png`.
- 폰: 십자 버튼(아래)·감정 버튼(위)에 캐릭터가 가리지 않게 카메라가 맵 밖까지 조금 더 따라감(`P.padTop/padBot`). 대결 중에는 십자·감정·채팅 숨김(`#plaza.dueling`), 상대 펫 3마리 칸은 폰에서 아래 오른쪽.
- 새 버전 자동 다시 열기(`checkUpdate`)는 창·진화 연출·경기장·배틀 중에는 미루고, 경기장을 나갈 때 다시 확인(`UIX.checkUpdate`).
- 시험: 주소 뒤 `?bc=1` → 같은 브라우저 탭끼리 연결(BroadcastChannel). `python3 test/plaza_test.py`(두 페이지 신청·수락·대결·결과) · `test/plaza_duel3.py 가로 세로`(로봇 대결·교체) · `test/plaza_chat.py`(채팅) · `node tools/duel_table.js`(능력치 표).

## 선생님 '모두 새로고침' · 자동 새 버전 확인 (12/1)
- 교사 화면 위 [🔄 모두 새로고침](두 번 누름) → `Auth.classPatch(학급, {reloadAt})`. 학생은 로그인 때 `Auth.watchClass`(학급 문서 onSnapshot)로 보고,
  처음 본 reloadAt 과 달라지면 저장(`save`·`Auth.flush`) 후 새로고침(`forceReload`, 기기 시계와 무관). 선생님 '게임 해 보기'는 제외.
- `checkUpdate`(version.json)는 시작·화면 다시 볼 때 + **90초마다**. 창·연출·경기장·배틀 중이면 다음 확인 때로 미룸.

## 문제 은행 v3 · 선생님 학생 상세 · 교사 화면 검사 (12/3)
- **문제 은행**: `tools/qbank_words.py`(천재 함순애 5학년 기준) → `python3 tools/make_questions.py` → `src/questions.js`(913문제).
  단계 `GRADES_Q = [2, 13, 14, 15, 20]` — 2 그림 낱말 · 13/14/15 3·4·5학년 낱말 · 20 문장(5-1 Lesson 1~4 표현 포함). 알파벳·첫 글자·대문자 문제는 뺌(정답이 보이는 문제 금지).
  모든 낱말에 한글 읽는 소리 `PRON`([앤트]처럼 문제에 붙임, 외래어처럼 소리가 곧 뜻이면 `loan()`으로 숨김). '읽는 소리는?'·'소리가 [ ]인 낱말은?' 문제 있음.
  문장 문제는 `\n`으로 두 줄 — `mtext()`가 `<br>`로 바꾸고 칠판은 `<p class="q-text"><span>…</span></p>`. 같은 문제 글은 앞의 것만 남김(cold·cook).
  학급 퀴즈 설정 판 `QV = 3`(예전 판에서 고른 단계는 무시).
- **푼 문제 기록**: `s.qlog` = `[시각, 문제, 고른 답, 정답, 맞음1/0, 'q'퀴즈|'d'대결]`, 최근 300개(`EM.QLOG_MAX`, `EM.logQ`). 12/3 15:40 배포 전에 푼 문제는 기록이 없음. 퀴즈 `answer()`와 경기장 대결 `dzAns`에서 기록.
- **교사 학생 상세**: [학생 현황] 이름 단추(`data-act="tStu"`) → `openStudentDetail` → `Auth.studentState(학급, 번호)`(이 기기 저장과 온라인 저장 중 더 많이 푼 것, 같으면 새것) →
  능력치 15칸 · 대결 능력치 높은 펫 6 · 자주 틀린 문제 5 · 푼 문제 목록(전체/틀린 것만 `sdWrong`). CSS `.sd-*`.
- 검사: `python3 test/teacher_audit.py 1366 657 접두어`(학생 19명 기록을 넣고 탭 6개 + 상세 창, 접힌 칸도 펼쳐서 글자 넘침 검사 — 상세 창을 스크롤한 뒤 위로 숨은 글 2건은 정상)
  · `python3 test/sent_shot.py`(문장·발음 문제 칠판) · `node test/engine.test.js`(21개).

## 여러 기기·여러 탭 저장 지키기 (12/3 밤)
- 문제: 켜 두기만 한 기기(학교 크롬북에 로그인한 채 둔 화면 등)가 1분마다 예전 기록을 온라인에 써서, 다른 기기에서 푼 기록을 덮어씀.
  로그인 때도 '시각'으로 골라서 켜 두기만 한 기기의 예전 기록이 이김. 같은 기기 두 탭도 서로 덮어씀. (예전 빌드로 `test/sync_test.py`를 돌리면 6건 실패)
- auth.js: `Auth.touch()`(ui.js가 pointerdown·keydown·touchstart 때 부름) — 마지막 온라인 저장 뒤로 아무 입력이 없으면 `flush()`가 쓰지 않음.
  3분 넘게 손을 안 댔다가 다시 만지거나, 로그인 때 온라인을 못 읽었으면(`needCheck`) 쓰기 전에 온라인을 읽어 진행도(`totalAnswered`, 같으면 `stats.hatched`)가 더 많으면
  그 기록을 이 기기에 넣고 `Auth.onLost('device')` → 다시 열림. 로그인·선생님 상세도 시각이 아니라 진행도로 고름(`progOf`·`ahead`).
  같은 기기: 로그인마다 `eggMaster_sess_{학급}_{번호}`에 세션 값 → 다른 탭이 바꾸면(storage 이벤트) 예전 탭은 저장을 멈추고 `onLost('tab')` → 다시 열림.
  저장 요약 `summary`에 `ans`(푼 문제)·`hat`(부화) 추가. 교사 표는 정답 수가 많은 요약을 씀.
- 검사: `python3 test/sync_test.py`(가짜 Firestore를 파이썬에 두고 브라우저 두 개 = 기기 두 대, 9건).
- 주의: 교사 상세 창 같은 모달 안 `.note`는 전역 규칙으로 숨겨지니 `.note.keep`을 씀.

## 온라인 저장이 11/29부터 통째로 실패하던 문제 (12/3 밤, 진짜 원인)
- 11/29 13:26(e653c3c) 저장 요약에 `show: CT.showcase(S)`를 넣었는데 `eq`·`bt`가 **배열 안의 배열** → Firestore가 거절(`Nested arrays are not supported`).
  펫이 1마리라도 있는 학생은 그 뒤 온라인 저장이 전부 실패 → 교사 화면·친구 목록은 11/29 기록에 멈춰 있었음(학생 크롬북 안 기록은 그대로).
  새 버전으로 한 번 로그인하면 이 기기 기록이 더 많이 푼 쪽이라 그대로 올라감.
- 고침: auth.js `safeSummary()`(JSON 한 번 거쳐 undefined 제거, `show`는 글자로) · `readSummary()`(cloudList에서 되돌림).
  **Firestore에 쓰는 값에 배열 속 배열·undefined를 넣지 말 것.** `test/sync_test.py`의 가짜 Firestore가 둘 다 거절함(펫을 1마리 부화시킨 뒤 검사).
- 저장이 실패하면 학생 기기가 작은 `saveErr{t,m,dev,v}`만 따로 씀(5분에 한 번) → 교사 표 최근 접속 칸 ⚠️, 상세 창 빨간 줄.
- 학생 문서 새 칸: `seen`(최근 접속) · `logins`[{t,d,v}](최근 15번 로그인, 로그인할 때 씀) · `dev`(크롬북/윈도우/…) · `v`(BUILD_ID).
  교사 표 '최근 접속' = 오늘/어제 시:분 · 상세 창 위 `sdInfo()` = 최근 접속·온라인 저장·마지막 기기(최신/예전 버전)·처음 가입·접속 기록 칩.

## 반 보스 레이드 v2 (12/4) — src/ui4.js
- 사용자 요청: 너무 쉬움(예전엔 보스를 누를 때마다 전투력만큼 → 마구 누르면 끝). 한 사람이 쓰러지기 전까지 **보스 체력의 몇 %씩** 깎고, 공격마다 문제를 풀고, 창 안에 데미지 순위.
- 대기실(배틀 → 반 보스, `RAID.lobby`): 보스 그림 · 체력 · 남은 시간 · [⚔️ 도전 n/3] · 내 데미지(%·등수) · 전체 데미지 순위(`#rlRank`, 3초마다 새로 그림).
- 싸움(모달 `raid`, `noClose`): v7 결투장(`BTFX`) — 내 배틀 팀 3마리 vs 보스. 문제 12초(`RAID.qMs`).
  맞힘 → 다음 펫이 공격: 보스 최대 체력 × `pct` × 팀 힘 배율 × 콤보(+8%/콤보, 최대 ×1.48) × 상성(`CT.elMult`) × 치명타(10%+광폭화 5%씩, ×2), 그 뒤 보스 반격(`hit`) /
  틀림·시간 끝 → 보스가 세게(`wrong`). 보스는 앞(살아 있는 첫) 펫을 때리고 피해 = 내 팀 전체 체력 × 비율 / √팀힘. 3마리 다 쓰러지면 끝.
  팀 힘 배율 = (대결 능력치 합 / 1200)^0.8, 0.6~1.8. 난이도 `RAID.lv`(12/10 낮춤): 쉬움 0.30%·11%·30% / 보통 0.21%·13%·34% / 어려움 0.15%·15%·38%.
  `/tmp/raidsim.py` 결과(한 번 도전, 12/10): 보통 — 약한 학생 약 1% · 보통 약 1.8% · 센 학생 약 4.5%, 쉬움은 ×1.4, 어려움은 ×0.7.
- 보스마다 도전 3번(`s.raid{id,used,total,best}`, 시작할 때 1번 씀). 데미지는 `X.bossAdd` → 12초마다·끝날 때 `bossFlush`(raidHit, 보내는 동안도 `UI.boss.raid`에 먼저 반영).
  싸우는 동안 6초마다 `bossPoll`(보상 창은 싸움 창을 닫은 뒤에), 창 오른쪽 순위(상위 8 + 나).
- 보스 문제도 정답 수·`qlog`('b' = 교사 상세에 '보스')에 들어감, 보석은 안 줌(보상은 처치 때 `bossReward`).
- 교사 보스 출현: 체력 숫자는 보여 주기용(쉬움 60만 · 보통 100만 · 어려움 150만), `boss.lv` 저장. 정기 출현(`bossPlan.lv`)도 같음. 교사 순위에 % 표시.
- 검사: `python3 test/raid_shot.py [가로 세로 접두어]` → shots/raid/(대기실·문제·공격·쓰러짐·다시 대기실).
- **(12/10) '보스 너무 약함' 버그**: 퀴즈 탭(`doAnswer`)에서 맞힐 때마다 `bossDamage(10)`(전체 전투력×10)이 보스에 들어가 퀴즈 몇 개로 보스가 죽었음 → 없앰.
  `bqEnd`(옛 보스 퀴즈)의 데미지와 옛 `bossHit`(누르기)도 막음 — **보스 데미지는 ui4 도전에서만**(`X.bossAdd`). 검사 `test/boss_bug_test.py`.
  도전 횟수도 학급 문서 `raid.n.{번호}`에 셈(`Auth.raidTry`, 시작할 때 +1) → `myRaid`가 저장값보다 크면 따름(기기 바꿈·저장 꼬임으로 3번이 되살아나지 않게).
- **보스 전용 몬스터(12/10)**: config `BOSSES`/`BOSS_BY` 10종(속성별 1마리, `world`=속성·배경, `drop`=처치 보상 펫), 그림 `assets/boss/<id>.png`(왼쪽을 봄, 약 80×95).
  원본 `assets/_gemini/bosses.png`(제미나이 5×2, 마젠타 바탕) → `tools/slice_magenta_grid.py 시트 5 2 assets/boss 이름들 --scale 3 --wm`(원본에서 마젠타·번짐을 먼저 지우고 줄임).
  `renderPetVisual`이 보스 번호면 `.pv.pv-boss` 그림 한 장(뒤집지 않음), `bossName`·`CT.elOf`·결투장 배경·교사 보스 고르기·정기 출현이 모두 BOSSES를 씀. 예전 보스(펫 번호)도 그대로 보임.

## 기기를 옮겨도 초기화되지 않게 (12/4)
- 실제로 있던 초기화 경로(예전 빌드로 `test/sync_test.py`를 돌리면 재현): 새 폰에서 인터넷이 느려 온라인을 못 읽음 → 로그인 '없는 번호' → 학생이 [처음이에요]로 다시 가입
  → 빈 새 계정이 생김 → 연결되면 빈 기록이 온라인 기록을 덮음 → 예전 로그인은 '시각'으로 골라서 크롬북 기록까지 빈 기록으로 바뀜.
- 지금 규칙(auth.js):
  · 로그인·가입은 `cloudGetSure`(1분 쉼 무시, 12초씩 두 번)로 온라인을 꼭 읽음. 못 읽으면 `offline`('인터넷 연결이 불안해서…') — 이 기기에 기록이 없으면 절대 새로 시작하지 않음.
  · 가입은 온라인을 읽어 번호가 없을 때만, 그리고 학급 문서나 학생이 있는 학급 코드만(`nocls`, 코드 오타로 엉뚱한 학급에 새 계정 방지).
  · 로그인 때 이 기기 기록 · 이 기기 최고 기록(`eggMaster_best_{학급}_{번호}`) · 온라인 save · 온라인 `best` 중 진행도(푼 문제→부화)가 가장 큰 것으로 시작.
  · 온라인 `best{save,ans,hat,at}`: 더 많이 했을 때만 5분에 한 번 씀(save 가 무엇에 덮여도 남음). 이 기기 best 도 5분에 한 번.
  · 10분마다(그리고 3분 넘게 쉬었다 만질 때·로그인 때 못 읽었을 때) 쓰기 전에 온라인을 읽어 더 앞선 기록이 있으면 그걸 받고 다시 열림.
  · 기록이 있는데 읽지 못하면(깨짐) 이 기기 best 로, 그것도 안 되면 새로 시작하지 않고 로그인 화면으로.
- 교사 상세: 온라인 best 가 지금보다 많으면 빨간 줄 + [이 기록으로 되돌리기](두 번 누름, `Auth.restoreBest`) → 학생 기기는 다시 로그인하거나 10분 안에 받음.
- 로컬 저장만 보는 검사(login_flow·teacher_flow·raid_shot)는 `CONFIG.FIREBASE = null`로 돌림(가짜 Firestore 없이 온라인을 켜 두면 이제 가입이 막힘).
- 검사: `python3 test/sync_test.py`(20건: 새 폰 + 인터넷 불안 · 없는 학급 코드 · 폰→크롬북 이어짐 · save 가 빈 기록으로 덮였을 때 best 로 시작 · 선생님 되돌리기 포함).

## 교사: 지금 접속 · 최근 접속순 (12/5)
- 학생 기기(auth.js): 게임 화면이 보이는 동안 90초마다 `seen`만 씀(`beat`, 기록은 안 건드림), 다른 탭·창 닫기·로그아웃 때 `out`(`markOut`, 20초에 한 번까지).
  선생님 '게임 해 보기'는 안 씀. cloudList 가 `seen`(= max(seen, savedAt))·`out`을 돌려줌.
- 교사 표: 지금 접속 = seen 3분 안 && out < seen(`isOn`, `ONLINE_MS`). 위 카드 [🟢 지금 접속 N명]·[오늘 접속]을 누르거나 표 제목 [최근 접속]을 누르면
  지금 접속 중 → 최근 접속 순으로 줄 세움(`UI.tSort` = no|seen|solved|world, 제목 [번호]·[정답]·[월드]도 정렬). 초록 띠에 지금 접속 중인 학생 이름(누르면 상세).
  학생 현황 탭이 열려 있으면 30초마다 목록 새로(`UI.tStuIv`).
- 검사: `python3 test/online_test.py`(가짜 Firestore — 10명 접속 시각을 넣고 지금 접속·정렬·학생 기기 seen/out 확인) → shots/online/.

## 틀리면 해설 (12/9)
- 문제 은행: 모든 문제에 해설 `e`(정답 풀이) + 보기마다 뜻풀이 `x`(4개, '고른 답'이 무슨 뜻인지). `tools/qbank_words.py`의 add(…, 해설, 종류)에서
  보기 종류(en·ko·pic·pron·num·sen·senko·word·letter)로 `glosses()`가 만듦(문장 빈칸 낱말은 `BLANK_GLOSS`). 글자 빈칸 22문제만 x 없음. make_questions 는 해설 없으면 멈춤.
- 화면: ui.js `explainBox(q, 고른 번호)` = ✔ 정답 풀이 + ✘ 고른 보기 풀이(선생님 문제처럼 해설이 없으면 '정답: …'), UIX 로 공개.
  · 퀴즈 탭: 틀리면 상관없는 두 보기는 접고 해설 + [다음 ▶](쉬는 3초 동안 꺼짐, 엔터·스페이스도 됨) — 누를 때까지 안 넘어감. 맞히면 예전처럼 💡 해설 잠깐.
  · 반 보스(ui4): 틀리면 [고른 답·정답] 옆에 해설(`#rdQuiz.xpw`), 보스가 때린 뒤 [다음 ▶] 또는 8초 뒤 다음 문제(문제 시간은 멈춤). pickQ 가 e·x 도 넘김.
  · 경기장 대결(ui3): 틀리면 쉬는 동안 해설, 쉬는 시간 1.5초 → 2.5초(두 사람 같음). 대결 문제에 e·x 도 실어 보냄.
  · 배틀 필살기(ui2): 틀린 뒤 쉬는 동안(⏳) 해설(`UI.btLastWrong`).
- 검사: `python3 test/explain_shot.py [가로 세로 접두어]` → shots/explain/(퀴즈 틀림·다음·보스 틀림).

## 폰 화면 (12/10) — src/ui5.js · src/mobile.css
- 사용자 요청: 이 게임을 하는 학생이 **휴대폰으로만** 함 → 몬스터 말고 화면(인터페이스)을 제미나이로 세련되게, 폰 게임처럼.
- `body.phone` = 세로이고 가로 600 이하(ui5.js `matchMedia`). 크롬북·가로 화면은 예전 배치 그대로(아이콘만 새것).
  · 위 막대 한 줄(남색 막대 `--mb-top`): 코인·보석·전투력 알약(`--mb-pill`) · 미션 · [☰](`tbMore` → `#tbMenu`: 속성표·배경음악 스위치·설정). 폰에서는 내 펫 얼굴·속성표·소리·설정 단추를 위 막대에서 뺌.
  · 홈: 놀이터를 가득, 탐험·꾸미기 / 유물·환생·반 보스 단추는 놀이터 양옆 위에 떠 있는 파란 동그라미(`--mb-round`), 글자는 흰 글씨 + 남색 테두리.
  · 아래 메뉴(크림 막대 `--mb-dock`, 높이 70 + 아래 안전 영역): 아이콘 30(고른 것 34)·글자 12, 가운데 배틀은 빨간 큰 동그라미(`--mb-bigred`)가 위로 솟음.
  · 알림은 위 막대 바로 밑에 작게, 두 개까지만. 입력칸은 16px(아이폰 확대 방지), `touch-action: manipulation`(두 번 눌러 확대 막기), 글자 길게 눌러 고르기 막음.
- **새 아이콘(제미나이, 모든 기기)**: `assets/_gemini/ui_icons.png`(4×4) → `python3 tools/slice_magenta_grid.py assets/_gemini/ui_icons.png 4 4 assets/ico2 home,quiz,egg,battle,pets,dex,friends,mission,settings,sound,elem,map,deco,relic,rebirth,boss --scale 5 --colors 32 --wm`.
  아래 메뉴·위 단추·홈 양옆 단추가 `ico2/*`를 씀. 예전 키(tabs/quiz·icons/backpack·ui/urn …)는 ui5.js `ALIAS`가 새 아이콘으로 바꿔 줌(제목 아이콘까지 같은 모양).
- **막대·단추 틀(제미나이)**: `assets/_gemini/ui_frames.png` → `python3 tools/slice_ui_frames.py assets/_gemini/ui_frames.png <폴더> dock,top,pill1,pill2,pill3,round,bigred,card --px 6`
  (도트 한 칸 = 원본 6px, 칸 가운데 색으로 되돌림) → 긴 막대는 양끝 12칸 + 가운데 16칸만 남겨 `assets/mob/{dock,top}.png`, 나머지 `pill·round·bigred·card`. build.py가 `--mb-*`, `--i2-*` 변수로 넣음.
- **앱처럼 쓰기**: 저장소 맨 위 `manifest.webmanifest` + `icon-192/512/180.png`, `icon-mask-512.png`(제미나이 앱 아이콘 `assets/_gemini/app_icon.png`).
  폰 크롬 ⋮ → '홈 화면에 추가'(또는 '앱 설치') / 아이폰 사파리 공유 → '홈 화면에 추가' → 주소창 없이 열림(`body.app-mode`).
- 검사: `python3 test/phone_shot.py [가로 세로 배율]`(8화면 + [☰] 메뉴 + 잘린 글자) → shots/phone/ · `python3 test/ui5_audit.py 390 760`·`360 740`·`760 390`·`1366 657`(모두 0).
  설정 단추는 폰에서 숨으니 검사 스크립트는 `document.querySelector('[data-act=settings]').click()`으로 누름.

## 안쪽 칸 새 디자인 (12/10) — src/look.css (매끈한 그림, 도트 아님)
- 사용자: 창틀은 좋은데 안쪽 탭·문제 칠판·답 상자(빨파초노)·상자 디자인이 구림 → "도트로 안 해도 되니 제미나이로 제대로". **창틀(스킨·막대)은 도트 그대로, 안쪽만 매끈한 모바일 게임 그림.**
- 원본(제미나이, 마젠타 바탕, 4조각으로 크게 캡처해 이어 붙임): `assets/_gemini/ui2_quiz.png`(칠판 + 답 버튼 4색) · `assets/_gemini/ui2_parts.png`(탭 2 · 칩 2 · 버튼 4 · 상자 1).
  자르기 `python3 tools/cut_smooth.py 그림 폴더 이름들 --webp`(가장자리 분홍 번짐을 풀어 반투명으로, 마젠타 그림자도 지움) → `assets/ui3/*.webp` → build.py `--u3-<이름>`.
  칠판은 가운데 분필 받침을 빼고 양쪽만 이어 9조각(`board`), 받침은 따로(`tray`, `.qz-board::after`). 버튼 색 더(분홍·보라·금·회색·꺼짐)는 파랑·빨강·주황을 색 돌려 만듦(HSV).
- 크기는 각 규칙의 `--s`(원본 → 화면 배율) 하나로: 칠판 board 112 · 답 ans 46 46 62 176(왼쪽에 흰 동그라미, 번호 `b`를 그 위에 절대 위치) · 탭 tab 100 64 34 64 · 칩 chip 60 76 70 76 · 버튼 btn 50 56 62 56 · 상자 panel 56 56 84 56.
  답 버튼 높이는 `221px × --s`로 고정(동그라미가 늘어나지 않게), 글은 두 줄까지. 맞음/틀림은 drop-shadow 빛 + 번호 동그라미 초록/빨강.
- 입힌 곳: `.qz-board`·`.qz .choice`(퀴즈) · `.btq-c button`(배틀·보스·대결 보기, 순서대로 빨파초노) · `.seg button`(폴더 탭, 교사 탭 포함) · `.fchip` · `.btn`(모든 색) ·
  `.tabbody`·`.card[class="card"]`(꾸밈 없는 카드만)·lucky/center/auto-clean/evo-list/grind/bp-next/tw-info/tw-next/soon/t-boss/tdash 카드·`.cg-card`·`.fr-empty`·해설 `.xp` · 얇은 띠 `.qz-road`·`.pt-stats`·`.egg-rail` · `.qz-subj`·`.qz-combo`.
  배경 그림이 있는 카드(탐험·스테이지·탑·보스 대기실 등)는 일부러 뺌(가운데 채움이 배경을 덮음).

## 문제 기억 · 새 문제 종류 · 5-2 · 마스터 단계 (12/10)
- 사용자: 한 학생이 3000문제를 풀고 9월드 → 913문제를 3번 넘게 봄(답을 외움), 마지막 월드도 곧. "좋은 방법 전부".
- **문제 기억(engine.js)**: 문제마다 `s.qm[키] = 틀린수×1e8 + 연속정답×1e7 + 다시낼때`(키 = 문제 글 90자|정답 40자 해시 `EM.qKey`, qlog 와 같은 자르기),
  `s.qn` = 모든 곳(퀴즈·배틀·보스·대결)에서 푼 수, `logQ`가 `qmLearn`을 부름. 간격 `QM_GAP` [틀림 5, 1번 40, 2번 120, 3번 350, 그 뒤 900]문제 뒤.
  `pickReview`: 다시 풀 차례인 틀린 문제 50% · 복습 차례 28% · 나머지 처음 보는 문제, 다 외웠으면 가장 먼저 돌아올 것. 퀴즈 탭(`nextQuestion`)·반 보스(`pickQ`)가 씀(대결은 두 사람 같은 문제라 그대로 무작위).
  처음 쓸 때 예전 `qlog`(최근 300개)로 기억을 채움(`qmEnsure`). 다시 나온 틀린 문제는 퀴즈 위 표에 빨간 '다시'. 저장 크기: 1555문제 다 보면 qm 약 29KB.
- **새 문제 종류**(`tools/qbank_words.py` → `t` 필드): `say` 듣고 고르기(`say` 읽을 낱말, `sp` 소리를 못 내는 기기에서 보일 [한글 소리]) · `spell` 바른 철자(틀린 철자 `misspell`) · `order` 바른 문장(`reorder`, 첫 대문자·끝 문장부호는 제자리).
  퀴즈 탭: 철자·문장은 **글자·낱말 카드**를 눌러 만들고 다 채우면 바로 채점(`tileHTML`·`tlPick`/`tlUn`/`tlBack`, 크롬북은 글자 키·Backspace도 됨), 만든 답은 `EM.answer(…, mine)`으로 기록·해설에.
  배틀·보스·대결에서는 같은 문제가 4지선다. 듣기는 `speechSynthesis`(en-US, 0.8배) — 문제가 뜰 때 한 번 자동(`autoSay`), 🔊 단추로 다시. `UIX.qText/say/autoSay`.
- **5-2 넣음**(천재 함순애, T셀파 목차): L5 I'd Like Fried Rice · L6 What Will You Do This Summer? · L7 I Visited My Uncle in Jeju-do · L8 How Much Are the Shoes? —
  낱말(`EXTRA5` '음식 주문/맛/여름 계획/지난 일/물건 사기(5-2)', 단계 15)·문장 20개(단계 20). 학급 퀴즈 설정의 단계는 그대로(새 단계 번호 없음).
  지금 1917문제(12/23 교과서 1~12단원 낱말·표현 추가, 예전 1555문제는 글이 그대로라 푼 기록 유지).
- **마스터 단계**: 세 번 연속 맞힌 '외운 문제'(`s.qmM`) 20개마다 1단계(`s.masterLv`), 오를 때 보석 40·열쇠 1(`emit('master')` → 금색 알림).
  모든 월드를 열면 퀴즈 아래 길이 '마스터 n단계까지 외울 문제 n개'로 바뀜(그 전엔 월드 길 옆에 ⭐n). 업적·칭호 a_ms1/5/10/30/60. 교사 상세에 외운 문제·마스터 단계·본 문제.
- 검사: `node test/engine.test.js`(문제 기억·마스터 포함) · `python3 test/newq_shot.py [가로 세로 접두어]`(듣기·철자·문장 카드·마스터 캡처) → shots/newq/.
  `content: missions …` 검사는 원래부터 가끔(날짜·뽑힌 미션에 따라) 실패함.

## 11~15월드 (12/11)
- 사용자: "11단계부터 15단계까지 구현" + "추가 단계에 맞는 새 몬스터". 한 학생이 곧 10월드(마지막)에 닿아서.
- config.js `WORLDS` 11 과자성(땅) · 12 요정숲(풀) · 13 용의산(불) · 14 별빛성(어둠) · 15 신화(빛, 한국 신화 수호 동물 아기 모습).
  가격 ×60 · 수익 ×50씩, 퀴즈 관문 req 3500·4400·5400·6500·7700, `UNLOCK_FEE` 3e4(11~15 같음), `GEM_COST.unlock` 180~300.
  펫 30종 추가(`PET_LIST` 96종, 월드마다 일반 2·희귀·영웅·전설·신화) + `EVO_NAMES` · `MOVE`. 도감 480칸.
- content.js `WORLD_EL`(속성)·`WORLD_POW`(그 월드 들어올 때 팀 힘, sim3 `--pow`로 잼: 11~14 약 4.5만, 15 6만) · `refAtk`·`exitPow`가 월드 수를 따름. 업적 a_world3 '신화의 주인'(15월드).
- ui.js `SCENES` 11~15(그림 배경이 없을 때 그리는 풍경 — 없으면 sceneSVG가 멈췄음), 시작 화면 알 목록이 WORLDS를 따름.
- 밸런스(sim3, `HOURS=150 node tools/sim3.js fast|normal`): 빠름 W11 20h·W15 46h / 보통 W11 51h·W15 128h. 퀴즈 관문이 정함.
- **그림(제미나이, 12/11 새벽 완료)**: 채팅 "Candy Monster Evolution". 월드마다 16:9 한 장에 6열×3줄 진화 시트(1줄 아기·2줄·3줄, 정면, 마젠타 바탕)를
  4조각으로 크게 캡처해 이어 붙임(`assets/_gemini/w11~15_front.png`, w12 는 `w12_front_smooth.png`) → `python3 tools/slice_evo_sheet.py 시트.png 11 front --scale 5 --scale23 6`
  (pets/wN_0c · evo/wN_0c_e2 · evo/wN_0c_e3, 정사각 캔버스 1단계 약 52~65·2·3단계 약 70~80). 그 뒤 가장자리 분홍 번짐(빛나는 등불·불꽃 둘레)을 따로 지움.
  · 13월드 1번은 처음 그림이 유명 캐릭터와 닮아 **불씨도롱뇽→용암도롱뇽→마그마 도롱뇽 정령**(움직임 crawl)으로 바꿈: 한 줄 3마리 `assets/_gemini/w13_newt.png`(--scale 11).
  · 알: 한 줄 5개 `assets/_gemini/eggs_w11_15.png` → `slice_magenta_grid.py … 5 1 … --scale 8` → 66×66 가운데(eggs/w11~15).
  · 놀이터 배경: 월드마다 2.5D 지도 `assets/_gemini/bg_w11~15.png` → `pixelize.py --w 256 --colors 64`(bg/w11~15).
  · 결투장: 2×2 모음 `assets/_gemini/arena_set4.png`(11~14) → `slice_grid.py`(반 크기 캡처면 제미나이 별 자리도 반으로, 12/11 고침) · 15 는 한 장 `arena_w15.png` → `pixelize.py --w 352 --crop 0,6,1360,759`.
  · 옆모습(face, 12/15): 앞모습 시트를 3×3 두 장(1~3번·4~6번 펫)으로 나눠(`_up/wN_a|b.png`, 깃 제외) 제미나이에 붙여 넣고 "SAME 9 monsters … SIDE VIEW facing RIGHT"(1:1) →
    2048 그림을 위·아래 반씩 캡처해 이어 붙임(`assets/_gemini/face_wNa|b.png`) → `python3 tools/w1x_face.py 그림 월드 a|b`(cut_face_grid + make_face, 90장).
    make_face 는 걷기 시트가 없는 1단계도 face_raw 를 씀. 왼쪽을 보고 나온 것(w13_03_e3)은 face_raw 에서 좌우 뒤집음. 분홍 펫(w11_04 솜사탕양·w12_06 나비 요정)은 분홍 번짐 지우기에서 뺄 것.
  · 걷기 시트·움직임 띠는 없음(놀이터에서 정면 그림이 미끄러지듯 움직임). 프롬프트 `docs/prompts/head.txt` + `w11~15.txt`, 진행 `docs/w11-15-진행.md`.
  · 시트 원본 조각 폴더(`assets/_gemini/w1?/`, `w13newt/`)는 깃에서 뺌.
- 검사: `node test/engine.test.js`(펫 96·월드별 6마리·표 길이) · `python3 test/w15_shot.py 390 760`(모든 월드 연 화면 + 넘침) · `python3 test/w15_battle.py 390 760`(11~15 결투장) · `test/sync_test.py`(낱말·철자 카드 문제도 풀도록 고침).

## 10월드 뒤로 '꺾임' 고침 (12/15)
- 사용자: 하는 학생이 10단계 이후로 꺾였다(막힘). 원인 두 가지:
  1. **가방이 전설로 가득 차면 부화가 멈춤**: 9~10월드쯤 알을 깨면 거의 전설만 나오는데, 자동 정리·'가방이 꽉 찼어요' 창은 영웅까지만 정리 → 400칸이 전설 1단계로 차서 '정리할 펫이 없어요'로 막힘
     (sim3 봇도 31시간째부터 부화 0, W10 39h·W11 51h로 늘어짐). → 자동 정리에 **전설** 칩 추가(`AUTO_G`), 가방 꽉 참 창에 [동의 (전설도 자동 정리)](`bagClean data-leg`).
     정리 대상은 그대로 1단계·장착/최애/잠금/탐험 아닌 펫만, 도감에 처음 나온 펫은 자동 정리 안 됨. 검사 `python3 test/bagfull_leg.py 390 760`.
  2. **해금비가 너무 큼**: 가격은 월드마다 ×60인데 수익은 ×50 → 11~15월드 해금비(알값×3만)를 모으는 데 월드마다 12~20시간. → `UNLOCK_FEE` 10~15를 5500·5500·4600·3800·3200·2700으로.
- sim3(150h, 전설 자동 정리 켬): 보통 W10 28.5h → W15 67.6h(월드마다 4~10h) · 빠름 W15 33h · 천천히 W15 129h(퀴즈 관문). 스테이지는 다음 월드 갈 무렵 다 깸.

## '해 단위 돈이 안 벌린다' — 해금비 상한 (12/15 새벽)
- 학생 말: 10월드에서 해 단위 돈이 안 모여서 꺾였다. sim3로 재 보니 8월드부터 해금비가 **그때 수익의 65~330시간치**(예전 W10 600해, W11 3.6자).
  환생을 잘 안 하는 학생(`NOREB=1`)은 W9·W10에서 각각 30시간씩 코인만 모음. 월드 안에서는 수익이 거의 안 늘어서(새 월드 알을 깨야 ×50) 기다리는 것밖에 없었음.
- 고침(engine.js `unlockFee(w, s)`): **처음 여는 월드**의 해금비 = min(예전 값, `stats.bestCps`(지금까지 최고 초당 수익, tick 에서 2초마다 `noteBestCps`) × `CONFIG.UNLOCK_CAP_SEC`(6시간)).
  최고 수익은 줄지 않으니 펫을 빼서 값을 낮출 수 없음. 환생 뒤 다시 여는 월드는 예전 값. ui.js 알 가게 배너도 `EM.unlockFee(w, S)`.
- 알 가게: 다음 월드가 퀴즈 관문 전이면 퀴즈 막대 밑에 **코인 막대**(지금 코인 / 해금비, `.eb-cbar[data-goal]`), 열 수 있는데 코인이 모자라면 [월드 열기] 단추 안에 얇은 막대(`.ub-prog`).
  `updateAffordance()`가 `[data-goal]`을 계속 채움.
- sim3 손잡이: `NOREB=1`(환생 안 함) · `NOEVO=1`(진화 안 함) · `CAP=시간`(상한 시험) · `SAVEH=시간`(봇이 해금비를 모으기 시작하는 기준, 기본 8) · `DUMP_W=10`(그 월드에 닿은 봇 저장을 /tmp/dump_w10.json).
  출력 끝에 '코인 때문에 기다린 시간(… 해금비=수익 n시간치, 새 알 1개=n초)'.
  결과(140h): 보통 W10 22.9h·W15 65.8h · 환생 안 함 W10 22.9h·W15 65.6h · 환생·진화 안 함 W10 24.7h·W15 66.8h · 빠름 W15 28.5h · 천천히 W15 128.7h → 모두 퀴즈 관문이 정함.
- 직접 해 보기: `NOREB=1 NOEVO=1 DUMP_W=10 node tools/sim3.js normal` → `python3 test/w10_play.py 390 760`(그 저장으로 알 가게·관문 통과·월드 열기) → shots/w10play/.
  (그 봇: W10 수익 5.74경/초 → W11 해금비 예전 6600해 → 지금 12.4해, 열면 수익 287경/초, W11 알 1개 약 40초)

## 끝판까지 해 보기 (12/15 아침)
- 사용자: "게임 엔드까지 플레이해 보고 버그·막히는 부분 고쳐". sim3 봇으로 300시간까지 돌리고 그 저장으로 화면을 모두 눌러 봄. 막힌 곳 세 가지:
  1. **15월드 끝에서 가방이 신화로 가득** → 부화 멈춤(90시간 저장: 400칸 중 394가 신화 1단계). → 자동 정리에 **신화** 칩(`AUTO_G`), 가방 꽉 참 창에 [동의 (신화도 자동 정리)](`bagClean data-myth`). 검사 `python3 test/bagfull_leg.py 390 760 mythic`.
  2. **모든 등급을 자동 정리로 두면 환생 뒤 팀을 못 만듦**(새 펫이 다 팔림). → engine.js `shouldAutoSell`: 장착 칸이 비었으면 남김, 칸이 차 있어도 장착한 펫 중 가장 약한 것(최애·잠금 제외, `autoSellWeakest`)보다 세면
     남기고 그 자리에 바로 바꿔 끼움(`s._autoSwap`). 그래서 가방이 다시 차지는 않음(engine.test 의 '미스터리 알 + 자동 정리' 검사가 이 규칙을 봄).
  3. **15월드 스테이지 6~10은 깰 수 없었음**: 마지막 월드 끝 힘이 예전처럼 ×25 → 궁극·초월 팀으로도 필요 힘이 팀의 8~28배. → `CONFIG.LAST_EXIT` 1(content.js `exitPow`).
     sim3: 1이면 15월드 들어온 뒤 약 4시간에 끝판 보스(15-10), 1.5면 약 20시간, 2 이상이면 200시간에도 못 깸. 다시 재기 `LAST_EXIT=1.5 HOURS=160 node tools/sim3.js normal` → '마지막 월드 스테이지 깬 때'.
- sim3 손잡이 추가: `DUMP_H=시간`(그 시간의 봇 저장 → /tmp/dump_hN.json) · `LAST_EXIT=값`. 자동 정리는 전설·신화까지 켬.
- 끝판 화면 검사: `python3 test/end_play.py 가로 세로 /tmp/dump_hN.json`(15월드 저장으로 알 1·10·100, 펫 탭, 11~15 진화 연출, 도감, 스테이지 15-10, 탑, 아레나, 경기장 이동, 탐험 받기, 환생, 퀴즈, 큰 수 → 화면에 NaN·undefined·Infinity·오류·가방 꽉 참이 있으면 실패) → shots/endplay/.
  큰 수: 무량대수를 넘으면 `1.00e72`처럼 보임(보통 놀이로는 1e40 안팎까지만 감).
- 남은 점: 진화를 전혀 안 하는 학생은 13월드 스테이지쯤부터 배틀을 못 깸(예전과 같음, 월드 열기·부화는 막히지 않음).
