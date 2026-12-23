# 영어 낱말 위주 + 문장 조금 (12/3) — 알파벳은 이제 익혀서 너무 쉬운 문제(대·소문자, 순서, 첫 글자)는 뺌
#  단계  2 '그림 낱말'  : 그림 ↔ 낱말, 가운데 빈칸, 읽는 소리
#  단계 13·14·15        : 3·4·5학년 교과서 낱말 — 뜻·영어 고르기, 읽는 소리
#  단계 20 '문장'        : 교과서 기본 문장 — 뜻·영어 고르기, 빈칸 낱말
# 모든 낱말·문장에 한글 읽는 소리([애플])를 붙여요. 형식: (단계, 문제, 정답, 오답1, 오답2, 오답3, 해설)
from qbank_alpha import WORDS as PIC_WORDS, CVC, LOOK, clash
from qbank_english import WORDS as GRADE_WORDS

PRON = {
    'cat': '캣', 'dog': '독', 'pig': '피그', 'cow': '카우', 'bird': '버드', 'fish': '피시', 'lion': '라이언', 'tiger': '타이거',
    'duck': '덕', 'rabbit': '래빗', 'bear': '베어', 'monkey': '멍키', 'red': '레드', 'blue': '블루', 'yellow': '옐로',
    'green': '그린', 'black': '블랙', 'white': '화이트', 'pink': '핑크', 'brown': '브라운', 'one': '원', 'two': '투',
    'three': '쓰리', 'four': '포', 'five': '파이브', 'six': '식스', 'seven': '세븐', 'eight': '에잇', 'nine': '나인',
    'ten': '텐', 'mom': '맘', 'dad': '대드', 'sister': '시스터', 'brother': '브라더', 'grandma': '그랜마', 'grandpa': '그랜파',
    'baby': '베이비', 'eye': '아이', 'nose': '노즈', 'mouth': '마우스', 'ear': '이어', 'hand': '핸드', 'foot': '풋',
    'head': '헤드', 'pen': '펜', 'pencil': '펜슬', 'book': '북', 'bag': '백', 'eraser': '이레이서', 'ruler': '룰러',
    'apple': '애플', 'banana': '바나나', 'milk': '밀크', 'bread': '브레드', 'egg': '에그', 'water': '워터', 'happy': '해피',
    'sad': '새드', 'hungry': '헝그리', 'tired': '타이어드', 'angry': '앵그리', 'sunny': '써니', 'rainy': '레이니',
    'cloudy': '클라우디', 'snowy': '스노위', 'windy': '윈디', 'hot': '핫', 'cold': '콜드', 'run': '런', 'jump': '점프',
    'swim': '스윔', 'sing': '싱', 'dance': '댄스', 'cook': '쿡', 'read': '리드', 'sleep': '슬립', 'skate': '스케이트',
    'school': '스쿨', 'park': '파크', 'zoo': '주', 'library': '라이브러리', 'hospital': '하스피털', 'market': '마켓',
    'house': '하우스', 'hat': '햇', 'shirt': '셔츠', 'pants': '팬츠', 'shoes': '슈즈', 'socks': '삭스', 'skirt': '스커트',
    'gloves': '글러브즈', 'eleven': '일레븐', 'twelve': '트웰브', 'thirteen': '써틴', 'fifteen': '피프틴', 'twenty': '트웬티',
    'thirty': '써티', 'fifty': '피프티', 'one hundred': '원 헌드레드', 'Monday': '먼데이', 'Tuesday': '튜즈데이',
    'Wednesday': '웬즈데이', 'Thursday': '써즈데이', 'Friday': '프라이데이', 'Saturday': '새터데이', 'Sunday': '선데이',
    'pizza': '피자', 'chicken': '치킨', 'salad': '샐러드', 'juice': '주스', 'cake': '케이크', 'rice': '라이스',
    'cookie': '쿠키', 'big': '빅', 'small': '스몰', 'tall': '톨', 'short': '쇼트', 'long': '롱', 'fast': '패스트',
    'slow': '슬로', 'math': '매스', 'science': '사이언스', 'music': '뮤직', 'art': '아트', 'P.E.': '피이',
    'English': '잉글리시', 'Korean': '코리언', 'social studies': '소셜 스터디즈', 'doctor': '닥터', 'teacher': '티처',
    'pilot': '파일럿', 'police officer': '폴리스 오피서', 'farmer': '파머', 'singer': '싱어', 'scientist': '사이언티스트',
    'firefighter': '파이어파이터', 'vet': '벳', 'January': '재뉴어리', 'February': '페브루어리', 'March': '마치',
    'April': '에이프릴', 'May': '메이', 'June': '준', 'July': '줄라이', 'August': '어거스트', 'September': '셉템버',
    'October': '악토버', 'November': '노벰버', 'December': '디셈버', 'headache': '헤데이크', 'stomachache': '스터먹에이크',
    'toothache': '투스에이크', 'fever': '피버', 'runny nose': '러니 노즈', 'bank': '뱅크', 'post office': '포스트 오피스',
    'museum': '뮤지엄', 'bakery': '베이커리', 'bookstore': '북스토어', 'police station': '폴리스 스테이션',
    'fire station': '파이어 스테이션', 'Korea': '코리아', 'China': '차이나', 'Japan': '재팬', 'Canada': '캐나다',
    'France': '프랜스', 'Brazil': '브러질', 'the U.S.': '더 유에스', 'the U.K.': '더 유케이', 'first': '퍼스트',
    'second': '세컨드', 'third': '써드', 'fourth': '포스', 'fifth': '피프스', 'tenth': '텐스',
    'ant': '앤트', 'ball': '볼', 'bus': '버스', 'car': '카', 'cup': '컵', 'door': '도어', 'elephant': '엘리펀트',
    'fox': '팍스', 'frog': '프로그', 'flower': '플라워', 'girl': '걸', 'goat': '고트', 'grape': '그레이프', 'horse': '호스',
    'ice cream': '아이스크림', 'jet': '젯', 'kite': '카이트', 'king': '킹', 'key': '키', 'leg': '레그', 'lemon': '레먼',
    'moon': '문', 'nut': '넛', 'net': '넷', 'orange': '오렌지', 'owl': '아울', 'queen': '퀸', 'rain': '레인', 'ring': '링',
    'robot': '로봇', 'sun': '선', 'star': '스타', 'snake': '스네이크', 'sock': '삭', 'tree': '트리', 'train': '트레인',
    'tomato': '토마토', 'umbrella': '엄브렐러', 'van': '밴', 'violin': '바이올린', 'watch': '워치', 'box': '박스',
    'yo-yo': '요요', 'zebra': '지브러',
    # 12/23 교과서 1~12단원 전부 (메이트 문제 은행과 같은 낱말)
    'India': '인디아', 'albums': '앨범즈', 'buttons': '버튼즈', 'forks': '포크스', 'maps': '맵스', 'spoons': '스푼즈', 'borrow a pen': '바로 어 펜', 'bring animals': '브링 애니멀즈', 'ride a bike': '라이드 어 바이크', 'eat here': '잇 히어', 'sit here': '싯 히어', 'pencil case': '펜슬 케이스', 'bottle': '바틀', 'textbook': '텍스트북', 'top': '탑', 'phone': '폰', 'go shopping': '고 쇼핑', 'go to the movies': '고 투 더 무비즈', 'play a board game': '플레이 어 보드 게임', 'do homework': '두 홈워크', 'read comic books': '리드 코믹 북스', 'go swimming': '고 스위밍', 'join a science camp': '조인 어 사이언스 캠프', 'learn taekwondo': '런 태권도', 'grow tomatoes': '그로 토메이토즈', 'visit my grandpa': '비짓 마이 그랜파', 'go to the beach': '고 투 더 비치', 'read many books': '리드 메니 북스', 'picked watermelons': '픽트 워터멜론즈', 'swam in the sea': '스왬 인 더 씨', 'made chocolate cookies': '메이드 초콜릿 쿠키즈', 'visited my grandma': '비지티드 마이 그랜마', 'went to a festival': '웬트 투 어 페스티벌', 'played basketball': '플레이드 배스킷볼', 'carrot cake': '캐럿 케이크', 'beef steak': '비프 스테이크', 'fruit salad': '프루트 샐러드', 'tomato spaghetti': '토메이토 스파게티', 'cheese pizza': '치즈 피자', 'orange juice': '오렌지 주스', 'tasty': '테이스티', 'try on': '트라이 온', 'get up': '겟 업', 'go to bed': '고 투 베드', 'eat breakfast': '잇 브렉퍼스트', 'come home': '컴 홈', 'study English': '스터디 잉글리시', 'go to school': '고 투 스쿨', 'actor': '액터', 'pianist': '피애니스트', 'animal trainer': '애니멀 트레이너', 'travel writer': '트래블 라이터', 'soccer player': '사커 플레이어', 'designer': '디자이너',
    # 5학년 더 (천재 함순애 5-1: 어디에서 왔니 · 이것들은 뭐니 · 사진 찍어도 되니 · 누구의 펜이니 + 생활 낱말)
    'Australia': '오스트레일리아', 'Vietnam': '베트남', 'Spain': '스페인', 'glasses': '글래시즈', 'jeans': '진즈',
    'sneakers': '스니커즈', 'chopsticks': '찹스틱스', 'scissors': '시저즈', 'take pictures': '테이크 픽처즈',
    'touch': '터치', 'use': '유즈', 'open': '오픈', 'close': '클로즈', 'borrow': '바로', 'mine': '마인', 'yours': '유어즈',
    'his': '히즈', 'hers': '허즈', 'whose': '후즈', 'cap': '캡', 'weekend': '위켄드', 'usually': '유주얼리',
    'sometimes': '썸타임즈', 'always': '올웨이즈', 'exercise': '엑서사이즈', 'visit': '비짓', 'cousin': '커즌',
    'uncle': '엉클', 'left': '레프트', 'right': '라이트', 'straight': '스트레이트', 'next to': '넥스트 투',
    'behind': '비하인드', 'in front of': '인 프런트 오브', 'sick': '식', 'cough': '코프', 'medicine': '메디슨',
    'rest': '레스트', 'birthday': '버스데이', 'favorite': '페이버릿', 'subject': '서브젝트', 'dream': '드림', 'job': '잡',
    # 천재(함순애) 5-2: Lesson 5 I'd Like Fried Rice · 6 What Will You Do This Summer? · 7 I Visited My Uncle in Jeju-do · 8 How Much Are the Shoes?
    'fried rice': '프라이드 라이스', 'noodles': '누들즈', 'soup': '수프', 'sandwich': '샌드위치', 'dumplings': '덤플링즈',
    'spaghetti': '스파게티', 'delicious': '딜리셔스', 'spicy': '스파이시', 'sweet': '스위트', 'salty': '솔티',
    'summer': '써머', 'vacation': '베이케이션', 'camping': '캠핑', 'travel': '트래블', 'learn': '런', 'beach': '비치',
    'mountain': '마운틴', 'plan': '플랜', 'go fishing': '고 피싱', 'visited': '비지티드', 'went': '웬트', 'saw': '쏘',
    'made': '메이드', 'bought': '봇', 'watched': '왓치트', 'yesterday': '예스터데이', 'last weekend': '래스트 위켄드',
    'island': '아일랜드', 'how much': '하우 머치', 'price': '프라이스', 'cheap': '칩', 'expensive': '익스펜시브',
    'T-shirt': '티셔츠', 'jacket': '재킷', 'dollar': '달러',
}
# 5학년 낱말 더(단계 15에 함께): 주제 → [(영어, 뜻)]
EXTRA5 = {
    '나라': [('Australia', '호주'), ('Vietnam', '베트남'), ('Spain', '스페인'), ('Korea', '한국'), ('Canada', '캐나다')],
    '물건(여럿)': [('glasses', '안경'), ('jeans', '청바지'), ('sneakers', '운동화'), ('chopsticks', '젓가락'), ('scissors', '가위')],
    '해도 되니': [('take pictures', '사진을 찍다'), ('touch', '만지다'), ('use', '사용하다'), ('open', '열다'), ('close', '닫다'), ('borrow', '빌리다')],
    '누구의 것': [('mine', '나의 것'), ('yours', '너의 것'), ('his', '그의 것'), ('hers', '그녀의 것'), ('whose', '누구의')],
    '생활': [('weekend', '주말'), ('usually', '보통'), ('sometimes', '가끔'), ('always', '항상'), ('exercise', '운동하다'), ('visit', '방문하다')],
    '가족·사람': [('cousin', '사촌'), ('uncle', '삼촌'), ('grandma', '할머니'), ('grandpa', '할아버지')],
    '길 찾기': [('left', '왼쪽'), ('right', '오른쪽'), ('straight', '곧장'), ('next to', '~ 옆에'), ('behind', '~ 뒤에'), ('in front of', '~ 앞에')],
    '건강': [('sick', '아픈'), ('cough', '기침'), ('medicine', '약'), ('rest', '쉬다'), ('fever', '열')],
    '나에 대해': [('birthday', '생일'), ('favorite', '가장 좋아하는'), ('subject', '과목'), ('dream', '꿈'), ('job', '직업')],
    # 5-2
    '음식 주문(5-2)': [('fried rice', '볶음밥'), ('noodles', '국수'), ('soup', '수프'), ('sandwich', '샌드위치'), ('dumplings', '만두'), ('spaghetti', '스파게티')],
    '맛(5-2)': [('delicious', '맛있는'), ('spicy', '매운'), ('sweet', '달콤한'), ('salty', '짠')],
    '여름 계획(5-2)': [('summer', '여름'), ('vacation', '방학'), ('camping', '캠핑'), ('travel', '여행하다'), ('learn', '배우다'), ('beach', '해변'),
                     ('mountain', '산'), ('plan', '계획'), ('go fishing', '낚시하러 가다')],
    '지난 일(5-2)': [('visited', '방문했다'), ('went', '갔다'), ('saw', '보았다'), ('made', '만들었다'), ('bought', '샀다'), ('watched', '(지켜)보았다'),
                   ('yesterday', '어제'), ('last weekend', '지난 주말'), ('island', '섬')],
    '물건 사기(5-2)': [('how much', '얼마'), ('price', '가격'), ('cheap', '싼'), ('expensive', '비싼'), ('T-shirt', '티셔츠'), ('jacket', '재킷'), ('dollar', '달러')],
    # 12/23 교과서 1~12단원 전부
    '1과 나라·소개': [('Canada', '캐나다'), ('Korea', '한국'), ('India', '인도'), ('France', '프랑스'), ('Vietnam', '베트남'), ('the U.S.', '미국')],
    '2과 여러 물건': [('albums', '앨범들'), ('buttons', '단추들'), ('forks', '포크들'), ('scissors', '가위'), ('maps', '지도들'), ('spoons', '숟가락들')],
    '3과 해도 되는 일': [('take pictures', '사진을 찍다'), ('borrow a pen', '펜을 빌리다'), ('bring animals', '동물을 데려오다'), ('ride a bike', '자전거를 타다'), ('eat here', '여기서 먹다'), ('sit here', '여기에 앉다')],
    '4과 내 물건': [('pencil case', '필통'), ('bottle', '물병'), ('textbook', '교과서'), ('top', '팽이'), ('phone', '전화기')],
    '5과 같이 하자': [('go shopping', '쇼핑하러 가다'), ('go to the movies', '영화 보러 가다'), ('play a board game', '보드게임을 하다'), ('do homework', '숙제를 하다'), ('read comic books', '만화책을 읽다'), ('go swimming', '수영하러 가다')],
    '6과 여름 계획': [('join a science camp', '과학 캠프에 참가하다'), ('learn taekwondo', '태권도를 배우다'), ('grow tomatoes', '토마토를 기르다'), ('visit my grandpa', '할아버지 댁을 방문하다'), ('go to the beach', '해변에 가다'), ('read many books', '책을 많이 읽다')],
    '7과 어제 한 일': [('picked watermelons', '수박을 땄다'), ('swam in the sea', '바다에서 수영했다'), ('made chocolate cookies', '초콜릿 쿠키를 만들었다'), ('visited my grandma', '할머니 댁을 방문했다'), ('went to a festival', '축제에 갔다'), ('played basketball', '농구를 했다')],
    '8과 음식 주문': [('carrot cake', '당근 케이크'), ('beef steak', '소고기 스테이크'), ('fruit salad', '과일 샐러드'), ('tomato spaghetti', '토마토 스파게티'), ('cheese pizza', '치즈 피자'), ('orange juice', '오렌지 주스'), ('tasty', '맛있는')],
    '9과 물건 사기': [('glasses', '안경'), ('gloves', '장갑'), ('socks', '양말'), ('pants', '바지'), ('shoes', '신발'), ('try on', '입어 보다')],
    '10과 하루 일과': [('get up', '일어나다'), ('go to bed', '잠자리에 들다'), ('eat breakfast', '아침을 먹다'), ('come home', '집에 오다'), ('study English', '영어를 공부하다'), ('go to school', '학교에 가다')],
    '12과 되고 싶은 사람': [('scientist', '과학자'), ('actor', '배우'), ('pianist', '피아니스트'), ('animal trainer', '동물 조련사'), ('travel writer', '여행 작가'), ('soccer player', '축구 선수'), ('designer', '디자이너')],
}

