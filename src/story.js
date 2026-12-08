/**
 * VIP PENTHOUSE — 스토리 풀 스크립트 원문 데이터
 * 시에나·아리아·셀린 프롤로그~Stage 4 및 히든 챕터 전문 수록
 */
(function (global) {
  'use strict';

  const VIP = (global.VIP = global.VIP || {});

  const STORIES = {
    sienna: {
      prologue: {
        key: 'sienna_prologue',
        heroineId: 'sienna',
        stage: 0,
        chapterLabel: 'SIENNA · PROLOGUE',
        title: '자정의 협상',
        mood: 'rain-midnight',
        displayStage: 1,
        lines: [
          { type: 'narration', text: '무거운 빗소리가 창을 두드리는 밤. 현관문이 열리고, 젖은 트렌치코트를 벗어던진 재벌가 영애 시에나가 날 선 눈빛으로 걸어 들어온다.' },
          { type: 'heroine', speaker: '시에나', text: '"새벽 두 시에 단둘이 부르다니, 배짱 하나는 인정해 주지. 어제 VIP 프라이빗 파티 영상… 원본 파일 전부 가져왔겠지?"' },
          { type: 'player', speaker: '주인공', text: '"파일은 안전합니다. 다만 오늘부터 이 펜트하우스의 주인과 집사의 위치가 바뀔 뿐이죠."' },
          { type: 'heroine', speaker: '시에나', text: '"하, 고작 영상 하나로 날 협박하겠다고? 돈이면 얼마든 줄 테니 금액이나 불러."' },
          { type: 'player', speaker: '주인공', text: '"돈은 필요 없습니다. 계약서 조항대로, 제가 내리는 프라이빗 의뢰와 요구를 거부 없이 수행하는 것. 그게 조건입니다."' },
          { type: 'narration', text: '시에나가 계약서의 마지막 조항을 읽는 순간, 붉게 칠해진 입술이 미세하게 떨린다. 도도하던 고양이 눈매가 굴욕과 묘한 긴장감으로 흔들린다.' },
          { type: 'heroine', speaker: '시에나', text: '"…미쳤군. 내 몸과 시간을 네 마음대로 쓰겠다는 소리잖아. 이런 굴욕적인 조건을 내가 받아들일 것 같아?"' },
          { type: 'player', speaker: '주인공', text: '"거절하셔도 좋습니다. 내일 아침 사교계 전체에 그 밤의 영상이 풀리는 것만 감당하실 수 있다면요."' },
          { type: 'heroine', speaker: '시에나', text: '"…좋아. 계약은 성립됐어. 대신 한 가지만 기억해. 내가 쉽게 무너질 거라고 착각하지 마."' }
        ]
      },
      stage1: {
        key: 'sienna_stage1',
        heroineId: 'sienna',
        stage: 1,
        chapterLabel: 'SIENNA · STAGE 1',
        title: '첫 번째 심부름과 은밀한 긴장',
        mood: 'crimson-dressroom',
        displayStage: 1,
        lines: [
          { type: 'narration', text: '어두운 조명의 프라이빗 드레스룸. 당신이 쟁반에 샴페인과 아로마 오일을 내려놓자, 소파에 기대어 있던 시에나가 다리를 꼬며 느릿하게 시선을 돌린다.' },
          { type: 'heroine', speaker: '시에나', text: '"생각보다 손이 빠르네. 첫 번째 심부름치고는 합격이야. 이쪽으로 더 가까이 와 봐."' },
          { type: 'narration', text: '가까이 다가가자 시에나가 당신의 넥타이를 손가락 끝으로 가볍게 잡아당긴다. 풀어헤친 셔츠 사이로 드러난 쇄골과 깊은 가슴골이 붉은 간접조명 아래 은은하게 빛난다.' },
          { type: 'heroine', speaker: '시에나', text: '"계약서엔 \'주인의 모든 요구에 응한다\'고 적혀 있었지? 지금 당장 내 어깨에 이 오일부터 발라줘. 손끝이 떨리면 바로 탈락이야."' },
          { type: 'player', speaker: '주인공', text: '"긴장하신 건 오히려 아가씨 쪽인 것 같은데요. 맥박이 꽤 빠릅니다."' },
          { type: 'heroine', speaker: '시에나', text: '"윽…! 시, 시끄러워. 누가 긴장했다는 거야. 쓸데없는 소리 말고 아래쪽까지 제대로 문지르기나 해…."' },
          { type: 'narration', text: '도도하게 쏘아붙이면서도, 시에나는 당신의 손길을 피하기는커녕 고개를 뒤로 젖히며 열이 오른 목선을 그대로 내맡긴다.' }
        ]
      },
      stage2: {
        key: 'sienna_stage2',
        heroineId: 'sienna',
        stage: 2,
        chapterLabel: 'SIENNA · STAGE 2',
        title: '붉은 드레스와 무너지는 자존심',
        mood: 'candle-balcony',
        displayStage: 2,
        lines: [
          { type: 'narration', text: '촛불만 켜진 펜트하우스 발코니. 와인빛 드레스 차림의 시에나가 난간에 기댄 채 술잔을 기울이고 있다. 당신이 뒤에서 다가가 진주 목걸이를 목에 걸어주자, 그녀의 숨결이 미세하게 거칠어진다.' },
          { type: 'heroine', speaker: '시에나', text: '"…일부러 천천히 하는 거지? 차가운 진주가 살에 닿는데, 네 손가락은 왜 이렇게 뜨거운 거야."' },
          { type: 'player', speaker: '주인공', text: '"계약 3조입니다. 제가 주는 선물은 온몸으로 감사 표시를 해야 한다고 되어 있죠."' },
          { type: 'heroine', speaker: '시에나', text: '"…하아. 진짜 악취미네. 내가 이런 식으로 굴복하는 꼴이 그렇게 보고 싶었어?"' },
          { type: 'narration', text: '당신이 그녀의 허리를 감싸 안아 몸을 돌리자, 드레스의 깊은 슬릿 사이로 매끈한 허벅지가 아슬아슬하게 드러난다. 시에나의 눈빛에서 경계심은 이미 사라지고, 젖은 열기만이 감돈다.' },
          { type: 'heroine', speaker: '시에나', text: '"…오늘은 여기까지가 한계라고 말하면, 멈출 거야? 아니면… 끝까지 갈 생각인가."' }
        ]
      },
      stage3: {
        key: 'sienna_stage3',
        heroineId: 'sienna',
        stage: 3,
        chapterLabel: 'SIENNA · STAGE 3',
        title: '젖은 셔츠 아래의 굴복',
        mood: 'steamy-bedroom',
        displayStage: 3,
        lines: [
          { type: 'narration', text: '수증기가 자욱한 프라이빗 욕실 앞 침실. 샤워를 막 마치고 나온 시에나는 젖은 흑발에서 물방울을 뚝뚝 흘리며 침대 끝에 걸터앉아 있다. 얇은 시스루 셔츠 너머로 블랙 레이스 브라렛의 윤곽과 붉어진 피부가 선명하게 비친다.' },
          { type: 'heroine', speaker: '시에나', text: '"네가 준비해 둔 옷… 결국 입었어. 만족해? 거울 볼 때마다 얼굴이 화끈거려서 미칠 것 같은데."' },
          { type: 'player', speaker: '주인공', text: '"도도하던 아가씨가 이렇게 순순히 따르니, 생각보다 훨씬 아름답군요."' },
          { type: 'heroine', speaker: '시에나', text: '"흐읏… 그 말투, 이제 그만해. 처음엔 협박 때문에 어쩔 수 없었다고 생각했는데… 네 손길이 닿을 때마다 머릿속이 하얘져."' },
          { type: 'narration', text: '당신이 셔츠의 단추 하나를 마저 풀어 어깨 아래로 흘러내리자, 시에나는 거부하는 대신 두 팔로 당신의 목을 끌어안는다. 심장 박동이 맞닿은 가슴 너머로 고스란히 전해진다.' },
          { type: 'heroine', speaker: '시에나', text: '"…지금은 계약 같은 거 잊고 싶어. 그냥 네 손으로 날 만져줘. 숨도 못 쉴 정도로… 깊게."' }
        ]
      },
      stage4: {
        key: 'sienna_stage4',
        heroineId: 'sienna',
        stage: 4,
        chapterLabel: 'SIENNA · STAGE 4',
        title: '비밀 계약의 끝, 완전한 소유',
        mood: 'golden-pool',
        displayStage: 4,
        lines: [
          { type: 'narration', text: '햇살이 쏟아지는 펜트하우스 프라이빗 인피니티 풀. 물기를 머금은 최소 면적의 블랙 끈 비키니 차림의 시에나가 썬베드에 비스듬히 기대어 있다. 당신이 다가서자, 그녀는 일부러 린넨 셔츠를 한쪽 어깨 아래로 흘러내리며 도발적인 미소를 짓는다.' },
          { type: 'heroine', speaker: '시에나', text: '"어제 계약서 원본… 네가 불태워 버린 거 다 봤어. 이젠 날 묶어둘 약점도 없는데, 내가 왜 아직 여기 남아 있는지 알아?"' },
          { type: 'player', speaker: '주인공', text: '"직접 들려주시죠, 시에나."' },
          { type: 'heroine', speaker: '시에나', text: '"약점 때문이 아니야. 네가 주는 이 아슬아슬한 긴장감과… 네 손길에 녹아내리는 감각에 중독돼 버렸거든."' },
          { type: 'narration', text: '시에나가 당신의 손을 이끌어 자신의 뜨거운 허벅지와 가슴께로 가져간다. 젖은 비키니 끈 사이로 느껴지는 부드러운 탄력과 붉게 달아오른 체온이 숨 막히게 밀착된다.' },
          { type: 'heroine', speaker: '시에나', text: '"계약은 끝났어. 이제부터는… 내가 원해서 네 것이 되는 거야. 오늘 밤엔 절대 먼저 잠들게 두지 마."' }
        ]
      }
    },

    aria: {
      prologue: {
        key: 'aria_prologue',
        heroineId: 'aria',
        stage: 0,
        chapterLabel: 'ARIA · PROLOGUE',
        title: '펜트하우스의 새로운 주인',
        mood: 'amber-suite',
        displayStage: 1,
        lines: [
          { type: 'narration', text: '대저택 전속 입주 매니저 겸 집사로 부임한 첫날. 노크 후 문을 열자, 애쉬 브라운 머리를 흩뜨린 아리아가 몽환적인 눈빛으로 당신을 위아래로 훑어본다.' },
          { type: 'heroine', speaker: '아리아', text: '"어머, 새로 온 전담 집사가 이렇게 젊고 잘생긴 남자일 줄이야. 이번엔 좀 오래 버틸 수 있겠네?"' },
          { type: 'player', speaker: '주인공', text: '"아가씨의 모든 스케줄과 프라이빗 케어를 전담하게 되었습니다. 필요한 건 무엇이든 말씀하십시오."' },
          { type: 'heroine', speaker: '아리아', text: '"후훗, \'무엇이든\'이라는 말… 함부로 하면 안 되는데. 나, 밤이 되면 꽤 외롭고 요구가 까다로운 여자거든."' },
          { type: 'narration', text: '그녀의 손끝이 셔츠 단추를 따라 천천히 내려오다 멈춘다. 달콤한 바닐라 향과 뜨거운 체온이 순식간에 거리를 지워버린다.' },
          { type: 'heroine', speaker: '아리아', text: '"좋아, 합격이야. 대신 규칙 하나만 지켜. 이 방 안에선 집사 티 내지 말고… 내가 부를 땐 언제든 내 옆에 붙어 있어야 해."' }
        ]
      },
      stage1: {
        key: 'aria_stage1',
        heroineId: 'aria',
        stage: 1,
        chapterLabel: 'ARIA · STAGE 1',
        title: '밤의 개인 케어',
        mood: 'jazz-night',
        displayStage: 1,
        lines: [
          { type: 'narration', text: '은은한 재즈가 흐르는 야간 스위트룸. 촬영을 마치고 돌아온 아리아는 루즈핏 셔츠 하나만 걸친 채 침대 위에 엎드려 있다.' },
          { type: 'heroine', speaker: '아리아', text: '"집사님, 오늘 촬영 때문에 허리랑 종아리가 너무 뭉쳤어. 가져온 로션으로 좀 풀어줄래? 아주 부드럽게."' },
          { type: 'player', speaker: '주인공', text: '"힘 조절은 이 정도면 괜찮으십니까?"' },
          { type: 'heroine', speaker: '아리아', text: '"으응… 거기, 허벅지 안쪽… 손길이 너무 좋아서 힘이 다 풀리네. 일부러 아슬아슬한 데만 건드리는 거지?"' },
          { type: 'narration', text: '아리아가 몸을 휙 뒤집어 누우며 셔츠 자락이 허리 위로 말려 올라간다. 그녀의 몽환적인 눈빛이 장난기를 거두고 진득한 유혹으로 변한다.' },
          { type: 'heroine', speaker: '아리아', text: '"집사님, 생각보다 얌전하네? 조금 더 위로 올라와도 난 아무 말 안 할 텐데…."' }
        ]
      },
      stage2: {
        key: 'aria_stage2',
        heroineId: 'aria',
        stage: 2,
        chapterLabel: 'ARIA · STAGE 2',
        title: '풀리지 않는 리본',
        mood: 'moon-terrace',
        displayStage: 2,
        lines: [
          { type: 'narration', text: '달빛이 쏟아지는 테라스 소파. 샴페인에 살짝 취기가 오른 아리아가 뺨을 붉힌 채 당신의 무릎 옆에 바짝 붙어 앉는다.' },
          { type: 'heroine', speaker: '아리아', text: '"이 가운, 너무 미끄러워서 자꾸 리본이 풀리네. 집사님이 다시 묶어줄래? 아니면… 아예 풀어줄래?"' },
          { type: 'player', speaker: '주인공', text: '"제가 풀어버리면, 그다음은 감당하실 수 있겠습니까?"' },
          { type: 'heroine', speaker: '아리아', text: '"어머, 드디어 본색을 드러내네. 난 줄곧 기다리고 있었는데. 네가 집사 가면을 벗고 날 덮쳐주길."' },
          { type: 'narration', text: '리본이 스르르 풀리며 실크 가운이 어깨 너머로 미끄러진다. 늘 여유롭게 도발하던 아리아의 호흡이 당신의 손바닥이 맨살에 닿는 순간 거칠게 흐트러진다.' },
          { type: 'heroine', speaker: '아리아', text: '"하앗… 잠깐, 손이 왜 이렇게 뜨거워… 나, 유혹하는 쪽이었는데 왜 내가 더 떨리는 거야…."' }
        ]
      },
      stage3: {
        key: 'aria_stage3',
        heroineId: 'aria',
        stage: 3,
        chapterLabel: 'ARIA · STAGE 3',
        title: '역전된 주도권',
        mood: 'jacuzzi-steam',
        displayStage: 3,
        lines: [
          { type: 'narration', text: '따뜻한 김이 서린 프라이빗 자쿠지 룸. 꽃잎이 뜬 욕조 가장자리에 앉아 있던 아리아가 시스루 슬립을 걸친 채 당신에게 손을 내민다. 젖은 천이 굴곡진 몸매에 빈틈없이 달라붙어 있다.' },
          { type: 'heroine', speaker: '아리아', text: '"혼자 들어가긴 너무 넓어서… 같이 들어와. 명령이야, 집사님."' },
          { type: 'player', speaker: '주인공', text: '"명령이라면, 제 방식대로 따르겠습니다."' },
          { type: 'heroine', speaker: '아리아', text: '"아읏…! 자, 잠깐… 목덜미에 입술 대지 마… 거긴 약하단 말이야…."' },
          { type: 'narration', text: '평소 대담하게 유혹하던 모습은 온데간데없고, 당신의 입술과 손끝이 쇄골과 허리선을 훑고 지나갈 때마다 아리아의 몸이 작게 경련하듯 떨린다.' },
          { type: 'heroine', speaker: '아리아', text: '"…미치겠어. 원래 내가 가지고 놀려고 했는데… 완전히 졌어. 네 마음대로 해, 오늘 밤엔 아무 데도 가지 마…."' }
        ]
      },
      stage4: {
        key: 'aria_stage4',
        heroineId: 'aria',
        stage: 4,
        chapterLabel: 'ARIA · STAGE 4',
        title: '달빛 아래의 은밀한 봉사',
        mood: 'moon-villa',
        displayStage: 4,
        lines: [
          { type: 'narration', text: '밤바다 파도 소리가 들리는 프라이빗 풀빌라 데크. 붉은 끈 비키니 차림의 아리아가 시스루 로브를 젖힌 채 당신의 무릎 위에 마주 보고 올라탄다.' },
          { type: 'heroine', speaker: '아리아', text: '"오늘 밤엔 역할 바꾸기야. 늘 시중만 들었으니까, 이번엔 내가 집사님을 끝까지 모실게."' },
          { type: 'player', speaker: '주인공', text: '"좋습니다. 어디까지 해주실 건가요?"' },
          { type: 'heroine', speaker: '아리아', text: '"네가 숨도 못 쉬고 내 이름만 부르게 될 때까지. 이 얇은 끈 하나… 네 손으로 직접 풀어볼래?"' },
          { type: 'narration', text: '달빛 아래 붉은 비키니 끈이 천천히 느슨해지며, 아리아의 뜨거운 체온과 부드러운 곡선이 당신의 품 안으로 완전히 녹아든다.' },
          { type: 'heroine', speaker: '아리아', text: '"후아… 좋아, 더 세게 안아줘. 이 대저택에서 내 진짜 주인은… 이제 너뿐이니까."' }
        ]
      }
    },

    celine: {
      prologue: {
        key: 'celine_prologue',
        heroineId: 'celine',
        stage: 0,
        chapterLabel: 'CELINE · PROLOGUE',
        title: '차가운 피사체',
        mood: 'studio-pinlight',
        displayStage: 1,
        lines: [
          { type: 'narration', text: '톱스타 등용문으로 불리는 당신의 프라이빗 화보 스튜디오. 차가운 인상의 셀린이 대본 대신 전속 계약서를 테이블에 내려놓는다.' },
          { type: 'heroine', speaker: '셀린', text: '"소문은 들었습니다. 당신 카메라 앞에 서면 누구나 스타가 된다고. 대신… 촬영 콘셉트에 절대 이의를 제기하지 않는 게 조건이더군요."' },
          { type: 'player', speaker: '주인공', text: '"맞습니다. 껍질을 깨지 않으면 카메라에 진짜 매력이 담기지 않으니까요. 어디까지 감당할 수 있습니까?"' },
          { type: 'heroine', speaker: '셀린', text: '"성공할 수만 있다면 선 따윈 상관없습니다. 다만 미리 말씀드리죠. 전 남자의 시선이나 스킨십에 흔들리는 타입이 아닙니다."' },
          { type: 'narration', text: '철벽처럼 단단해 보이는 태도. 하지만 핀 조명 아래 드러난 그녀의 가녀린 목선과 숨겨진 탄탄한 보디라인은 묘한 정복욕을 자극한다.' },
          { type: 'player', speaker: '주인공', text: '"흥미롭군요. 그 무표정이 언제까지 유지될지, 첫 셔터부터 확인해 보겠습니다."' }
        ]
      },
      stage1: {
        key: 'celine_stage1',
        heroineId: 'celine',
        stage: 1,
        chapterLabel: 'CELINE · STAGE 1',
        title: '셔터 소리와 미세한 균열',
        mood: 'studio-flash',
        displayStage: 1,
        lines: [
          { type: 'narration', text: '스튜디오 메인 세트. 찰칵— 찰칵— 셔터 소리가 울릴 때마다 셀린은 완벽하지만 기계적인 포즈만 반복한다. 당신이 카메라를 내려놓고 직접 그녀에게 다가간다.' },
          { type: 'heroine', speaker: '셀린', text: '"프로듀서님, 포즈에 문제가 있습니까?"' },
          { type: 'player', speaker: '주인공', text: '"너무 딱딱합니다. 옷깃을 조금 더 내리고, 숨을 뱉으세요."' },
          { type: 'heroine', speaker: '셀린', text: '"…흡. 말로 지시하셔도 되는데, 굳이 직접 만지실 필요는—"' },
          { type: 'player', speaker: '주인공', text: '"눈빛이 방금 흔들렸습니다. 바로 그 표정이에요, 셀린."' },
          { type: 'narration', text: '찰칵—! 가장 가까운 거리에서 터진 플래시 빛 속에, 셀린의 차갑던 눈동자가 처음으로 붉게 열기를 머금은 채 포착된다.' },
          { type: 'heroine', speaker: '셀린', text: '"…이상하네요. 카메라가 아니라, 당신 손끝을 의식하고 있다니."' }
        ]
      },
      stage2: {
        key: 'celine_stage2',
        heroineId: 'celine',
        stage: 2,
        chapterLabel: 'CELINE · STAGE 2',
        title: '암실 속의 밀착 디렉팅',
        mood: 'red-darkroom',
        displayStage: 2,
        lines: [
          { type: 'narration', text: '붉은 무드등만 켜진 스튜디오 암실. 등이 훤히 드러난 블랙 드레스를 입은 셀린이 거울 앞에 서 있다. 당신이 실버 바디 체인을 들고 그녀의 등 뒤로 다가선다.' },
          { type: 'heroine', speaker: '셀린', text: '"이 체인… 드레스 안쪽으로 걸어야 하는 겁니까? 맨살에 직접 닿는 디자인이군요."' },
          { type: 'player', speaker: '주인공', text: '"차가워도 참으세요. 움직이면 선이 흐트러집니다."' },
          { type: 'heroine', speaker: '셀린', text: '"으읏…! 자, 잠깐… 손가락이 너무… 깊게 닿고 있습니다…."' },
          { type: 'narration', text: '당신이 체인을 고정하며 그녀의 허리를 뒤에서 완전히 감싸 안자, 셀린은 거울을 짚은 채 가쁜 숨을 몰아쉰다. 무표정하던 쿨뷰티의 뺨이 붉게 물들어 있다.' },
          { type: 'heroine', speaker: '셀린', text: '"…프로듀서님. 이건 분명 촬영을 위한 디렉팅일 뿐인데… 왜 심장이 터질 것 같죠?"' }
        ]
      },
      stage3: {
        key: 'celine_stage3',
        heroineId: 'celine',
        stage: 3,
        chapterLabel: 'CELINE · STAGE 3',
        title: '무너진 철벽, 카메라 앞의 고백',
        mood: 'velvet-midnight',
        displayStage: 3,
        lines: [
          { type: 'narration', text: '셔터 소리마저 멈춘 늦은 밤의 스튜디오. 벨벳 소파에 앉은 셀린은 파격적인 시스루 셔츠와 란제리 차림으로, 더 이상 몸을 가리지 않고 당신을 올려다본다.' },
          { type: 'heroine', speaker: '셀린', text: '"처음엔 연기라고 생각했습니다. 카메라 앞에서만 관능적인 척하면 된다고. 그런데… 틀렸더군요."' },
          { type: 'player', speaker: '주인공', text: '"무엇이 틀렸다는 겁니까?"' },
          { type: 'heroine', speaker: '셀린', text: '"다른 사람 시선은 상관없어요. 내가 보여주고 싶었던 건… 오직 당신 눈앞에서 무너지는 내 모습이었습니다."' },
          { type: 'narration', text: '철벽같던 이성이 완전히 녹아내린 순간. 당신이 그녀의 가터벨트 끈을 천천히 쓸어 올리자, 셀린은 참아왔던 뜨거운 숨을 터뜨리며 당신의 입술을 먼저 찾아온다.' },
          { type: 'heroine', speaker: '셀린', text: '"하아… 하아… 카메라 꺼주세요. 지금부터 찍힐 모습은… 당신 눈에만 담고 싶으니까."' }
        ]
      },
      stage4: {
        key: 'celine_stage4',
        heroineId: 'celine',
        stage: 4,
        chapterLabel: 'CELINE · STAGE 4',
        title: '단 한 사람을 위한 시크릿 화보',
        mood: 'water-stage',
        displayStage: 4,
        lines: [
          { type: 'narration', text: '빗물 효과가 흐르는 스튜디오 워터 스테이지. 조명을 받아 반짝이는 화이트 끈 비키니 차림의 셀린이 물방울을 머금은 채 당신에게 안겨 있다.' },
          { type: 'heroine', speaker: '셀린', text: '"어때요, 프로듀서님? 처음 만났을 때의 차가운 셀린은 이제 어디에도 없죠."' },
          { type: 'player', speaker: '주인공', text: '"완벽합니다. 하지만 아직 마지막 컷이 남았군요."' },
          { type: 'heroine', speaker: '셀린', text: '"마지막 컷은… 포즈도, 조명도 필요 없어요. 그냥 여기서 날 안아주세요. 내가 얼마나 뜨거워질 수 있는지, 끝까지 확인시켜 드릴 테니까."' },
          { type: 'narration', text: '물보라와 함께 두 사람의 그림자가 하나로 겹쳐진다. 차가운 얼음 같았던 여배우는 이제 당신의 손길 하나에 가장 뜨겁게 타오르는 연인이 되어 있었다.' }
        ]
      }
    },

    hidden: {
      finale: {
        key: 'hidden_finale',
        heroineId: 'hidden',
        stage: 5,
        chapterLabel: 'HIDDEN CHAPTER · SECRET ROOM',
        title: '기억 봉인 해제: 지하 시크릿 룸의 진실',
        mood: 'hidden-crimson-gold',
        displayStage: 4,
        isHidden: true,
        lines: [
          { type: 'narration', text: '당신이 마지막으로 완성한 [봉인된 기억의 크리스탈]을 중앙 테이블에 올려놓는 순간, 방 안을 감싸던 은은한 빛과 함께 세 사람의 눈동자에 깊은 파문이 일어난다.' },
          { type: 'heroine', speaker: '시에나', heroineTag: 'sienna', text: '"…아. 이제야 전부 기억났어. 그 VIP 파티 밤에… 계약서를 먼저 제안했던 건 내가 아니었나. 너를 이 저택에 붙잡아 두고 싶어서."' },
          { type: 'heroine', speaker: '아리아', heroineTag: 'aria', text: '"후훗, 나도 마찬가지야. 전속 집사로 널 직접 지목했던 그날 밤… 사실은 네가 내 첫사랑이자, 잊고 있던 유일한 주인이었잖아."' },
          { type: 'heroine', speaker: '셀린', heroineTag: 'celine', text: '"저 역시… 기억이 봉인되어 있었어도 몸이 먼저 반응했던 이유를 이제 알겠어요. 이 스튜디오를 처음 함께 만들었던 사람도 바로 당신이었으니까."' },
          { type: 'narration', text: '세 사람을 얽어매던 기억의 봉인이 완전히 풀리자, 그동안 각자의 방에서 숨겨왔던 열기와 질투, 그리고 억눌린 욕망이 한꺼번에 터져 나온다. 세 명의 글래머러스한 실루엣이 당신을 중심으로 천천히 좁혀든다.' },
          { type: 'heroine', speaker: '시에나', heroineTag: 'sienna', text: '"어차피 기억이 돌아온 이상, 혼자 독차지하겠다고 싸워봤자 소용없겠지. 대신 오늘 밤엔… 누구 하나 빠짐없이 공평하게 만족시켜 줘야 할 거야."' },
          { type: 'heroine', speaker: '아리아', heroineTag: 'aria', text: '"맞아. 셋이서 함께 모시는 밤은 처음이지? 긴장 풀고… 그냥 우리가 이끄는 대로 맡겨."' },
          { type: 'heroine', speaker: '셀린', heroineTag: 'celine', text: '"오늘 밤은 끝나지 않아요. 이제부터가 진짜… 우리 넷만의 시크릿 챕터니까."' },
          { type: 'narration', text: '붉은 조명이 서서히 어두워지고, 세 사람의 짙은 향기와 뜨거운 숨결이 당신을 온전히 감싸 안는다. 대저택의 가장 깊고 은밀한 밤이 비로소 막을 올렸다.' }
        ]
      }
    }
  };

  function getStory(heroineId, chapterKey) {
    if (heroineId === 'hidden') return STORIES.hidden.finale;
    const h = STORIES[heroineId];
    if (!h) return null;
    return h[chapterKey] || null;
  }

  VIP.STORY = {
    STORIES,
    getStory
  };
})(window);
