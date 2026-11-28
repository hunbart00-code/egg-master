# 🥚 에그 마스터 (Egg Master)

학급용 퀴즈 + 방치형 펫 수집 도트 게임. 퀴즈를 풀어 알을 모으고, 펫을 부화·진화시켜요.

- 플레이: `index.html` (깃허브 페이지 주소로 열면 온라인 저장까지 동작)
- 온라인 저장: Firebase 프로젝트 `egg-master-eb78e` (Firestore 서울, 익명 로그인)
  - 저장 위치: `classes/{학급}` · `classes/{학급}/students/{번호}`
  - 보안 규칙: `firebase/firestore.rules` (콘솔 → Firestore → 규칙에 붙여넣고 게시)
- 만들기: `python3 build.py` → `dist/egg-master.html` 을 `index.html` 로 복사해서 올림
- 자세한 사용법: `시작하기.md`, `로그인·온라인저장.md`, 개발 메모: `CLAUDE.md`
