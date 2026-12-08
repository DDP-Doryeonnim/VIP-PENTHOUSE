/**
 * VIP PENTHOUSE — 메인 게임 상태 머신 & UI 컨트롤러
 * 히로인 뷰어(호흡/광원/실사 자동 로드), 의뢰 시스템, 스토리 VN(타자기/스킵/로그),
 * 드레스룸, 시크릿 갤러리, 조합 도감, 설정/JSON 세이브 백업 통합 관리
 */
(function (global) {
  'use strict';

  const VIP = (global.VIP = global.VIP || {});

  const App = {
    state: null,
    boardEngine: null,
    selectedKey: null,
    activeMobileTab: 'board', // board | story | dressroom | gallery | settings
    dressroomHeroine: 'sienna',
    galleryFilter: 'all',

    // 스토리 비주얼 노벨 상태
    vn: {
      open: false,
      story: null,
      index: 0,
      typing: false,
      fullText: '',
      shownLen: 0,
      timerId: null,
      autoPlay: false,
      autoTimerId: null,
      log: []
    },

    // 히로인 에셋 자동 탐색 결과 캐시 & 단일 알림 타이머 & SVG 고유 시퀀스
    heroineAssetCache: new Map(),
    _toastTimerId: null,
    _svgUidCounter: 0,

    /**
     * 에너지 보너스 안전 가산 (이미 최대치 이상 보유 중일 때 에너지가 줄어드는 버그 원천 방지)
     */
    addEnergySafely(delta, softCapExtra) {
      if (!delta || delta <= 0) return;
      const cap = VIP.DATA.ENERGY_CONFIG.max + (softCapExtra || 500);
      const target = this.state.energy + delta;
      this.state.energy = Math.max(this.state.energy, Math.min(cap, target));
      if (this.state.energy >= VIP.DATA.ENERGY_CONFIG.max) {
        this.state.lastEnergyTs = Date.now();
      }
    },

    async init() {
      this.state = VIP.STORAGE.loadState();
      if (!this.state.settings.theme) this.state.settings.theme = 'white';
      this.applyTheme(this.state.settings.theme, false);
      VIP.AUDIO.applySettings(this.state.settings);
      this.dressroomHeroine = this.state.activeHeroine || 'sienna';

      // 라운지 보조 의뢰 슬롯 보장
      this.ensureLoungeOrders();

      // DOM 이벤트 바인딩
      this.bindUIEvents();

      // PixiJS WebGL 머지 보드 엔진 초기화
      const canvasHost = document.getElementById('pixi-board-host');
      this.boardEngine = new VIP.MergeBoardEngine(canvasHost, {
        onSelect: (key) => this.onCellSelect(key),
        onCellTap: (key) => this.onCellTap(key),
        onCellDrop: (fromKey, toKey) => this.onCellDrop(fromKey, toKey)
      });

      try {
        await this.boardEngine.init(this.state);
      } catch (err) {
        console.error('[VIP App] PixiJS 초기화 실패:', err);
        this.showToast('WebGL 캔버스 초기화 중 오류가 발생했습니다.', 'error');
      }

      // 초기 전체 UI 렌더
      this.applyTheme(this.state.settings.theme || 'white', false);
      this.renderAll();

      // 1초 주기 타이머 (에너지 회복 카운트다운 + 생성기 쿨타임 체크)
      global.setInterval(() => this.onSecondTick(), 1000);

      // 첫 사용자 제스처에서 오디오/BGM 언락
      const unlock = () => VIP.AUDIO.unlockOnGesture();
      document.addEventListener('pointerdown', unlock, { once: true });
      document.addEventListener('keydown', unlock, { once: true });

      // 자동 저장 보장
      VIP.STORAGE.saveState(this.state);
    },

    // =========================================================
    // 1. 핵심 보드 조작 (생성기 탭, 에너지 사용, 드래그 머지/크로스머지/스왑)
    // =========================================================

    onCellSelect(key) {
      this.selectedKey = key;
      this.renderSelectionBar();
    },

    onCellTap(key) {
      const cell = this.state.board.cells[key];
      if (!cell) return;

      const meta = VIP.DATA.getItemMeta(cell.id);
      if (!meta) return;

      if (meta.kind === 'generator') {
        this.activateGenerator(key);
      } else if (meta.kind === 'energy') {
        this.consumeEnergyItem(key);
      } else {
        VIP.AUDIO.playClick();
        this.selectedKey = key;
        this.renderSelectionBar();
      }
    },

    activateGenerator(genKey) {
      const cell = this.state.board.cells[genKey];
      if (!cell || !cell.id.startsWith('gen_')) return;

      const now = Date.now();
      const gLv = cell.genLevel || 1;
      const cfg = VIP.DATA.GENERATOR_UPGRADES[gLv] || VIP.DATA.GENERATOR_UPGRADES[1];

      // 쿨타임 완료 시 충전량 리셋
      if (cell.cooldownEnd && now >= cell.cooldownEnd) {
        cell.cooldownEnd = 0;
        cell.charges = cfg.maxCharges;
      }

      if (cell.cooldownEnd && now < cell.cooldownEnd) {
        const sec = Math.ceil((cell.cooldownEnd - now) / 1000);
        VIP.AUDIO.playError();
        this.showToast(`생성기 재충전 중입니다 (${sec}초 남음)`, 'warn');
        return;
      }

      // 에너지 체크
      if (this.state.energy < VIP.DATA.ENERGY_CONFIG.costPerTap) {
        VIP.AUDIO.playError();
        this.showToast('에너지가 부족합니다! 우측 상단 무료 충전 버튼을 사용해 보세요.', 'warn');
        return;
      }

      // 인접 빈 칸 탐색 (BFS로 가장 가까운 빈 칸 자동 탐색)
      const emptyKey = this.findNearestEmptyCell(genKey);
      if (!emptyKey) {
        VIP.AUDIO.playError();
        this.showToast('보드에 빈 칸이 없습니다! 아이템을 합성하거나 판매해 주세요.', 'warn');
        return;
      }

      // 에너지 차감 (100에서 처음 떨어질 때 회복 타이머 시작)
      if (this.state.energy >= VIP.DATA.ENERGY_CONFIG.max) {
        this.state.lastEnergyTs = now;
      }
      this.state.energy = Math.max(0, this.state.energy - VIP.DATA.ENERGY_CONFIG.costPerTap);

      // 아이템 결정 (트리 아이템: 1단계 50% / 2단계 30% / 3단계 20%, 소량 보너스 에너지 앰플 유지)
      const treeId = cell.id.slice(4);
      const tree = VIP.DATA.ITEM_TREES[treeId];
      let spawnedId;
      if (Math.random() < 0.05) {
        spawnedId = 'energy_1';
      } else {
        const rates = VIP.DATA.GENERATOR_DROP_RATES || { lv1: 0.5, lv2: 0.3, lv3: 0.2 };
        const roll = Math.random();
        let spawnLv = 1;
        if (roll < rates.lv1) {
          spawnLv = 1;
        } else if (roll < rates.lv1 + rates.lv2) {
          spawnLv = 2;
        } else {
          spawnLv = 3;
        }
        if (tree) spawnLv = Math.min(tree.maxLevel, spawnLv);
        spawnedId = `${treeId}_${spawnLv}`;
      }

      this.state.board.cells[emptyKey] = { id: spawnedId };
      this.registerDiscovery(spawnedId);

      // 생성기 충전 차감 및 쿨타임 진입
      if (typeof cell.charges !== 'number') cell.charges = cfg.maxCharges;
      cell.charges -= 1;
      if (cell.charges <= 0) {
        cell.cooldownEnd = now + cfg.cooldownMs;
        cell.charges = 0;
      }

      VIP.AUDIO.playSpawn();
      this.saveAndRefreshBoard();
      this.boardEngine.playSpawnAnimation(genKey, emptyKey);
      this.renderTopResources();
      this.renderOrders();
      this.renderSelectionBar();
    },

    findNearestEmptyCell(originKey) {
      const { rows, cols, cells } = this.state.board;
      const [sr, sc] = originKey.split(',').map(Number);
      const visited = new Set([originKey]);
      const queue = [[sr, sc]];
      const dirs = [
        [-1, 0], [1, 0], [0, -1], [0, 1],
        [-1, -1], [-1, 1], [1, -1], [1, 1]
      ];

      while (queue.length > 0) {
        const [r, c] = queue.shift();
        for (let i = 0; i < dirs.length; i++) {
          const nr = r + dirs[i][0];
          const nc = c + dirs[i][1];
          if (nr < 0 || nr >= rows || nc < 0 || nc >= cols) continue;
          const k = `${nr},${nc}`;
          if (visited.has(k)) continue;
          visited.add(k);
          if (!cells[k]) return k;
          queue.push([nr, nc]);
        }
      }
      return null;
    },

    findAnyEmptyCell() {
      const { rows, cols, cells } = this.state.board;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const k = `${r},${c}`;
          if (!cells[k]) return k;
        }
      }
      return null;
    },

    consumeEnergyItem(key) {
      const cell = this.state.board.cells[key];
      if (!cell || !cell.id.startsWith('energy_')) return;
      const meta = VIP.DATA.getItemMeta(cell.id);
      if (!meta) return;

      this.addEnergySafely(meta.amount, 500);
      delete this.state.board.cells[key];
      if (this.selectedKey === key) {
        this.selectedKey = null;
        if (this.boardEngine) this.boardEngine.setSelectedKey(null);
      }

      VIP.AUDIO.playEnergy();
      this.showToast(`⚡ 에너지 +${meta.amount} 충전되었습니다!`, 'gold');
      this.saveAndRefreshBoard();
      this.renderTopResources();
      this.renderSelectionBar();
    },

    onCellDrop(fromKey, toKey) {
      const src = this.state.board.cells[fromKey];
      if (!src) return;
      const dst = this.state.board.cells[toKey];

      // 1. 빈 칸으로 이동
      if (!dst) {
        this.state.board.cells[toKey] = src;
        delete this.state.board.cells[fromKey];
        this.selectedKey = toKey;
        VIP.AUDIO.playClick();
        this.saveAndRefreshBoard();
        this.boardEngine.setSelectedKey(toKey);
        this.renderSelectionBar();
        return;
      }

      // 2. 머지 또는 크로스 머지 판정
      const merge = VIP.DATA.getMergeResult(src.id, dst.id, this.state.level);
      if (merge && merge.locked) {
        VIP.AUDIO.playError();
        this.showToast(`크로스 머지는 Lv.${merge.minLevel}부터 해금됩니다!`, 'warn');
        return;
      }

      if (merge && merge.resultId) {
        const resMeta = VIP.DATA.getItemMeta(merge.resultId);
        const isCross = merge.type === 'cross';
        const isFuse = merge.type === 'fuse' || merge.type === 'gen_fuse';

        if (merge.type === 'gen_fuse') {
          const nextLv = Math.min(3, Math.max(src.genLevel || 1, dst.genLevel || 1) + 1);
          const cfg = VIP.DATA.GENERATOR_UPGRADES[nextLv] || VIP.DATA.GENERATOR_UPGRADES[1];
          this.state.board.cells[toKey] = {
            id: merge.resultId,
            genLevel: nextLv,
            charges: cfg.maxCharges,
            cooldownEnd: 0
          };
        } else {
          this.state.board.cells[toKey] = { id: merge.resultId };
        }
        delete this.state.board.cells[fromKey];
        this.selectedKey = toKey;

        this.state.stats.totalMerges += 1;
        if (isCross) {
          this.state.stats.totalCrossMerges += 1;
          VIP.AUDIO.playCrossMerge();
          this.showToast(`✨ 크로스 머지! [${resMeta.name}] 완성`, 'gold');
        } else if (isFuse) {
          const bCoins = merge.bonusCoins || 0;
          const bEn = merge.bonusEnergy || 0;
          const bXp = merge.bonusXp || 0;
          this.state.coins += bCoins;
          if (bEn > 0) this.addEnergySafely(bEn, 500);
          if (bXp > 0) this.grantXp(bXp);
          VIP.AUDIO.playCrossMerge();
          this.showToast(`✨ ${merge.fuseLabel || '정제 완료'}! +${bCoins}🪙 ⚡+${bEn}`, 'gold');
        } else {
          VIP.AUDIO.playMerge(resMeta ? resMeta.lv : 2);
        }

        // 모든 일반 머지에 +2 XP 기본 지급 + 최초 발견 시 +8 XP(크로스 +45 XP) 추가
        const isNew = this.registerDiscovery(merge.resultId);
        if (!isFuse) {
          this.grantXp(2 + (isNew ? (isCross ? 45 : 8) : 0));
        } else if (isNew) {
          this.grantXp(15);
        }

        this.saveAndRefreshBoard();
        this.boardEngine.setSelectedKey(toKey);
        this.boardEngine.playMergeEffect(toKey, isCross || isFuse, resMeta ? resMeta.color : 0xffd76a);
        this.renderTopResources();
        this.renderOrders();
        this.renderSelectionBar();
        return;
      }

      // 3. 합성 불가 시 위치 스왑
      this.state.board.cells[toKey] = src;
      this.state.board.cells[fromKey] = dst;
      this.selectedKey = toKey;
      VIP.AUDIO.playClick();
      this.saveAndRefreshBoard();
      this.boardEngine.setSelectedKey(toKey);
      this.renderSelectionBar();
    },

    /**
     * 보드 위 합칠 수 있는 모든 아이템을 우선순위에 따라 연쇄 자동 머지
     * 1순위: 일반 아이템/에너지 승급 -> 2순위: 크로스 머지/기억의 조각 -> 3순위: 중복 키·크리스탈·최고단계 정제
     */
    autoMergeAll() {
      VIP.AUDIO.unlockOnGesture();
      let mergeCount = 0;
      let crossCount = 0;
      let fuseCount = 0;
      let bonusCoinsTotal = 0;
      let bonusEnergyTotal = 0;
      let highestLv = 2;
      let pendingXpTotal = 0;
      const fxTargets = [];

      // 우선순위 패스: 승급(normal/energy) -> 크로스(cross) -> 중복 정제(fuse)
      const findBestPair = () => {
        const keys = Object.keys(this.state.board.cells).filter((k) => {
          const c = this.state.board.cells[k];
          return c && !c.id.startsWith('gen_');
        });
        let crossCandidate = null;
        let fuseCandidate = null;

        for (let i = 0; i < keys.length; i++) {
          const kA = keys[i];
          const cA = this.state.board.cells[kA];
          if (!cA) continue;
          for (let j = i + 1; j < keys.length; j++) {
            const kB = keys[j];
            const cB = this.state.board.cells[kB];
            if (!cB) continue;
            const res = VIP.DATA.getMergeResult(cA.id, cB.id, this.state.level);
            if (!res || res.locked || !res.resultId) continue;

            if (res.type === 'normal' || res.type === 'energy') {
              return { fromKey: kB, toKey: kA, res };
            }
            if (res.type === 'cross' && !crossCandidate) {
              crossCandidate = { fromKey: kB, toKey: kA, res };
            }
            if (res.type === 'fuse' && !fuseCandidate) {
              fuseCandidate = { fromKey: kB, toKey: kA, res };
            }
          }
        }
        return crossCandidate || fuseCandidate;
      };

      // 더 이상 합칠 쌍이 없을 때까지 연쇄 반복 (안전 상한 200회)
      for (let guard = 0; guard < 200; guard++) {
        const foundPair = findBestPair();
        if (!foundPair) break;

        const { fromKey, toKey, res } = foundPair;
        const resMeta = VIP.DATA.getItemMeta(res.resultId);
        this.state.board.cells[toKey] = { id: res.resultId };
        delete this.state.board.cells[fromKey];
        if (this.selectedKey === fromKey) this.selectedKey = toKey;

        mergeCount += 1;
        this.state.stats.totalMerges += 1;
        const isCross = res.type === 'cross';
        const isFuse = res.type === 'fuse';

        if (isCross) {
          crossCount += 1;
          this.state.stats.totalCrossMerges += 1;
        } else if (isFuse) {
          fuseCount += 1;
          bonusCoinsTotal += res.bonusCoins || 0;
          bonusEnergyTotal += res.bonusEnergy || 0;
          this.state.coins += res.bonusCoins || 0;
          if (res.bonusEnergy) this.addEnergySafely(res.bonusEnergy, 500);
          if (res.bonusXp) pendingXpTotal += res.bonusXp;
        }

        if (resMeta && resMeta.lv && resMeta.lv < 50) {
          highestLv = Math.max(highestLv, resMeta.lv);
        }

        const isNew = this.registerDiscovery(res.resultId);
        if (!isFuse) {
          pendingXpTotal += 2 + (isNew ? (isCross ? 45 : 8) : 0);
        } else if (isNew) {
          pendingXpTotal += 15;
        }

        fxTargets.push({ key: toKey, isCross: isCross || isFuse, color: resMeta ? resMeta.color : 0xffd76a });
      }

      if (mergeCount === 0) {
        VIP.AUDIO.playClick();
        this.showToast('합칠 수 있는 아이템이 없습니다.', 'info', 1500);
        return;
      }

      if (crossCount > 0 || fuseCount > 0) {
        VIP.AUDIO.playCrossMerge();
      } else {
        VIP.AUDIO.playMerge(highestLv);
      }

      // 루프 종료 후 XP 일괄 정산 (중간 레벨업으로 보드 확장·생성기 지급이 루프와 충돌하지 않도록 보호)
      if (pendingXpTotal > 0) {
        this.grantXp(pendingXpTotal);
      }

      this.saveAndRefreshBoard();
      this.boardEngine.setSelectedKey(this.selectedKey);

      const uniqueFx = new Map();
      fxTargets.forEach((f) => uniqueFx.set(f.key, f));
      Array.from(uniqueFx.values())
        .slice(-12)
        .forEach((f) => this.boardEngine.playMergeEffect(f.key, f.isCross, f.color));

      this.renderTopResources();
      this.renderOrders();
      this.renderSelectionBar();

      let msg = `✨ 자동 머지 ${mergeCount}회 완료!`;
      if (bonusCoinsTotal > 0 || bonusEnergyTotal > 0) {
        msg = `✨ 자동 머지 ${mergeCount}회 (+${bonusCoinsTotal}🪙 ⚡+${bonusEnergyTotal})`;
      } else if (crossCount > 0) {
        msg = `✨ 자동 머지 ${mergeCount}회 (크로스 ${crossCount}회)`;
      }
      this.showToast(msg, 'gold', 1800);
    },

    registerDiscovery(itemId) {
      if (!this.state.discovered.includes(itemId)) {
        this.state.discovered.push(itemId);
        return true;
      }
      return false;
    },

    /**
     * 선택 아이템 판매 / 업그레이드 / 사용 액션
     */
    sellSelectedItem() {
      if (!this.selectedKey) return;
      const cell = this.state.board.cells[this.selectedKey];
      if (!cell) return;
      const meta = VIP.DATA.getItemMeta(cell.id);
      if (!meta || meta.kind !== 'item') return;

      this.state.coins += meta.price || 5;
      delete this.state.board.cells[this.selectedKey];
      this.selectedKey = null;
      VIP.AUDIO.playClick();
      this.showToast(`${meta.name} 판매 (+${meta.price} VIP 코인)`, 'info');
      this.saveAndRefreshBoard();
      this.boardEngine.setSelectedKey(null);
      this.renderTopResources();
      this.renderOrders();
      this.renderSelectionBar();
    },

    upgradeSelectedGenerator() {
      if (!this.selectedKey) return;
      const cell = this.state.board.cells[this.selectedKey];
      if (!cell || !cell.id.startsWith('gen_')) return;

      const curLv = cell.genLevel || 1;
      const cfg = VIP.DATA.GENERATOR_UPGRADES[curLv];
      if (!cfg || !cfg.upgradeCost) return;

      if (this.state.coins < cfg.upgradeCost) {
        VIP.AUDIO.playError();
        this.showToast(`VIP 코인이 부족합니다 (필요: ${cfg.upgradeCost})`, 'warn');
        return;
      }

      this.state.coins -= cfg.upgradeCost;
      cell.genLevel = curLv + 1;
      const nextCfg = VIP.DATA.GENERATOR_UPGRADES[cell.genLevel];
      cell.charges = nextCfg.maxCharges;
      cell.cooldownEnd = 0;

      VIP.AUDIO.playStageUnlock();
      this.showToast(`생성기 Lv.${cell.genLevel} 업그레이드 완료! (상위 드롭률 증가)`, 'gold');
      this.saveAndRefreshBoard();
      this.boardEngine.playMergeEffect(this.selectedKey, true, 0xffd76a);
      this.renderTopResources();
      this.renderSelectionBar();
    },

    /**
     * 대기열(Gift Queue) 아이템 보드에 꺼내기
     */
    claimGiftItem() {
      if (!this.state.giftQueue.length) return;
      const emptyKey = this.findAnyEmptyCell();
      if (!emptyKey) {
        VIP.AUDIO.playError();
        this.showToast('보드가 가득 찼습니다! 빈 칸을 만든 뒤 수령해 주세요.', 'warn');
        return;
      }
      const item = this.state.giftQueue.shift();
      this.state.board.cells[emptyKey] = item;
      this.registerDiscovery(item.id);
      const meta = VIP.DATA.getItemMeta(item.id);

      VIP.AUDIO.playSpawn();
      this.showToast(`🎁 [${meta ? meta.name : item.id}] 보드에 배치되었습니다!`, 'gold');
      this.saveAndRefreshBoard();
      this.boardEngine.playMergeEffect(emptyKey, true, 0xffd76a);
      this.renderOrders();
      this.renderGiftQueueBadge();
    },

    grantBoardReward(cellData) {
      const emptyKey = this.findAnyEmptyCell();
      if (emptyKey) {
        this.state.board.cells[emptyKey] = cellData;
        this.registerDiscovery(cellData.id);
        return emptyKey;
      }
      this.state.giftQueue.push(cellData);
      return null;
    },

    // =========================================================
    // 2. 레벨업 · 보드 확장 (5×7 → 6×8 → 7×9) · 신규 생성기 해금
    // =========================================================

    grantXp(amount) {
      if (!amount || amount <= 0) return;
      const prevLevel = this.state.level;
      const prevTier = VIP.DATA.getBoardTier(prevLevel);

      this.state.xp += amount;
      const info = VIP.DATA.calcLevelInfo(this.state.xp);
      this.state.level = info.level;

      if (this.state.level > prevLevel) {
        this.onLevelUp(prevLevel, this.state.level, prevTier);
      }
    },

    onLevelUp(oldLv, newLv, prevTier) {
      const newTier = VIP.DATA.getBoardTier(newLv);
      let expanded = false;

      // 보드 크기 확장 (기존 아이템 배치 그대로 유지)
      if (newTier.cols > this.state.board.cols || newTier.rows > this.state.board.rows) {
        this.state.board.cols = newTier.cols;
        this.state.board.rows = newTier.rows;
        expanded = true;
      }

      // 레벨별 신규 생성기 자동 지급 (Lv.2: C·D, Lv.3: E·F)
      const unlockedMessages = [];
      Object.keys(VIP.DATA.ITEM_TREES).forEach((treeId) => {
        const tree = VIP.DATA.ITEM_TREES[treeId];
        if (tree.unlockLevel > oldLv && tree.unlockLevel <= newLv) {
          const genId = `gen_${treeId}`;
          if (!this.hasItemOnBoardOrQueue(genId)) {
            const cfg = VIP.DATA.GENERATOR_UPGRADES[1];
            this.grantBoardReward({
              id: genId,
              genLevel: 1,
              charges: cfg.maxCharges,
              cooldownEnd: 0
            });
            unlockedMessages.push(`[${tree.genName}]`);
          }
        }
      });

      // 에너지 보너스 회복 (기존 초과 보유분 손실 없이 안전 가산)
      this.addEnergySafely(30, 500);

      // 라운지 의뢰 슬롯 확장 반영
      this.ensureLoungeOrders();

      VIP.AUDIO.playStageUnlock();
      let msg = `🎉 VIP Lv.${newLv} 달성!`;
      if (expanded) {
        msg += ` 보드 ${newTier.cols}×${newTier.rows} 확장 & 의뢰 ${newTier.orderSlots}슬롯 개방!`;
      }
      if (unlockedMessages.length) {
        msg += ` 신규 생성기 ${unlockedMessages.join(', ')} 지급!`;
      }
      if (oldLv < 4 && newLv >= 4) {
        msg += ' ✨ 크로스 머지 해금!';
      }

      this.showToast(msg, 'gold', 5200);
      this.saveAndRefreshBoard(expanded);
      this.renderAll();
    },

    hasItemOnBoardOrQueue(itemId) {
      const onBoard = Object.values(this.state.board.cells).some((c) => c && c.id === itemId);
      if (onBoard) return true;
      return this.state.giftQueue.some((c) => c && c.id === itemId);
    },

    // =========================================================
    // 3. 의뢰 시스템 (히로인 스토리 의뢰 + 히든 의뢰 + VIP 라운지 의뢰)
    // =========================================================

    isAllHeroinesCleared() {
      return VIP.DATA.HEROINE_ORDER.every((id) => this.state.heroines[id].clearedStage >= 4);
    },

    ensureLoungeOrders() {
      const tier = VIP.DATA.getBoardTier(this.state.level);
      // 슬롯 1개는 히로인(또는 히든) 스토리 의뢰, 나머지는 동적 VIP 라운지 의뢰
      const neededLounge = Math.max(1, tier.orderSlots - 1);
      while (this.state.loungeOrders.length < neededLounge) {
        this.state.loungeOrders.push(this.generateLoungeOrder());
      }
      if (this.state.loungeOrders.length > neededLounge) {
        this.state.loungeOrders = this.state.loungeOrders.slice(0, neededLounge);
      }
    },

    generateLoungeOrder() {
      const unlocked = VIP.DATA.getUnlockedTrees(this.state.level);
      const count = this.state.level >= 2 && Math.random() < 0.55 ? 2 : 1;
      const requires = [];

      for (let i = 0; i < count; i++) {
        const treeId = unlocked[Math.floor(Math.random() * unlocked.length)];
        const tree = VIP.DATA.ITEM_TREES[treeId];
        const maxReqLv = Math.min(tree.maxLevel - 2, Math.max(2, this.state.level + 2));
        const minReqLv = Math.min(maxReqLv, Math.max(2, this.state.level));
        const lv = minReqLv + Math.floor(Math.random() * (maxReqLv - minReqLv + 1));
        requires.push(`${treeId}_${lv}`);
      }

      const sumLv = requires.reduce((acc, id) => acc + parseInt(id.split('_')[1], 10), 0);
      const titles = ['펜트하우스 룸서비스', 'VIP 라운지 요청', '프라이빗 스파 준비', '미드나잇 스위트 오더'];
      return {
        uid: 'lo_' + Date.now() + '_' + Math.floor(Math.random() * 9999),
        title: titles[Math.floor(Math.random() * titles.length)],
        requires,
        xpReward: 40 + sumLv * 12,
        coinReward: 25 + sumLv * 14,
        energyReward: 12 + sumLv * 2
      };
    },

    /**
     * 보드 위에서 요구 아이템 ID 목록과 매칭되는 셀 키 배열 반환 (부족하면 null)
     */
    findMatchingBoardCells(requires) {
      const used = new Set();
      const matchedKeys = [];

      for (let i = 0; i < requires.length; i++) {
        const reqId = requires[i];
        let foundKey = null;
        const keys = Object.keys(this.state.board.cells);
        for (let j = 0; j < keys.length; j++) {
          const k = keys[j];
          if (used.has(k)) continue;
          const cell = this.state.board.cells[k];
          if (cell && cell.id === reqId) {
            foundKey = k;
            break;
          }
        }
        if (!foundKey) return null;
        used.add(foundKey);
        matchedKeys.push(foundKey);
      }
      return matchedKeys;
    },

    /**
     * 요구 아이템별 현재 보유 수량 체크 (UI 표시용)
     */
    getRequirementStatuses(requires) {
      const counts = {};
      Object.values(this.state.board.cells).forEach((cell) => {
        if (cell) counts[cell.id] = (counts[cell.id] || 0) + 1;
      });
      const consumed = {};
      return requires.map((id) => {
        consumed[id] = (consumed[id] || 0) + 1;
        const have = (counts[id] || 0) >= consumed[id];
        return { id, have, meta: VIP.DATA.getItemMeta(id) };
      });
    },

    deliverStoryOrder(heroineId) {
      // 히든 챕터 납품 처리
      if (heroineId === 'hidden') {
        const matched = this.findMatchingBoardCells(VIP.DATA.HIDDEN_CHAPTER.requires);
        if (!matched) {
          VIP.AUDIO.playError();
          this.showToast('봉인된 기억의 크리스탈을 먼저 완성해 주세요!', 'warn');
          return;
        }
        this.launchHeartParticlesFromCells(matched);
        matched.forEach((k) => delete this.state.board.cells[k]);

        this.state.hiddenUnlocked = true;
        this.state.coins += VIP.DATA.HIDDEN_CHAPTER.coinReward;
        this.state.stats.ordersCompleted += 1;
        this.grantXp(VIP.DATA.HIDDEN_CHAPTER.xpReward);

        VIP.AUDIO.playStageUnlock();
        this.showToast('💎 히든 챕터 [지하 시크릿 룸의 진실] 및 4인 특별 일러스트 해금!', 'gold', 5000);
        this.saveAndRefreshBoard();
        this.renderAll();

        // 히든 스토리 즉시 개방
        this.openStory('hidden', 'finale');
        return;
      }

      const hData = VIP.DATA.HEROINES[heroineId];
      const hState = this.state.heroines[heroineId];
      if (!hData || !hState || hState.clearedStage >= 4) return;

      const stageObj = hData.stages[hState.clearedStage];
      const matched = this.findMatchingBoardCells(stageObj.requires);
      if (!matched) {
        VIP.AUDIO.playError();
        this.showToast('의뢰에 필요한 아이템을 보드에서 먼저 완성해 주세요.', 'warn');
        return;
      }

      // 1. 보드에서 히로인 호감도 게이지로 하트 궤적 파티클 발사
      this.launchHeartParticlesFromCells(matched);

      // 2. 보드 아이템 소비
      matched.forEach((k) => {
        delete this.state.board.cells[k];
        if (this.selectedKey === k) {
          this.selectedKey = null;
          if (this.boardEngine) this.boardEngine.setSelectedKey(null);
        }
      });

      // 3. 히로인 스테이지·호감도·의상 해금
      hState.clearedStage = stageObj.stage;
      hState.affection = Math.min(100, hState.affection + stageObj.affectionGain);
      if (!hState.unlockedOutfits.includes(stageObj.stage)) {
        hState.unlockedOutfits.push(stageObj.stage);
      }
      hState.equippedStage = stageObj.stage;

      // Stage 4 클리어 시 기억의 조각 지급
      if (stageObj.stage === 4 && !hState.fragmentGranted) {
        hState.fragmentGranted = true;
        this.grantBoardReward({ id: hData.fragmentId });
        this.showToast(`🔮 [${hData.name}의 기억의 조각]이 보드에 지급되었습니다!`, 'gold', 4500);
      }

      // 4. 보상 지급 및 레벨업/보드확장 체크
      this.state.coins += stageObj.coinReward;
      this.state.stats.ordersCompleted += 1;
      this.grantXp(stageObj.xpReward);

      VIP.AUDIO.playOrderComplete();
      this.triggerHeroineGoldFlash();
      this.saveAndRefreshBoard();
      this.renderAll();

      // 5. 해금된 스토리 챕터 자동 실행
      global.setTimeout(() => {
        this.openStory(heroineId, `stage${stageObj.stage}`);
      }, 650);
    },

    deliverLoungeOrder(uid) {
      const idx = this.state.loungeOrders.findIndex((o) => o.uid === uid);
      if (idx === -1) return;
      const order = this.state.loungeOrders[idx];
      const matched = this.findMatchingBoardCells(order.requires);
      if (!matched) {
        VIP.AUDIO.playError();
        this.showToast('요구 아이템이 아직 보드에 없습니다.', 'warn');
        return;
      }

      this.launchHeartParticlesFromCells(matched);
      matched.forEach((k) => {
        delete this.state.board.cells[k];
        if (this.selectedKey === k) {
          this.selectedKey = null;
          if (this.boardEngine) this.boardEngine.setSelectedKey(null);
        }
      });

      this.state.coins += order.coinReward;
      this.addEnergySafely(order.energyReward, 500);
      this.state.stats.ordersCompleted += 1;

      // 새 라운지 의뢰로 즉시 교체
      this.state.loungeOrders[idx] = this.generateLoungeOrder();
      this.grantXp(order.xpReward);

      VIP.AUDIO.playOrderComplete();
      this.showToast(
        `🥂 의뢰 완료! +${order.xpReward} XP · +${order.coinReward} 코인 · ⚡+${order.energyReward}`,
        'gold'
      );
      this.saveAndRefreshBoard();
      this.renderAll();
    },

    /**
     * 보드 아이템 셀 좌표 → 히로인 호감도 게이지로 날아가는 빛나는 하트 궤적 파티클
     */
    launchHeartParticlesFromCells(cellKeys) {
      const layer = document.getElementById('heart-fx-layer');
      if (!layer) return;

      // 대상: PC 좌측 호감도 게이지 또는 모바일 상단 미니 호감도 바
      const pcTarget = document.getElementById('heroine-affection-bar');
      const mobTarget = document.getElementById('mobile-affection-bar');
      let targetRect = pcTarget && pcTarget.offsetParent !== null
        ? pcTarget.getBoundingClientRect()
        : mobTarget
        ? mobTarget.getBoundingClientRect()
        : { left: 120, top: 80, width: 100, height: 12 };

      const tx = targetRect.left + targetRect.width * 0.6;
      const ty = targetRect.top + targetRect.height * 0.5;

      cellKeys.forEach((key, idx) => {
        const [r, c] = key.split(',').map(Number);
        const start = this.boardEngine ? this.boardEngine.getCellScreenCenter(r, c) : { x: 400, y: 400 };

        for (let p = 0; p < 5; p++) {
          const el = document.createElement('div');
          el.className = 'flying-heart';
          el.textContent = p % 2 === 0 ? '♥' : '✦';
          layer.appendChild(el);

          const delay = idx * 90 + p * 55;
          const dur = 760 + Math.random() * 240;
          const cx = (start.x + tx) / 2 + (Math.random() - 0.5) * 180;
          const cy = Math.min(start.y, ty) - 60 - Math.random() * 90;

          const startTime = performance.now() + delay;
          const animate = (now) => {
            if (now < startTime) {
              requestAnimationFrame(animate);
              return;
            }
            const t = Math.min(1, (now - startTime) / dur);
            const inv = 1 - t;
            // 2차 베지어 곡선 궤적
            const x = inv * inv * start.x + 2 * inv * t * cx + t * t * tx;
            const y = inv * inv * start.y + 2 * inv * t * cy + t * t * ty;
            const scale = 0.7 + Math.sin(t * Math.PI) * 0.85;
            el.style.transform = `translate3d(${x}px, ${y}px, 0) scale(${scale})`;
            el.style.opacity = t < 0.85 ? '1' : String((1 - t) / 0.15);
            if (t < 1) {
              requestAnimationFrame(animate);
            } else {
              el.remove();
            }
          };
          requestAnimationFrame(animate);
        }
      });
    },

    // =========================================================
    // 4. 히로인 선택 · 실사 에셋 자동 교체 & 럭셔리 실루엣 폴백
    // =========================================================

    selectHeroine(heroineId) {
      if (!VIP.DATA.HEROINES[heroineId]) return;
      VIP.AUDIO.playClick();
      this.state.activeHeroine = heroineId;
      this.dressroomHeroine = heroineId;

      const hState = this.state.heroines[heroineId];
      const firstVisit = !hState.prologueSeen;
      if (firstVisit) {
        hState.prologueSeen = true;
      }

      VIP.STORAGE.saveState(this.state);
      this.triggerHeroineGoldFlash();
      this.renderHeroinePanel();
      this.renderOrders();

      // 최초 히로인 선택 시 프롤로그 즉시 열람 가능
      if (firstVisit) {
        this.openStory(heroineId, 'prologue');
      }
    },

    triggerHeroineGoldFlash() {
      const flash = document.getElementById('heroine-gold-flash');
      if (!flash) return;
      flash.classList.remove('active');
      void flash.offsetWidth;
      flash.classList.add('active');
    },

    /**
     * 히로인 스탠딩/배경 또는 히든 4인 일러스트 자동 로드 + 럭셔리 폴백 생성
     */
    renderPortraitInto(containerEl, heroineId, stageNum, options) {
      if (!containerEl) return;
      const opts = options || {};
      const isHidden = heroineId === 'hidden';
      const baseStanding = isHidden
        ? './assets/heroines/hidden_all'
        : `./assets/heroines/${heroineId}_stage${stageNum}`;
      const baseBg = isHidden
        ? './assets/heroines/hidden_all'
        : `./assets/heroines/${heroineId}_bg`;

      const hData = isHidden ? null : VIP.DATA.HEROINES[heroineId];
      const stageInfo = hData ? hData.stages[Math.max(0, Math.min(3, stageNum - 1))] : null;

      // 먼저 즉시 럭셔리 다크 글래스 실루엣 플레이스홀더 표시 (깜빡임 제로)
      containerEl.dataset.assetKey = baseStanding;
      containerEl.innerHTML = this.buildLuxuryPlaceholderHTML(heroineId, stageNum, hData, stageInfo, opts);

      // 백그라운드 자동 실사 에셋 프로브 (PNG/WebP 발견 시 코드 수정 없이 자동 교체)
      Promise.all([
        VIP.DATA.probeImageAsset(baseStanding),
        isHidden ? Promise.resolve(null) : VIP.DATA.probeImageAsset(baseBg)
      ]).then(([standingRes, bgRes]) => {
        if (containerEl.dataset.assetKey !== baseStanding) return;

        if (bgRes && bgRes.url) {
          const bgEl = containerEl.querySelector('.portrait-bg-layer');
          if (bgEl) {
            bgEl.style.backgroundImage = `url("${bgRes.url}")`;
            bgEl.classList.add('has-real-bg');
          }
        }

        if (standingRes && standingRes.url) {
          const stageWrap = containerEl.querySelector('.portrait-figure-wrap');
          if (stageWrap) {
            stageWrap.innerHTML = `<img src="${standingRes.url}" alt="${isHidden ? 'VIP Penthouse Hidden' : hData.name}" class="real-standing-img ${opts.breathe ? 'heroine-breathe' : ''}" />`;
            containerEl.classList.add('has-real-art');
          }
        }
      });
    },

    /**
     * 실사 이미지 미투입(404) 시 출력되는 하이엔드 다크 럭셔리 실루엣 카드 플레이스홀더
     */
    buildLuxuryPlaceholderHTML(heroineId, stageNum, hData, stageInfo, opts) {
      const isHidden = heroineId === 'hidden';
      const breatheCls = opts.breathe ? 'heroine-breathe' : '';
      const compact = !!opts.compact;
      // DOM 내 복수 SVG(메인·드레스룸·갤러리·스토리) 간 그라데이션 ID 충돌 방지용 고유 시퀀스
      const uid = ++this._svgUidCounter;

      if (isHidden) {
        return `
          <div class="portrait-bg-layer mood-hidden"></div>
          <div class="portrait-vignette"></div>
          <div class="portrait-bokeh"></div>
          <div class="portrait-figure-wrap">
            <div class="luxury-silhouette-card hidden-card ${breatheCls}">
              <svg viewBox="0 0 360 440" class="silhouette-svg" aria-hidden="true">
                <defs>
                  <linearGradient id="goldRimHidden_${uid}" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stop-color="#ffe7a3"/>
                    <stop offset="50%" stop-color="#d93860"/>
                    <stop offset="100%" stop-color="#8fd1ff"/>
                  </linearGradient>
                  <radialGradient id="haloHidden_${uid}" cx="50%" cy="42%" r="48%">
                    <stop offset="0%" stop-color="rgba(255,215,110,0.34)"/>
                    <stop offset="100%" stop-color="rgba(0,0,0,0)"/>
                  </radialGradient>
                </defs>
                <circle cx="180" cy="185" r="155" fill="url(#haloHidden_${uid})"/>
                <!-- 좌측 시에나 실루엣 -->
                <path d="M92,132 C108,132 118,146 116,166 C114,183 102,192 92,192 C82,192 70,182 69,165 C68,146 77,132 92,132 Z M52,420 C56,340 60,295 72,265 C62,248 64,218 78,205 L108,205 C122,220 124,248 114,268 C126,300 132,345 135,420 Z" fill="rgba(24,10,20,0.88)" stroke="#ff7296" stroke-width="1.4"/>
                <!-- 우측 셀린 실루엣 -->
                <path d="M268,132 C284,132 294,146 292,166 C290,183 278,192 268,192 C258,192 246,182 245,165 C244,146 253,132 268,132 Z M228,420 C232,340 236,295 248,265 C238,248 240,218 254,205 L284,205 C298,220 300,248 290,268 C302,300 308,345 311,420 Z" fill="rgba(12,18,32,0.88)" stroke="#8fd1ff" stroke-width="1.4"/>
                <!-- 중앙 아리아 실루엣 -->
                <path d="M180,104 C200,104 214,122 211,148 C208,169 194,180 180,180 C166,180 152,168 150,147 C148,122 160,104 180,104 Z M126,435 C132,345 138,292 154,258 C142,238 144,204 162,190 L198,190 C216,204 218,238 206,258 C222,292 228,345 234,435 Z" fill="rgba(26,14,22,0.94)" stroke="url(#goldRimHidden_${uid})" stroke-width="2"/>
                <polygon points="180,44 190,64 180,84 170,64" fill="#ffe699" opacity="0.9"/>
              </svg>
              ${compact ? '' : `
                <div class="placeholder-editorial-tag">
                  <span class="tag-kicker">HIDDEN FINALE · 4-PERSON CG</span>
                  <strong>지하 시크릿 룸의 진실</strong>
                  <small>assets/heroines/hidden_all.png 자동 교체 대기</small>
                </div>
              `}
            </div>
          </div>
        `;
      }

      const [c1, c2, gold] = hData.palette;
      const stageBadge = `STAGE ${stageNum}`;
      const outfitText = stageInfo ? stageInfo.outfitName : '';
      const moodText = stageInfo ? stageInfo.outfitMood : '';

      // 스테이지별 의상 모티프 라인 (1: 셔츠, 2: 드레스, 3: 란제리 시스루, 4: 끈 비키니)
      const attireLines = {
        1: `<path d="M114,218 L150,262 L186,218" fill="none" stroke="${gold}" stroke-width="1.6" opacity="0.85"/>
            <line x1="150" y1="262" x2="150" y2="338" stroke="${gold}" stroke-width="1" stroke-dasharray="4 4" opacity="0.55"/>`,
        2: `<path d="M112,226 Q150,256 188,226" fill="none" stroke="${gold}" stroke-width="1.8" opacity="0.9"/>
            <path d="M174,310 L184,398" fill="none" stroke="${gold}" stroke-width="1.5" opacity="0.75"/>`,
        3: `<path d="M116,246 Q133,262 150,248 Q167,262 184,246" fill="none" stroke="${hData.themeColor}" stroke-width="2" opacity="0.95"/>
            <path d="M110,220 C96,290 98,350 108,395 M190,220 C204,290 202,350 192,395" fill="none" stroke="#ffffff" stroke-width="1" opacity="0.35"/>`,
        4: `<path d="M126,210 L132,250 M174,210 L168,250" stroke="${gold}" stroke-width="1.4" opacity="0.9"/>
            <path d="M118,252 Q134,268 148,252 Q166,268 182,252" fill="none" stroke="${gold}" stroke-width="2.1" opacity="0.98"/>
            <path d="M120,322 Q150,342 180,322" fill="none" stroke="${gold}" stroke-width="1.8" opacity="0.95"/>`
      }[stageNum] || '';

      // 히로인별 개성을 뚜렷하게 구분하는 헤어 실루엣 (시에나: 긴 웨이브 / 아리아: 업스타일+사이드 컬 / 셀린: 시크 단발)
      const hairBack = {
        sienna: `<path d="M150,50 C194,50 218,84 220,148 C222,202 208,262 222,320 C200,316 186,290 182,254 L118,254 C114,290 100,316 78,320 C92,262 78,202 80,148 C82,84 106,50 150,50 Z" fill="rgba(26,10,22,0.9)" stroke="${gold}" stroke-width="0.9" opacity="0.78"/>`,
        aria: `<circle cx="150" cy="48" r="24" fill="rgba(42,22,16,0.9)" stroke="${gold}" stroke-width="1" opacity="0.82"/>
               <path d="M150,56 C188,56 212,86 208,128 C226,154 224,202 202,232 C190,244 178,236 174,218 L126,218 C122,236 108,246 96,232 C76,204 78,158 92,128 C88,86 112,56 150,56 Z" fill="rgba(42,22,16,0.9)" stroke="${gold}" stroke-width="0.95" opacity="0.8"/>`,
        celine: `<path d="M150,56 C188,56 206,84 204,132 C202,160 194,174 184,180 L116,180 C106,174 98,160 96,132 C94,84 112,56 150,56 Z" fill="rgba(14,22,40,0.92)" stroke="${gold}" stroke-width="0.95" opacity="0.82"/>`
      }[heroineId] || '';

      return `
        <div class="portrait-bg-layer heroine-bg-${heroineId}"></div>
        <div class="portrait-vignette"></div>
        <div class="portrait-bokeh"></div>
        <div class="portrait-figure-wrap">
          <div class="luxury-silhouette-card ${breatheCls}">
            <svg viewBox="0 0 300 410" class="silhouette-svg" aria-hidden="true">
              <defs>
                <radialGradient id="rim_${heroineId}_${stageNum}_${uid}" cx="50%" cy="35%" r="54%">
                  <stop offset="0%" stop-color="${hData.themeColor}" stop-opacity="0.32"/>
                  <stop offset="65%" stop-color="${gold}" stop-opacity="0.08"/>
                  <stop offset="100%" stop-color="#000000" stop-opacity="0"/>
                </radialGradient>
                <linearGradient id="stroke_${heroineId}_${stageNum}_${uid}" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stop-color="#fff0c2"/>
                  <stop offset="45%" stop-color="${gold}"/>
                  <stop offset="100%" stop-color="${hData.themeColor}"/>
                </linearGradient>
              </defs>
              <circle cx="150" cy="175" r="132" fill="url(#rim_${heroineId}_${stageNum}_${uid})"/>
              <circle cx="150" cy="175" r="108" fill="none" stroke="${gold}" stroke-width="0.7" opacity="0.28" stroke-dasharray="3 6"/>
              ${hairBack}
              <!-- 하이패션 글래머러스 실루엣 -->
              <path d="M150,74
                       C170,74 183,91 181,115
                       C179,134 170,145 161,152
                       L162,171
                       C187,178 205,196 206,223
                       C207,245 191,264 183,279
                       C195,305 212,336 216,405
                       L84,405
                       C88,336 105,305 117,279
                       C109,264 93,245 94,223
                       C95,196 113,178 138,171
                       L139,152
                       C130,145 121,134 119,115
                       C117,91 130,74 150,74 Z"
                    fill="rgba(26, 16, 36, 0.88)"
                    stroke="url(#stroke_${heroineId}_${stageNum}_${uid})"
                    stroke-width="1.8"/>
              <!-- 우아한 쇄골 라인 -->
              <path d="M123,189 Q136,196 147,191 M177,189 Q164,196 153,191" fill="none" stroke="${gold}" stroke-width="1" opacity="0.5"/>
              ${attireLines}
            </svg>
            ${compact ? '' : `
              <div class="placeholder-editorial-tag">
                <span class="tag-kicker">${hData.enName} · ${stageBadge}</span>
                <strong>${outfitText}</strong>
                <small>${moodText}</small>
              </div>
            `}
          </div>
        </div>
      `;
    },

    // =========================================================
    // 5. 스토리 비주얼 노벨 (타자기 효과 · 스킵 · 자동 · 대화 로그)
    // =========================================================

    openStory(heroineId, chapterKey) {
      const story = VIP.STORY.getStory(heroineId, chapterKey);
      if (!story) return;

      this.vn.open = true;
      this.vn.story = story;
      this.vn.index = 0;
      this.vn.log = [];
      this.vn.autoPlay = false;
      this.clearVnTimers();

      if (!this.state.readStories.includes(story.key)) {
        this.state.readStories.push(story.key);
        VIP.STORAGE.saveState(this.state);
      }

      const modal = document.getElementById('story-modal');
      modal.classList.add('open');
      modal.setAttribute('aria-hidden', 'false');

      document.getElementById('vn-chapter-label').textContent = story.chapterLabel;
      document.getElementById('vn-chapter-title').textContent = story.title;
      document.getElementById('vn-auto-btn').classList.remove('active');
      document.getElementById('vn-log-panel').classList.remove('open');

      const stageWrap = document.getElementById('vn-portrait-stage');
      this.renderPortraitInto(
        stageWrap,
        story.isHidden ? 'hidden' : story.heroineId,
        story.displayStage || 1,
        { breathe: true }
      );

      this.showVnLine(0);
    },

    showVnLine(idx) {
      this.clearVnTimers();
      const story = this.vn.story;
      if (!story) return;

      if (idx >= story.lines.length) {
        this.closeStory();
        return;
      }

      this.vn.index = idx;
      const line = story.lines[idx];
      this.vn.log.push(line);

      const speakerEl = document.getElementById('vn-speaker');
      const textEl = document.getElementById('vn-text');
      const progressEl = document.getElementById('vn-progress');

      progressEl.textContent = `${idx + 1} / ${story.lines.length}`;

      if (line.type === 'narration') {
        speakerEl.textContent = 'SCENE';
        speakerEl.className = 'vn-speaker narration';
        textEl.className = 'vn-text narration';
      } else if (line.type === 'player') {
        speakerEl.textContent = line.speaker || '주인공';
        speakerEl.className = 'vn-speaker player';
        textEl.className = 'vn-text';
      } else {
        speakerEl.textContent = line.speaker || '';
        speakerEl.className = 'vn-speaker heroine';
        textEl.className = 'vn-text';
      }

      this.vn.fullText = line.text;
      this.vn.shownLen = 0;
      this.vn.typing = true;
      textEl.textContent = '';

      const speedMs = this.state.settings.textSpeed === 'fast' ? 14 : 26;
      this.vn.timerId = global.setInterval(() => {
        this.vn.shownLen += 1;
        textEl.textContent = this.vn.fullText.slice(0, this.vn.shownLen);
        if (this.vn.shownLen >= this.vn.fullText.length) {
          this.finishVnTyping();
        }
      }, speedMs);
    },

    finishVnTyping() {
      if (this.vn.timerId) {
        clearInterval(this.vn.timerId);
        this.vn.timerId = null;
      }
      this.vn.typing = false;
      document.getElementById('vn-text').textContent = this.vn.fullText;

      if (this.vn.autoPlay && this.vn.open) {
        this.vn.autoTimerId = global.setTimeout(() => {
          this.advanceVn();
        }, 1700);
      }
    },

    advanceVn() {
      if (!this.vn.open) return;
      VIP.AUDIO.playClick();
      if (this.vn.typing) {
        this.finishVnTyping();
      } else {
        this.showVnLine(this.vn.index + 1);
      }
    },

    toggleVnAuto() {
      this.vn.autoPlay = !this.vn.autoPlay;
      document.getElementById('vn-auto-btn').classList.toggle('active', this.vn.autoPlay);
      if (this.vn.autoPlay && !this.vn.typing) {
        this.vn.autoTimerId = global.setTimeout(() => this.advanceVn(), 1200);
      } else if (!this.vn.autoPlay && this.vn.autoTimerId) {
        clearTimeout(this.vn.autoTimerId);
        this.vn.autoTimerId = null;
      }
    },

    toggleVnLog() {
      const panel = document.getElementById('vn-log-panel');
      const isOpen = panel.classList.toggle('open');
      if (isOpen) {
        const list = document.getElementById('vn-log-list');
        list.innerHTML = this.vn.log
          .map((l) => {
            const sp = l.type === 'narration' ? '지문' : l.speaker;
            return `<div class="vn-log-item ${l.type}">
              <span class="log-speaker">${this.escapeHtml(sp)}</span>
              <p>${this.escapeHtml(l.text)}</p>
            </div>`;
          })
          .join('');
        list.scrollTop = list.scrollHeight;
      }
    },

    closeStory() {
      this.clearVnTimers();
      this.vn.open = false;
      this.vn.autoPlay = false;
      const modal = document.getElementById('story-modal');
      modal.classList.remove('open');
      modal.setAttribute('aria-hidden', 'true');
      this.renderHeroinePanel();
      this.renderGalleryModal();
    },

    clearVnTimers() {
      if (this.vn.timerId) {
        clearInterval(this.vn.timerId);
        this.vn.timerId = null;
      }
      if (this.vn.autoTimerId) {
        clearTimeout(this.vn.autoTimerId);
        this.vn.autoTimerId = null;
      }
    },

    // =========================================================
    // 6. 전체 UI 렌더링
    // =========================================================

    saveAndRefreshBoard(expanded) {
      VIP.STORAGE.saveState(this.state);
      if (this.boardEngine && this.boardEngine.ready) {
        this.boardEngine.syncState(this.state, !!expanded);
      }
    },

    renderAll() {
      this.renderTopResources();
      this.renderHeroinePanel();
      this.renderOrders();
      this.renderSelectionBar();
      this.renderGiftQueueBadge();
      this.renderMobileStoryPane();
      this.renderDressroomModal();
      this.renderGalleryModal();
      this.renderSettingsModal();
    },

    renderTopResources() {
      const lvInfo = VIP.DATA.calcLevelInfo(this.state.xp);
      const tier = VIP.DATA.getBoardTier(lvInfo.level);

      document.getElementById('res-level').textContent = `Lv.${lvInfo.level}`;
      document.getElementById('res-xp-bar').style.width = `${Math.round(lvInfo.progress * 100)}%`;
      document.getElementById('res-xp-text').textContent =
        `${lvInfo.currentXpInLevel} / ${lvInfo.neededXpInLevel} XP · ${tier.cols}×${tier.rows}`;

      document.getElementById('res-energy').textContent = `${this.state.energy}/${VIP.DATA.ENERGY_CONFIG.max}`;
      document.getElementById('res-coins').textContent = this.state.coins.toLocaleString();

      // 에너지 회복 타이머 표시
      const timerEl = document.getElementById('res-energy-timer');
      if (this.state.energy >= VIP.DATA.ENERGY_CONFIG.max) {
        timerEl.textContent = 'MAX';
      } else {
        const elapsed = Date.now() - this.state.lastEnergyTs;
        const remMs = Math.max(0, VIP.DATA.ENERGY_CONFIG.regenIntervalMs - elapsed);
        const m = Math.floor(remMs / 60000);
        const s = Math.floor((remMs % 60000) / 1000);
        timerEl.textContent = `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
      }

      // 모바일 상단 미러
      const mobLv = document.getElementById('mob-level');
      const mobEn = document.getElementById('mob-energy');
      const mobCoin = document.getElementById('mob-coins');
      if (mobLv) mobLv.textContent = `Lv.${lvInfo.level}`;
      if (mobEn) mobEn.textContent = `${this.state.energy}`;
      if (mobCoin) mobCoin.textContent = `${this.state.coins}`;
    },

    renderHeroinePanel() {
      const hId = this.state.activeHeroine || 'sienna';
      const hData = VIP.DATA.HEROINES[hId];
      const hState = this.state.heroines[hId];

      // 히로인 선택 탭 활성화
      document.querySelectorAll('.heroine-tab-btn').forEach((btn) => {
        const id = btn.dataset.heroine;
        btn.classList.toggle('active', id === hId);
        const st = this.state.heroines[id];
        const badge = btn.querySelector('.tab-stage');
        if (badge && st) badge.textContent = `S${st.clearedStage}/4`;
      });

      // PC 스탠딩 뷰어 렌더링 (자동 실사 로드 + 호흡 애니메이션)
      const stageEl = document.getElementById('heroine-portrait-stage');
      this.renderPortraitInto(stageEl, hId, hState.equippedStage, { breathe: true });

      // 정보 갱신
      document.getElementById('heroine-name').textContent = hData.name;
      document.getElementById('heroine-subtitle').textContent = hData.subtitle;
      document.getElementById('heroine-quote').textContent = hData.quote;

      const stageMeta = hData.stages[Math.max(0, Math.min(3, hState.equippedStage - 1))];
      document.getElementById('heroine-outfit-name').textContent =
        `착용 의상: ${stageMeta.outfitName} (Stage ${hState.equippedStage})`;

      document.getElementById('heroine-affection-val').textContent = `${hState.affection}%`;
      document.getElementById('heroine-affection-fill').style.width = `${hState.affection}%`;

      // 모바일 상단 컴팩트 프로필
      const mobName = document.getElementById('mobile-heroine-name');
      const mobSub = document.getElementById('mobile-heroine-stage');
      const mobFill = document.getElementById('mobile-affection-fill');
      if (mobName) mobName.textContent = `${hData.name}`;
      if (mobSub) mobSub.textContent = `Stage ${hState.clearedStage}/4 · 호감도 ${hState.affection}%`;
      if (mobFill) mobFill.style.width = `${hState.affection}%`;

      // 히든 챕터 배너 표시 여부
      const hiddenBtn = document.getElementById('btn-open-hidden-story');
      if (hiddenBtn) {
        hiddenBtn.style.display = this.state.hiddenUnlocked ? 'inline-flex' : 'none';
      }
    },

    /**
     * 배경 테마 전환 (화이트 기본 / 다크)
     */
    applyTheme(theme, persist) {
      const normalized = theme === 'dark' ? 'dark' : 'white';
      document.body.dataset.theme = normalized;
      if (this.state && this.state.settings) {
        this.state.settings.theme = normalized;
      }
      if (this.boardEngine) {
        this.boardEngine.setTheme(normalized);
      }
      document.querySelectorAll('.theme-toggle-btn').forEach((btn) => {
        btn.classList.toggle('active', btn.dataset.themeChoice === normalized);
      });
      if (persist && this.state) {
        VIP.STORAGE.saveState(this.state);
      }
    },

    renderOrders() {
      const container = document.getElementById('orders-strip');
      if (!container) return;

      // 글씨/레벨 텍스트 없이 깔끔한 2.5D/3D 아이템 이미지만 표시
      const buildItemSlotHtml = (r) => {
        const meta = r.meta;
        const svgUrl = VIP.ICONS3D ? VIP.ICONS3D.getSvgDataUrl(r.id) : null;
        const titleTip = meta ? meta.name : r.id;
        return `
          <div class="order-icon-slot ${r.have ? 'have' : ''}" title="${this.escapeHtml(titleTip)}" data-order-asset="${meta && meta.assetBase ? meta.assetBase : ''}">
            <span class="order-icon-glyph">
              ${svgUrl ? `<img src="${svgUrl}" alt="${this.escapeHtml(titleTip)}" class="order-3d-icon" />` : (meta ? meta.icon : '?')}
            </span>
            ${r.have ? '<span class="order-icon-check">✓</span>' : ''}
          </div>
        `;
      };

      const cards = [];
      const hId = this.state.activeHeroine || 'sienna';
      const hData = VIP.DATA.HEROINES[hId];
      const hState = this.state.heroines[hId];

      // 1. 주 의뢰 (스토리 의뢰 — 깔끔한 말풍선 스타일 + 하단 보내기 버튼)
      if (hState.clearedStage < 4) {
        const stg = hData.stages[hState.clearedStage];
        const reqStatuses = this.getRequirementStatuses(stg.requires);
        const ready = !!this.findMatchingBoardCells(stg.requires);

        cards.push(`
          <div class="order-card story-order ${ready ? 'ready' : ''}" title="${hData.name} Stage ${stg.stage}">
            <div class="order-card-top">
              <span class="order-kind-dot story" aria-hidden="true"></span>
              <div class="order-icon-row">
                ${reqStatuses.map(buildItemSlotHtml).join('')}
              </div>
            </div>
            ${ready ? `<button class="order-send-btn" data-deliver-story="${hId}">보내기</button>` : ''}
          </div>
        `);
      } else if (this.isAllHeroinesCleared() && !this.state.hiddenUnlocked) {
        const reqStatuses = this.getRequirementStatuses(VIP.DATA.HIDDEN_CHAPTER.requires);
        const ready = !!this.findMatchingBoardCells(VIP.DATA.HIDDEN_CHAPTER.requires);
        cards.push(`
          <div class="order-card story-order hidden-order ${ready ? 'ready' : ''}" title="히든 챕터">
            <div class="order-card-top">
              <span class="order-kind-dot hidden" aria-hidden="true"></span>
              <div class="order-icon-row">
                ${reqStatuses.map(buildItemSlotHtml).join('')}
              </div>
            </div>
            ${ready ? '<button class="order-send-btn" data-deliver-story="hidden">보내기</button>' : ''}
          </div>
        `);
      } else {
        cards.push(`
          <div class="order-card story-order completed-card" title="${hData.name} ALL CLEAR">
            <div class="order-card-top">
              <span class="order-clear-crown">👑</span>
            </div>
          </div>
        `);
      }

      // 2. 보조 의뢰 (VIP 라운지 의뢰 — 순수 아이템 그림 + 완성 시 하단 보내기 버튼)
      this.state.loungeOrders.forEach((order) => {
        const reqStatuses = this.getRequirementStatuses(order.requires);
        const ready = !!this.findMatchingBoardCells(order.requires);
        cards.push(`
          <div class="order-card lounge-order ${ready ? 'ready' : ''}" title="${order.title}">
            <div class="order-card-top">
              <div class="order-icon-row">
                ${reqStatuses.map(buildItemSlotHtml).join('')}
              </div>
            </div>
            ${ready ? `<button class="order-send-btn" data-deliver-lounge="${order.uid}">보내기</button>` : ''}
          </div>
        `);
      });

      container.innerHTML = cards.join('');

      // 실사 아이템 아이콘이 assets/items/에 존재하는 경우 자동 교체
      container.querySelectorAll('.order-icon-slot[data-order-asset]').forEach((slot) => {
        const base = slot.dataset.orderAsset;
        if (!base) return;
        VIP.DATA.probeImageAsset(base).then((res) => {
          if (!res || !res.url || !slot.isConnected) return;
          const glyph = slot.querySelector('.order-icon-glyph');
          if (glyph) {
            glyph.innerHTML = `<img src="${res.url}" alt="" class="order-3d-icon" />`;
          }
        });
      });
    },

    renderSelectionBar() {
      // 하단 설명 바 제거 -> 선택된 아이템에 필요한 초소형 플로팅 액션 버튼만 보드 코너에 표시
      const host = document.getElementById('board-quick-action');
      if (!host) return;

      if (!this.selectedKey || !this.state.board.cells[this.selectedKey]) {
        host.innerHTML = '';
        host.classList.remove('show');
        return;
      }

      const cell = this.state.board.cells[this.selectedKey];
      const meta = VIP.DATA.getItemMeta(cell.id);
      if (!meta) {
        host.innerHTML = '';
        host.classList.remove('show');
        return;
      }

      let btnHtml = '';
      if (meta.kind === 'item') {
        btnHtml = `<button class="quick-pill danger" id="btn-sell-item" title="${meta.name} 판매">🪙+${meta.price} 판매</button>`;
      } else if (meta.kind === 'energy') {
        btnHtml = `<button class="quick-pill energy" id="btn-use-energy" title="${meta.name} 사용">⚡+${meta.amount} 사용</button>`;
      } else if (meta.kind === 'generator') {
        const gLv = cell.genLevel || 1;
        const cfg = VIP.DATA.GENERATOR_UPGRADES[gLv];
        if (cfg && cfg.upgradeCost) {
          btnHtml = `<button class="quick-pill gold" id="btn-upgrade-gen" title="생성기 업그레이드">★${gLv + 1} 강화 (${cfg.upgradeCost}🪙)</button>`;
        }
      }

      if (!btnHtml) {
        host.innerHTML = '';
        host.classList.remove('show');
        return;
      }

      host.innerHTML = btnHtml;
      host.classList.add('show');

      const sellBtn = document.getElementById('btn-sell-item');
      if (sellBtn) sellBtn.addEventListener('click', () => this.sellSelectedItem());
      const useBtn = document.getElementById('btn-use-energy');
      if (useBtn) useBtn.addEventListener('click', () => this.consumeEnergyItem(this.selectedKey));
      const upBtn = document.getElementById('btn-upgrade-gen');
      if (upBtn) upBtn.addEventListener('click', () => this.upgradeSelectedGenerator());
    },

    renderGiftQueueBadge() {
      const btn = document.getElementById('btn-claim-gift');
      if (!btn) return;
      const len = this.state.giftQueue.length;
      if (len > 0) {
        btn.style.display = 'inline-flex';
        btn.textContent = `🎁 대기 보상 수령 (${len})`;
      } else {
        btn.style.display = 'none';
      }
    },

    // =========================================================
    // 7. 드레스룸 · 시크릿 갤러리 · 조합 도감 · 모바일 스토리 · 설정
    // =========================================================

    renderDressroomModal() {
      const hId = this.dressroomHeroine || this.state.activeHeroine;
      const hData = VIP.DATA.HEROINES[hId];
      const hState = this.state.heroines[hId];

      document.querySelectorAll('.dress-heroine-tab').forEach((b) => {
        b.classList.toggle('active', b.dataset.heroine === hId);
      });

      const preview = document.getElementById('dressroom-preview');
      if (preview) {
        this.renderPortraitInto(preview, hId, hState.equippedStage, { breathe: true });
      }

      const list = document.getElementById('dressroom-outfit-list');
      if (!list) return;

      list.innerHTML = hData.stages
        .map((st) => {
          const unlocked = hState.unlockedOutfits.includes(st.stage);
          const equipped = hState.equippedStage === st.stage;
          return `
            <div class="outfit-card ${unlocked ? 'unlocked' : 'locked'} ${equipped ? 'equipped' : ''}">
              <div class="outfit-card-head">
                <span class="outfit-stage-tag">STAGE ${st.stage}</span>
                ${equipped ? '<span class="equipped-pill">착용 중</span>' : unlocked ? '<span class="unlocked-pill">보유</span>' : '<span class="locked-pill">🔒 잠김</span>'}
              </div>
              <div class="outfit-card-title">${st.outfitName}</div>
              <div class="outfit-card-mood">${st.outfitMood}</div>
              <div class="outfit-card-footer">
                ${
                  unlocked
                    ? `<button class="btn-mini ${equipped ? 'btn-muted' : 'btn-gold'}" data-equip-heroine="${hId}" data-equip-stage="${st.stage}" ${equipped ? 'disabled' : ''}>
                         ${equipped ? '메인 적용됨' : '이 의상으로 갈아입기'}
                       </button>`
                    : `<span class="unlock-hint">${hData.name} Stage ${st.stage} 의뢰 완료 시 해금</span>`
                }
              </div>
            </div>
          `;
        })
        .join('');
    },

    equipOutfit(heroineId, stageNum) {
      const hState = this.state.heroines[heroineId];
      if (!hState || !hState.unlockedOutfits.includes(stageNum)) return;
      hState.equippedStage = stageNum;
      this.state.activeHeroine = heroineId;
      VIP.STORAGE.saveState(this.state);
      VIP.AUDIO.playStageUnlock();
      this.triggerHeroineGoldFlash();
      this.renderHeroinePanel();
      this.renderDressroomModal();
      this.showToast(`✨ ${VIP.DATA.HEROINES[heroineId].name} 의상이 변경되었습니다!`, 'gold');
    },

    renderGalleryModal() {
      const grid = document.getElementById('gallery-grid');
      if (!grid) return;

      const filter = this.galleryFilter || 'all';
      const cards = [];

      VIP.DATA.HEROINE_ORDER.forEach((hId) => {
        if (filter !== 'all' && filter !== hId) return;
        const hData = VIP.DATA.HEROINES[hId];
        const hState = this.state.heroines[hId];

        // 프롤로그 다시보기 카드
        cards.push(`
          <div class="gallery-card unlocked">
            <div class="gallery-thumb" data-thumb-heroine="${hId}" data-thumb-stage="1"></div>
            <div class="gallery-card-body">
              <div class="gallery-tag">${hData.name} · PROLOGUE</div>
              <div class="gallery-title">${VIP.STORY.STORIES[hId].prologue.title}</div>
              <div class="gallery-actions">
                <button class="btn-mini btn-outline" data-replay-h="${hId}" data-replay-c="prologue">스토리 다시보기</button>
              </div>
            </div>
          </div>
        `);

        // Stage 1~4 CG & 스토리
        hData.stages.forEach((st) => {
          const unlocked = hState.clearedStage >= st.stage;
          cards.push(`
            <div class="gallery-card ${unlocked ? 'unlocked' : 'locked'}">
              <div class="gallery-thumb ${unlocked ? '' : 'blurred'}" data-thumb-heroine="${hId}" data-thumb-stage="${st.stage}"></div>
              ${unlocked ? '' : '<div class="gallery-lock-overlay">🔒 Stage ' + st.stage + ' 완료 시 해금</div>'}
              <div class="gallery-card-body">
                <div class="gallery-tag">${hData.name} · STAGE ${st.stage}</div>
                <div class="gallery-title">${st.title}</div>
                <div class="gallery-sub">${st.outfitName}</div>
                <div class="gallery-actions">
                  ${
                    unlocked
                      ? `<button class="btn-mini btn-gold" data-zoom-h="${hId}" data-zoom-s="${st.stage}">확대 감상</button>
                         <button class="btn-mini btn-outline" data-replay-h="${hId}" data-replay-c="stage${st.stage}">다시보기</button>`
                      : `<span class="unlock-hint">미해금</span>`
                  }
                </div>
              </div>
            </div>
          `);
        });
      });

      // 히든 4인 일러스트 카드
      if (filter === 'all' || filter === 'hidden') {
        const unlocked = this.state.hiddenUnlocked;
        cards.push(`
          <div class="gallery-card hidden-gallery-card ${unlocked ? 'unlocked' : 'locked'}">
            <div class="gallery-thumb ${unlocked ? '' : 'blurred'}" data-thumb-heroine="hidden" data-thumb-stage="4"></div>
            ${unlocked ? '' : '<div class="gallery-lock-overlay">🔒 3인 Stage 4 완료 + 봉인된 기억의 크리스탈 납품</div>'}
            <div class="gallery-card-body">
              <div class="gallery-tag">HIDDEN · 4인 특별 일러스트</div>
              <div class="gallery-title">${VIP.DATA.HIDDEN_CHAPTER.title}</div>
              <div class="gallery-actions">
                ${
                  unlocked
                    ? `<button class="btn-mini btn-gold" data-zoom-h="hidden" data-zoom-s="4">확대 감상</button>
                       <button class="btn-mini btn-outline" data-replay-h="hidden" data-replay-c="finale">히든 스토리</button>`
                    : `<span class="unlock-hint">히든 봉인 중</span>`
                }
              </div>
            </div>
          </div>
        `);
      }

      grid.innerHTML = cards.join('');

      // 썸네일 자동 에셋 로드 적용
      grid.querySelectorAll('.gallery-thumb').forEach((el) => {
        this.renderPortraitInto(
          el,
          el.dataset.thumbHeroine,
          parseInt(el.dataset.thumbStage, 10),
          { compact: true }
        );
      });
    },

    openLightbox(heroineId, stageNum) {
      const lb = document.getElementById('gallery-lightbox');
      const stage = document.getElementById('lightbox-stage');
      const caption = document.getElementById('lightbox-caption');

      this.renderPortraitInto(stage, heroineId, stageNum, { breathe: true });
      if (heroineId === 'hidden') {
        caption.textContent = 'HIDDEN CHAPTER · 지하 시크릿 룸의 진실 (4인 특별 일러스트)';
      } else {
        const h = VIP.DATA.HEROINES[heroineId];
        const st = h.stages[stageNum - 1];
        caption.textContent = `${h.name} · Stage ${stageNum} — ${st.outfitName}`;
      }
      lb.classList.add('open');
    },

    renderCodexModal() {
      const body = document.getElementById('codex-body');
      if (!body) return;

      const crossHtml = `
        <div class="codex-section">
          <h4>✨ 크로스 머지 조합식 (Lv.4+ 해금)</h4>
          <div class="codex-recipe-grid">
            ${VIP.DATA.CROSS_RECIPES.slice(0, 3)
              .map((r) => {
                const ma = VIP.DATA.getItemMeta(r.a);
                const mb = VIP.DATA.getItemMeta(r.b);
                const mr = VIP.DATA.getItemMeta(r.result);
                return `
                  <div class="recipe-card">
                    <span>${ma.icon} ${ma.name}</span>
                    <span class="op">+</span>
                    <span>${mb.icon} ${mb.name}</span>
                    <span class="op">=</span>
                    <strong class="res">${mr.icon} ${mr.name}</strong>
                  </div>
                `;
              })
              .join('')}
            <div class="recipe-card hidden-recipe">
              <span>🔮 기억의 조각 3종 (시에나·아리아·셀린) 순차 합성</span>
              <span class="op">=</span>
              <strong class="res">💠 봉인된 기억의 크리스탈</strong>
            </div>
          </div>
        </div>
      `;

      const treesHtml = Object.values(VIP.DATA.ITEM_TREES)
        .map((tree) => {
          const unlocked = this.state.level >= tree.unlockLevel;
          return `
            <div class="codex-section ${unlocked ? '' : 'locked-tree'}">
              <h4>트리 ${tree.code} · ${tree.name} <small>(Lv.${tree.unlockLevel} 해금 · ${tree.maxLevel}단계)</small></h4>
              <div class="codex-chain">
                ${tree.items
                  .map((it) => {
                    const id = `${tree.id}_${it.lv}`;
                    const seen = this.state.discovered.includes(id);
                    const svgUrl = VIP.ICONS3D ? VIP.ICONS3D.getSvgDataUrl(id) : null;
                    return `
                      <div class="chain-node ${seen ? 'seen' : ''}">
                        <span class="chain-lv">Lv.${it.lv}</span>
                        <span class="chain-icon">${svgUrl ? `<img src="${svgUrl}" alt="" class="codex-3d-icon" />` : it.icon}</span>
                        <span class="chain-name">${it.name}</span>
                      </div>
                    `;
                  })
                  .join('<span class="chain-arrow">→</span>')}
              </div>
            </div>
          `;
        })
        .join('');

      body.innerHTML = crossHtml + treesHtml;
    },

    renderMobileStoryPane() {
      const pane = document.getElementById('mobile-story-pane');
      if (!pane) return;

      const hId = this.state.activeHeroine || 'sienna';
      const hData = VIP.DATA.HEROINES[hId];
      const hState = this.state.heroines[hId];

      const stageButtons = [
        `<button class="chapter-row unlocked" data-replay-h="${hId}" data-replay-c="prologue">
           <span>PROLOGUE</span><strong>${VIP.STORY.STORIES[hId].prologue.title}</strong><em>열람</em>
         </button>`
      ];

      hData.stages.forEach((st) => {
        const unlocked = hState.clearedStage >= st.stage;
        stageButtons.push(`
          <button class="chapter-row ${unlocked ? 'unlocked' : 'locked'}" ${unlocked ? `data-replay-h="${hId}" data-replay-c="stage${st.stage}"` : 'disabled'}>
            <span>STAGE ${st.stage}</span><strong>${st.title}</strong><em>${unlocked ? '다시보기' : '잠김'}</em>
          </button>
        `);
      });

      if (this.state.hiddenUnlocked) {
        stageButtons.push(`
          <button class="chapter-row unlocked hidden-row" data-replay-h="hidden" data-replay-c="finale">
            <span>HIDDEN</span><strong>${VIP.DATA.HIDDEN_CHAPTER.title}</strong><em>열람</em>
          </button>
        `);
      }

      pane.innerHTML = `
        <div class="mobile-story-hero-tabs">
          ${VIP.DATA.HEROINE_ORDER.map((id) => {
            const hd = VIP.DATA.HEROINES[id];
            const hs = this.state.heroines[id];
            return `<button class="heroine-tab-btn ${id === hId ? 'active' : ''}" data-heroine="${id}">${hd.name} <span class="tab-stage">S${hs.clearedStage}/4</span></button>`;
          }).join('')}
        </div>
        <div class="mobile-story-portrait" id="mobile-story-portrait"></div>
        <div class="mobile-story-meta">
          <h3>${hData.name} <small>${hData.subtitle}</small></h3>
          <p>${hData.quote}</p>
        </div>
        <div class="mobile-chapter-list">${stageButtons.join('')}</div>
      `;

      const mp = document.getElementById('mobile-story-portrait');
      this.renderPortraitInto(mp, hId, hState.equippedStage, { breathe: true });
    },

    renderSettingsModal() {
      const s = this.state.settings;
      const curTheme = s.theme || 'white';
      document.querySelectorAll('.theme-toggle-btn').forEach((btn) => {
        btn.classList.toggle('active', btn.dataset.themeChoice === curTheme);
      });
      const sfxChk = document.getElementById('opt-sfx');
      const bgmChk = document.getElementById('opt-bgm');
      const sfxVol = document.getElementById('opt-sfx-vol');
      const bgmVol = document.getElementById('opt-bgm-vol');
      const spdSel = document.getElementById('opt-text-speed');

      if (sfxChk) sfxChk.checked = !!s.sfxEnabled;
      if (bgmChk) bgmChk.checked = !!s.bgmEnabled;
      if (sfxVol) sfxVol.value = Math.round((s.sfxVolume ?? 0.7) * 100);
      if (bgmVol) bgmVol.value = Math.round((s.bgmVolume ?? 0.4) * 100);
      if (spdSel) spdSel.value = s.textSpeed || 'normal';
    },

    // =========================================================
    // 8. 모달 · 모바일 5탭 전환 · 이벤트 바인딩
    // =========================================================

    openModal(modalId) {
      VIP.AUDIO.playClick();
      if (modalId === 'dressroom-modal') this.renderDressroomModal();
      if (modalId === 'gallery-modal') {
        this.galleryFilter = 'all';
        document.querySelectorAll('.gallery-filter-btn').forEach((b) =>
          b.classList.toggle('active', b.dataset.filter === 'all')
        );
        this.renderGalleryModal();
      }
      if (modalId === 'codex-modal') this.renderCodexModal();
      if (modalId === 'settings-modal') this.renderSettingsModal();

      const el = document.getElementById(modalId);
      if (el) {
        el.classList.add('open');
        el.setAttribute('aria-hidden', 'false');
      }
    },

    closeAllModals() {
      document.querySelectorAll('.vip-modal:not(#story-modal)').forEach((m) => {
        m.classList.remove('open');
        m.setAttribute('aria-hidden', 'true');
      });
      const lb = document.getElementById('gallery-lightbox');
      if (lb) lb.classList.remove('open');

      // 모달(드레스룸·갤러리·설정) 닫힐 때 모바일 하단 탭 활성 상태도 머지 보드로 동기화
      if (
        this.activeMobileTab === 'dressroom' ||
        this.activeMobileTab === 'gallery' ||
        this.activeMobileTab === 'settings'
      ) {
        this.activeMobileTab = 'board';
        document.querySelectorAll('.mobile-nav-btn').forEach((b) => {
          b.classList.toggle('active', b.dataset.tab === 'board');
        });
      }
    },

    switchMobileTab(tab) {
      this.activeMobileTab = tab;
      document.querySelectorAll('.mobile-nav-btn').forEach((b) => {
        b.classList.toggle('active', b.dataset.tab === tab);
      });

      const storyPane = document.getElementById('mobile-story-pane');
      this.closeAllModals();

      if (tab === 'board') {
        storyPane.classList.remove('open');
        if (this.boardEngine) global.setTimeout(() => this.boardEngine.resize(), 60);
      } else if (tab === 'story') {
        this.renderMobileStoryPane();
        storyPane.classList.add('open');
      } else if (tab === 'dressroom') {
        storyPane.classList.remove('open');
        this.openModal('dressroom-modal');
      } else if (tab === 'gallery') {
        storyPane.classList.remove('open');
        this.openModal('gallery-modal');
      } else if (tab === 'settings') {
        storyPane.classList.remove('open');
        this.openModal('settings-modal');
      }
    },

    onSecondTick() {
      const gained = VIP.STORAGE.applyOfflineEnergyRegen(this.state);
      if (gained > 0) {
        VIP.STORAGE.saveState(this.state);
      }

      // 생성기 쿨타임 자동 만료 복원
      const now = Date.now();
      let genChanged = false;
      Object.values(this.state.board.cells).forEach((cell) => {
        if (cell && cell.id.startsWith('gen_') && cell.cooldownEnd && now >= cell.cooldownEnd) {
          const cfg = VIP.DATA.GENERATOR_UPGRADES[cell.genLevel || 1] || VIP.DATA.GENERATOR_UPGRADES[1];
          cell.cooldownEnd = 0;
          cell.charges = cfg.maxCharges;
          genChanged = true;
        }
      });
      if (genChanged) {
        VIP.STORAGE.saveState(this.state);
        this.renderSelectionBar();
      }

      this.renderTopResources();
    },

    freeRefillEnergy() {
      const maxEn = VIP.DATA.ENERGY_CONFIG.max;
      if (this.state.energy >= maxEn) {
        VIP.AUDIO.playClick();
        this.showToast(`⚡ 이미 충분한 에너지(${this.state.energy}/${maxEn})를 보유 중입니다.`, 'info');
        return;
      }
      this.state.energy = maxEn;
      this.state.lastEnergyTs = Date.now();
      VIP.STORAGE.saveState(this.state);
      VIP.AUDIO.playEnergy();
      this.renderTopResources();
      this.showToast(`⚡ 에너지가 ${maxEn}/${maxEn}으로 충전되었습니다!`, 'gold');
    },

    bindUIEvents() {
      // 히로인 탭 전환 (위임)
      document.addEventListener('click', (e) => {
        const hBtn = e.target.closest('.heroine-tab-btn');
        if (hBtn && hBtn.dataset.heroine) {
          this.selectHeroine(hBtn.dataset.heroine);
          if (this.activeMobileTab === 'story') this.renderMobileStoryPane();
          return;
        }

        // 스토리 의뢰 납품
        const storyDeliv = e.target.closest('[data-deliver-story]');
        if (storyDeliv && !storyDeliv.disabled) {
          this.deliverStoryOrder(storyDeliv.dataset.deliverStory);
          return;
        }

        // 라운지 의뢰 납품
        const loungeDeliv = e.target.closest('[data-deliver-lounge]');
        if (loungeDeliv && !loungeDeliv.disabled) {
          this.deliverLoungeOrder(loungeDeliv.dataset.deliverLounge);
          return;
        }

        // 드레스룸 히로인 탭
        const dressTab = e.target.closest('.dress-heroine-tab');
        if (dressTab) {
          VIP.AUDIO.playClick();
          this.dressroomHeroine = dressTab.dataset.heroine;
          this.renderDressroomModal();
          return;
        }

        // 의상 착용
        const equipBtn = e.target.closest('[data-equip-heroine]');
        if (equipBtn && !equipBtn.disabled) {
          this.equipOutfit(equipBtn.dataset.equipHeroine, parseInt(equipBtn.dataset.equipStage, 10));
          return;
        }

        // 갤러리 필터
        const galFilter = e.target.closest('.gallery-filter-btn');
        if (galFilter) {
          VIP.AUDIO.playClick();
          this.galleryFilter = galFilter.dataset.filter;
          document.querySelectorAll('.gallery-filter-btn').forEach((b) =>
            b.classList.toggle('active', b === galFilter)
          );
          this.renderGalleryModal();
          return;
        }

        // 갤러리 확대 감상
        const zoomBtn = e.target.closest('[data-zoom-h]');
        if (zoomBtn) {
          VIP.AUDIO.playClick();
          this.openLightbox(zoomBtn.dataset.zoomH, parseInt(zoomBtn.dataset.zoomS, 10));
          return;
        }

        // 스토리 다시보기
        const replayBtn = e.target.closest('[data-replay-h]');
        if (replayBtn && !replayBtn.disabled) {
          this.openStory(replayBtn.dataset.replayH, replayBtn.dataset.replayC);
          return;
        }

        // 모달 닫기 버튼
        const closeBtn = e.target.closest('[data-close-modal]');
        if (closeBtn) {
          VIP.AUDIO.playClick();
          this.closeAllModals();
          if (this.activeMobileTab !== 'board' && this.activeMobileTab !== 'story') {
            this.switchMobileTab('board');
          }
          return;
        }

        // 테마 전환 버튼 (화이트 / 다크)
        const themeBtn = e.target.closest('.theme-toggle-btn');
        if (themeBtn && themeBtn.dataset.themeChoice) {
          VIP.AUDIO.playClick();
          this.applyTheme(themeBtn.dataset.themeChoice, true);
          return;
        }

        // 모바일 5탭
        const mobTab = e.target.closest('.mobile-nav-btn');
        if (mobTab) {
          this.switchMobileTab(mobTab.dataset.tab);
        }
      });

      // 주요 버튼 바인딩
      document.getElementById('btn-refill-energy').addEventListener('click', () => this.freeRefillEnergy());
      const mobRefill = document.getElementById('mob-refill-energy');
      if (mobRefill) mobRefill.addEventListener('click', () => this.freeRefillEnergy());

      const btnAutoMerge = document.getElementById('btn-auto-merge');
      if (btnAutoMerge) btnAutoMerge.addEventListener('click', () => this.autoMergeAll());
      const mobAutoMerge = document.getElementById('mob-auto-merge');
      if (mobAutoMerge) mobAutoMerge.addEventListener('click', () => this.autoMergeAll());

      document.getElementById('btn-claim-gift').addEventListener('click', () => this.claimGiftItem());
      document.getElementById('btn-open-codex').addEventListener('click', () => this.openModal('codex-modal'));
      const mobCodex = document.getElementById('mob-open-codex');
      if (mobCodex) mobCodex.addEventListener('click', () => this.openModal('codex-modal'));
      document.getElementById('btn-open-settings').addEventListener('click', () => this.openModal('settings-modal'));
      document.getElementById('btn-open-dressroom').addEventListener('click', () => this.openModal('dressroom-modal'));
      document.getElementById('btn-open-gallery').addEventListener('click', () => this.openModal('gallery-modal'));
      document.getElementById('btn-open-prologue').addEventListener('click', () => {
        const hId = this.state.activeHeroine || 'sienna';
        this.state.heroines[hId].prologueSeen = true;
        VIP.STORAGE.saveState(this.state);
        this.openStory(hId, 'prologue');
      });
      document.getElementById('btn-open-hidden-story').addEventListener('click', () => {
        this.openStory('hidden', 'finale');
      });

      // 스토리 VN 컨트롤
      document.getElementById('vn-dialogue-box').addEventListener('click', () => this.advanceVn());
      document.getElementById('vn-auto-btn').addEventListener('click', (e) => {
        e.stopPropagation();
        this.toggleVnAuto();
      });
      document.getElementById('vn-log-btn').addEventListener('click', (e) => {
        e.stopPropagation();
        this.toggleVnLog();
      });
      document.getElementById('vn-log-close').addEventListener('click', (e) => {
        e.stopPropagation();
        document.getElementById('vn-log-panel').classList.remove('open');
      });
      document.getElementById('vn-skip-btn').addEventListener('click', (e) => {
        e.stopPropagation();
        VIP.AUDIO.playClick();
        this.closeStory();
      });

      // 라이트박스 닫기
      document.getElementById('lightbox-close').addEventListener('click', () => {
        document.getElementById('gallery-lightbox').classList.remove('open');
      });
      document.getElementById('gallery-lightbox').addEventListener('click', (e) => {
        if (e.target.id === 'gallery-lightbox') {
          e.currentTarget.classList.remove('open');
        }
      });

      // 설정창 오디오/속도 변경
      const syncAudioSetting = () => {
        this.state.settings.sfxEnabled = document.getElementById('opt-sfx').checked;
        this.state.settings.bgmEnabled = document.getElementById('opt-bgm').checked;
        this.state.settings.sfxVolume = parseInt(document.getElementById('opt-sfx-vol').value, 10) / 100;
        this.state.settings.bgmVolume = parseInt(document.getElementById('opt-bgm-vol').value, 10) / 100;
        this.state.settings.textSpeed = document.getElementById('opt-text-speed').value;
        VIP.AUDIO.applySettings(this.state.settings);
        VIP.STORAGE.saveState(this.state);
      };
      ['opt-sfx', 'opt-bgm', 'opt-sfx-vol', 'opt-bgm-vol', 'opt-text-speed'].forEach((id) => {
        document.getElementById(id).addEventListener('change', syncAudioSetting);
      });

      // 설정창 무료 에너지 충전
      document.getElementById('btn-settings-refill').addEventListener('click', () => this.freeRefillEnergy());

      // JSON 세이브 코드 복사/내보내기
      document.getElementById('btn-export-save').addEventListener('click', () => {
        const code = VIP.STORAGE.exportSaveCode(this.state);
        const ta = document.getElementById('save-code-textarea');
        ta.value = code;
        ta.select();
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(code).catch(() => {});
        }
        VIP.AUDIO.playClick();
        this.showToast('세이브 코드가 생성·복사되었습니다!', 'gold');
      });

      // JSON 세이브 코드 불러오기
      document.getElementById('btn-import-save').addEventListener('click', () => {
        const ta = document.getElementById('save-code-textarea');
        try {
          const restored = VIP.STORAGE.importSaveCode(ta.value);
          this.state = restored;
          this.ensureLoungeOrders();
          this.applyTheme(this.state.settings.theme || 'white', false);
          VIP.AUDIO.applySettings(this.state.settings);
          this.saveAndRefreshBoard(false);
          this.renderAll();
          VIP.AUDIO.playStageUnlock();
          this.showToast('세이브 데이터를 성공적으로 불러왔습니다!', 'gold');
          this.closeAllModals();
        } catch (err) {
          VIP.AUDIO.playError();
          this.showToast(err.message || '세이브 코드 형식이 올바르지 않습니다.', 'error');
        }
      });

      // 세이브 데이터 초기화
      document.getElementById('btn-reset-save').addEventListener('click', () => {
        if (!global.confirm('모든 진행 데이터(보드·스토리·의상·갤러리)를 초기화할까요?')) return;
        this.state = VIP.STORAGE.resetState();
        this.ensureLoungeOrders();
        this.selectedKey = null;
        this.applyTheme(this.state.settings.theme || 'white', false);
        this.saveAndRefreshBoard(false);
        this.renderAll();
        this.showToast('저장 데이터가 초기화되었습니다.', 'info');
        this.closeAllModals();
      });
    },

    /**
     * 하단 전용 단일 미니 알림 (누적 스택 금지 — 기존 메시지 즉시 교체 후 짧게 소멸)
     */
    showToast(msg, type, durationMs) {
      const wrap = document.getElementById('toast-container');
      if (!wrap) return;

      if (this._toastTimerId) {
        clearTimeout(this._toastTimerId);
        this._toastTimerId = null;
      }

      wrap.innerHTML = '';
      const t = document.createElement('div');
      t.className = `vip-toast ${type || 'info'}`;
      t.textContent = msg;
      wrap.appendChild(t);
      requestAnimationFrame(() => t.classList.add('show'));

      this._toastTimerId = global.setTimeout(() => {
        t.classList.remove('show');
        this._toastTimerId = global.setTimeout(() => {
          if (t.parentNode) t.remove();
        }, 220);
      }, durationMs || 2000);
    },

    escapeHtml(str) {
      return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
    }
  };

  VIP.APP = App;

  document.addEventListener('DOMContentLoaded', () => {
    App.init();
  });
})(window);
