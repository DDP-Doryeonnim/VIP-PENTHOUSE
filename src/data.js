/**
 * VIP PENTHOUSE — 핵심 게임 데이터 및 메타데이터 모듈
 * 아이템 트리(A~F) 6종, 크로스 머지 조합식, 보드 확장 규칙, 히로인 3인 및 의뢰 매핑 정의
 */
(function (global) {
  'use strict';

  const VIP = (global.VIP = global.VIP || {});

  // 보드 확장 및 레벨 규칙 (최소 5×7 ~ Lv.5 이상 최대 6×8)
  const BOARD_TIERS = [
    { minLevel: 1, maxLevel: 2, cols: 5, rows: 7, orderSlots: 2, label: '5×7 프라이빗 스위트' },
    { minLevel: 3, maxLevel: 4, cols: 6, rows: 7, orderSlots: 3, label: '6×7 로열 라운지' },
    { minLevel: 5, maxLevel: 999, cols: 6, rows: 8, orderSlots: 4, label: '6×8 VIP 펜트하우스 풀그리드' }
  ];

  // 레벨별 필요 누적 경험치 (의뢰 완료 및 최초 도감 해금으로 획득)
  const LEVEL_XP_TABLE = [
    0,    // Lv.1
    100,  // Lv.2 (트리 C, D 해금)
    240,  // Lv.3 (6×8 보드 확장, 의뢰 슬롯 3칸, 트리 E, F 해금)
    420,  // Lv.4 (크로스 머지 해금)
    650,  // Lv.5 (7×9 풀그리드 확장, 의뢰 슬롯 4칸)
    950,  // Lv.6
    1300, // Lv.7
    1700, // Lv.8
    2200, // Lv.9
    2800  // Lv.10
  ];

  // 에너지 상수 (기본 최대치 1000)
  const ENERGY_CONFIG = {
    max: 1000,
    regenIntervalMs: 120000, // 2분마다 1 회복
    costPerTap: 1
  };

  // 생성기 기본 스펙 (아이템 드롭 확률: 1단계 50% / 2단계 30% / 3단계 20%)
  const GENERATOR_DROP_RATES = {
    lv1: 0.50,
    lv2: 0.30,
    lv3: 0.20
  };

  const GENERATOR_UPGRADES = {
    1: { maxCharges: 14, cooldownMs: 12000, upgradeCost: 80 },
    2: { maxCharges: 20, cooldownMs: 8000, upgradeCost: 180 },
    3: { maxCharges: 30, cooldownMs: 5000, upgradeCost: null }
  };

  // 아이템 트리 6종 (A~F)
  const ITEM_TREES = {
    a: {
      id: 'a',
      code: 'A',
      name: '음료',
      enName: 'Champagne & Spirits',
      unlockLevel: 1,
      maxLevel: 7,
      color: 0xd4af37,
      accentHex: '#d4af37',
      bgHex: '#2c2214',
      genName: 'VIP 바 셀러',
      genSymbol: '🍾',
      items: [
        { lv: 1, name: '탄산수', icon: '💧', price: 3 },
        { lv: 2, name: '생과일 주스', icon: '🍊', price: 6 },
        { lv: 3, name: '에스프레소 마티니', icon: '🍸', price: 12 },
        { lv: 4, name: '트로피컬 칵테일', icon: '🍹', price: 24 },
        { lv: 5, name: '스파클링 와인', icon: '🥂', price: 48 },
        { lv: 6, name: '로제 샴페인', icon: '🍷', price: 95 },
        { lv: 7, name: '빈티지 샴페인', icon: '🍾', price: 190 }
      ]
    },
    b: {
      id: 'b',
      code: 'B',
      name: '뷰티',
      enName: 'Luxury Beauty',
      unlockLevel: 1,
      maxLevel: 7,
      color: 0xe88ca5,
      accentHex: '#e88ca5',
      bgHex: '#2b1620',
      genName: '프라이빗 화장대',
      genSymbol: '💄',
      items: [
        { lv: 1, name: '립밤', icon: '💋', price: 3 },
        { lv: 2, name: '글로시 립 오일', icon: '💄', price: 6 },
        { lv: 3, name: '핸드크림', icon: '🧴', price: 12 },
        { lv: 4, name: '바디 로션', icon: '🫧', price: 24 },
        { lv: 5, name: '오 드 뚜왈렛', icon: '🌸', price: 48 },
        { lv: 6, name: '럭셔리 퍼퓸', icon: '✨', price: 95 },
        { lv: 7, name: '시크릿 아로마 오일', icon: '🏺', price: 190 }
      ]
    },
    c: {
      id: 'c',
      code: 'C',
      name: '주얼리',
      enName: 'High Jewelry',
      unlockLevel: 2,
      maxLevel: 8,
      color: 0x7fd8ff,
      accentHex: '#7fd8ff',
      bgHex: '#132430',
      genName: '주얼리 보석함',
      genSymbol: '💎',
      items: [
        { lv: 1, name: '실버 링', icon: '💍', price: 4 },
        { lv: 2, name: '골드 앵클릿', icon: '⛓️', price: 8 },
        { lv: 3, name: '크리스탈 이어링', icon: '💠', price: 16 },
        { lv: 4, name: '실버 바디 체인', icon: '✨', price: 32 },
        { lv: 5, name: '진주 목걸이', icon: '📿', price: 64 },
        { lv: 6, name: '루비 펜던트', icon: '❤️‍🔥', price: 120 },
        { lv: 7, name: '에메랄드 브레이슬릿', icon: '💚', price: 230 },
        { lv: 8, name: '다이아 티아라', icon: '👑', price: 420 }
      ]
    },
    d: {
      id: 'd',
      code: 'D',
      name: '패션 소품',
      enName: 'Silk & Lingerie',
      unlockLevel: 2,
      maxLevel: 8,
      color: 0xd93860,
      accentHex: '#d93860',
      bgHex: '#2f111c',
      genName: '시크릿 부티크 함',
      genSymbol: '🎀',
      items: [
        { lv: 1, name: '실크 리본', icon: '🎀', price: 4 },
        { lv: 2, name: '새틴 안대', icon: '🕶️', price: 8 },
        { lv: 3, name: '레이스 초커', icon: '🖤', price: 16 },
        { lv: 4, name: '시스루 스타킹', icon: '🧦', price: 32 },
        { lv: 5, name: '레이스 가터벨트', icon: '🥀', price: 64 },
        { lv: 6, name: '실크 슬립', icon: '👗', price: 120 },
        { lv: 7, name: '블랙 브라렛', icon: '👙', price: 230 },
        { lv: 8, name: '실크 란제리 세트', icon: '🌹', price: 420 }
      ]
    },
    e: {
      id: 'e',
      code: 'E',
      name: '스페셜 케어',
      enName: 'Private Spa Care',
      unlockLevel: 3,
      maxLevel: 9,
      color: 0xc287ff,
      accentHex: '#c287ff',
      bgHex: '#221530',
      genName: 'VIP 스파 트롤리',
      genSymbol: '🕯️',
      items: [
        { lv: 1, name: '배쓰 솔트', icon: '🧂', price: 5 },
        { lv: 2, name: '허브 오일', icon: '🌿', price: 10 },
        { lv: 3, name: 'VIP 아로마 입욕제', icon: '🛁', price: 20 },
        { lv: 4, name: '로즈 페탈 바스', icon: '🌺', price: 40 },
        { lv: 5, name: '아로마 디퓨저', icon: '🎋', price: 80 },
        { lv: 6, name: '마사지 캔들', icon: '🕯️', price: 150 },
        { lv: 7, name: '웜 바디 오일', icon: '🍯', price: 280 },
        { lv: 8, name: '스위트 스파 세트', icon: '🧖‍♀️', price: 480 },
        { lv: 9, name: 'VIP 프라이빗 키트', icon: '🎁', price: 800 }
      ]
    },
    f: {
      id: 'f',
      code: 'F',
      name: '촬영/이벤트 소품',
      enName: 'Secret Studio Props',
      unlockLevel: 3,
      maxLevel: 9,
      color: 0xf4c47a,
      accentHex: '#f4c47a',
      bgHex: '#2c1f14',
      genName: '스튜디오 장비함',
      genSymbol: '📸',
      items: [
        { lv: 1, name: '필름 롤', icon: '🎞️', price: 5 },
        { lv: 2, name: '폴라로이드', icon: '🖼️', price: 10 },
        { lv: 3, name: '반사판', icon: '🪩', price: 20 },
        { lv: 4, name: '무드 조명', icon: '💡', price: 40 },
        { lv: 5, name: '빈티지 렌즈', icon: '🔭', price: 80 },
        { lv: 6, name: '스튜디오 라이트', icon: '🔦', price: 150 },
        { lv: 7, name: '프라이빗 포트폴리오', icon: '📁', price: 280 },
        { lv: 8, name: '시크릿 화보 앨범', icon: '📕', price: 480 },
        { lv: 9, name: '마스터 에디션 룩북', icon: '👑', price: 800 }
      ]
    }
  };

  // 에너지 보너스 아이템 (보드 드롭 후 합성/사용 가능)
  const ENERGY_ITEMS = {
    1: { id: 'energy_1', lv: 1, name: '미니 에너지 앰플', icon: '⚡', amount: 15 },
    2: { id: 'energy_2', lv: 2, name: '골드 에너지 앰플', icon: '⚡', amount: 40 },
    3: { id: 'energy_3', lv: 3, name: 'VIP 풀 충전 앰플', icon: '⚡', amount: 100 }
  };

  // 크로스 머지 & 특수 아이템 정의
  const SPECIAL_ITEMS = {
    cross_sienna: {
      id: 'cross_sienna',
      assetKey: 'cross_sienna',
      name: '시에나의 시크릿 키',
      icon: '🗝️',
      color: 0xd93860,
      accentHex: '#ff6b8b',
      desc: '빈티지 샴페인(A-7) + 다이아 티아라(C-8) 크로스 머지 완성품',
      isCross: true
    },
    cross_aria: {
      id: 'cross_aria',
      assetKey: 'cross_aria',
      name: '아리아의 시크릿 키',
      icon: '🗝️',
      color: 0xf4c47a,
      accentHex: '#ffd58c',
      desc: '시크릿 아로마 오일(B-7) + 실크 란제리 세트(D-8) 크로스 머지 완성품',
      isCross: true
    },
    cross_celine: {
      id: 'cross_celine',
      assetKey: 'cross_celine',
      name: '셀린의 시크릿 키',
      icon: '🗝️',
      color: 0x99d6ff,
      accentHex: '#a5e1ff',
      desc: 'VIP 프라이빗 키트(E-9) + 마스터 에디션 룩북(F-9) 크로스 머지 완성품',
      isCross: true
    },
    frag_sienna: {
      id: 'frag_sienna',
      assetKey: 'cross_frag_sienna',
      name: '기억의 조각 (시에나)',
      icon: '🔮',
      color: 0xd93860,
      accentHex: '#ff6b8b',
      desc: '시에나 Stage 4 완료 보상. 다른 기억의 조각과 합성하세요.',
      isFragment: true
    },
    frag_aria: {
      id: 'frag_aria',
      assetKey: 'cross_frag_aria',
      name: '기억의 조각 (아리아)',
      icon: '🔮',
      color: 0xf4c47a,
      accentHex: '#ffd58c',
      desc: '아리아 Stage 4 완료 보상. 다른 기억의 조각과 합성하세요.',
      isFragment: true
    },
    frag_celine: {
      id: 'frag_celine',
      assetKey: 'cross_frag_celine',
      name: '기억의 조각 (셀린)',
      icon: '🔮',
      color: 0x99d6ff,
      accentHex: '#a5e1ff',
      desc: '셀린 Stage 4 완료 보상. 다른 기억의 조각과 합성하세요.',
      isFragment: true
    },
    frag_pair_sa: {
      id: 'frag_pair_sa',
      assetKey: 'cross_frag_pair',
      name: '공명하는 기억의 조각 (2/3)',
      icon: '💎',
      color: 0xe684ff,
      accentHex: '#e684ff',
      desc: '시에나+아리아 조각 결합. 셀린의 기억의 조각과 합성하세요.',
      isFragment: true
    },
    frag_pair_sc: {
      id: 'frag_pair_sc',
      assetKey: 'cross_frag_pair',
      name: '공명하는 기억의 조각 (2/3)',
      icon: '💎',
      color: 0xe684ff,
      accentHex: '#e684ff',
      desc: '시에나+셀린 조각 결합. 아리아의 기억의 조각과 합성하세요.',
      isFragment: true
    },
    frag_pair_ac: {
      id: 'frag_pair_ac',
      assetKey: 'cross_frag_pair',
      name: '공명하는 기억의 조각 (2/3)',
      icon: '💎',
      color: 0xe684ff,
      accentHex: '#e684ff',
      desc: '아리아+셀린 조각 결합. 시에나의 기억의 조각과 합성하세요.',
      isFragment: true
    },
    cross_crystal: {
      id: 'cross_crystal',
      assetKey: 'cross_crystal',
      name: '봉인된 기억의 크리스탈',
      icon: '💠',
      color: 0xffd700,
      accentHex: '#ffe47a',
      desc: '세 히로인의 기억의 조각이 결합된 궁극의 결정체. 히든 챕터를 개방합니다.',
      isCross: true
    }
  };

  // 크로스 머지 조합식 (순서 무관 양방향 매칭)
  const CROSS_RECIPES = [
    { a: 'a_7', b: 'c_8', result: 'cross_sienna', minLevel: 4, label: '시에나의 시크릿 키' },
    { a: 'b_7', b: 'd_8', result: 'cross_aria', minLevel: 4, label: '아리아의 시크릿 키' },
    { a: 'e_9', b: 'f_9', result: 'cross_celine', minLevel: 4, label: '셀린의 시크릿 키' },
    // 기억의 조각 3종 순차 합성 (어느 순서로 합쳐도 최종 크리스탈 완성)
    { a: 'frag_sienna', b: 'frag_aria', result: 'frag_pair_sa', minLevel: 1, label: '공명하는 기억의 조각' },
    { a: 'frag_sienna', b: 'frag_celine', result: 'frag_pair_sc', minLevel: 1, label: '공명하는 기억의 조각' },
    { a: 'frag_aria', b: 'frag_celine', result: 'frag_pair_ac', minLevel: 1, label: '공명하는 기억의 조각' },
    { a: 'frag_pair_sa', b: 'frag_celine', result: 'cross_crystal', minLevel: 1, label: '봉인된 기억의 크리스탈' },
    { a: 'frag_pair_sc', b: 'frag_aria', result: 'cross_crystal', minLevel: 1, label: '봉인된 기억의 크리스탈' },
    { a: 'frag_pair_ac', b: 'frag_sienna', result: 'cross_crystal', minLevel: 1, label: '봉인된 기억의 크리스탈' }
  ];

  // 히로인 3인 메타데이터 및 스테이지별 의뢰·의상 매핑
  const HEROINES = {
    sienna: {
      id: 'sienna',
      name: '시에나',
      enName: 'SIENNA',
      subtitle: '비밀 계약 · 재벌가 영애',
      themeColor: '#d93860',
      themeGlow: 'rgba(217, 56, 96, 0.45)',
      palette: ['#2e0d18', '#5e162e', '#d4af37'],
      quote: '"쉽게 무너질 거라고 착각하지 마. 계약은 계약일 뿐이니까."',
      fragmentId: 'frag_sienna',
      stages: [
        {
          stage: 1,
          title: '첫 번째 심부름과 은밀한 긴장',
          outfitName: '럭셔리 실크 오피스 셔츠',
          outfitMood: '풀어헤친 실크 셔츠 & 붉은 간접조명',
          requires: ['a_7', 'b_7'],
          xpReward: 130,
          coinReward: 120,
          affectionGain: 25
        },
        {
          stage: 2,
          title: '붉은 드레스와 무너지는 자존심',
          outfitName: '버건디 슬릿 이브닝 드레스',
          outfitMood: '촛불 발코니 & 깊은 슬릿 와인 드레스',
          requires: ['a_6', 'c_5'],
          xpReward: 170,
          coinReward: 180,
          affectionGain: 25
        },
        {
          stage: 3,
          title: '젖은 셔츠 아래의 굴복',
          outfitName: '블랙 레이스 브라렛 & 젖은 시스루 셔츠',
          outfitMood: '수증기 욕실 침실 & 블랙 시스루 란제리',
          requires: ['d_8', 'e_6'],
          xpReward: 220,
          coinReward: 260,
          affectionGain: 25
        },
        {
          stage: 4,
          title: '비밀 계약의 끝, 완전한 소유',
          outfitName: '최소 면적 블랙 끈 비키니 + 오픈 린넨 시스루',
          outfitMood: '인피니티 풀 썬베드 & 오픈 린넨 시스루',
          requires: ['cross_sienna'],
          xpReward: 320,
          coinReward: 400,
          affectionGain: 25
        }
      ]
    },
    aria: {
      id: 'aria',
      name: '아리아',
      enName: 'ARIA',
      subtitle: '프라이빗 입주 집사 · 대저택 아가씨',
      themeColor: '#e8a85a',
      themeGlow: 'rgba(232, 168, 90, 0.45)',
      palette: ['#2b1a10', '#5a341d', '#f5d08a'],
      quote: '"이 방 안에선 집사 티 내지 말고… 내 옆에 붙어 있어야 해."',
      fragmentId: 'frag_aria',
      stages: [
        {
          stage: 1,
          title: '밤의 개인 케어',
          outfitName: '오버핏 화이트 셔츠',
          outfitMood: '은은한 재즈 & 루즈핏 화이트 셔츠',
          requires: ['a_4', 'b_4'],
          xpReward: 110,
          coinReward: 100,
          affectionGain: 25
        },
        {
          stage: 2,
          title: '풀리지 않는 리본',
          outfitName: '아이보리 실크 슬립 가운',
          outfitMood: '달빛 테라스 & 풀려 내리는 실크 리본',
          requires: ['a_7', 'c_2'],
          xpReward: 160,
          coinReward: 160,
          affectionGain: 25
        },
        {
          stage: 3,
          title: '역전된 주도권',
          outfitName: '누드톤 시스루 레이스 슬립 & 란제리',
          outfitMood: '프라이빗 자쿠지 & 젖은 누드톤 시스루',
          requires: ['d_3', 'e_3'],
          xpReward: 210,
          coinReward: 240,
          affectionGain: 25
        },
        {
          stage: 4,
          title: '달빛 아래의 은밀한 봉사',
          outfitName: '크림슨 레드 끈 비키니 + 화이트 시스루 로브',
          outfitMood: '밤바다 풀빌라 데크 & 크림슨 끈 비키니',
          requires: ['cross_aria'],
          xpReward: 320,
          coinReward: 400,
          affectionGain: 25
        }
      ]
    },
    celine: {
      id: 'celine',
      name: '셀린',
      enName: 'CELINE',
      subtitle: '시크릿 화보 스튜디오 · 쿨뷰티 여배우',
      themeColor: '#7ebeff',
      themeGlow: 'rgba(126, 190, 255, 0.45)',
      palette: ['#101c2d', '#1d3658', '#d4af37'],
      quote: '"전 남자의 시선이나 스킨십에 흔들리는 타입이 아닙니다."',
      fragmentId: 'frag_celine',
      stages: [
        {
          stage: 1,
          title: '셔터 소리와 미세한 균열',
          outfitName: '크롭 니트 톱 & 촬영용 캐주얼',
          outfitMood: '핀 조명 스튜디오 & 크롭 니트 캐주얼',
          requires: ['a_3', 'b_2'],
          xpReward: 100,
          coinReward: 90,
          affectionGain: 25
        },
        {
          stage: 2,
          title: '암실 속의 밀착 디렉팅',
          outfitName: '백리스 블랙 실크 드레스',
          outfitMood: '붉은 암실 거울 & 실버 바디 체인 드레스',
          requires: ['c_4', 'f_4'],
          xpReward: 170,
          coinReward: 180,
          affectionGain: 25
        },
        {
          stage: 3,
          title: '무너진 철벽, 카메라 앞의 고백',
          outfitName: '블랙 레이스 브라렛 & 오픈 시스루 셔츠',
          outfitMood: '심야 벨벳 소파 & 오픈 시스루 란제리',
          requires: ['d_5', 'f_8'],
          xpReward: 230,
          coinReward: 270,
          affectionGain: 25
        },
        {
          stage: 4,
          title: '단 한 사람을 위한 시크릿 화보',
          outfitName: '펄 화이트 끈 비키니 + 젖은 시스루 셔츠',
          outfitMood: '워터 스테이지 빗물 & 펄 화이트 비키니',
          requires: ['cross_celine'],
          xpReward: 320,
          coinReward: 400,
          affectionGain: 25
        }
      ]
    }
  };

  const HEROINE_ORDER = ['sienna', 'aria', 'celine'];

  // 히든 챕터 메타데이터
  const HIDDEN_CHAPTER = {
    id: 'hidden',
    title: '기억 봉인 해제: 지하 시크릿 룸의 진실',
    subtitle: '3인 히로인 Stage 4 완료 + 봉인된 기억의 크리스탈 납품',
    requires: ['cross_crystal'],
    xpReward: 500,
    coinReward: 1000
  };

  /**
   * 아이템 ID (예: 'a_3', 'cross_sienna', 'energy_2', 'gen_a')를 표준 메타 객체로 해석
   */
  function getItemMeta(itemId) {
    if (!itemId) return null;

    // 생성기
    if (itemId.startsWith('gen_')) {
      const treeId = itemId.slice(4);
      const tree = ITEM_TREES[treeId];
      if (!tree) return null;
      return {
        id: itemId,
        kind: 'generator',
        tree: treeId,
        lv: 0,
        name: tree.genName,
        icon: tree.genSymbol,
        color: tree.color,
        accentHex: tree.accentHex,
        bgHex: tree.bgHex,
        assetBase: `./assets/items/gen_${treeId}`,
        desc: `탭하여 [${tree.name}] 트리 아이템 생성 (에너지 1 소모)`
      };
    }

    // 에너지 앰플
    if (itemId.startsWith('energy_')) {
      const lv = parseInt(itemId.split('_')[1], 10);
      const e = ENERGY_ITEMS[lv];
      if (!e) return null;
      return {
        id: itemId,
        kind: 'energy',
        tree: 'energy',
        lv,
        maxLevel: 3,
        name: e.name,
        icon: e.icon,
        amount: e.amount,
        color: 0x39e5b6,
        accentHex: '#39e5b6',
        bgHex: '#102b24',
        assetBase: `./assets/items/energy_${lv}`,
        desc: `사용 시 에너지 +${e.amount} 즉시 회복 (합성하여 효과 증폭 가능)`
      };
    }

    // 특수 / 크로스 머지 아이템
    if (SPECIAL_ITEMS[itemId]) {
      const sp = SPECIAL_ITEMS[itemId];
      return {
        id: sp.id,
        kind: 'special',
        tree: 'special',
        lv: 99,
        name: sp.name,
        icon: sp.icon,
        color: sp.color,
        accentHex: sp.accentHex,
        bgHex: '#281524',
        assetBase: `./assets/items/${sp.assetKey}`,
        isCross: !!sp.isCross,
        isFragment: !!sp.isFragment,
        desc: sp.desc
      };
    }

    // 일반 트리 아이템 (a_1 ~ f_9)
    const parts = itemId.split('_');
    if (parts.length === 2) {
      const tree = ITEM_TREES[parts[0]];
      const lv = parseInt(parts[1], 10);
      if (tree && lv >= 1 && lv <= tree.maxLevel) {
        const item = tree.items[lv - 1];
        return {
          id: itemId,
          kind: 'item',
          tree: tree.id,
          treeCode: tree.code,
          treeName: tree.name,
          lv,
          maxLevel: tree.maxLevel,
          name: item.name,
          icon: item.icon,
          price: item.price,
          color: tree.color,
          accentHex: tree.accentHex,
          bgHex: tree.bgHex,
          assetBase: `./assets/items/${tree.id}_${lv}`,
          hasAura: lv >= 6,
          desc:
            lv < tree.maxLevel
              ? `같은 아이템 2개를 합쳐 Lv.${lv + 1} [${tree.items[lv].name}] 제작`
              : `트리 ${tree.code} 최고 단계! (Lv.4 이상에서 크로스 머지 재료로 사용)`
        };
      }
    }

    return null;
  }

  /**
   * 두 아이템의 합성 가능 여부 및 결과 반환
   * - 일반 1~(max-1)단계 동일 아이템 -> 다음 단계 승급 (type: 'normal')
   * - 에너지 1~2단계 동일 아이템 -> 다음 단계 승급 (type: 'energy')
   * - 크로스 머지 & 기억의 조각 조합식 -> 특수 완성품 (type: 'cross')
   * - 동일 시크릿 키 / 크리스탈 / 조각 / 최고 단계 아이템 / 최고 에너지 / 중복 생성기
   *   -> 1개로 정제 응축하며 보너스 보상 지급 (type: 'fuse', 동일 그림 미합성 문제 원천 해결)
   */
  function getMergeResult(idA, idB, playerLevel) {
    if (!idA || !idB) return null;

    // 1. 동일 아이템 합성 및 중복 최고단계/특수 아이템 정제
    if (idA === idB) {
      const meta = getItemMeta(idA);
      if (!meta) return null;

      if (meta.kind === 'item') {
        if (meta.lv < meta.maxLevel) {
          return { resultId: `${meta.tree}_${meta.lv + 1}`, type: 'normal' };
        }
        // 최고 단계 동일 아이템 2개 정제 (1개 유지 + 보너스 코인/에너지/XP)
        return {
          resultId: idA,
          type: 'fuse',
          bonusCoins: Math.max(60, Math.round((meta.price || 150) * 0.6)),
          bonusEnergy: 35,
          bonusXp: 25,
          fuseLabel: `${meta.name} 정제`
        };
      }

      if (meta.kind === 'energy') {
        if (meta.lv < meta.maxLevel) {
          return { resultId: `energy_${meta.lv + 1}`, type: 'energy' };
        }
        // 최고 단계 에너지 앰플 2개 응축 -> 1개 유지 + 즉시 에너지 +100 충전
        return {
          resultId: idA,
          type: 'fuse',
          bonusCoins: 40,
          bonusEnergy: 100,
          bonusXp: 15,
          fuseLabel: 'VIP 에너지 응축'
        };
      }

      if (meta.kind === 'special') {
        // 동일 시크릿 키 / 크리스탈 / 기억의 조각 2개 정제 -> 퀘스트용 1개 유지 + 대량 보너스
        const isCrystal = idA === 'cross_crystal';
        return {
          resultId: idA,
          type: 'fuse',
          bonusCoins: isCrystal ? 500 : meta.isCross ? 250 : 180,
          bonusEnergy: isCrystal ? 150 : meta.isCross ? 80 : 60,
          bonusXp: isCrystal ? 100 : meta.isCross ? 55 : 35,
          fuseLabel: `${meta.name} 정제`
        };
      }

      if (meta.kind === 'generator') {
        return {
          resultId: idA,
          type: 'gen_fuse',
          bonusCoins: 100,
          bonusEnergy: 30,
          bonusXp: 20,
          fuseLabel: `${meta.name} 강화 합체`
        };
      }

      return null;
    }

    // 2. 크로스 머지 & 기억의 조각 조합식 (서로 다른 아이템 조합)
    for (let i = 0; i < CROSS_RECIPES.length; i++) {
      const r = CROSS_RECIPES[i];
      if ((r.a === idA && r.b === idB) || (r.a === idB && r.b === idA)) {
        if (playerLevel >= r.minLevel) {
          return { resultId: r.result, type: 'cross', recipe: r };
        }
        return { locked: true, minLevel: r.minLevel, recipe: r };
      }
    }

    return null;
  }

  /**
   * 플레이어 레벨에 따른 보드 규격 및 슬롯 수 계산
   */
  function getBoardTier(level) {
    for (let i = 0; i < BOARD_TIERS.length; i++) {
      if (level >= BOARD_TIERS[i].minLevel && level <= BOARD_TIERS[i].maxLevel) {
        return BOARD_TIERS[i];
      }
    }
    return BOARD_TIERS[BOARD_TIERS.length - 1];
  }

  /**
   * 누적 XP로 플레이어 레벨 및 현재 레벨 진행률 계산
   */
  function calcLevelInfo(totalXp) {
    let level = 1;
    for (let i = 1; i < LEVEL_XP_TABLE.length; i++) {
      if (totalXp >= LEVEL_XP_TABLE[i]) {
        level = i + 1;
      } else {
        break;
      }
    }
    // 테이블 최대치 초과 시 350 XP마다 추가 레벨업
    const lastIdx = LEVEL_XP_TABLE.length - 1;
    let currentFloor = LEVEL_XP_TABLE[level - 1] || 0;
    let nextTarget = LEVEL_XP_TABLE[level];
    if (nextTarget === undefined) {
      const extraLevels = Math.floor((totalXp - LEVEL_XP_TABLE[lastIdx]) / 350);
      level = LEVEL_XP_TABLE.length + extraLevels;
      currentFloor = LEVEL_XP_TABLE[lastIdx] + extraLevels * 350;
      nextTarget = currentFloor + 350;
    }
    const span = Math.max(1, nextTarget - currentFloor);
    const progress = Math.min(1, Math.max(0, (totalXp - currentFloor) / span));
    return {
      level,
      currentXpInLevel: totalXp - currentFloor,
      neededXpInLevel: span,
      nextTarget,
      progress
    };
  }

  /**
   * 현재 해금된 아이템 트리 목록 반환
   */
  function getUnlockedTrees(level) {
    return Object.keys(ITEM_TREES).filter((k) => ITEM_TREES[k].unlockLevel <= level);
  }

  /**
   * 후작업 실사 이미지 자동 프로브 유틸 (PNG 우선, 없으면 WebP 시도, 모두 404면 null 반환)
   */
  const assetProbeCache = new Map();

  function probeImageAsset(basePathNoExt) {
    if (assetProbeCache.has(basePathNoExt)) {
      return assetProbeCache.get(basePathNoExt);
    }
    const tryExt = (url) =>
      new Promise((resolve) => {
        const img = new Image();
        img.onload = () => resolve({ url, img });
        img.onerror = () => resolve(null);
        img.src = url;
      });

    const promise = tryExt(`${basePathNoExt}.png`).then((res) => {
      if (res) return res;
      return tryExt(`${basePathNoExt}.webp`);
    });

    assetProbeCache.set(basePathNoExt, promise);
    return promise;
  }

  VIP.DATA = {
    BOARD_TIERS,
    LEVEL_XP_TABLE,
    ENERGY_CONFIG,
    GENERATOR_DROP_RATES,
    GENERATOR_UPGRADES,
    ITEM_TREES,
    ENERGY_ITEMS,
    SPECIAL_ITEMS,
    CROSS_RECIPES,
    HEROINES,
    HEROINE_ORDER,
    HIDDEN_CHAPTER,
    getItemMeta,
    getMergeResult,
    getBoardTier,
    calcLevelInfo,
    getUnlockedTrees,
    probeImageAsset
  };
})(window);