# 교과서 기본 문장: (영어, 뜻, 읽는 소리, 빈칸 낱말 또는 None, 빈칸 오답 3개)
SENTENCES = [
    ('Hello.', '안녕.', '헬로', None, None),
    ('Goodbye.', '잘 가.', '굿바이', None, None),
    ('See you later.', '나중에 보자.', '씨 유 레이터', 'later', ('happy', 'big', 'long')),
    ('Thank you.', '고마워.', '땡큐', None, None),
    ("I'm sorry.", '미안해.', '아임 쏘리', None, None),
    ("What's this?", '이것은 무엇이니?', '왓츠 디스', None, None),
    ("It's a ball.", '그것은 공이야.', '잇츠 어 볼', 'ball', ('cat', 'pen', 'cup')),
    ('Sit down, please.', '앉아 주세요.', '싯 다운, 플리즈', 'down', ('up', 'in', 'on')),
    ('Stand up, please.', '일어나 주세요.', '스탠드 업, 플리즈', 'up', ('down', 'in', 'at')),
    ('I like apples.', '나는 사과를 좋아해.', '아이 라이크 애플즈', 'like', ('have', 'am', 'go')),
    ('Do you like pizza?', '너는 피자를 좋아하니?', '두 유 라이크 피자', 'pizza', ('milk', 'juice', 'cake')),
    ('Yes, I do.', '응, 좋아해.', '예스, 아이 두', None, None),
    ("No, I don't.", '아니, 안 좋아해.', '노, 아이 돈트', None, None),
    ("I'm happy.", '나는 행복해.', '아임 해피', 'happy', ('sad', 'hungry', 'tired')),
    ("I'm hungry.", '나는 배고파.', '아임 헝그리', 'hungry', ('happy', 'angry', 'tired')),
    ('Look at the sky.', '하늘을 봐.', '룩 앳 더 스카이', 'Look', ('Sit', 'Run', 'Jump')),
    ('How old are you?', '너는 몇 살이니?', '하우 올드 아 유', 'old', ('many', 'much', 'tall')),
    ("I'm ten years old.", '나는 열 살이야.', '아임 텐 이어즈 올드', 'ten', ('two', 'six', 'five')),
    ('How many cats?', '고양이가 몇 마리니?', '하우 메니 캣츠', 'many', ('old', 'much', 'big')),
    ('Can you swim?', '너는 수영할 수 있니?', '캔 유 스윔', 'swim', ('sing', 'run', 'cook')),
    ('Yes, I can.', '응, 할 수 있어.', '예스, 아이 캔', None, None),
    ('How are you?', '어떻게 지내?', '하우 아 유', None, None),
    ("I'm fine, thank you.", '잘 지내, 고마워.', '아임 파인, 땡큐', 'fine', ('sad', 'big', 'tall')),
    ('What time is it?', '몇 시니?', '왓 타임 이즈 잇', 'time', ('day', 'color', 'name')),
    ("It's nine o'clock.", '9시야.', '잇츠 나인 어클락', 'nine', ('ten', 'two', 'five')),
    ("How's the weather?", '날씨가 어때?', '하우즈 더 웨더', 'weather', ('time', 'name', 'color')),
    ("It's sunny.", '맑아.', '잇츠 써니', 'sunny', ('rainy', 'snowy', 'windy')),
    ("It's rainy.", '비가 와.', '잇츠 레이니', 'rainy', ('sunny', 'cloudy', 'hot')),
    ('What day is it today?', '오늘은 무슨 요일이니?', '왓 데이 이즈 잇 투데이', 'day', ('time', 'color', 'name')),
    ("It's Monday.", '월요일이야.', '잇츠 먼데이', 'Monday', ('Friday', 'Sunday', 'Tuesday')),
    ('Where is my cap?', '내 모자는 어디 있니?', '웨어 이즈 마이 캡', 'Where', ('What', 'Who', 'How')),
    ("It's on the desk.", '책상 위에 있어.', '잇츠 온 더 데스크', 'on', ('in', 'up', 'at')),
    ("Let's play soccer.", '축구하자.', '렛츠 플레이 사커', 'soccer', ('music', 'apple', 'book')),
    ('What are you doing?', '너는 무엇을 하고 있니?', '왓 아 유 두잉', None, None),
    ("I'm reading a book.", '나는 책을 읽고 있어.', '아임 리딩 어 북', 'book', ('ball', 'cake', 'bird')),
    ('How much is it?', '그것은 얼마니?', '하우 머치 이즈 잇', 'much', ('many', 'old', 'tall')),
    ('I want some water.', '나는 물을 좀 원해.', '아이 원트 썸 워터', 'water', ('bread', 'rice', 'pizza')),
    ('Whose bag is this?', '이것은 누구의 가방이니?', '후즈 백 이즈 디스', 'bag', ('pen', 'cup', 'hat')),
    ('Where are you from?', '너는 어디에서 왔니?', '웨어 아 유 프롬', None, None),
    ("I'm from Korea.", '나는 한국에서 왔어.', '아임 프롬 코리아', 'Korea', ('China', 'Japan', 'Canada')),
    ("What's wrong?", '무슨 일이니?', '왓츠 롱', None, None),
    ('I have a headache.', '나는 머리가 아파.', '아이 해브 어 헤데이크', 'headache', ('toothache', 'fever', 'cold')),
    ('I have a cold.', '나는 감기에 걸렸어.', '아이 해브 어 콜드', 'cold', ('headache', 'fever', 'toothache')),
    ('What do you want to be?', '너는 무엇이 되고 싶니?', '왓 두 유 원트 투 비', None, None),
    ('I want to be a doctor.', '나는 의사가 되고 싶어.', '아이 원트 투 비 어 닥터', 'doctor', ('teacher', 'pilot', 'singer')),
    ('When is your birthday?', '너의 생일은 언제니?', '웬 이즈 유어 버스데이', 'birthday', ('name', 'bag', 'school')),
    ("It's May 5th.", '5월 5일이야.', '잇츠 메이 피프스', 'May', ('March', 'June', 'July')),
    ("What's your favorite subject?", '네가 가장 좋아하는 과목은 뭐니?', '왓츠 유어 페이버릿 서브젝트', 'subject', ('color', 'food', 'animal')),
    ('My favorite subject is music.', '내가 가장 좋아하는 과목은 음악이야.', '마이 페이버릿 서브젝트 이즈 뮤직', 'music', ('math', 'art', 'science')),
    ('What did you do yesterday?', '어제 무엇을 했니?', '왓 디드 유 두 예스터데이', None, None),
    ('I played soccer.', '나는 축구를 했어.', '아이 플레이드 사커', 'played', ('play', 'plays', 'playing')),
    ('Can I help you?', '도와 드릴까요?', '캔 아이 헬프 유', 'help', ('swim', 'sing', 'cook')),
    ('Go straight and turn left.', '곧장 가서 왼쪽으로 돌아.', '고 스트레이트 앤 턴 레프트', 'left', ('right', 'up', 'down')),
    ('Would you like some cookies?', '쿠키 좀 먹을래?', '우드 유 라이크 썸 쿠키즈', 'cookies', ('books', 'shoes', 'socks')),
    ('What a nice day!', '정말 좋은 날이구나!', '왓 어 나이스 데이', 'nice', ('sad', 'small', 'slow')),
    # 천재(함순애) 5-1 단원 표현
    ('What are these?', '이것들은 무엇이니?', '왓 아 디즈', 'these', ('this', 'that', 'it')),
    ("They're socks.", '그것들은 양말이야.', '데어 삭스', 'socks', ('gloves', 'shoes', 'glasses')),
    ('Can I take pictures?', '사진을 찍어도 되나요?', '캔 아이 테이크 픽처즈', 'pictures', ('books', 'apples', 'shoes')),
    ('Sure, go ahead.', '그럼, 그렇게 해.', '슈어, 고 어헤드', None, None),
    ("Sorry, you can't.", '미안하지만 안 돼.', '쏘리, 유 캔트', None, None),
    ('Whose pen is this?', '이것은 누구의 펜이니?', '후즈 펜 이즈 디스', 'Whose', ('Where', 'What', 'How')),
    ("It's mine.", '그건 내 거야.', '잇츠 마인', 'mine', ('yours', 'his', 'hers')),
    ('Is it yours?', '그거 네 거니?', '이즈 잇 유어즈', 'yours', ('mine', 'his', 'hers')),
    ("It's Mina's.", '그건 미나의 거야.', '잇츠 미나즈', None, None),
    ('Where is the library?', '도서관은 어디에 있니?', '웨어 이즈 더 라이브러리', 'library', ('hospital', 'park', 'bank')),
    ("It's next to the bank.", '은행 옆에 있어.', '잇츠 넥스트 투 더 뱅크', 'next', ('in', 'on', 'up')),
    ('What do you do on weekends?', '너는 주말에 무엇을 하니?', '왓 두 유 두 온 위켄즈', 'weekends', ('birthdays', 'schools', 'books')),
    ('I usually ride my bike.', '나는 보통 자전거를 타.', '아이 유주얼리 라이드 마이 바이크', 'bike', ('book', 'cake', 'cap')),
    # 천재(함순애) 5-2 단원 표현
    ('What would you like?', '무엇을 드시겠어요?', '왓 우드 유 라이크', 'like', ('want', 'eat', 'have')),
    ("I'd like fried rice.", '볶음밥으로 주세요.', '아이드 라이크 프라이드 라이스', 'rice', ('soup', 'bread', 'milk')),
    ("I'd like noodles.", '국수로 주세요.', '아이드 라이크 누들즈', 'noodles', ('dumplings', 'cookies', 'apples')),
    ('Would you like some soup?', '수프 좀 드실래요?', '우드 유 라이크 썸 수프', 'soup', ('shoes', 'socks', 'books')),
    ('Yes, please.', '네, 주세요.', '예스, 플리즈', None, None),
    ('No, thanks.', '아니요, 괜찮아요.', '노, 땡스', None, None),
    ("It's delicious.", '맛있어요.', '잇츠 딜리셔스', 'delicious', ('spicy', 'salty', 'sweet')),
    ('What will you do this summer?', '이번 여름에 무엇을 할 거니?', '왓 윌 유 두 디스 써머', 'summer', ('winter', 'spring', 'fall')),
    ('I will go camping.', '나는 캠핑하러 갈 거야.', '아이 윌 고 캠핑', 'camping', ('fishing', 'shopping', 'swimming')),
    ("I'll visit my grandma.", '나는 할머니 댁에 갈 거야.', '아일 비짓 마이 그랜마', 'visit', ('play', 'cook', 'read')),
    ('I will learn to swim.', '나는 수영을 배울 거야.', '아이 윌 런 투 스윔', 'learn', ('eat', 'sleep', 'want')),
    ('What did you do last weekend?', '지난 주말에 무엇을 했니?', '왓 디드 유 두 래스트 위켄드', 'last', ('next', 'first', 'fast')),
    ('I visited my uncle in Jeju-do.', '나는 제주도에 있는 삼촌 댁에 갔어.', '아이 비지티드 마이 엉클 인 제주도', 'uncle', ('aunt', 'cousin', 'teacher')),
    ('I went to the beach.', '나는 해변에 갔어.', '아이 웬트 투 더 비치', 'beach', ('bank', 'park', 'zoo')),
    ('I saw a big fish.', '나는 큰 물고기를 봤어.', '아이 쏘 어 빅 피시', 'saw', ('see', 'sees', 'seeing')),
    ('How much are the shoes?', '그 신발은 얼마니?', '하우 머치 아 더 슈즈', 'shoes', ('socks', 'pants', 'gloves')),
    ("They're 20,000 won.", '2만 원이야.', '데어 트웬티 따우전드 원', None, None),
    ('How much is the cap?', '그 모자는 얼마니?', '하우 머치 이즈 더 캡', 'much', ('many', 'old', 'tall')),
    ("It's 5,000 won.", '5천 원이야.', '잇츠 파이브 따우전드 원', None, None),
    ("That's expensive.", '그거 비싸다.', '댓츠 익스펜시브', 'expensive', ('cheap', 'happy', 'short')),
    # 12/23 교과서 1~12단원 전부
    ("I'm from France.", '나는 프랑스에서 왔어.', '아임 프롬 프랜스', 'France', ('India', 'Canada', 'Korea')),
    ('This is my cousin, Peter.', '이 사람은 내 사촌 Peter야.', '디스 이즈 마이 커즌, 피터', 'cousin', ('teacher', 'brother', 'friend')),
    ('I can skate well.', '나는 스케이트를 잘 타.', '아이 캔 스케이트 웰', 'skate', ('swim', 'sing', 'cook')),
    ('What are those?', '저것들은 무엇이니?', '왓 아 도즈', 'those', ('this', 'that', 'it')),
    ("They're maps.", '그것들은 지도야.', '데어 맵스', 'maps', ('forks', 'spoons', 'buttons')),
    ('I collect them.', '나는 그것들을 모아.', '아이 컬렉트 뎀', 'collect', ('sell', 'eat', 'draw')),
    ('I have many dolls.', '나는 인형이 많아.', '아이 해브 메니 돌즈', 'many', ('much', 'big', 'old')),
    ('Can I bring my dog?', '내 개를 데려와도 되나요?', '캔 아이 브링 마이 독', 'bring', ('eat', 'read', 'sing')),
    ('You can walk along the lake.', '호수를 따라 걸을 수 있어요.', '유 캔 워크 얼롱 더 레이크', 'walk', ('swim', 'sleep', 'cook')),
    ("You can't ride a bike.", '자전거를 타면 안 돼요.', '유 캔트 라이드 어 바이크', 'ride', ('read', 'eat', 'sing')),
    ('No problem.', '천만에.', '노 프라블럼', None, None),
    ('Whose bottle is that?', '저것은 누구의 물병이니?', '후즈 바틀 이즈 댓', 'bottle', ('book', 'bag', 'cap')),
    ("It's Jiho's.", '그것은 지호의 것이야.', '잇츠 지호즈', None, None),
    ("Let's go shopping.", '쇼핑하러 가자.', '렛츠 고 쇼핑', 'shopping', ('swimming', 'fishing', 'camping')),
    ('How about at 3?', '3시 어때?', '하우 어바웃 앳 쓰리', 'about', ('old', 'much', 'many')),
    ("I'm in!", '나도 할래!', '아임 인', None, None),
    ("Sorry, but I'm busy.", '미안하지만 나는 바빠.', '쏘리, 벗 아임 비지', 'busy', ('happy', 'hungry', 'tall')),
    ("I'll grow tomatoes.", '나는 토마토를 기를 거야.', '아일 그로 토메이토즈', 'grow', ('eat', 'buy', 'wash')),
    ('It will be fun.', '재미있을 거야.', '잇 윌 비 펀', 'fun', ('sad', 'cold', 'late')),
    ('Have a good time.', '즐거운 시간 보내.', '해브 어 굿 타임', 'time', ('name', 'book', 'color')),
    ('How was your weekend?', '주말 어땠니?', '하우 워즈 유어 위켄드', 'was', ('is', 'are', 'will')),
    ('I went to a watermelon festival.', '나는 수박 축제에 갔어.', '아이 웬트 투 어 워터멜론 페스티벌', 'went', ('go', 'goes', 'going')),
    ('We had a great time.', '우리는 즐거운 시간을 보냈어.', '위 해드 어 그레이트 타임', 'had', ('have', 'has', 'having')),
    ('I picked watermelons.', '나는 수박을 땄어.', '아이 픽트 워터멜론즈', 'picked', ('pick', 'picks', 'picking')),
    ("I'd like a cheese pizza.", '치즈 피자 주세요.', '아이드 라이크 어 치즈 피자', 'like', ('look', 'love', 'learn')),
    ('Do you want some more?', '더 먹을래?', '두 유 원트 썸 모어', 'more', ('much', 'many', 'old')),
    ('You can choose beef or chicken.', '소고기나 닭고기를 고를 수 있어요.', '유 캔 추즈 비프 오어 치킨', 'or', ('to', 'at', 'of')),
    ('It is tasty!', '맛있어요!', '잇 이즈 테이스티', 'tasty', ('busy', 'cold', 'tall')),
    ('How much are the socks?', '양말은 얼마예요?', '하우 머치 아 더 삭스', 'much', ('many', 'old', 'tall')),
    ('They are twenty thousand won.', '이만 원이에요.', '데이 아 트웬티 따우전드 원', 'twenty', ('ten', 'thirty', 'forty')),
    ('What color do you want?', '어떤 색을 원하니?', '왓 컬러 두 유 원트', 'color', ('time', 'day', 'name')),
    ('Try these pants on.', '이 바지를 입어 보세요.', '트라이 디즈 팬츠 온', 'on', ('in', 'up', 'at')),
    ('They are too big for me.', '나에게 너무 커요.', '데이 아 투 빅 포 미', 'big', ('small', 'new', 'old')),
    ('What time do you get up?', '너는 몇 시에 일어나니?', '왓 타임 두 유 겟 업', 'time', ('color', 'day', 'name')),
    ('I get up at 7.', '나는 7시에 일어나.', '아이 겟 업 앳 세븐', 'up', ('on', 'in', 'to')),
    ('I go to school at 8:30.', '나는 8시 30분에 학교에 가.', '아이 고 투 스쿨 앳 에잇 써티', 'school', ('bed', 'bank', 'zoo')),
    ('I go to bed at 10.', '나는 10시에 잠자리에 들어.', '아이 고 투 베드 앳 텐', 'bed', ('school', 'bank', 'zoo')),
    ('My favorite subject is math.', '내가 가장 좋아하는 과목은 수학이야.', '마이 페이버릿 서브젝트 이즈 매스', 'math', ('art', 'music', 'science')),
    ("I'm good at drawing pictures.", '나는 그림을 잘 그려.', '아임 굿 앳 드로잉 픽처즈', 'good', ('like', 'well', 'want')),
    ('I want to be a soccer player.', '나는 축구 선수가 되고 싶어.', '아이 원트 투 비 어 사커 플레이어', 'player', ('teacher', 'singer', 'writer')),
    ('I like playing the piano.', '나는 피아노 치는 것을 좋아해.', '아이 라이크 플레잉 더 피애노', 'playing', ('play', 'plays', 'played')),
]

