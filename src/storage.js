/**
 * VIP PENTHOUSE — 로컬 저장소(localStorage) 자동 저장 및 JSON 코드 백업/복원 모듈
 */
(function (global) {
  'use strict';

  const VIP = (global.VIP = global.VIP || {});
  const SAVE_KEY = 'vip_penthouse_save_v1';
  const SAVE_VERSION = 1;

  /**
   * 신규 게임 초기 상태 생성 (5×7 보드, A·B 생성기 배치, 에너지 100)
   */
  function createInitialState() {
    const now = Date.now();
    const cols = 5;
    const rows = 7;

    // 5×7 초기 보드 구성 (생성기 A, B 및 튜토리얼용 초기 아이템 배치)
    const cells = {};
    cells['0,0'] = { id: 'gen_a', genLevel: 1, charges: 14, cooldownEnd: 0 };
    cells['0,4'] = { id: 'gen_b', genLevel: 1, charges: 14, cooldownEnd: 0 };
    cells['2,1'] = { id: 'a_1' };
    cells['2,2'] = { id: 'a_1' };
    cells['3,2'] = { id: 'b_1' };
    cells['3,3'] = { id: 'b_1' };
    cells['4,2'] = { id: 'energy_1' };

    return {
      version: SAVE_VERSION,
      createdAt: now,
      updatedAt: now,
      xp: 0,
      level: 1,
      coins: 50,
      energy: VIP.DATA.ENERGY_CONFIG.max,
      lastEnergyTs: now,
      board: {
        cols,
        rows,
        cells
      },
      // 보드가 꽉 찼을 때 보상(생성기, 기억의 조각 등)을 보관하는 대기열
      giftQueue: [],
      // 현재 선택된 히로인
      activeHeroine: 'sienna',
      // 히로인별 진행 상태
      heroines: {
        sienna: {
          prologueSeen: false,
          clearedStage: 0, // 0~4
          affection: 0,    // 0~100
          equippedStage: 1,
          unlockedOutfits: [1],
          fragmentGranted: false
        },
        aria: {
          prologueSeen: false,
          clearedStage: 0,
          affection: 0,
          equippedStage: 1,
          unlockedOutfits: [1],
          fragmentGranted: false
        },
        celine: {
          prologueSeen: false,
          clearedStage: 0,
          affection: 0,
          equippedStage: 1,
          unlockedOutfits: [1],
          fragmentGranted: false
        }
      },
      // 히든 챕터 해금 여부
      hiddenUnlocked: false,
      // 열람 완료 스토리 키 기록
      readStories: [],
      // 도감 최초 발견 아이템 기록
      discovered: ['a_1', 'b_1', 'energy_1'],
      // 동적 VIP 라운지 의뢰 슬롯 (히로인 스토리 의뢰 외 보조 의뢰)
      loungeOrders: [],
      // 오디오 및 UI 설정 (기본 테마: 화이트)
      settings: {
        theme: 'white',
        sfxEnabled: true,
        bgmEnabled: true,
        sfxVolume: 0.7,
        bgmVolume: 0.4,
        textSpeed: 'normal'
      },
      // 통계
      stats: {
        totalMerges: 0,
        totalCrossMerges: 0,
        ordersCompleted: 0
      }
    };
  }

  /**
   * 오프라인 경과 시간을 반영한 에너지 자동 회복 계산
   */
  function applyOfflineEnergyRegen(state) {
    const cfg = VIP.DATA.ENERGY_CONFIG;
    const now = Date.now();
    if (!state.lastEnergyTs) state.lastEnergyTs = now;

    if (state.energy >= cfg.max) {
      state.lastEnergyTs = now;
      return 0;
    }

    const elapsed = Math.max(0, now - state.lastEnergyTs);
    const gained = Math.floor(elapsed / cfg.regenIntervalMs);
    if (gained > 0) {
      const prev = state.energy;
      state.energy = Math.min(cfg.max, state.energy + gained);
      if (state.energy >= cfg.max) {
        state.lastEnergyTs = now;
      } else {
        state.lastEnergyTs = state.lastEnergyTs + gained * cfg.regenIntervalMs;
      }
      return state.energy - prev;
    }
    return 0;
  }

  /**
   * 저장 데이터 무결성 보정 및 마이그레이션
   */
  function normalizeState(raw) {
    const base = createInitialState();
    if (!raw || typeof raw !== 'object') return base;

    const merged = Object.assign({}, base, raw);
    merged.board = Object.assign({}, base.board, raw.board || {});
    merged.board.cells = Object.assign({}, (raw.board && raw.board.cells) || {});
    merged.settings = Object.assign({}, base.settings, raw.settings || {});
    merged.stats = Object.assign({}, base.stats, raw.stats || {});
    merged.giftQueue = Array.isArray(raw.giftQueue) ? raw.giftQueue : [];
    merged.readStories = Array.isArray(raw.readStories) ? raw.readStories : [];
    merged.discovered = Array.isArray(raw.discovered) ? raw.discovered : base.discovered;
    merged.loungeOrders = Array.isArray(raw.loungeOrders) ? raw.loungeOrders : [];

    merged.heroines = {};
    VIP.DATA.HEROINE_ORDER.forEach((hId) => {
      merged.heroines[hId] = Object.assign(
        {},
        base.heroines[hId],
        (raw.heroines && raw.heroines[hId]) || {}
      );
      if (!Array.isArray(merged.heroines[hId].unlockedOutfits) || merged.heroines[hId].unlockedOutfits.length === 0) {
        merged.heroines[hId].unlockedOutfits = [1];
      }
    });

    // 레벨 재계산 및 보드 규격 동기화 (최대 6×8 제한, 기존 초과 좌표 아이템은 대기열로 안전 이동)
    const lvInfo = VIP.DATA.calcLevelInfo(merged.xp || 0);
    merged.level = lvInfo.level;
    const tier = VIP.DATA.getBoardTier(merged.level);
    merged.board.cols = tier.cols;
    merged.board.rows = tier.rows;

    Object.keys(merged.board.cells).forEach((k) => {
      const [r, c] = k.split(',').map(Number);
      if (r >= merged.board.rows || c >= merged.board.cols) {
        const orphan = merged.board.cells[k];
        if (orphan) merged.giftQueue.push(orphan);
        delete merged.board.cells[k];
      }
    });

    applyOfflineEnergyRegen(merged);
    return merged;
  }

  /**
   * localStorage에서 상태 로드
   */
  function loadState() {
    try {
      const str = global.localStorage.getItem(SAVE_KEY);
      if (!str) return createInitialState();
      const parsed = JSON.parse(str);
      return normalizeState(parsed);
    } catch (e) {
      console.warn('[VIP Storage] 저장 데이터 복원 실패, 초기 상태로 시작합니다:', e);
      return createInitialState();
    }
  }

  /**
   * localStorage에 실시간 자동 저장
   */
  function saveState(state) {
    try {
      state.updatedAt = Date.now();
      global.localStorage.setItem(SAVE_KEY, JSON.stringify(state));
      return true;
    } catch (e) {
      console.warn('[VIP Storage] 저장 실패:', e);
      return false;
    }
  }

  /**
   * 저장 데이터 완전 초기화
   */
  function resetState() {
    try {
      global.localStorage.removeItem(SAVE_KEY);
    } catch (e) {
      console.warn('[VIP Storage] 초기화 오류:', e);
    }
    const fresh = createInitialState();
    saveState(fresh);
    return fresh;
  }

  /**
   * JSON 세이브 코드 내보내기 (UTF-8 안전 JSON 문자열)
   */
  function exportSaveCode(state) {
    try {
      const payload = JSON.stringify(state);
      // UTF-8 Base64 인코딩으로 모바일 복사·붙여넣기 편의성 확보
      const bytes = new TextEncoder().encode(payload);
      let bin = '';
      bytes.forEach((b) => {
        bin += String.fromCharCode(b);
      });
      return 'VIP1:' + btoa(bin);
    } catch (e) {
      return JSON.stringify(state);
    }
  }

  /**
   * JSON 세이브 코드(또는 VIP1: Base64 코드) 불러오기 및 검증
   */
  function importSaveCode(codeStr) {
    if (!codeStr || typeof codeStr !== 'string') {
      throw new Error('유효한 세이브 코드를 입력해 주세요.');
    }
    const trimmed = codeStr.trim();
    let jsonStr = trimmed;

    if (trimmed.startsWith('VIP1:')) {
      const b64 = trimmed.slice(5);
      const bin = atob(b64);
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) {
        bytes[i] = bin.charCodeAt(i);
      }
      jsonStr = new TextDecoder().decode(bytes);
    }

    const parsed = JSON.parse(jsonStr);
    if (!parsed || typeof parsed !== 'object' || !parsed.board || !parsed.heroines) {
      throw new Error('VIP PENTHOUSE 세이브 형식이 올바르지 않습니다.');
    }

    const normalized = normalizeState(parsed);
    saveState(normalized);
    return normalized;
  }

  VIP.STORAGE = {
    SAVE_KEY,
    createInitialState,
    applyOfflineEnergyRegen,
    loadState,
    saveState,
    resetState,
    exportSaveCode,
    importSaveCode
  };
})(window);
