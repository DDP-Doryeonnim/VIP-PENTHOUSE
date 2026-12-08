/**
 * VIP PENTHOUSE — 2.5D / 3D 입체 오브젝트 아이콘 렌더러
 * - 네모 박스나 텍스트(Lv.1, A, B 등) 없이 순수 입체 아이템 오브젝트만 선명하게 생성
 * - 모든 아이템(트리 A~F 48종, 생성기 6종, 에너지 3종, 크로스머지/조각 10종)에
 *   입체 그라데이션·광택 하이라이트·바닥 그림자(AO)가 적용된 2.5D/3D SVG 텍스처 제공
 */
(function (global) {
  'use strict';

  const VIP = (global.VIP = global.VIP || {});
  const svgUrlCache = new Map();
  const imgPromiseCache = new Map();

  // 공통 3D 바닥 그림자 및 광택 필터 정의
  function wrapSvg(idPrefix, innerSvg) {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128" width="128" height="128">
      <defs>
        <radialGradient id="${idPrefix}_sh" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stop-color="#1a2440" stop-opacity="0.34"/>
          <stop offset="68%" stop-color="#1a2440" stop-opacity="0.14"/>
          <stop offset="100%" stop-color="#1a2440" stop-opacity="0"/>
        </radialGradient>
        <linearGradient id="${idPrefix}_gold" x1="15%" y1="5%" x2="85%" y2="95%">
          <stop offset="0%" stop-color="#fff6cc"/>
          <stop offset="32%" stop-color="#f7ca57"/>
          <stop offset="72%" stop-color="#c98d24"/>
          <stop offset="100%" stop-color="#8a5610"/>
        </linearGradient>
        <linearGradient id="${idPrefix}_silver" x1="10%" y1="0%" x2="90%" y2="100%">
          <stop offset="0%" stop-color="#ffffff"/>
          <stop offset="40%" stop-color="#dce7f5"/>
          <stop offset="80%" stop-color="#9cb2cc"/>
          <stop offset="100%" stop-color="#6b7f99"/>
        </linearGradient>
        <linearGradient id="${idPrefix}_glass" x1="15%" y1="0%" x2="85%" y2="100%">
          <stop offset="0%" stop-color="#ffffff" stop-opacity="0.88"/>
          <stop offset="45%" stop-color="#d8f0ff" stop-opacity="0.46"/>
          <stop offset="100%" stop-color="#86bce6" stop-opacity="0.62"/>
        </linearGradient>
      </defs>
      <ellipse cx="64" cy="108" rx="38" ry="11" fill="url(#${idPrefix}_sh)"/>
      ${innerSvg}
    </svg>`;
  }

  // ==================== 트리 A: 음료 (1~7단계) ====================
  function drawTreeA(lv, p) {
    switch (lv) {
      case 1: // 탄산수 (클린 스파클링 글라스 보틀)
        return `
          <defs><linearGradient id="${p}b" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stop-color="#d9f7ff"/><stop offset="45%" stop-color="#6fd4ff"/><stop offset="100%" stop-color="#2994d6"/></linearGradient></defs>
          <path d="M54 20h20v14c8 6 16 14 16 28v36c0 8-7 12-26 12s-26-4-26-12V62c0-14 8-22 16-28V20z" fill="url(#${p}b)" stroke="#1f6ca6" stroke-width="2.5"/>
          <rect x="51" y="14" width="26" height="9" rx="4" fill="url(#${p}_silver)" stroke="#5b7290" stroke-width="2"/>
          <path d="M44 64c6 4 14 4 20 0s14-4 20 0v28c0 6-6 9-20 9s-20-3-20-9V64z" fill="#b8f0ff" opacity="0.55"/>
          <circle cx="56" cy="78" r="3.5" fill="#fff" opacity="0.85"/><circle cx="71" cy="72" r="2.5" fill="#fff" opacity="0.8"/><circle cx="64" cy="87" r="2.8" fill="#fff" opacity="0.75"/>
          <path d="M46 46c-2 10-2 36 0 46" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity="0.7"/>`;
      case 2: // 생과일 주스 (오렌지 텀블러 + 빨대 + 슬라이스)
        return `
          <defs><linearGradient id="${p}o" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#ffe27a"/><stop offset="50%" stop-color="#ff9924"/><stop offset="100%" stop-color="#d95b00"/></linearGradient></defs>
          <path d="M74 14l10 2-12 36-8-2z" fill="#ff5978" stroke="#b32445" stroke-width="2"/>
          <circle cx="88" cy="40" r="15" fill="#ff9e22" stroke="#c95d00" stroke-width="2.5"/>
          <circle cx="88" cy="40" r="11" fill="#ffe484"/>
          <path d="M36 42h56l-8 60c-1 6-8 9-20 9s-19-3-20-9L36 42z" fill="url(#${p}o)" stroke="#b54d00" stroke-width="2.6"/>
          <ellipse cx="64" cy="42" rx="28" ry="8" fill="#fff2b8" stroke="#d4720c" stroke-width="2"/>
          <path d="M45 54l5 42" stroke="#fff" stroke-width="4.5" stroke-linecap="round" opacity="0.55"/>`;
      case 3: // 에스프레소 마티니 (마티니 글라스 + 원두 3알)
        return `
          <defs><linearGradient id="${p}m" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#8c5432"/><stop offset="55%" stop-color="#472312"/><stop offset="100%" stop-color="#241008"/></linearGradient></defs>
          <ellipse cx="64" cy="104" rx="22" ry="6" fill="url(#${p}_silver)" stroke="#627794" stroke-width="2"/>
          <rect x="60.5" y="68" width="7" height="34" rx="3" fill="url(#${p}_silver)" stroke="#627794" stroke-width="1.8"/>
          <path d="M26 32h76L64 74 26 32z" fill="url(#${p}m)" stroke="#3b1d10" stroke-width="2.6" stroke-linejoin="round"/>
          <ellipse cx="64" cy="32" rx="38" ry="9" fill="#e8c39e" stroke="#6b3e24" stroke-width="2"/>
          <ellipse cx="56" cy="32" rx="4.5" ry="2.6" fill="#3a1a0c"/><ellipse cx="66" cy="30" rx="4.5" ry="2.6" fill="#3a1a0c"/><ellipse cx="69" cy="35" rx="4.5" ry="2.6" fill="#3a1a0c"/>
          <path d="M36 40l20 22" stroke="#fff" stroke-width="3.5" stroke-linecap="round" opacity="0.5"/>`;
      case 4: // 트로피컬 칵테일 (허리케인 글라스 + 파라솔)
        return `
          <defs><linearGradient id="${p}t" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#ffeb66"/><stop offset="50%" stop-color="#ff6b8b"/><stop offset="100%" stop-color="#c41e5a"/></linearGradient></defs>
          <path d="M72 16l22 14-14 4-8-18z" fill="#38d9a9" stroke="#148063" stroke-width="2"/>
          <path d="M84 22L68 48" stroke="#c98d24" stroke-width="2.5"/>
          <ellipse cx="64" cy="105" rx="20" ry="5.5" fill="url(#${p}_silver)" stroke="#6c829e" stroke-width="2"/>
          <rect x="61" y="88" width="6" height="16" fill="url(#${p}_silver)"/>
          <path d="M40 34c-6 14 4 22 4 32 0 14 6 24 20 24s20-10 20-24c0-10 10-18 4-32H40z" fill="url(#${p}t)" stroke="#9e1c4b" stroke-width="2.5"/>
          <ellipse cx="64" cy="34" rx="24" ry="6.5" fill="#fff5b8" stroke="#e08934" stroke-width="2"/>
          <path d="M48 46c-2 10 2 22 4 30" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity="0.55"/>`;
      case 5: // 스파클링 와인 (골드 플루트 잔 2개/황금 기포)
        return `
          <defs><linearGradient id="${p}w" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#fff5ba"/><stop offset="55%" stop-color="#f5c84c"/><stop offset="100%" stop-color="#bd7f13"/></linearGradient></defs>
          <ellipse cx="64" cy="105" rx="21" ry="5.5" fill="url(#${p}_gold)" stroke="#8a5610" stroke-width="2"/>
          <rect x="61" y="72" width="6" height="32" fill="url(#${p}_gold)"/>
          <path d="M46 22h36l-3 42c-1 10-7 15-15 15s-14-5-15-15l-3-42z" fill="url(#${p}w)" stroke="#9c6412" stroke-width="2.5"/>
          <ellipse cx="64" cy="22" rx="18" ry="5" fill="#fffbe0" stroke="#c98d24" stroke-width="2"/>
          <circle cx="58" cy="40" r="2.8" fill="#fff"/><circle cx="69" cy="50" r="2.2" fill="#fff"/><circle cx="62" cy="58" r="2.5" fill="#fff"/>
          <path d="M51 30l2 34" stroke="#fff" stroke-width="3.5" stroke-linecap="round" opacity="0.72"/>`;
      case 6: // 로제 샴페인 (로즈골드 샴페인 보틀)
        return `
          <defs><linearGradient id="${p}r" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stop-color="#ffbfd4"/><stop offset="45%" stop-color="#e85884"/><stop offset="100%" stop-color="#961c46"/></linearGradient></defs>
          <path d="M56 16h16l3 24c10 7 15 16 15 30v30c0 6-6 9-26 9s-26-3-26-9V70c0-14 5-23 15-30l3-24z" fill="url(#${p}r)" stroke="#701334" stroke-width="2.5"/>
          <path d="M55 14h18l2 22H53l2-22z" fill="url(#${p}_gold)" stroke="#8a5610" stroke-width="2"/>
          <rect x="47" y="64" width="34" height="24" rx="5" fill="#fff5f8" stroke="#d4af37" stroke-width="2"/>
          <path d="M64 70l4 6-4 6-4-6z" fill="#e85884"/>
          <path d="M46 66v28" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity="0.5"/>`;
      default: // 7: 빈티지 샴페인 (프리미엄 블랙&골드 황금 보틀 + 왕관 씰)
        return `
          <defs><linearGradient id="${p}v" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stop-color="#5e4a38"/><stop offset="35%" stop-color="#2b211a"/><stop offset="75%" stop-color="#17110d"/><stop offset="100%" stop-color="#4a3822"/></linearGradient></defs>
          <path d="M55 15h18l4 25c12 8 17 18 17 31v29c0 7-8 10-30 10s-30-3-30-10V71c0-13 5-23 17-31l4-25z" fill="url(#${p}v)" stroke="#d4af37" stroke-width="2.8"/>
          <path d="M54 13h20l3 24H51l3-24z" fill="url(#${p}_gold)" stroke="#8a5610" stroke-width="2"/>
          <polygon points="64,54 78,68 64,84 50,68" fill="url(#${p}_gold)" stroke="#fff6cc" stroke-width="1.8"/>
          <circle cx="64" cy="68" r="5" fill="#c72a54"/>
          <path d="M44 68v26" stroke="#ffe799" stroke-width="4" stroke-linecap="round" opacity="0.65"/>`;
    }
  }

  // ==================== 트리 B: 뷰티 (1~7단계) ====================
  function drawTreeB(lv, p) {
    switch (lv) {
      case 1: // 립밤 (파스텔 핑크 라운드 스틱)
        return `
          <defs><linearGradient id="${p}lb" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stop-color="#ffd6e5"/><stop offset="50%" stop-color="#ff7aa8"/><stop offset="100%" stop-color="#c9386b"/></linearGradient></defs>
          <rect x="46" y="48" width="36" height="58" rx="10" fill="url(#${p}lb)" stroke="#9e2451" stroke-width="2.5"/>
          <path d="M51 48V32c0-8 13-16 13-16s13 8 13 16v16H51z" fill="#ff9ebe" stroke="#c9386b" stroke-width="2.4"/>
          <rect x="46" y="76" width="36" height="10" fill="url(#${p}_gold)"/>
          <path d="M53 56v40" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity="0.55"/>`;
      case 2: // 글로시 립 오일 (투명 글로스 튜브 + 루비 팁)
        return `
          <defs><linearGradient id="${p}lo" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stop-color="#ff8fb1"/><stop offset="50%" stop-color="#e82e68"/><stop offset="100%" stop-color="#940e39"/></linearGradient></defs>
          <rect x="52" y="16" width="24" height="28" rx="6" fill="url(#${p}_gold)" stroke="#8a5610" stroke-width="2.2"/>
          <rect x="44" y="42" width="40" height="64" rx="12" fill="url(#${p}lo)" stroke="#7a0d30" stroke-width="2.6"/>
          <rect x="50" y="50" width="8" height="44" rx="4" fill="#fff" opacity="0.55"/>
          <circle cx="72" cy="86" r="5" fill="#ffd6e5" opacity="0.65"/>`;
      case 3: // 핸드크림 (크림 튜브)
        return `
          <defs><linearGradient id="${p}hc" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stop-color="#fff5fa"/><stop offset="55%" stop-color="#f7c8dc"/><stop offset="100%" stop-color="#d48cad"/></linearGradient></defs>
          <path d="M36 22h56l-10 66H46L36 22z" fill="url(#${p}hc)" stroke="#9e5a7b" stroke-width="2.5" stroke-linejoin="round"/>
          <rect x="34" y="16" width="60" height="9" rx="3" fill="url(#${p}_gold)" stroke="#8a5610" stroke-width="2"/>
          <rect x="54" y="88" width="20" height="18" rx="4" fill="#3a2232" stroke="#1e1019" stroke-width="2"/>
          <circle cx="64" cy="54" r="12" fill="#ff7aa8" opacity="0.85"/><circle cx="64" cy="54" r="5" fill="#fff3c4"/>`;
      case 4: // 바디 로션 (펌프 보틀)
        return `
          <defs><linearGradient id="${p}bl" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stop-color="#ffeef5"/><stop offset="50%" stop-color="#f2a7c6"/><stop offset="100%" stop-color="#bf5c88"/></linearGradient></defs>
          <path d="M58 20h26c4 0 6 4 2 6H64v12h-8V20z" fill="url(#${p}_gold)" stroke="#8a5610" stroke-width="2"/>
          <rect x="40" y="38" width="48" height="68" rx="16" fill="url(#${p}bl)" stroke="#8f3b62" stroke-width="2.6"/>
          <rect x="48" y="56" width="32" height="28" rx="6" fill="#fff" opacity="0.88" stroke="#e094b6" stroke-width="1.8"/>
          <path d="M64 62c5 6 7 10 0 16-7-6-5-10 0-16z" fill="#e85884"/>`;
      case 5: // 오 드 뚜왈렛 (패싯 크리스탈 보틀)
        return `
          <defs><linearGradient id="${p}et" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#ffe6f4"/><stop offset="50%" stop-color="#ea8cff"/><stop offset="100%" stop-color="#9e3ec7"/></linearGradient></defs>
          <rect x="52" y="16" width="24" height="18" rx="5" fill="url(#${p}_silver)" stroke="#687f9c" stroke-width="2"/>
          <rect x="56" y="34" width="16" height="8" fill="url(#${p}_gold)"/>
          <rect x="34" y="42" width="60" height="62" rx="14" fill="url(#${p}et)" stroke="#702394" stroke-width="2.6"/>
          <rect x="42" y="50" width="44" height="46" rx="9" fill="#fff" opacity="0.22"/>
          <path d="M44 54v36" stroke="#fff" stroke-width="4.5" stroke-linecap="round" opacity="0.65"/>`;
      case 6: // 럭셔리 퍼퓸 (골드 스퀘어 보석 캡 향수)
        return `
          <defs><linearGradient id="${p}pf" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#fff4cc"/><stop offset="50%" stop-color="#f7b654"/><stop offset="100%" stop-color="#c46b1b"/></linearGradient></defs>
          <polygon points="64,12 78,24 72,36 56,36 50,24" fill="url(#${p}_gold)" stroke="#8a5610" stroke-width="2.2"/>
          <rect x="55" y="36" width="18" height="8" fill="#2b1724"/>
          <path d="M38 44h52l6 54c1 6-4 9-10 9H42c-6 0-11-3-10-9l6-54z" fill="url(#${p}pf)" stroke="#8a4b0f" stroke-width="2.6"/>
          <rect x="48" y="60" width="32" height="24" rx="5" fill="#fffaf0" stroke="#c98d24" stroke-width="2"/>
          <circle cx="64" cy="72" r="6" fill="#d93860"/>`;
      default: // 7: 시크릿 아로마 오일 (황금 물방울 앰포라 오일병)
        return `
          <defs><linearGradient id="${p}ao" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#ffe5b8"/><stop offset="45%" stop-color="#e84b78"/><stop offset="100%" stop-color="#7a1135"/></linearGradient></defs>
          <circle cx="64" cy="20" r="10" fill="url(#${p}_gold)" stroke="#8a5610" stroke-width="2.2"/>
          <rect x="56" y="29" width="16" height="12" rx="3" fill="url(#${p}_gold)"/>
          <path d="M64 40c24 8 34 26 30 46-3 14-14 21-30 21s-27-7-30-21c-4-20 6-38 30-46z" fill="url(#${p}ao)" stroke="#610c2a" stroke-width="2.6"/>
          <path d="M46 66c0-10 6-18 14-21" stroke="#fff" stroke-width="4.5" stroke-linecap="round" opacity="0.65"/>
          <polygon points="64,58 72,72 64,86 56,72" fill="url(#${p}_gold)" stroke="#fff6cc" stroke-width="1.6"/>`;
    }
  }

  // ==================== 트리 C: 주얼리 (1~8단계) ====================
  function drawTreeC(lv, p) {
    switch (lv) {
      case 1: // 실버 링
        return `
          <circle cx="64" cy="68" r="30" fill="none" stroke="url(#${p}_silver)" stroke-width="13"/>
          <circle cx="64" cy="68" r="30" fill="none" stroke="#6d84a3" stroke-width="2.2"/>
          <polygon points="64,22 76,34 64,46 52,34" fill="#99eeff" stroke="#2c84a8" stroke-width="2.2"/>
          <polygon points="64,26 70,34 64,39 58,34" fill="#ffffff" opacity="0.8"/>`;
      case 2: // 골드 앵클릿
        return `
          <ellipse cx="64" cy="70" rx="34" ry="20" fill="none" stroke="url(#${p}_gold)" stroke-width="9"/>
          <ellipse cx="64" cy="70" rx="34" ry="20" fill="none" stroke="#8a5610" stroke-width="2"/>
          <circle cx="64" cy="90" r="9" fill="#ff6b9d" stroke="#9e1d4c" stroke-width="2.2"/>
          <circle cx="44" cy="84" r="5" fill="url(#${p}_gold)"/><circle cx="84" cy="84" r="5" fill="url(#${p}_gold)"/>`;
      case 3: // 크리스탈 이어링
        return `
          <defs><linearGradient id="${p}ce" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#ffffff"/><stop offset="45%" stop-color="#7ce4ff"/><stop offset="100%" stop-color="#228be6"/></linearGradient></defs>
          <path d="M64 16c9 0 12 10 6 16" fill="none" stroke="url(#${p}_silver)" stroke-width="4" stroke-linecap="round"/>
          <circle cx="64" cy="36" r="8" fill="url(#${p}_silver)" stroke="#627894" stroke-width="2"/>
          <polygon points="64,44 86,74 64,106 42,74" fill="url(#${p}ce)" stroke="#1966a8" stroke-width="2.6" stroke-linejoin="round"/>
          <polygon points="64,52 75,74 64,96 53,74" fill="#fff" opacity="0.45"/>`;
      case 4: // 실버 바디 체인
        return `
          <path d="M30 26L64 62l34-36M30 100L64 62l34 38" fill="none" stroke="url(#${p}_silver)" stroke-width="6.5" stroke-linecap="round"/>
          <path d="M30 26L64 62l34-36M30 100L64 62l34 38" fill="none" stroke="#6f87a6" stroke-width="1.6"/>
          <polygon points="64,46 78,62 64,78 50,62" fill="#7ce4ff" stroke="#1f70a8" stroke-width="2.4"/>
          <circle cx="64" cy="62" r="5" fill="#fff"/>`;
      case 5: // 진주 목걸이
        return `
          <path d="M26 36c0 48 76 48 76 0" fill="none" stroke="#d4af37" stroke-width="3"/>
          ${[
            [28,42],[32,56],[40,68],[51,77],[64,81],[77,77],[88,68],[96,56],[100,42]
          ].map(([cx,cy])=>`<circle cx="${cx}" cy="${cy}" r="8.5" fill="#fff8f0" stroke="#bfa899" stroke-width="1.8"/><circle cx="${cx-2.5}" cy="${cy-2.5}" r="2.8" fill="#fff"/>`).join('')}
          <circle cx="64" cy="95" r="9" fill="#ffe6f0" stroke="#c98d24" stroke-width="2"/>`;
      case 6: // 루비 펜던트
        return `
          <defs><linearGradient id="${p}ru" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#ff99b8"/><stop offset="45%" stop-color="#e61c56"/><stop offset="100%" stop-color="#7a0628"/></linearGradient></defs>
          <path d="M36 18L64 48l28-30" fill="none" stroke="url(#${p}_gold)" stroke-width="4.5" stroke-linecap="round"/>
          <path d="M64 42c16 0 28 14 26 32-2 16-14 28-26 32-12-4-24-16-26-32-2-18 10-32 26-32z" fill="url(#${p}_gold)" stroke="#8a5610" stroke-width="2.4"/>
          <path d="M64 50c11 0 19 10 18 22-2 11-10 19-18 23-8-4-16-12-18-23-1-12 7-22 18-22z" fill="url(#${p}ru)" stroke="#fff0f5" stroke-width="1.5"/>
          <ellipse cx="57" cy="64" rx="4" ry="7" fill="#fff" opacity="0.55" transform="rotate(-18 57 64)"/>`;
      case 7: // 에메랄드 브레이슬릿
        return `
          <defs><linearGradient id="${p}em" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#9effd6"/><stop offset="45%" stop-color="#19b875"/><stop offset="100%" stop-color="#08613b"/></linearGradient></defs>
          <ellipse cx="64" cy="66" rx="38" ry="26" fill="none" stroke="url(#${p}_gold)" stroke-width="14"/>
          <ellipse cx="64" cy="66" rx="38" ry="26" fill="none" stroke="#8a5610" stroke-width="2.2"/>
          <rect x="49" y="74" width="30" height="22" rx="6" fill="url(#${p}em)" stroke="#074d2e" stroke-width="2.4"/>
          <rect x="55" y="79" width="18" height="12" rx="3" fill="#fff" opacity="0.32"/>`;
      default: // 8: 다이아 티아라 (찬란한 3D 왕관)
        return `
          <defs><linearGradient id="${p}ti" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#ffffff"/><stop offset="50%" stop-color="#9be7ff"/><stop offset="100%" stop-color="#3898e0"/></linearGradient></defs>
          <path d="M22 86L18 48l24 18 22-36 22 36 24-18-4 38c-22 12-62 12-84 0z" fill="url(#${p}_gold)" stroke="#8a5610" stroke-width="2.6" stroke-linejoin="round"/>
          <polygon points="64,34 73,52 64,66 55,52" fill="url(#${p}ti)" stroke="#1b6da8" stroke-width="2"/>
          <circle cx="40" cy="68" r="6" fill="url(#${p}ti)" stroke="#1b6da8" stroke-width="1.8"/>
          <circle cx="88" cy="68" r="6" fill="url(#${p}ti)" stroke="#1b6da8" stroke-width="1.8"/>
          <circle cx="64" cy="24" r="5" fill="#fff" stroke="#3898e0" stroke-width="1.8"/>`;
    }
  }

  // ==================== 트리 D: 패션 소품 (1~8단계) ====================
  function drawTreeD(lv, p) {
    const rose = `<defs><linearGradient id="${p}pk" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#ff99b9"/><stop offset="50%" stop-color="#e03167"/><stop offset="100%" stop-color="#871036"/></linearGradient></defs>`;
    switch (lv) {
      case 1: // 실크 리본
        return `${rose}
          <path d="M58 64L34 102l16-4 14-28zM70 64l24 38-16-4-14-28z" fill="url(#${p}pk)" stroke="#700d2d" stroke-width="2.2"/>
          <path d="M64 56C44 26 16 32 22 58c5 22 32 14 42 4 10 10 37 18 42-4 6-26-22-32-42-2z" fill="url(#${p}pk)" stroke="#700d2d" stroke-width="2.5"/>
          <circle cx="64" cy="58" r="10" fill="#ff7aa8" stroke="#700d2d" stroke-width="2.4"/>`;
      case 2: // 새틴 안대
        return `
          <defs><linearGradient id="${p}mk" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#5c2848"/><stop offset="55%" stop-color="#2b1024"/><stop offset="100%" stop-color="#140611"/></linearGradient></defs>
          <path d="M18 58c6-20 34-20 46-8 12-12 40-12 46 8 4 18-12 30-32 28-8-1-12-6-14-10-2 4-6 9-14 10-20 2-36-10-32-28z" fill="url(#${p}mk)" stroke="url(#${p}_gold)" stroke-width="3"/>
          <path d="M30 56c8-6 18-6 24 0M74 56c8-6 18-6 24 0" stroke="#e89ab0" stroke-width="2.6" stroke-linecap="round" fill="none"/>`;
      case 3: // 레이스 초커
        return `
          <ellipse cx="64" cy="60" rx="40" ry="18" fill="#291022" stroke="#d4af37" stroke-width="2.6"/>
          <ellipse cx="64" cy="56" rx="34" ry="11" fill="#4f1c3d"/>
          <path d="M40 74l24 14 24-14" fill="none" stroke="#ff7aa8" stroke-width="3"/>
          <polygon points="64,74 74,90 64,104 54,90" fill="#e61c56" stroke="#ffd875" stroke-width="2.2"/>`;
      case 4: // 시스루 스타킹 (하이힐 + 시스루 실루엣)
        return `${rose}
          <path d="M44 20h30l-4 54 22 14c5 3 5 11-2 12H44c-6 0-10-4-10-10l10-70z" fill="#2e1629" stroke="#e88ca5" stroke-width="2.6" stroke-linejoin="round"/>
          <path d="M44 20h30v12H42l2-12z" fill="url(#${p}pk)" stroke="#7a0d30" stroke-width="2"/>
          <path d="M48 44h22M46 58h22" stroke="#ffffff" stroke-width="1.5" opacity="0.35" stroke-dasharray="4 4"/>`;
      case 5: // 레이스 가터벨트
        return `${rose}
          <path d="M24 38c26 12 54 12 80 0v18c-26 12-54 12-80 0V38z" fill="#260f1e" stroke="#e03167" stroke-width="2.6"/>
          <path d="M40 58v36M88 58v36" stroke="#260f1e" stroke-width="6" stroke-linecap="round"/>
          <circle cx="40" cy="96" r="5" fill="url(#${p}_gold)"/><circle cx="88" cy="96" r="5" fill="url(#${p}_gold)"/>
          <circle cx="64" cy="52" r="9" fill="url(#${p}pk)" stroke="#ffd6e5" stroke-width="2"/>`;
      case 6: // 실크 슬립 (와인 실크 드레스)
        return `${rose}
          <path d="M46 22v18M82 22v18" stroke="url(#${p}_gold)" stroke-width="3"/>
          <path d="M42 40c10 10 34 10 44 0l12 62c-22 8-46 8-68 0l12-62z" fill="url(#${p}pk)" stroke="#700d2d" stroke-width="2.5" stroke-linejoin="round"/>
          <path d="M52 54l-6 36" stroke="#fff" stroke-width="3.5" stroke-linecap="round" opacity="0.45"/>`;
      case 7: // 블랙 브라렛
        return `
          <path d="M36 24l12 24M92 24L80 48" stroke="#d4af37" stroke-width="3"/>
          <path d="M24 68c2-24 22-30 40-10 18-20 38-14 40 10 0 18-16 24-40 14-24 10-40 4-40-14z" fill="#24101e" stroke="#e88ca5" stroke-width="2.8"/>
          <circle cx="64" cy="70" r="6" fill="url(#${p}_gold)"/>`;
      default: // 8: 실크 란제리 세트 (럭셔리 로즈&골드)
        return `${rose}
          <path d="M26 52c4-22 22-26 38-8 16-18 34-14 38 8 0 14-14 20-38 12-24 8-38 2-38-12z" fill="url(#${p}pk)" stroke="url(#${p}_gold)" stroke-width="2.8"/>
          <path d="M36 74h56L64 106 36 74z" fill="url(#${p}pk)" stroke="url(#${p}_gold)" stroke-width="2.6" stroke-linejoin="round"/>
          <circle cx="64" cy="56" r="6" fill="url(#${p}_gold)"/><circle cx="64" cy="84" r="5" fill="#fff3c4"/>`;
    }
  }

  // ==================== 트리 E: 스페셜 케어 (1~9단계) ====================
  function drawTreeE(lv, p) {
    const vio = `<defs><linearGradient id="${p}v" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#f0d6ff"/><stop offset="50%" stop-color="#b469ff"/><stop offset="100%" stop-color="#6422a8"/></linearGradient></defs>`;
    switch (lv) {
      case 1: // 배쓰 솔트 병
        return `${vio}
          <rect x="48" y="18" width="32" height="12" rx="4" fill="#d9a066" stroke="#855628" stroke-width="2.2"/>
          <rect x="34" y="30" width="60" height="72" rx="18" fill="url(#${p}v)" stroke="#551d8f" stroke-width="2.6"/>
          <path d="M40 70h48v18c0 6-6 10-24 10s-24-4-24-10V70z" fill="#ffe6f7" opacity="0.65"/>`;
      case 2: // 허브 오일
        return `
          <defs><linearGradient id="${p}gr" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#b8ffcf"/><stop offset="50%" stop-color="#38c977"/><stop offset="100%" stop-color="#137542"/></linearGradient></defs>
          <rect x="54" y="16" width="20" height="16" rx="4" fill="#3a2518"/>
          <circle cx="64" cy="70" r="34" fill="url(#${p}gr)" stroke="#0f5e34" stroke-width="2.6"/>
          <path d="M64 52c12 8 12 24 0 34-12-10-12-26 0-34z" fill="#e6ffef" opacity="0.78"/>`;
      case 3: // VIP 아로마 입욕제 (입체 배쓰밤)
        return `${vio}
          <circle cx="64" cy="64" r="38" fill="url(#${p}v)" stroke="#5b1e96" stroke-width="2.6"/>
          <path d="M27 64h74" stroke="#ffe59e" stroke-width="6"/>
          <circle cx="52" cy="48" r="8" fill="#fff" opacity="0.45"/>`;
      case 4: // 로즈 페탈 바스 (꽃잎 보울)
        return `
          <path d="M22 58h84c-4 32-18 46-42 46S26 90 22 58z" fill="url(#${p}_silver)" stroke="#627894" stroke-width="2.6"/>
          <ellipse cx="64" cy="58" rx="42" ry="12" fill="#ffd6e8" stroke="#c96b96" stroke-width="2"/>
          <circle cx="50" cy="56" r="8" fill="#e83e74"/><circle cx="66" cy="52" r="9" fill="#ff6b9a"/><circle cx="78" cy="58" r="7" fill="#d4265c"/>`;
      case 5: // 아로마 디퓨저 (리드 스틱)
        return `${vio}
          <path d="M64 46L40 16M64 46L64 12M64 46L88 16" stroke="#a66c32" stroke-width="4" stroke-linecap="round"/>
          <rect x="38" y="46" width="52" height="58" rx="14" fill="url(#${p}v)" stroke="#5b1e96" stroke-width="2.6"/>
          <rect x="52" y="40" width="24" height="10" rx="3" fill="url(#${p}_gold)"/>`;
      case 6: // 마사지 캔들 (따뜻한 불꽃)
        return `
          <defs><linearGradient id="${p}cd" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#fff4db"/><stop offset="55%" stop-color="#f5c682"/><stop offset="100%" stop-color="#c47f35"/></linearGradient></defs>
          <path d="M64 14c10 12 10 24 0 28-10-4-10-16 0-28z" fill="#ff9e24" stroke="#d9480f" stroke-width="2"/>
          <path d="M64 22c5 6 5 12 0 15-5-3-5-9 0-15z" fill="#fff5b8"/>
          <rect x="34" y="48" width="60" height="56" rx="12" fill="url(#${p}cd)" stroke="#8c5419" stroke-width="2.6"/>
          <ellipse cx="64" cy="48" rx="30" ry="8" fill="#fff9eb" stroke="#c47f35" stroke-width="2"/>`;
      case 7: // 웜 바디 오일 (골드 드로퍼 보틀)
        return `
          <defs><linearGradient id="${p}wo" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#ffe999"/><stop offset="50%" stop-color="#e89a25"/><stop offset="100%" stop-color="#9c5108"/></linearGradient></defs>
          <rect x="56" y="14" width="16" height="20" rx="8" fill="#2b1912"/>
          <rect x="50" y="32" width="28" height="10" rx="3" fill="url(#${p}_gold)"/>
          <rect x="36" y="42" width="56" height="62" rx="16" fill="url(#${p}wo)" stroke="#7a3d05" stroke-width="2.6"/>
          <path d="M46 54v36" stroke="#fff" stroke-width="4.5" stroke-linecap="round" opacity="0.6"/>`;
      case 8: // 스위트 스파 세트 (타월 + 오일 트레이)
        return `${vio}
          <ellipse cx="64" cy="92" rx="44" ry="14" fill="url(#${p}_gold)" stroke="#8a5610" stroke-width="2.4"/>
          <rect x="30" y="58" width="42" height="28" rx="10" fill="#fff6fa" stroke="#c9a8b8" stroke-width="2.2"/>
          <rect x="68" y="34" width="24" height="54" rx="8" fill="url(#${p}v)" stroke="#5b1e96" stroke-width="2.4"/>
          <circle cx="48" cy="54" r="10" fill="#ff7aa8" stroke="#b32455" stroke-width="2"/>`;
      default: // 9: VIP 프라이빗 키트 (퍼플&골드 럭셔리 박스)
        return `${vio}
          <rect x="24" y="38" width="80" height="64" rx="14" fill="url(#${p}v)" stroke="url(#${p}_gold)" stroke-width="3"/>
          <rect x="20" y="30" width="88" height="20" rx="8" fill="#8234cc" stroke="url(#${p}_gold)" stroke-width="2.6"/>
          <rect x="58" y="30" width="12" height="72" fill="url(#${p}_gold)"/>
          <circle cx="64" cy="30" r="12" fill="url(#${p}_gold)" stroke="#8a5610" stroke-width="2.2"/>`;
    }
  }

  // ==================== 트리 F: 촬영/이벤트 소품 (1~9단계) ====================
  function drawTreeF(lv, p) {
    const cam = `<defs><linearGradient id="${p}dk" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#5a6578"/><stop offset="55%" stop-color="#2d3442"/><stop offset="100%" stop-color="#161a24"/></linearGradient></defs>`;
    switch (lv) {
      case 1: // 필름 롤
        return `${cam}
          <rect x="38" y="28" width="46" height="74" rx="10" fill="url(#${p}_gold)" stroke="#8a5610" stroke-width="2.5"/>
          <rect x="38" y="28" width="46" height="16" rx="5" fill="#262c38"/>
          <rect x="52" y="18" width="18" height="10" rx="3" fill="#262c38"/>
          <path d="M84 44h18v44H84z" fill="#3b2618" stroke="#1f120a" stroke-width="2"/>`;
      case 2: // 폴라로이드
        return `
          <rect x="26" y="20" width="76" height="86" rx="8" fill="#ffffff" stroke="#b8c4d9" stroke-width="2.8"/>
          <rect x="34" y="28" width="60" height="54" rx="4" fill="#ff9eb8" stroke="#d96a8c" stroke-width="1.8"/>
          <circle cx="52" cy="48" r="9" fill="#ffe699"/><path d="M34 74l18-16 14 12 12-10 16 14v8H34z" fill="#c72a54"/>`;
      case 3: // 반사판
        return `
          <circle cx="64" cy="62" r="40" fill="url(#${p}_silver)" stroke="url(#${p}_gold)" stroke-width="5"/>
          <path d="M40 42l48 40" stroke="#fff" stroke-width="10" stroke-linecap="round" opacity="0.7"/>`;
      case 4: // 무드 조명 (링 라이트)
        return `
          <circle cx="64" cy="52" r="32" fill="none" stroke="#fff5cc" stroke-width="11"/>
          <circle cx="64" cy="52" r="32" fill="none" stroke="#f5a623" stroke-width="2.4"/>
          <rect x="60" y="84" width="8" height="22" rx="3" fill="#3a4354"/>`;
      case 5: // 빈티지 렌즈
        return `${cam}
          <circle cx="64" cy="62" r="38" fill="url(#${p}dk)" stroke="url(#${p}_gold)" stroke-width="3"/>
          <circle cx="64" cy="62" r="24" fill="#3b82f6" stroke="#1d4ed8" stroke-width="2.5"/>
          <circle cx="64" cy="62" r="13" fill="#1e1b4b"/>
          <circle cx="55" cy="52" r="6" fill="#fff" opacity="0.75"/>`;
      case 6: // 스튜디오 라이트
        return `${cam}
          <path d="M28 40l48-16v56L28 64V40z" fill="url(#${p}dk)" stroke="#141821" stroke-width="2.5"/>
          <ellipse cx="76" cy="52" rx="12" ry="28" fill="#fff2b3" stroke="#e09f24" stroke-width="2.5"/>
          <path d="M52 72v32M38 104l14-14 14 14" stroke="#3d4659" stroke-width="5" stroke-linecap="round"/>`;
      case 7: // 프라이빗 포트폴리오
        return `
          <rect x="26" y="24" width="76" height="80" rx="10" fill="#2e192b" stroke="url(#${p}_gold)" stroke-width="3"/>
          <rect x="34" y="24" width="8" height="80" fill="url(#${p}_gold)"/>
          <polygon points="68,48 78,64 68,80 58,64" fill="url(#${p}_gold)"/>`;
      case 8: // 시크릿 화보 앨범
        return `
          <rect x="24" y="24" width="80" height="80" rx="10" fill="#a81c4a" stroke="url(#${p}_gold)" stroke-width="3"/>
          <rect x="36" y="36" width="56" height="56" rx="6" fill="none" stroke="#ffe59e" stroke-width="2"/>
          <path d="M64 52c8-10 22 0 0 20-22-20-8-30 0-20z" fill="#ffe59e"/>`;
      default: // 9: 마스터 에디션 룩북 (황금 왕관 룩북)
        return `
          <rect x="22" y="22" width="84" height="84" rx="12" fill="#1e1526" stroke="url(#${p}_gold)" stroke-width="3.6"/>
          <path d="M40 74l-4-24 14 10 14-20 14 20 14-10-4 24H40z" fill="url(#${p}_gold)" stroke="#fff6cc" stroke-width="1.8"/>`;
    }
  }

  // ==================== 생성기 6종 (입체 보물함/트렁크 + 작은 3D 번개 아이콘) ====================
  function drawGenerator(treeId, p) {
    const palettes = {
      a: ['#ffe08a', '#d99326', '#7d4a0c', '🍾'],
      b: ['#ffc2d8', '#db5384', '#7a1940', '💄'],
      c: ['#b3f0ff', '#2e9ed6', '#114d75', '💎'],
      d: ['#ff9eb5', '#c42753', '#690b28', '🎀'],
      e: ['#e0b8ff', '#8f47d6', '#481580', '🕯️'],
      f: ['#ffe2a8', '#c98832', '#6b3e0d', '📸']
    };
    const [c1, c2, c3] = palettes[treeId] || palettes.a;
    // 생성기 본체(통통한 3D 보석/VIP 케이스) + 우하단 깔끔한 3D 번개 아이콘 배지 (텍스트 없음!)
    return `
      <defs>
        <linearGradient id="${p}gb" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="${c1}"/><stop offset="52%" stop-color="${c2}"/><stop offset="100%" stop-color="${c3}"/>
        </linearGradient>
      </defs>
      <!-- 3D 케이스 본체 -->
      <rect x="18" y="34" width="92" height="68" rx="18" fill="url(#${p}gb)" stroke="${c3}" stroke-width="3"/>
      <!-- 3D 상단 뚜껑 -->
      <path d="M18 50c0-14 10-22 24-22h44c14 0 24 8 24 22v6H18v-6z" fill="${c1}" stroke="${c3}" stroke-width="2.6"/>
      <!-- 골드 손잡이 & 잠금쇠 -->
      <path d="M48 28v-6c0-6 6-10 16-10s16 4 16 10v6" fill="none" stroke="url(#${p}_gold)" stroke-width="6" stroke-linecap="round"/>
      <rect x="20" y="52" width="88" height="8" fill="url(#${p}_gold)"/>
      <rect x="54" y="47" width="20" height="22" rx="6" fill="url(#${p}_gold)" stroke="#7a4908" stroke-width="2.2"/>
      <circle cx="64" cy="58" r="4" fill="#fff7cc"/>
      <!-- 광택 하이라이트 -->
      <path d="M28 40h28" stroke="#fff" stroke-width="4.5" stroke-linecap="round" opacity="0.65"/>
      <!-- 글씨 없이 직관적 생성기 표식: 입체 노란 번개 원형 배지 -->
      <circle cx="98" cy="92" r="19" fill="#ffdf4d" stroke="#8a5200" stroke-width="3"/>
      <polygon points="101,78 89,94 97,94 94,106 107,90 99,90" fill="#fff" stroke="#b56400" stroke-width="1.4" stroke-linejoin="round"/>`;
  }

  // ==================== 에너지 앰플 (1~3단계) ====================
  function drawEnergy(lv, p) {
    const scale = lv === 1 ? 0.88 : lv === 2 ? 0.96 : 1.04;
    return `
      <defs>
        <radialGradient id="${p}en" cx="35%" cy="30%" r="70%">
          <stop offset="0%" stop-color="#c4ffed"/><stop offset="48%" stop-color="#22d39c"/><stop offset="100%" stop-color="#0a7052"/>
        </radialGradient>
      </defs>
      <g transform="translate(64 62) scale(${scale}) translate(-64 -62)">
        <circle cx="64" cy="62" r="38" fill="url(#${p}en)" stroke="#085940" stroke-width="3"/>
        <ellipse cx="52" cy="44" rx="14" ry="8" fill="#fff" opacity="0.48" transform="rotate(-24 52 44)"/>
        <polygon points="69,32 45,66 61,66 56,92 84,56 67,56" fill="#fff9cc" stroke="#b87600" stroke-width="2.4" stroke-linejoin="round"/>
      </g>`;
  }

  // ==================== 크로스 머지 (시크릿 키 / 기억의 조각 / 크리스탈) ====================
  function drawSpecial(id, p) {
    if (id.startsWith('cross_') && id !== 'cross_crystal') {
      const gemColor = id === 'cross_sienna' ? '#ff3b72' : id === 'cross_aria' ? '#ffb830' : '#40b8ff';
      return `
        <circle cx="64" cy="40" r="24" fill="url(#${p}_gold)" stroke="#8a5610" stroke-width="3"/>
        <circle cx="64" cy="40" r="12" fill="${gemColor}" stroke="#fff" stroke-width="2"/>
        <rect x="57" y="60" width="14" height="44" rx="5" fill="url(#${p}_gold)" stroke="#8a5610" stroke-width="2.5"/>
        <rect x="70" y="76" width="16" height="9" rx="3" fill="url(#${p}_gold)" stroke="#8a5610" stroke-width="2"/>
        <rect x="70" y="90" width="12" height="9" rx="3" fill="url(#${p}_gold)" stroke="#8a5610" stroke-width="2"/>`;
    }
    if (id === 'cross_crystal') {
      return `
        <defs><linearGradient id="${p}cr" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#fff8cc"/><stop offset="40%" stop-color="#ff7ac4"/><stop offset="75%" stop-color="#805bff"/><stop offset="100%" stop-color="#38d9ff"/></linearGradient></defs>
        <polygon points="64,12 96,46 84,102 44,102 32,46" fill="url(#${p}cr)" stroke="#fff6cc" stroke-width="3" stroke-linejoin="round"/>
        <polygon points="64,12 80,46 64,102 48,46" fill="#fff" opacity="0.34"/>
        <polygon points="64,34 74,56 64,78 54,56" fill="#fff" opacity="0.65"/>`;
    }
    // 기억의 조각
    const fc = id.includes('sienna') ? '#ff5c8a' : id.includes('aria') ? '#ffc457' : id.includes('celine') ? '#66c7ff' : '#d67aff';
    return `
      <polygon points="64,18 92,52 78,100 50,100 36,52" fill="${fc}" stroke="#fff3c4" stroke-width="3" stroke-linejoin="round"/>
      <polygon points="64,26 76,54 64,90 52,54" fill="#fff" opacity="0.45"/>`;
  }

  /**
   * 아이템 ID에 대응하는 2.5D/3D SVG Data URL 반환 (캐시)
   */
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

  /**
   * PixiJS 텍스처로 바로 변환할 수 있는 HTMLImageElement 비동기 로드 (캐시)
   */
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