def loan(p, ko):
    """읽는 소리가 곧 뜻인 낱말(바나나·피자…) — 문제에 소리를 보여 주면 답이 보여요"""
    a, b = p.replace(' ', ''), ko.replace(' ', '')
    return a in b or b in a or a[:2] == b[:2]


def josa(word):
    w = word.rstrip(' .?!\'"')
    ch = w[-1] if w else '가'
    if '가' <= ch <= '힣':
        return '을' if (ord(ch) - 0xAC00) % 28 else '를'
    if ch.isdigit():
        return '을' if ch in '013678' else '를'
    return '를'


def pr(en):
    p = PRON.get(en)
    assert p, ('읽는 소리 없음', en)
    return p


# 보기 종류(틀렸을 때 '내가 고른 보기'의 뜻을 보여 주려고): en 영어 낱말 · ko 한글 뜻 · pic 그림 · pron 읽는 소리 · num 숫자 ·
#   sen 영어 문장 · senko 한글 문장 · word 빈칸 낱말 · letter 글자
def build(rng):
    out = []
    def add(lv, q, a, w1, w2, w3, e, kind=None, extra=None):
        out.append((lv, q, a, w1, w2, w3, e, kind, extra))

    def pick(correct, pool, n=3):
        pool = [x for x in dict.fromkeys(pool) if x != correct]
        return rng.sample(pool, n)

    # ---------- 단계 2: 그림 낱말 ----------
    seen = set(); words = []
    for w in PIC_WORDS:
        if w[0] in seen: continue
        seen.add(w[0]); words.append(w)
    for i, (en, ko, pic) in enumerate(words):
        p = pr(en)
        ow = [w for w in words if w[0] != en and not clash(w[0], en)]
        add(2, f'{pic} {ko} — 영어로 하면?', en, *[d[0] for d in rng.sample(ow, 3)], f'{pic} {en} [{p}] = {ko}', 'en')
        add(2, f'{en} — 어떤 그림일까요?' if loan(p, ko) else f'{en} [{p}] — 어떤 그림일까요?', pic, *[d[2] for d in rng.sample([w for w in ow if w[2] != pic], 3)], f'{en} [{p}] = {pic} {ko}', 'pic')
        # 읽는 소리: 번갈아 두 방향
        same = [w for w in words if w[0] != en and w[0][0] == en[0]] + [w for w in words if w[0] != en]
        if i % 2 == 0:
            add(2, f'{pic} {en} — 읽는 소리는?', p, *[PRON[d[0]] for d in pick(None, [x for x in same if PRON[x[0]] != p])][:3], f'{en} [{p}] = {ko}', 'pron')
        else:
            add(2, f"소리가 [{p}]인 낱말은?", en, *[d[0] for d in pick(None, same)][:3], f'{en} [{p}] = {ko}', 'en')
    for en in CVC:
        w = next((x for x in words if x[0] == en), None)
        if not w: continue
        mid = en[1]
        add(2, f'{w[2]} {en[0]} □ {en[2]} — □에 들어갈 글자는?', mid, *pick(mid, list(LOOK[mid]) + list('abcdefghijklmnopqrstuvwxyz')), f'{en} [{pr(en)}] = {w[1]} — 가운데 글자는 {mid}', 'letter')

    # ---------- 단계 13·14·15: 3~5학년 낱말 ----------
    allw = {g: dict(t) for g, t in GRADE_WORDS.items()}
    for k, v in EXTRA5.items():
        allw[5][k] = v
    for g, topics in allw.items():
        lv = 10 + g
        for topic, ws in topics.items():
            if topic == '과거형':
                continue
            for i, (en, ko) in enumerate(ws):
                p = pr(en)
                ds = [w for w in ws if w[0] != en and not {en, w[0]} in ({'small', 'short'}, {'big', 'tall'})]
                d3 = rng.sample(ds, 3)
                if topic == '숫자':
                    add(lv, f"{en} [{p}] — 숫자로 쓰면?", ko, *[d[1] for d in d3], f'{en} [{p}] = {ko}', 'num')
                else:
                    add(lv, (f"{en} — 뜻은?" if loan(p, ko) else f"{en} [{p}] — 뜻은?"), ko, *[d[1] for d in d3], f'{en} [{p}] = {ko}', 'ko')
                    add(lv, f"'{ko}'{josa(ko)} 영어로 하면?", en, *[d[0] for d in rng.sample(ds, 3)], f'{ko} = {en} [{p}]', 'en')
                if i % 3 == 0:
                    add(lv, f'{en} — 읽는 소리는?', p, *[PRON[d[0]] for d in rng.sample(ds, 3)], f'{en} [{p}] = {ko}', 'pron')

    # ---------- 단계 20: 문장 ----------
    for i, (en, ko, p, blank, wrong) in enumerate(SENTENCES):
        others = [s for s in SENTENCES if s[0] != en and s[1] != ko]
        add(20, f'{en}\n[{p}] — 뜻은?', ko, *[s[1] for s in rng.sample(others, 3)], f'{en} [{p}] = {ko}', 'senko')
        add(20, f"'{ko}'{josa(ko)} 영어로 하면?", en, *[s[0] for s in rng.sample(others, 3)], f'{en} [{p}] = {ko}', 'sen')
        if blank:
            shown = en.replace(blank, '□', 1)
            add(20, f'{shown}\n({ko}) — □에 들어갈 낱말은?', blank, *wrong, f'{en} [{p}] = {ko}', 'word')
    # ---------- 새 문제 종류(12/10): 듣고 고르기 · 철자 · 문장 순서 ----------
    real = set()
    for g, topics in allw.items():
        for topic, ws in topics.items():
            for en, ko in ws: real.add(en.lower())
    for w in PIC_WORDS: real.add(w[0].lower())
    li = 0
    for g, topics in allw.items():
        lv = 10 + g
        for topic, ws in topics.items():
            if topic in ('과거형', '숫자'):
                continue
            for en, ko in ws:
                p = pr(en)
                ds = [w for w in ws if w[0] != en and PRON.get(w[0]) != p]
                if len(ds) < 3: continue
                li += 1
                if li % 2:   # 듣고 영어 낱말 고르기
                    add(lv, '들리는 낱말은?', en, *[d[0] for d in rng.sample(ds, 3)], f'{en} [{p}] = {ko}', 'en', {'t': 'say', 'say': en, 'sp': p})
                else:        # 듣고 뜻 고르기
                    add(lv, '들리는 낱말의 뜻은?', ko, *[d[1] for d in rng.sample(ds, 3)], f'{en} [{p}] = {ko}', 'ko', {'t': 'say', 'say': en, 'sp': p})
                if en.isalpha() and 3 <= len(en) <= 10:
                    bad = misspell(en, rng, real)
                    if bad:
                        add(lv, f"'{ko}' — 바른 철자는?", en, *bad, f'{en} [{p}] = {ko}', None, {'t': 'spell'})
    for en, ko, p, blank, wrong in SENTENCES:
        words = en.split()
        if len(words) < 3 or ',' in en: continue
        bad = reorder(words, rng)
        if bad:
            add(20, f"'{ko}' — 바른 문장은?", en, *bad, f'{en} [{p}] = {ko}', None, {'t': 'order'})
    # 같은 문제 글이 두 번 나오면(cold 추운/감기, cook 요리하다/요리사) 앞의 것만 — 새 종류는 문제 글이 같아도 정답이 다르면 따로
    seen, uniq = set(), []
    for r in out:
        k = (r[1], r[2]) if r[8] else r[1]
        if k in seen:
            continue
        seen.add(k); uniq.append(r)
    return uniq


