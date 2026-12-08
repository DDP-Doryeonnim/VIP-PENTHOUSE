/**
 * VIP PENTHOUSE — 2.5D / 3D 입체 오브젝트 아이콘 렌더러 (6테마 색상·실루엣 완전 분리)
 * - 6개 생성기: 가방 통일 폐지 -> 음료(아이스버킷) / 뷰티(거울화장대) / 주얼리(열린 보석함)
 *   / 패션(드레스 마네킹) / 스파(허브 스파 트레이) / 촬영(시네마 카메라) 고유 3D 형태 + ⚡
 * - 6개 테마 색상환 60° 완전 분리:
 *   A 음료(오렌지·골드) / B 뷰티(핫핑크) / C 주얼리(스카이블루·시안)
 *   D 패션(크림슨레드·블랙) / E 스파(에메랄드그린) / F 촬영(로열퍼플·슬레이트)
 */
(function (global) {
  'use strict';

  const VIP = (global.VIP = global.VIP || {});
  const svgUrlCache = new Map();
  const imgPromiseCache = new Map();

  function wrapSvg(idPrefix, innerSvg) {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128" width="128" height="128">
      <defs>
        <radialGradient id="${idPrefix}_sh" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stop-color="#142038" stop-opacity="0.34"/>
          <stop offset="68%" stop-color="#142038" stop-opacity="0.14"/>
          <stop offset="100%" stop-color="#142038" stop-opacity="0"/>
        </radialGradient>
        <linearGradient id="${idPrefix}_gold" x1="12%" y1="4%" x2="88%" y2="96%">
          <stop offset="0%" stop-color="#fff8cc"/>
          <stop offset="35%" stop-color="#ffc933"/>
          <stop offset="72%" stop-color="#e08e0b"/>
          <stop offset="100%" stop-color="#995400"/>
        </linearGradient>
        <linearGradient id="${idPrefix}_silver" x1="10%" y1="0%" x2="90%" y2="100%">
          <stop offset="0%" stop-color="#ffffff"/>
          <stop offset="42%" stop-color="#e2edf8"/>
          <stop offset="80%" stop-color="#9db4cc"/>
          <stop offset="100%" stop-color="#647a94"/>
        </linearGradient>
      </defs>
      <ellipse cx="64" cy="110" rx="38" ry="10.5" fill="url(#${idPrefix}_sh)"/>
      ${innerSvg}
    </svg>`;
  }

  // 생성기 우하단 공통 입체 번개 배지 (테마별 컬러 링 적용)
  function genBoltBadge(ringColor) {
    return `
      <circle cx="99" cy="94" r="19" fill="#ffe135" stroke="${ringColor}" stroke-width="3.2"/>
      <polygon points="102,80 90,96 98,96 95,108 108,92 100,92" fill="#ffffff" stroke="#b86200" stroke-width="1.3" stroke-linejoin="round"/>
    `;
  }

  // ==================== 생성기 6종: 각 테마 상징 3D 전용 오브젝트 ====================
  function drawGenerator(treeId, p) {
    switch (treeId) {
      case 'a': // A 음료 생성기: 얼음 가득한 골드 샴페인 아이스 버킷 + 샴페인 병
        return `
          <defs>
            <linearGradient id="${p}ab" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stop-color="#fff0a6"/><stop offset="45%" stop-color="#ffa929"/><stop offset="100%" stop-color="#c96400"/></linearGradient>
          </defs>
          <!-- 비스듬히 꽂힌 샴페인 병 -->
          <g transform="rotate(24 72 44)">
            <rect x="64" y="10" width="14" height="22" rx="3" fill="url(#${p}_gold)" stroke="#8a4b00" stroke-width="2"/>
            <path d="M60 32h22l4 28H56l4-28z" fill="#e67700" stroke="#7a3b00" stroke-width="2.2"/>
          </g>
          <!-- 얼음 조각 -->
          <rect x="34" y="34" width="16" height="14" rx="4" fill="#fff8db" stroke="#e6a82e" stroke-width="2" transform="rotate(-12 42 41)"/>
          <rect x="49" y="31" width="18" height="15" rx="4" fill="#ffffff" stroke="#e6a82e" stroke-width="2" transform="rotate(8 58 38)"/>
          <!-- 골드 아이스 버킷 본체 -->
          <path d="M24 46h76l-10 58c-2 6-10 8-28 8s-26-2-28-8L24 46z" fill="url(#${p}ab)" stroke="#8f4500" stroke-width="2.8" stroke-linejoin="round"/>
          <ellipse cx="62" cy="46" rx="38" ry="8" fill="#ffe89e" stroke="#a65300" stroke-width="2.4"/>
          <circle cx="24" cy="64" r="6" fill="url(#${p}_gold)" stroke="#8a4b00" stroke-width="2"/>
          <circle cx="99" cy="64" r="6" fill="url(#${p}_gold)" stroke="#8a4b00" stroke-width="2"/>
          <path d="M36 58l5 40" stroke="#fff" stroke-width="4.5" stroke-linecap="round" opacity="0.62"/>
          ${genBoltBadge('#9c4a00')}`;

      case 'b': // B 뷰티 생성기: 열린 핑크 하트/원형 거울 파우더 컴팩트 & 립스틱
        return `
          <defs>
            <linearGradient id="${p}bp" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#ffc2dc"/><stop offset="50%" stop-color="#ff4d94"/><stop offset="100%" stop-color="#ad1457"/></linearGradient>
          </defs>
          <!-- 위쪽 열린 거울 뚜껑 -->
          <ellipse cx="58" cy="36" rx="34" ry="24" fill="url(#${p}bp)" stroke="#880e4f" stroke-width="2.8"/>
          <ellipse cx="58" cy="36" rx="25" ry="16" fill="#fff0f6" stroke="#ff85b3" stroke-width="2"/>
          <path d="M44 30l18 12" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity="0.85"/>
          <!-- 아래쪽 파우더 본체 -->
          <ellipse cx="58" cy="82" rx="38" ry="24" fill="url(#${p}bp)" stroke="#880e4f" stroke-width="2.8"/>
          <ellipse cx="58" cy="76" rx="34" ry="18" fill="#ffd6e7" stroke="#d81b60" stroke-width="2"/>
          <!-- 핑크 립스틱 옆 포인트 -->
          <rect x="20" y="64" width="16" height="32" rx="5" fill="#ff2e7a" stroke="#7a0d38" stroke-width="2.2"/>
          <path d="M23 64V52c0-4 5-8 5-8s5 4 5 8v12H23z" fill="#ff8ab5" stroke="#9e1c52" stroke-width="2"/>
          <circle cx="62" cy="76" r="12" fill="#ff7ab0" opacity="0.85"/>
          ${genBoltBadge('#880e4f')}`;

      case 'c': // C 주얼리 생성기: 하늘색 벨벳 보석 상자 + 눈부신 대형 사파이어 다이아몬드
        return `
          <defs>
            <linearGradient id="${p}cb" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#99e9ff"/><stop offset="50%" stop-color="#1c9cf0"/><stop offset="100%" stop-color="#0b4f8c"/></linearGradient>
            <linearGradient id="${p}cd" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#ffffff"/><stop offset="45%" stop-color="#7ce8ff"/><stop offset="100%" stop-color="#1971c2"/></linearGradient>
          </defs>
          <!-- 열린 상자 뚜껑 -->
          <path d="M22 50L28 20c2-5 8-8 34-8s32 3 34 8l6 30H22z" fill="#1864ab" stroke="#0b3a66" stroke-width="2.6" stroke-linejoin="round"/>
          <!-- 반짝이는 대형 다이아몬드 -->
          <polygon points="62,22 86,44 62,68 38,44" fill="url(#${p}cd)" stroke="#0c528f" stroke-width="2.6" stroke-linejoin="round"/>
          <polygon points="62,22 72,44 62,68 52,44" fill="#ffffff" opacity="0.45"/>
          <line x1="38" y1="44" x2="86" y2="44" stroke="#e7f5ff" stroke-width="2"/>
          <!-- 블루 벨벳 하단 상자 -->
          <path d="M18 56h88l-6 44c-1 6-6 9-14 9H38c-8 0-13-3-14-9l-6-44z" fill="url(#${p}cb)" stroke="#0a4073" stroke-width="2.8" stroke-linejoin="round"/>
          <rect x="52" y="56" width="20" height="14" rx="4" fill="url(#${p}_silver)" stroke="#3b5b7a" stroke-width="2"/>
          ${genBoltBadge('#0a4073')}`;

      case 'd': // D 패션 소품 생성기: 강렬한 크림슨 레드 & 블랙 레이스 부티크 드레스 마네킹
        return `
          <defs>
            <linearGradient id="${p}dr" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#ff6b6b"/><stop offset="48%" stop-color="#d91636"/><stop offset="100%" stop-color="#6e071a"/></linearGradient>
          </defs>
          <!-- 블랙 스탠드 기둥 -->
          <rect x="57" y="88" width="10" height="20" rx="3" fill="#212529"/>
          <ellipse cx="62" cy="106" rx="22" ry="6" fill="#212529" stroke="#e03131" stroke-width="2"/>
          <!-- 골드 마네킹 꼭대기 -->
          <circle cx="62" cy="18" r="7" fill="url(#${p}_gold)" stroke="#7a4500" stroke-width="2"/>
          <!-- 크림슨-블랙 럭셔리 코르셋 & 플레어 드레스 -->
          <path d="M44 30c6-5 30-5 36 0l-6 26 22 40c-22 7-46 7-68 0l22-40-6-26z" fill="url(#${p}dr)" stroke="#4a0411" stroke-width="2.8" stroke-linejoin="round"/>
          <!-- 블랙 레이스 허리 리본 -->
          <path d="M46 56h32v9H46z" fill="#1a0b10"/>
          <path d="M62 60c-10-8-22-4-18 6 3 6 12 2 18-2 6 4 15 8 18-2 4-10-8-14-18-2z" fill="#212529" stroke="#ff8787" stroke-width="1.6"/>
          <path d="M48 68l-8 24" stroke="#fff" stroke-width="3.5" stroke-linecap="round" opacity="0.4"/>
          ${genBoltBadge('#6e071a')}`;

      case 'e': // E 스페셜 케어 생성기: 싱그러운 에메랄드 그린 스파 욕조 & 허브 잎/캔들
        return `
          <defs>
            <linearGradient id="${p}eg" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#96f2d7"/><stop offset="50%" stop-color="#12b886"/><stop offset="100%" stop-color="#087f5b"/></linearGradient>
          </defs>
          <!-- 허브 잎사귀 -->
          <path d="M36 46c-12-16-4-32 14-30 2 18-4 28-14 30z" fill="#40c057" stroke="#087f5b" stroke-width="2.4"/>
          <path d="M52 44c0-18 14-30 28-24-4 16-14 24-28 24z" fill="#20c997" stroke="#087f5b" stroke-width="2.4"/>
          <!-- 아로마 캔들 -->
          <path d="M84 18c6 8 6 15 0 18-6-3-6-10 0-18z" fill="#ffd43b" stroke="#e67700" stroke-width="1.8"/>
          <rect x="74" y="38" width="20" height="22" rx="5" fill="#e6fcf5" stroke="#0ca678" stroke-width="2.2"/>
          <!-- 에메랄드 스파 보울 -->
          <path d="M18 58h88c-4 34-18 48-44 48S22 92 18 58z" fill="url(#${p}eg)" stroke="#065c42" stroke-width="2.8" stroke-linejoin="round"/>
          <ellipse cx="62" cy="58" rx="44" ry="11" fill="#c3fae8" stroke="#099268" stroke-width="2.4"/>
          <circle cx="44" cy="58" r="6" fill="#ffffff" opacity="0.75"/><circle cx="62" cy="56" r="5" fill="#ffffff" opacity="0.8"/>
          ${genBoltBadge('#065c42')}`;

      default: // F 촬영/스튜디오 생성기: 로열 퍼플·슬레이트 3D 시네마 DSLR 카메라 & 플래시
        return `
          <defs>
            <linearGradient id="${p}fp" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#b197fc"/><stop offset="48%" stop-color="#6741d9"/><stop offset="100%" stop-color="#361e80"/></linearGradient>
          </defs>
          <!-- 상단 뷰파인더 & 플래시 -->
          <path d="M40 34l8-14h28l8 14H40z" fill="#4c2db8" stroke="#261361" stroke-width="2.6" stroke-linejoin="round"/>
          <rect x="26" y="25" width="14" height="9" rx="3" fill="#e5dbff" stroke="#4c2db8" stroke-width="2"/>
          <!-- 카메라 바디 -->
          <rect x="16" y="34" width="92" height="68" rx="16" fill="url(#${p}fp)" stroke="#261361" stroke-width="2.8"/>
          <!-- 대형 3D 원형 렌즈 -->
          <circle cx="62" cy="68" r="26" fill="url(#${p}_silver)" stroke="#2b1866" stroke-width="2.6"/>
          <circle cx="62" cy="68" r="19" fill="#1e1b4b" stroke="#7950f2" stroke-width="2.2"/>
          <circle cx="62" cy="68" r="10" fill="#4c6ef5"/>
          <circle cx="55" cy="60" r="5" fill="#ffffff" opacity="0.82"/>
          <circle cx="94" cy="46" r="5" fill="#ff6b6b" stroke="#fff" stroke-width="1.5"/>
          ${genBoltBadge('#261361')}`;
    }
  }

  // ==================== 트리 A: 음료 (🟠 선명한 오렌지 · 앰버 골드 테마) ====================
  function drawTreeA(lv, p) {
    const amber = `<defs><linearGradient id="${p}am" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#fff0a6"/><stop offset="48%" stop-color="#ff9914"/><stop offset="100%" stop-color="#c95700"/></linearGradient></defs>`;
    switch (lv) {
      case 1: // 탄산수 (레몬-골드 스파클링 보틀)
        return `${amber}
          <path d="M54 20h20v14c8 6 16 14 16 28v36c0 8-7 12-26 12s-26-4-26-12V62c0-14 8-22 16-28V20z" fill="#ffe885" stroke="#c97200" stroke-width="2.6"/>
          <rect x="51" y="14" width="26" height="9" rx="4" fill="#ff922b" stroke="#9c4800" stroke-width="2"/>
          <path d="M42 64c8 4 16 4 22 0s14-4 22 0v28c0 6-6 9-22 9s-22-3-22-9V64z" fill="url(#${p}am)" opacity="0.72"/>
          <circle cx="56" cy="78" r="3.6" fill="#fff"/><circle cx="72" cy="72" r="2.8" fill="#fff"/><circle cx="64" cy="88" r="3" fill="#fff"/>
          <path d="M46 46c-2 12-2 36 0 46" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity="0.72"/>`;
      case 2: // 생과일 주스 (오렌지 텀블러 + 슬라이스)
        return `${amber}
          <path d="M74 14l10 2-12 36-8-2z" fill="#fff3bf" stroke="#c96b00" stroke-width="2"/>
          <circle cx="88" cy="40" r="15" fill="#ff922b" stroke="#b34d00" stroke-width="2.5"/>
          <circle cx="88" cy="40" r="10.5" fill="#fff099"/>
          <path d="M36 42h56l-8 60c-1 6-8 9-20 9s-19-3-20-9L36 42z" fill="url(#${p}am)" stroke="#a64800" stroke-width="2.6"/>
          <ellipse cx="64" cy="42" rx="28" ry="8" fill="#fff4b8" stroke="#d97200" stroke-width="2"/>
          <path d="M45 54l5 42" stroke="#fff" stroke-width="4.5" stroke-linecap="round" opacity="0.58"/>`;
      case 3: // 에스프레소 마티니 (카라멜-에스프레소 마티니 잔)
        return `
          <defs><linearGradient id="${p}es" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#c97a2b"/><stop offset="55%" stop-color="#6b3410"/><stop offset="100%" stop-color="#331604"/></linearGradient></defs>
          <ellipse cx="64" cy="105" rx="22" ry="6" fill="url(#${p}_gold)" stroke="#8a4b00" stroke-width="2"/>
          <rect x="60.5" y="68" width="7" height="35" rx="3" fill="url(#${p}_gold)" stroke="#8a4b00" stroke-width="1.8"/>
          <path d="M26 32h76L64 74 26 32z" fill="url(#${p}es)" stroke="#4a2106" stroke-width="2.6" stroke-linejoin="round"/>
          <ellipse cx="64" cy="32" rx="38" ry="9" fill="#ffd999" stroke="#8a4b00" stroke-width="2"/>
          <ellipse cx="56" cy="32" rx="4.5" ry="2.6" fill="#4a2106"/><ellipse cx="66" cy="30" rx="4.5" ry="2.6" fill="#4a2106"/><ellipse cx="69" cy="35" rx="4.5" ry="2.6" fill="#4a2106"/>`;
      case 4: // 트로피컬 칵테일 (선셋 골드·망고 칵테일)
        return `${amber}
          <path d="M72 15l24 14-15 5-9-19z" fill="#ffd43b" stroke="#b35c00" stroke-width="2"/>
          <path d="M84 22L68 48" stroke="#8a4b00" stroke-width="2.5"/>
          <ellipse cx="64" cy="105" rx="20" ry="5.5" fill="url(#${p}_gold)" stroke="#8a4b00" stroke-width="2"/>
          <rect x="61" y="88" width="6" height="16" fill="url(#${p}_gold)"/>
          <path d="M40 34c-6 14 4 22 4 32 0 14 6 24 20 24s20-10 20-24c0-10 10-18 4-32H40z" fill="url(#${p}am)" stroke="#a64800" stroke-width="2.6"/>
          <ellipse cx="64" cy="34" rx="24" ry="6.5" fill="#fff5b8" stroke="#d97200" stroke-width="2"/>`;
      case 5: // 스파클링 와인 (골드 플루트 샴페인 잔)
        return `${amber}
          <ellipse cx="64" cy="105" rx="21" ry="5.5" fill="url(#${p}_gold)" stroke="#8a4b00" stroke-width="2"/>
          <rect x="61" y="72" width="6" height="32" fill="url(#${p}_gold)"/>
          <path d="M46 22h36l-3 42c-1 10-7 15-15 15s-14-5-15-15l-3-42z" fill="url(#${p}_gold)" stroke="#9c5600" stroke-width="2.5"/>
          <ellipse cx="64" cy="22" rx="18" ry="5" fill="#fffbe0" stroke="#c98000" stroke-width="2"/>
          <circle cx="58" cy="40" r="3" fill="#fff"/><circle cx="69" cy="52" r="2.5" fill="#fff"/>`;
      case 6: // 로제 샴페인 (구리-골드 샴페인 보틀)
        return `${amber}
          <path d="M56 16h16l3 24c10 7 15 16 15 30v30c0 6-6 9-26 9s-26-3-26-9V70c0-14 5-23 15-30l3-24z" fill="url(#${p}am)" stroke="#8f3f00" stroke-width="2.6"/>
          <path d="M55 14h18l2 22H53l2-22z" fill="url(#${p}_gold)" stroke="#8a4b00" stroke-width="2"/>
          <rect x="46" y="64" width="36" height="24" rx="6" fill="#fff9db" stroke="#c96b00" stroke-width="2"/>
          <polygon points="64,69 70,76 64,83 58,76" fill="#ff922b"/>`;
      default: // 7: 빈티지 샴페인 (황금 왕관 크라운 샴페인)
        return `
          <path d="M55 15h18l4 25c12 8 17 18 17 31v29c0 7-8 10-30 10s-30-3-30-10V71c0-13 5-23 17-31l4-25z" fill="#3d240c" stroke="#ffc933" stroke-width="3"/>
          <path d="M54 13h20l3 24H51l3-24z" fill="url(#${p}_gold)" stroke="#8a4b00" stroke-width="2.2"/>
          <polygon points="64,52 80,68 64,86 48,68" fill="url(#${p}_gold)" stroke="#fff8cc" stroke-width="2"/>
          <circle cx="64" cy="68" r="5" fill="#ff6b00"/>`;
    }
  }

  // ==================== 트리 B: 뷰티 (🩷 선명한 핫핑크 · 로즈 테마) ====================
  function drawTreeB(lv, p) {
    const pink = `<defs><linearGradient id="${p}pk" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#ffd6e8"/><stop offset="48%" stop-color="#ff4d94"/><stop offset="100%" stop-color="#b8145a"/></linearGradient></defs>`;
    switch (lv) {
      case 1: // 립밤
        return `${pink}
          <rect x="46" y="48" width="36" height="58" rx="10" fill="url(#${p}pk)" stroke="#8f0d46" stroke-width="2.6"/>
          <path d="M51 48V30c0-8 13-16 13-16s13 8 13 16v18H51z" fill="#ffa6cb" stroke="#b8145a" stroke-width="2.4"/>
          <rect x="46" y="76" width="36" height="9" fill="#fff0f6"/>`;
      case 2: // 글로시 립 오일
        return `${pink}
          <rect x="52" y="16" width="24" height="28" rx="6" fill="#ff85b3" stroke="#9c144f" stroke-width="2.2"/>
          <rect x="44" y="42" width="40" height="64" rx="12" fill="url(#${p}pk)" stroke="#7a0939" stroke-width="2.6"/>
          <rect x="50" y="50" width="8" height="44" rx="4" fill="#fff" opacity="0.6"/>`;
      case 3: // 핸드크림
        return `${pink}
          <path d="M36 22h56l-10 66H46L36 22z" fill="#ffe0ee" stroke="#b8145a" stroke-width="2.6" stroke-linejoin="round"/>
          <rect x="34" y="16" width="60" height="9" rx="3" fill="#ff4d94" stroke="#8f0d46" stroke-width="2"/>
          <rect x="54" y="88" width="20" height="18" rx="4" fill="#ff4d94" stroke="#7a0939" stroke-width="2"/>
          <circle cx="64" cy="54" r="12" fill="url(#${p}pk)"/>`;
      case 4: // 바디 로션
        return `${pink}
          <path d="M58 20h26c4 0 6 4 2 6H64v12h-8V20z" fill="#ff4d94" stroke="#8f0d46" stroke-width="2"/>
          <rect x="40" y="38" width="48" height="68" rx="16" fill="url(#${p}pk)" stroke="#8f0d46" stroke-width="2.6"/>
          <rect x="48" y="56" width="32" height="28" rx="7" fill="#fff5f9" stroke="#ff85b3" stroke-width="2"/>
          <path d="M64 62c5 6 7 10 0 16-7-6-5-10 0-16z" fill="#ff2e7a"/>`;
      case 5: // 오 드 뚜왈렛 (하트 핑크 향수)
        return `${pink}
          <rect x="52" y="16" width="24" height="18" rx="5" fill="#fff0f6" stroke="#b8145a" stroke-width="2"/>
          <rect x="56" y="34" width="16" height="8" fill="#ff4d94"/>
          <path d="M64 104C26 82 22 50 42 42c10-4 18 2 22 10 4-8 12-14 22-10 20 8 16 40-22 62z" fill="url(#${p}pk)" stroke="#7a0939" stroke-width="2.6"/>
          <ellipse cx="47" cy="58" rx="6" ry="10" fill="#fff" opacity="0.45" transform="rotate(-24 47 58)"/>`;
      case 6: // 럭셔리 퍼퓸 (핑크 크리스탈 향수)
        return `${pink}
          <polygon points="64,12 78,24 72,36 56,36 50,24" fill="#ff85b3" stroke="#8f0d46" stroke-width="2.2"/>
          <rect x="34" y="42" width="60" height="62" rx="14" fill="url(#${p}pk)" stroke="#7a0939" stroke-width="2.8"/>
          <rect x="46" y="58" width="36" height="26" rx="6" fill="#fff5f9" stroke="#ff4d94" stroke-width="2"/>
          <circle cx="64" cy="71" r="6" fill="#ff2e7a"/>`;
      default: // 7: 시크릿 아로마 오일 (핑크 로즈 앰포라)
        return `${pink}
          <circle cx="64" cy="20" r="10" fill="#ff85b3" stroke="#8f0d46" stroke-width="2.2"/>
          <rect x="56" y="29" width="16" height="12" rx="3" fill="#ff4d94"/>
          <path d="M64 40c24 8 34 26 30 46-3 14-14 21-30 21s-27-7-30-21c-4-20 6-38 30-46z" fill="url(#${p}pk)" stroke="#700733" stroke-width="2.8"/>
          <polygon points="64,58 74,72 64,86 54,72" fill="#fff0f6" stroke="#b8145a" stroke-width="1.8"/>`;
    }
  }

  // ==================== 트리 C: 주얼리 (🩵 선명한 스카이블루 · 사파이어 테마) ====================
  function drawTreeC(lv, p) {
    const blue = `<defs><linearGradient id="${p}bl" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#e0f7ff"/><stop offset="46%" stop-color="#22b8cf"/><stop offset="100%" stop-color="#1864ab"/></linearGradient></defs>`;
    switch (lv) {
      case 1: // 실버 링 (아이스 블루 젬)
        return `${blue}
          <circle cx="64" cy="68" r="29" fill="none" stroke="url(#${p}_silver)" stroke-width="13"/>
          <circle cx="64" cy="68" r="29" fill="none" stroke="#1864ab" stroke-width="2.2"/>
          <polygon points="64,20 78,34 64,48 50,34" fill="url(#${p}bl)" stroke="#0b4f8c" stroke-width="2.4"/>`;
      case 2: // 골드 앵클릿 (블루 사파이어 참)
        return `${blue}
          <ellipse cx="64" cy="68" rx="34" ry="20" fill="none" stroke="#4dabf7" stroke-width="10"/>
          <ellipse cx="64" cy="68" rx="34" ry="20" fill="none" stroke="#1864ab" stroke-width="2.2"/>
          <polygon points="64,76 76,90 64,104 52,90" fill="url(#${p}bl)" stroke="#0b4f8c" stroke-width="2.4"/>`;
      case 3: // 크리스탈 이어링
        return `${blue}
          <path d="M64 16c9 0 12 10 6 16" fill="none" stroke="#4dabf7" stroke-width="4.2" stroke-linecap="round"/>
          <circle cx="64" cy="36" r="8" fill="url(#${p}_silver)" stroke="#1864ab" stroke-width="2"/>
          <polygon points="64,44 86,74 64,106 42,74" fill="url(#${p}bl)" stroke="#0b4f8c" stroke-width="2.6" stroke-linejoin="round"/>
          <polygon points="64,52 75,74 64,96 53,74" fill="#fff" opacity="0.48"/>`;
      case 4: // 실버 바디 체인
        return `${blue}
          <path d="M28 24L64 62l36-38M28 100L64 62l36 38" fill="none" stroke="#74c0fc" stroke-width="7" stroke-linecap="round"/>
          <path d="M28 24L64 62l36-38M28 100L64 62l36 38" fill="none" stroke="#1864ab" stroke-width="1.8"/>
          <polygon points="64,44 80,62 64,80 48,62" fill="url(#${p}bl)" stroke="#0b4f8c" stroke-width="2.5"/>`;
      case 5: // 진주 목걸이 (아이스 진주 + 블루 사파이어 중앙)
        return `${blue}
          <path d="M26 36c0 48 76 48 76 0" fill="none" stroke="#339af0" stroke-width="3.5"/>
          ${[[28,42],[32,56],[40,68],[51,77],[64,81],[77,77],[88,68],[96,56],[100,42]]
            .map(([cx,cy])=>`<circle cx="${cx}" cy="${cy}" r="8.5" fill="#e7f5ff" stroke="#339af0" stroke-width="2"/><circle cx="${cx-2.5}" cy="${cy-2.5}" r="2.8" fill="#fff"/>`).join('')}
          <polygon points="64,82 75,95 64,108 53,95" fill="url(#${p}bl)" stroke="#0b4f8c" stroke-width="2.2"/>`;
      case 6: // 사파이어 펜던트 (C 블루 테마 일관성 유지)
        return `${blue}
          <path d="M36 18L64 48l28-30" fill="none" stroke="#74c0fc" stroke-width="4.5" stroke-linecap="round"/>
          <path d="M64 40c18 0 30 14 28 33-2 16-14 28-28 33-14-5-26-17-28-33-2-19 10-33 28-33z" fill="url(#${p}_silver)" stroke="#1864ab" stroke-width="2.5"/>
          <path d="M64 49c12 0 20 10 19 23-2 11-10 19-19 23-9-4-17-12-19-23-1-13 7-23 19-23z" fill="url(#${p}bl)" stroke="#fff" stroke-width="1.6"/>`;
      case 7: // 사파이어 브레이슬릿
        return `${blue}
          <ellipse cx="64" cy="64" rx="38" ry="26" fill="none" stroke="url(#${p}_silver)" stroke-width="14"/>
          <ellipse cx="64" cy="64" rx="38" ry="26" fill="none" stroke="#1864ab" stroke-width="2.4"/>
          <rect x="46" y="72" width="36" height="24" rx="7" fill="url(#${p}bl)" stroke="#0b4f8c" stroke-width="2.5"/>
          <rect x="54" y="78" width="20" height="12" rx="3" fill="#fff" opacity="0.4"/>`;
      default: // 8: 다이아 티아라 (찬란한 실버-사파이어 티아라)
        return `${blue}
          <path d="M20 88L16 46l26 20 22-38 22 38 26-20-4 42c-22 12-66 12-88 0z" fill="url(#${p}_silver)" stroke="#1864ab" stroke-width="2.8" stroke-linejoin="round"/>
          <polygon points="64,34 75,54 64,70 53,54" fill="url(#${p}bl)" stroke="#0b4f8c" stroke-width="2.2"/>
          <circle cx="38" cy="70" r="6.5" fill="url(#${p}bl)" stroke="#0b4f8c" stroke-width="1.8"/>
          <circle cx="90" cy="70" r="6.5" fill="url(#${p}bl)" stroke="#0b4f8c" stroke-width="1.8"/>`;
    }
  }

  // ==================== 트리 D: 패션 소품 (❤️ 강렬한 크림슨 레드 · 블랙 테마) ====================
  function drawTreeD(lv, p) {
    const red = `<defs><linearGradient id="${p}rd" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#ff5c5c"/><stop offset="48%" stop-color="#c9182b"/><stop offset="100%" stop-color="#59050e"/></linearGradient></defs>`;
    switch (lv) {
      case 1: // 실크 리본
        return `${red}
          <path d="M58 64L34 102l16-4 14-28zM70 64l24 38-16-4-14-28z" fill="url(#${p}rd)" stroke="#4a040c" stroke-width="2.4"/>
          <path d="M64 56C44 26 16 32 22 58c5 22 32 14 42 4 10 10 37 18 42-4 6-26-22-32-42-2z" fill="url(#${p}rd)" stroke="#4a040c" stroke-width="2.6"/>
          <circle cx="64" cy="58" r="10" fill="#212529" stroke="#ff6b6b" stroke-width="2.2"/>`;
      case 2: // 새틴 안대
        return `${red}
          <path d="M18 58c6-20 34-20 46-8 12-12 40-12 46 8 4 18-12 30-32 28-8-1-12-6-14-10-2 4-6 9-14 10-20 2-36-10-32-28z" fill="#1e1418" stroke="#e03131" stroke-width="3.2"/>
          <path d="M30 56c8-6 18-6 24 0M74 56c8-6 18-6 24 0" stroke="#ff5c5c" stroke-width="2.8" stroke-linecap="round" fill="none"/>`;
      case 3: // 레이스 초커
        return `${red}
          <ellipse cx="64" cy="58" rx="40" ry="18" fill="#1a0d12" stroke="#e03131" stroke-width="2.8"/>
          <ellipse cx="64" cy="54" rx="34" ry="10" fill="#3b121c"/>
          <polygon points="64,70 76,88 64,104 52,88" fill="url(#${p}rd)" stroke="#1a0d12" stroke-width="2.4"/>`;
      case 4: // 시스루 스타킹
        return `${red}
          <path d="M44 20h30l-4 54 22 14c5 3 5 11-2 12H44c-6 0-10-4-10-10l10-70z" fill="#1c1418" stroke="#e03131" stroke-width="2.8" stroke-linejoin="round"/>
          <path d="M44 20h30v14H42l2-14z" fill="url(#${p}rd)" stroke="#59050e" stroke-width="2"/>`;
      case 5: // 레이스 가터벨트
        return `${red}
          <path d="M24 38c26 12 54 12 80 0v18c-26 12-54 12-80 0V38z" fill="#1c1216" stroke="#e03131" stroke-width="2.8"/>
          <path d="M40 58v36M88 58v36" stroke="#1c1216" stroke-width="6.5" stroke-linecap="round"/>
          <circle cx="40" cy="96" r="5.5" fill="#e03131"/><circle cx="88" cy="96" r="5.5" fill="#e03131"/>
          <circle cx="64" cy="52" r="9.5" fill="url(#${p}rd)" stroke="#1c1216" stroke-width="2"/>`;
      case 6: // 실크 슬립
        return `${red}
          <path d="M46 22v18M82 22v18" stroke="#212529" stroke-width="3.2"/>
          <path d="M42 40c10 10 34 10 44 0l12 62c-22 8-46 8-68 0l12-62z" fill="url(#${p}rd)" stroke="#4a040c" stroke-width="2.6" stroke-linejoin="round"/>`;
      case 7: // 블랙 브라렛
        return `${red}
          <path d="M36 24l12 24M92 24L80 48" stroke="#e03131" stroke-width="3.2"/>
          <path d="M24 68c2-24 22-30 40-10 18-20 38-14 40 10 0 18-16 24-40 14-24 10-40 4-40-14z" fill="#1c1418" stroke="#e03131" stroke-width="3"/>
          <circle cx="64" cy="70" r="6.5" fill="#e03131"/>`;
      default: // 8: 실크 란제리 세트
        return `${red}
          <path d="M26 52c4-22 22-26 38-8 16-18 34-14 38 8 0 14-14 20-38 12-24 8-38 2-38-12z" fill="url(#${p}rd)" stroke="#1c1216" stroke-width="3"/>
          <path d="M36 74h56L64 106 36 74z" fill="url(#${p}rd)" stroke="#1c1216" stroke-width="2.8" stroke-linejoin="round"/>
          <circle cx="64" cy="56" r="6" fill="#1c1216"/>`;
    }
  }

  // ==================== 트리 E: 스페셜 케어 (💚 선명한 에메랄드 그린 · 허브 테마) ====================
  function drawTreeE(lv, p) {
    const grn = `<defs><linearGradient id="${p}gn" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#b2f2bb"/><stop offset="48%" stop-color="#20c997"/><stop offset="100%" stop-color="#087f5b"/></linearGradient></defs>`;
    switch (lv) {
      case 1: // 배쓰 솔트 병
        return `${grn}
          <rect x="48" y="18" width="32" height="12" rx="4" fill="#d9a066" stroke="#7a4919" stroke-width="2.2"/>
          <rect x="34" y="30" width="60" height="72" rx="18" fill="url(#${p}gn)" stroke="#065c42" stroke-width="2.6"/>
          <path d="M40 70h48v18c0 6-6 10-24 10s-24-4-24-10V70z" fill="#e6fcf5" opacity="0.78"/>`;
      case 2: // 허브 오일
        return `${grn}
          <rect x="54" y="16" width="20" height="16" rx="4" fill="#087f5b"/>
          <circle cx="64" cy="70" r="34" fill="url(#${p}gn)" stroke="#065c42" stroke-width="2.6"/>
          <path d="M64 50c12 8 12 24 0 36-12-12-12-28 0-36z" fill="#e6fcf5" opacity="0.85"/>`;
      case 3: // VIP 아로마 입욕제
        return `${grn}
          <circle cx="64" cy="64" r="38" fill="url(#${p}gn)" stroke="#065c42" stroke-width="2.6"/>
          <path d="M27 64h74" stroke="#e6fcf5" stroke-width="7"/>
          <circle cx="52" cy="48" r="8" fill="#fff" opacity="0.5"/>`;
      case 4: // 로즈 페탈 바스 (허브 스파 보울)
        return `${grn}
          <path d="M22 58h84c-4 32-18 46-42 46S26 90 22 58z" fill="url(#${p}gn)" stroke="#065c42" stroke-width="2.6"/>
          <ellipse cx="64" cy="58" rx="42" ry="12" fill="#e6fcf5" stroke="#099268" stroke-width="2.2"/>
          <circle cx="50" cy="56" r="8" fill="#40c057"/><circle cx="66" cy="52" r="9" fill="#20c997"/><circle cx="78" cy="58" r="7" fill="#12b886"/>`;
      case 5: // 아로마 디퓨저
        return `${grn}
          <path d="M64 46L40 16M64 46L64 12M64 46L88 16" stroke="#2b8a3e" stroke-width="4.2" stroke-linecap="round"/>
          <rect x="38" y="46" width="52" height="58" rx="14" fill="url(#${p}gn)" stroke="#065c42" stroke-width="2.6"/>
          <rect x="52" y="40" width="24" height="10" rx="3" fill="#087f5b"/>`;
      case 6: // 마사지 캔들 (민트 아로마 캔들)
        return `${grn}
          <path d="M64 14c10 12 10 24 0 28-10-4-10-16 0-28z" fill="#ffd43b" stroke="#e67700" stroke-width="2"/>
          <rect x="34" y="48" width="60" height="56" rx="12" fill="url(#${p}gn)" stroke="#065c42" stroke-width="2.6"/>
          <ellipse cx="64" cy="48" rx="30" ry="8" fill="#e6fcf5" stroke="#099268" stroke-width="2"/>`;
      case 7: // 웜 바디 오일
        return `${grn}
          <rect x="56" y="14" width="16" height="20" rx="8" fill="#065c42"/>
          <rect x="50" y="32" width="28" height="10" rx="3" fill="#96f2d7" stroke="#087f5b" stroke-width="2"/>
          <rect x="36" y="42" width="56" height="62" rx="16" fill="url(#${p}gn)" stroke="#065c42" stroke-width="2.6"/>`;
      case 8: // 스위트 스파 세트
        return `${grn}
          <ellipse cx="64" cy="92" rx="44" ry="14" fill="#087f5b" stroke="#044732" stroke-width="2.4"/>
          <rect x="28" y="58" width="44" height="28" rx="10" fill="#e6fcf5" stroke="#12b886" stroke-width="2.2"/>
          <rect x="68" y="34" width="24" height="54" rx="8" fill="url(#${p}gn)" stroke="#065c42" stroke-width="2.4"/>`;
      default: // 9: VIP 프라이빗 키트 (에메랄드 럭셔리 스파 박스)
        return `${grn}
          <rect x="24" y="38" width="80" height="64" rx="14" fill="url(#${p}gn)" stroke="#065c42" stroke-width="3"/>
          <rect x="20" y="30" width="88" height="20" rx="8" fill="#12b886" stroke="#065c42" stroke-width="2.6"/>
          <rect x="58" y="30" width="12" height="72" fill="#e6fcf5"/>
          <circle cx="64" cy="30" r="11" fill="#e6fcf5" stroke="#087f5b" stroke-width="2.2"/>`;
    }
  }

  // ==================== 트리 F: 촬영/스튜디오 (💜 로열 퍼플 · 슬레이트 메탈 테마) ====================
  function drawTreeF(lv, p) {
    const pur = `<defs><linearGradient id="${p}pr" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#d0bfff"/><stop offset="48%" stop-color="#7950f2"/><stop offset="100%" stop-color="#3b1d8f"/></linearGradient></defs>`;
    switch (lv) {
      case 1: // 필름 롤
        return `${pur}
          <rect x="38" y="28" width="46" height="74" rx="10" fill="url(#${p}pr)" stroke="#2b126e" stroke-width="2.6"/>
          <rect x="38" y="28" width="46" height="16" rx="5" fill="#2b126e"/>
          <rect x="52" y="18" width="18" height="10" rx="3" fill="#2b126e"/>
          <path d="M84 44h18v44H84z" fill="#4c2db8" stroke="#2b126e" stroke-width="2"/>`;
      case 2: // 폴라로이드
        return `${pur}
          <rect x="26" y="20" width="76" height="86" rx="8" fill="#f3f0ff" stroke="#5f3dc4" stroke-width="2.8"/>
          <rect x="34" y="28" width="60" height="54" rx="4" fill="url(#${p}pr)" stroke="#3b1d8f" stroke-width="1.8"/>
          <circle cx="52" cy="48" r="9" fill="#e5dbff"/><path d="M34 74l18-16 14 12 12-10 16 14v8H34z" fill="#3b1d8f"/>`;
      case 3: // 반사판
        return `${pur}
          <circle cx="64" cy="62" r="40" fill="#e5dbff" stroke="#6741d9" stroke-width="6"/>
          <path d="M40 42l48 40" stroke="#fff" stroke-width="10" stroke-linecap="round" opacity="0.8"/>`;
      case 4: // 무드 조명 (퍼플 링 라이트)
        return `${pur}
          <circle cx="64" cy="52" r="32" fill="none" stroke="#b197fc" stroke-width="12"/>
          <circle cx="64" cy="52" r="32" fill="none" stroke="#5f3dc4" stroke-width="2.5"/>
          <rect x="60" y="84" width="8" height="22" rx="3" fill="#3b1d8f"/>`;
      case 5: // 빈티지 렌즈
        return `${pur}
          <circle cx="64" cy="62" r="38" fill="url(#${p}pr)" stroke="#2b126e" stroke-width="3"/>
          <circle cx="64" cy="62" r="24" fill="#2b126e" stroke="#b197fc" stroke-width="2.5"/>
          <circle cx="64" cy="62" r="13" fill="#5f3dc4"/>
          <circle cx="55" cy="52" r="6" fill="#fff" opacity="0.78"/>`;
      case 6: // 스튜디오 라이트
        return `${pur}
          <path d="M28 40l48-16v56L28 64V40z" fill="url(#${p}pr)" stroke="#2b126e" stroke-width="2.6"/>
          <ellipse cx="76" cy="52" rx="12" ry="28" fill="#f3f0ff" stroke="#6741d9" stroke-width="2.5"/>
          <path d="M52 72v32M38 104l14-14 14 14" stroke="#3b1d8f" stroke-width="5" stroke-linecap="round"/>`;
      case 7: // 프라이빗 포트폴리오
        return `${pur}
          <rect x="26" y="24" width="76" height="80" rx="10" fill="url(#${p}pr)" stroke="#2b126e" stroke-width="3"/>
          <rect x="34" y="24" width="8" height="80" fill="#e5dbff"/>
          <polygon points="68,48 78,64 68,80 58,64" fill="#f3f0ff"/>`;
      case 8: // 시크릿 화보 앨범
        return `${pur}
          <rect x="24" y="24" width="80" height="80" rx="10" fill="#5f3dc4" stroke="#d0bfff" stroke-width="3"/>
          <rect x="36" y="36" width="56" height="56" rx="6" fill="none" stroke="#e5dbff" stroke-width="2.2"/>
          <circle cx="64" cy="64" r="15" fill="#d0bfff"/>`;
      default: // 9: 마스터 에디션 룩북
        return `${pur}
          <rect x="22" y="22" width="84" height="84" rx="12" fill="#2b126e" stroke="#d0bfff" stroke-width="3.6"/>
          <path d="M40 74l-4-24 14 10 14-20 14 20 14-10-4 24H40z" fill="#e5dbff" stroke="#7950f2" stroke-width="2"/>`;
    }
  }

  // ==================== 에너지 앰플 (일렉트릭 네온 옐로우 번개 오브 — 스파 그린과 완전 분리) ====================
  function drawEnergy(lv, p) {
    const scale = lv === 1 ? 0.88 : lv === 2 ? 0.96 : 1.04;
    return `
      <defs>
        <radialGradient id="${p}en" cx="35%" cy="30%" r="70%">
          <stop offset="0%" stop-color="#ffffff"/><stop offset="42%" stop-color="#ffe033"/><stop offset="100%" stop-color="#f08c00"/>
        </radialGradient>
      </defs>
      <g transform="translate(64 62) scale(${scale}) translate(-64 -62)">
        <circle cx="64" cy="62" r="38" fill="url(#${p}en)" stroke="#b35c00" stroke-width="3"/>
        <ellipse cx="52" cy="44" rx="14" ry="8" fill="#fff" opacity="0.6" transform="rotate(-24 52 44)"/>
        <polygon points="69,30 44,66 61,66 56,94 85,56 67,56" fill="#ffffff" stroke="#b35c00" stroke-width="2.6" stroke-linejoin="round"/>
      </g>`;
  }

  // ==================== 크로스 머지 (시크릿 키 3종 고유 형태 / 기억의 조각 / 크리스탈) ====================
  function drawSpecial(id, p) {
    if (id === 'cross_sienna') {
      // 시에나의 시크릿 키: 하트 보석 헤드 크림슨-골드 키
      return `
        <path d="M64 62C42 48 36 28 50 20c8-4 14 2 14 8 0-6 6-12 14-8 14 8 8 28-14 42z" fill="url(#${p}_gold)" stroke="#8a4b00" stroke-width="3" stroke-linejoin="round"/>
        <path d="M64 52c-12-8-15-18-8-23 4-2 8 1 8 5 0-4 4-7 8-5 7 5 4 15-8 23z" fill="#e01e37" stroke="#fff" stroke-width="1.8"/>
        <rect x="57" y="58" width="14" height="46" rx="5" fill="url(#${p}_gold)" stroke="#8a4b00" stroke-width="2.5"/>
        <rect x="70" y="74" width="16" height="9" rx="3" fill="url(#${p}_gold)" stroke="#8a4b00" stroke-width="2"/>
        <rect x="70" y="88" width="12" height="9" rx="3" fill="url(#${p}_gold)" stroke="#8a4b00" stroke-width="2"/>`;
    }
    if (id === 'cross_aria') {
      // 아리아의 시크릿 키: 태양 왕관 헤드 앰버-골드 키
      return `
        <circle cx="64" cy="40" r="24" fill="url(#${p}_gold)" stroke="#8a4b00" stroke-width="3"/>
        <circle cx="64" cy="40" r="13" fill="#ff922b" stroke="#fff8cc" stroke-width="2.2"/>
        <circle cx="64" cy="40" r="5" fill="#fff"/>
        <rect x="57" y="60" width="14" height="44" rx="5" fill="url(#${p}_gold)" stroke="#8a4b00" stroke-width="2.5"/>
        <rect x="70" y="76" width="16" height="9" rx="3" fill="url(#${p}_gold)" stroke="#8a4b00" stroke-width="2"/>
        <rect x="70" y="90" width="12" height="9" rx="3" fill="url(#${p}_gold)" stroke="#8a4b00" stroke-width="2"/>`;
    }
    if (id === 'cross_celine') {
      // 셀린의 시크릿 키: 다이아몬드 스타 헤드 사파이어-골드 키
      return `
        <polygon points="64,12 90,40 64,66 38,40" fill="url(#${p}_gold)" stroke="#8a4b00" stroke-width="3" stroke-linejoin="round"/>
        <polygon points="64,23 78,40 64,55 50,40" fill="#00b4ff" stroke="#ffffff" stroke-width="2"/>
        <rect x="57" y="62" width="14" height="42" rx="5" fill="url(#${p}_gold)" stroke="#8a4b00" stroke-width="2.5"/>
        <rect x="70" y="76" width="16" height="9" rx="3" fill="url(#${p}_gold)" stroke="#8a4b00" stroke-width="2"/>
        <rect x="70" y="90" width="12" height="9" rx="3" fill="url(#${p}_gold)" stroke="#8a4b00" stroke-width="2"/>`;
    }
    if (id === 'cross_crystal') {
      return `
        <defs><linearGradient id="${p}cr" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#fff8cc"/><stop offset="40%" stop-color="#ff4d94"/><stop offset="75%" stop-color="#7048e8"/><stop offset="100%" stop-color="#00b4ff"/></linearGradient></defs>
        <polygon points="64,12 96,46 84,102 44,102 32,46" fill="url(#${p}cr)" stroke="#fff6cc" stroke-width="3" stroke-linejoin="round"/>
        <polygon points="64,12 80,46 64,102 48,46" fill="#fff" opacity="0.34"/>
        <polygon points="64,34 74,56 64,78 54,56" fill="#fff" opacity="0.68"/>`;
    }
    // 기억의 조각 (단일 3종 + 2/3 공명 쌍 3종 모두 고유 색상 분리)
    const pairColors = {
      frag_pair_sa: ['#e01e37', '#ff9900'],
      frag_pair_sc: ['#e01e37', '#00b4ff'],
      frag_pair_ac: ['#ff9900', '#00b4ff']
    };
    if (pairColors[id]) {
      const [c1, c2] = pairColors[id];
      return `
        <defs><linearGradient id="${p}fp" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="${c1}"/><stop offset="100%" stop-color="${c2}"/></linearGradient></defs>
        <polygon points="64,14 96,50 80,102 48,102 32,50" fill="url(#${p}fp)" stroke="#fff3c4" stroke-width="3.2" stroke-linejoin="round"/>
        <polygon points="64,24 78,52 64,92 50,52" fill="#fff" opacity="0.45"/>`;
    }
    const fc = id.includes('sienna') ? '#e01e37' : id.includes('aria') ? '#ff9900' : '#00b4ff';
    return `
      <polygon points="64,18 92,52 78,100 50,100 36,52" fill="${fc}" stroke="#fff3c4" stroke-width="3" stroke-linejoin="round"/>
      <polygon points="64,26 76,54 64,90 52,54" fill="#fff" opacity="0.45"/>`;
  }

  function getSvgDataUrl(itemId) {
    if (!itemId) return null;
    if (svgUrlCache.has(itemId)) return svgUrlCache.get(itemId);

    const p = itemId.replace(/[^a-zA-Z0-9]/g, '_') + '_';
    let inner = '';

    if (itemId.startsWith('gen_')) {
      inner = drawGenerator(itemId.slice(4), p);
    } else if (itemId.startsWith('energy_')) {
      inner = drawEnergy(parseInt(itemId.split('_')[1], 10) || 1, p);
    } else if (itemId.startsWith('cross_') || itemId.startsWith('frag_')) {
      inner = drawSpecial(itemId, p);
    } else {
      const [tree, lvStr] = itemId.split('_');
      const lv = parseInt(lvStr, 10) || 1;
      if (tree === 'a') inner = drawTreeA(lv, p);
      else if (tree === 'b') inner = drawTreeB(lv, p);
      else if (tree === 'c') inner = drawTreeC(lv, p);
      else if (tree === 'd') inner = drawTreeD(lv, p);
      else if (tree === 'e') inner = drawTreeE(lv, p);
      else if (tree === 'f') inner = drawTreeF(lv, p);
    }

    if (!inner) return null;
    const svg = wrapSvg(p, inner);
    const url = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    svgUrlCache.set(itemId, url);
    return url;
  }

  function load3DImage(itemId) {
    if (imgPromiseCache.has(itemId)) return imgPromiseCache.get(itemId);
    const url = getSvgDataUrl(itemId);
    if (!url) return Promise.resolve(null);

    const promise = new Promise((resolve) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = url;
    });
    imgPromiseCache.set(itemId, promise);
    return promise;
  }

  VIP.ICONS3D = {
    getSvgDataUrl,
    load3DImage
  };
})(window);