def misspell(w, rng, real):
    """그럴듯하게 틀린 철자 3개(진짜 낱말·같은 것 빼고)"""
    V = 'aeiou'; out = []
    def ops():
        i = rng.randrange(len(w))
        k = rng.randrange(5)
        if k == 0 and len(w) > 3:
            j = rng.randrange(1, len(w) - 1); return w[:j] + w[j + 1] + w[j] + w[j + 2:]       # 이웃 글자 바꾸기
        if k == 1 and len(w) > 3:
            j = rng.randrange(1, len(w)); return w[:j] + w[j + 1:]                               # 한 글자 빠짐
        if k == 2:
            return w[:i] + w[i] + w[i:]                                                          # 한 글자 겹침
        if k == 3:
            vs = [j for j, c in enumerate(w) if c in V]
            if vs:
                j = rng.choice(vs); return w[:j] + rng.choice([c for c in V if c != w[j]]) + w[j + 1:]   # 모음 바꾸기
        pairs = [('c', 'k'), ('k', 'c'), ('s', 'c'), ('ee', 'ea'), ('ea', 'ee'), ('y', 'i'), ('ph', 'f'), ('ll', 'l'), ('ck', 'k'), ('th', 't')]
        rng.shuffle(pairs)
        for a, b in pairs:
            if a in w: return w.replace(a, b, 1)
        return w[:i] + w[i] + w[i:]
    for _ in range(80):
        x = ops()
        if x and x != w and x.lower() not in real and x not in out and x.isalpha():
            out.append(x)
        if len(out) == 3: return out
    return None


def iword(x):
    return x == 'I' or x.startswith("I'")


def reorder(words, rng):
    """낱말 순서를 바꾼 틀린 문장 3개 — 문장 첫 대문자·끝 문장부호는 순서와 상관없이 제자리(답이 보이지 않게)"""
    out = []; en = ' '.join(words)
    end = words[-1][-1] if words[-1][-1] in '.?!' else ''
    base = [w for w in words]
    base[-1] = base[-1].rstrip('.?!')
    if not iword(base[0]): base[0] = base[0][0].lower() + base[0][1:]
    for _ in range(80):
        ws = base[:]
        k = rng.randrange(3)
        if k == 0:
            i = rng.randrange(len(ws) - 1); ws[i], ws[i + 1] = ws[i + 1], ws[i]
        elif k == 1:
            i, j = rng.sample(range(len(ws)), 2); ws[i], ws[j] = ws[j], ws[i]
        else:
            rng.shuffle(ws)
        x = ' '.join(ws)
        x = x[0].upper() + x[1:] + end
        if x != en and x not in out: out.append(x)
        if len(out) == 3: return out
    return None


# ---------- 보기마다 뜻풀이 ----------
# 문장 빈칸 보기에 나오는 낱말 중 위 목록에 없는 것(읽는 소리, 뜻)
BLANK_GLOSS = {
    'later': ('레이터', '나중에'), 'down': ('다운', '아래로'), 'up': ('업', '위로'), 'in': ('인', '~ 안에'), 'on': ('온', '~ 위에'),
    'at': ('앳', '~을(를) 향해·~에'), 'like': ('라이크', '좋아하다'), 'have': ('해브', '가지다'), 'am': ('앰', '~이다(I와 함께)'),
    'go': ('고', '가다'), 'look': ('룩', '보다'), 'sit': ('싯', '앉다'), 'old': ('올드', '나이 든·몇 살'), 'many': ('메니', '(셀 수 있는 것이) 많은'),
    'much': ('머치', '(셀 수 없는 것이) 많은·얼마'), 'fine': ('파인', '좋은·괜찮은'), 'time': ('타임', '시간'), 'day': ('데이', '날·요일'),
    'color': ('컬러', '색깔'), 'name': ('네임', '이름'), 'weather': ('웨더', '날씨'), 'where': ('웨어', '어디'), 'what': ('왓', '무엇'),
    'who': ('후', '누구'), 'how': ('하우', '어떻게·얼마나'), 'soccer': ('사커', '축구'), 'china': ('차이나', '중국'), 'japan': ('재팬', '일본'),
    'subject': ('서브젝트', '과목'), 'food': ('푸드', '음식'), 'animal': ('애니멀', '동물'), 'played': ('플레이드', '놀았다·했다'),
    'play': ('플레이', '놀다·(운동을) 하다'), 'plays': ('플레이즈', '논다(그·그녀가)'), 'playing': ('플레잉', '놀고 있는'), 'help': ('헬프', '돕다'),
    'cookies': ('쿠키즈', '쿠키들'), 'books': ('북스', '책들'), 'nice': ('나이스', '좋은·멋진'), 'these': ('디즈', '이것들'), 'this': ('디스', '이것'),
    'that': ('댓', '저것'), 'it': ('잇', '그것'), 'pictures': ('픽처스', '사진들'), 'apples': ('애플즈', '사과들'), 'whose': ('후즈', '누구의'),
    'next': ('넥스트', '다음의·옆의'), 'weekends': ('위켄즈', '주말(마다)'), 'birthdays': ('버스데이즈', '생일들'), 'schools': ('스쿨즈', '학교들'),
    'bike': ('바이크', '자전거'), 'cap': ('캡', '모자'),
    'want': ('원트', '원하다'), 'eat': ('잇', '먹다'), 'winter': ('윈터', '겨울'), 'spring': ('스프링', '봄'), 'fall': ('폴', '가을'),
    'fishing': ('피싱', '낚시'), 'shopping': ('쇼핑', '쇼핑'), 'swimming': ('스위밍', '수영'), 'first': ('퍼스트', '첫 번째의'),
    'aunt': ('앤트', '이모·고모'), 'see': ('씨', '보다'), 'sees': ('씨즈', '본다(그·그녀가)'), 'seeing': ('씨잉', '보고 있는'),
    'rice': ('라이스', '쌀·밥'), 'noodles': ('누들즈', '국수'), 'soup': ('수프', '수프'),
}
def gloss_tables():
    allw = {g: dict(t) for g, t in GRADE_WORDS.items()}
    for k, v in EXTRA5.items():
        allw[5][k] = v
    EN, KO, PIC, PR = {}, {}, {}, {}
    for en, ko, pic in PIC_WORDS:
        EN.setdefault(en.lower(), (en, ko)); KO.setdefault(ko, en); PIC.setdefault(pic, (en, ko))
    for g, topics in allw.items():
        for topic, ws in topics.items():
            if topic == '과거형': continue
            for en, ko in ws:
                EN.setdefault(en.lower(), (en, ko)); KO.setdefault(ko, en)
    for en, pn in PRON.items():
        PR.setdefault(pn, en)
    SEN = {s[0]: (s[1], s[2]) for s in SENTENCES}
    SKO = {s[1]: (s[0], s[2]) for s in SENTENCES}
    return EN, KO, PIC, PR, SEN, SKO


def glosses(kind, choices):
    EN, KO, PIC, PR, SEN, SKO = gloss_tables()
    def one(c):
        try:
            if kind == 'word' and c.lower() in BLANK_GLOSS and not (EN.get(c.lower()) and EN[c.lower()][0] in PRON):
                pn, ko = BLANK_GLOSS[c.lower()]
                return f'{c} [{pn}] = {ko}'
            if kind in ('en', 'word'):
                w = EN.get(c.lower())
                return f'{c} [{PRON[w[0]]}] = {w[1]}' if w and w[0] in PRON else (f'{c} = {w[1]}' if w else '')
            if kind in ('ko', 'num'):
                en = KO.get(c)
                return f'{c} = {en} [{PRON[en]}]' if en and en in PRON else ''
            if kind == 'pic':
                w = PIC.get(c)
                return f'{c} = {w[0]} [{PRON[w[0]]}] {w[1]}' if w else ''
            if kind == 'pron':
                en = PR.get(c)
                ko = EN.get(en.lower(), (en, ''))[1] if en else ''
                return f'[{c}] = {en} ({ko})' if en else ''
            if kind == 'sen':
                v = SEN.get(c)
                return f'{c} = {v[0]}' if v else ''
            if kind == 'senko':
                v = SKO.get(c)
                return f'{c} = {v[0]} [{v[1]}]' if v else ''
        except Exception:
            return ''
        return ''
    return [one(str(c)) for c in choices]
