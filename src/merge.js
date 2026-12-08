/**
 * VIP PENTHOUSE — PixiJS v8 WebGL 머지 보드 엔진
 * - 5×7 → 6×8 → 7×9 동적 확장 및 반응형 리사이징
 * - PC 마우스 & 모바일 터치 드래그 앤 드롭 머지 / 크로스 머지 / 스왑
 * - 생성기 탭 스폰·쿨타임·업그레이드, Lv.6+ & 크로스 머지 골드 오라, 스파크 파티클
 * - ./assets/items/{tree}_{lv}.png, cross_{key}.png 자동 로드 및 럭셔리 카드 폴백
 */
(function (global) {
  'use strict';

  const VIP = (global.VIP = global.VIP || {});

  class MergeBoardEngine {
    constructor(containerEl, callbacks) {
      this.container = containerEl;
      this.cb = callbacks || {};
      this.app = null;
      this.ready = false;

      // 보드 논리 상태 참조
      this.cols = 5;
      this.rows = 7;
      this.cells = {}; // key: "r,c" -> cellData
      this.playerLevel = 1;
      this.selectedKey = null;
      this.theme = 'white'; // 'white' | 'dark'

      // 레이아웃 지표 (불필요한 리사이즈/미세 흔들림 방지용 캐시 포함)
      this.tileSize = 64;
      this.gap = 5;
      this.offsetX = 0;
      this.offsetY = 0;
      this._lastW = 0;
      this._lastH = 0;
      this._lastCols = 0;
      this._lastRows = 0;

      // Pixi 레이어
      this.root = null;
      this.bgLayer = null;
      this.highlightLayer = null;
      this.itemLayer = null;
      this.auraLayer = null;
      this.fxLayer = null;
      this.dragLayer = null;

      // 아이템 디스플레이 노드 맵 ("r,c" -> { container, meta, cell, baseScale, bounceT, auraG, cooldownG })
      this.itemNodes = new Map();
      this.particles = [];
      this.rings = [];
      this.flightAnims = [];
      this.expandFlashes = [];
      this.elapsed = 0;

      // 텍스처 캐시 (itemId -> { tex, isReal })
      this.textureCache = new Map();
      this.texturePending = new Set();
      this.realAssetProbed = new Set();

      // 드래그 상태
      this.drag = {
        active: false,
        dragging: false,
        pointerId: null,
        fromKey: null,
        startX: 0,
        startY: 0,
        curX: 0,
        curY: 0,
        ghost: null,
        validTargets: new Set()
      };

      this._resizeObserver = null;
      this._boundPointerDown = this._onPointerDown.bind(this);
      this._boundPointerMove = this._onPointerMove.bind(this);
      this._boundPointerUp = this._onPointerUp.bind(this);
    }

    async init(initialState) {
      if (!global.PIXI) {
        throw new Error('PixiJS v8 라이브러리를 불러오지 못했습니다.');
      }

      this.cols = initialState.board.cols;
      this.rows = initialState.board.rows;
      this.cells = initialState.board.cells;
      this.playerLevel = initialState.level;
      this.theme = (initialState.settings && initialState.settings.theme) || 'white';

      const rect = this.container.getBoundingClientRect();
      const initW = Math.max(280, Math.floor(rect.width || 420));
      const initH = Math.max(340, Math.floor(rect.height || 560));

      this.app = new PIXI.Application();
      await this.app.init({
        width: initW,
        height: initH,
        backgroundAlpha: 0,
        antialias: true,
        resolution: Math.min(global.devicePixelRatio || 1, 2),
        autoDensity: true
      });

      const canvas = this.app.canvas;
      canvas.style.width = '100%';
      canvas.style.height = '100%';
      canvas.style.display = 'block';
      canvas.style.touchAction = 'none';
      canvas.style.userSelect = 'none';
      this.container.innerHTML = '';
      this.container.appendChild(canvas);

      // 레이어 구성
      this.root = new PIXI.Container();
      this.bgLayer = new PIXI.Container();
      this.highlightLayer = new PIXI.Container();
      this.auraLayer = new PIXI.Container();
      this.itemLayer = new PIXI.Container();
      this.fxLayer = new PIXI.Container();
      this.dragLayer = new PIXI.Container();

      this.root.addChild(
        this.bgLayer,
        this.highlightLayer,
        this.auraLayer,
        this.itemLayer,
        this.fxLayer,
        this.dragLayer
      );
      this.app.stage.addChild(this.root);

      // 통합 포인터 이벤트 (PC 마우스 + 모바일 터치)
      canvas.addEventListener('pointerdown', this._boundPointerDown);
      canvas.addEventListener('pointermove', this._boundPointerMove);
      canvas.addEventListener('pointerup', this._boundPointerUp);
      canvas.addEventListener('pointercancel', this._boundPointerUp);

      // 리사이즈 감시
      if (typeof ResizeObserver !== 'undefined') {
        this._resizeObserver = new ResizeObserver(() => this.resize());
        this._resizeObserver.observe(this.container);
      }
      global.addEventListener('resize', () => this.resize());

      this.ready = true;
      this.resize();
      // 모든 2.5D/3D 내장 텍스처를 먼저 프리워밍하여 이모지 깜빡임/색상 튐 원천 제거
      await this._preloadCore3DTextures(initialState);
      this.syncState(initialState, false);

      // 메인 WebGL 애니메이션 루프
      this.app.ticker.add((ticker) => {
        const dt = Math.min(0.05, (ticker.deltaMS || 16.6) / 1000);
        this._tick(dt);
      });
    }

    /**
     * 컨테이너 크기 변화에 따른 보드 타일 자동 계산 및 리렌더
     * (동일 크기·그리드일 때는 재계산 생략하여 미세 흔들림 방지)
     */
    resize(force) {
      if (!this.ready || !this.app) return;
      const rect = this.container.getBoundingClientRect();
      const w = Math.max(260, Math.floor(rect.width));
      const h = Math.max(300, Math.floor(rect.height));
      if (w <= 0 || h <= 0) return;

      if (
        !force &&
        Math.abs(w - this._lastW) <= 1 &&
        Math.abs(h - this._lastH) <= 1 &&
        this.cols === this._lastCols &&
        this.rows === this._lastRows
      ) {
        return;
      }
      this._lastW = w;
      this._lastH = h;
      this._lastCols = this.cols;
      this._lastRows = this.rows;

      this.app.renderer.resize(w, h);

      const pad = w < 480 ? 6 : 8;
      const availW = w - pad * 2;
      const availH = h - pad * 2;
      this.gap = this.cols >= 7 ? 3 : 4;

      const tileW = (availW - this.gap * (this.cols - 1)) / this.cols;
      const tileH = (availH - this.gap * (this.rows - 1)) / this.rows;
      this.tileSize = Math.max(34, Math.floor(Math.min(tileW, tileH)));

      const gridW = this.cols * this.tileSize + (this.cols - 1) * this.gap;
      const gridH = this.rows * this.tileSize + (this.rows - 1) * this.gap;

      this.offsetX = Math.floor((w - gridW) / 2);
      // 세로 여백이 넉넉할 때 보드를 상단 의뢰와 가깝게 균형 배치 (하단 플로팅 버튼·알림 여유 공간 확보)
      this.offsetY = Math.max(8, Math.floor((h - gridH) * (h - gridH > 70 ? 0.36 : 0.5)));

      this._drawBoardGrid();
      this._rebuildItems();
      this._drawHighlights();
    }

    /**
     * 외부 게임 상태와 보드 동기화 (보드 확장 감지 포함)
     */
    syncState(state, triggerExpandAnim) {
      const prevCols = this.cols;
      const prevRows = this.rows;

      this.cols = state.board.cols;
      this.rows = state.board.rows;
      this.cells = state.board.cells;
      this.playerLevel = state.level;

      if (!this.ready) return;

      if (prevCols !== this.cols || prevRows !== this.rows) {
        this.resize(true);
        if (triggerExpandAnim) {
          this.playBoardExpansionEffect(prevCols, prevRows, this.cols, this.rows);
        }
      } else {
        this._rebuildItems();
        this._drawHighlights();
      }
    }

    setSelectedKey(key) {
      this.selectedKey = key;
      if (this.ready) this._drawHighlights();
    }

    /**
     * 화이트 / 다크 테마 전환 시 보드 팔레트 즉시 리렌더
     */
    setTheme(theme) {
      this.theme = theme === 'dark' ? 'dark' : 'white';
      if (this.ready) {
        this._drawBoardGrid();
        this._drawHighlights();
      }
    }

    /**
     * 특정 셀 (r, c)의 보드 내부 중심 좌표
     */
    getCellCenter(r, c) {
      return {
        x: this.offsetX + c * (this.tileSize + this.gap) + this.tileSize / 2,
        y: this.offsetY + r * (this.tileSize + this.gap) + this.tileSize / 2
      };
    }

    /**
     * 특정 셀 (r, c)의 뷰포트 기준 화면 좌표 (하트 궤적 파티클 발사 지점)
     */
    getCellScreenCenter(r, c) {
      if (!this.app) return { x: global.innerWidth / 2, y: global.innerHeight / 2 };
      const rect = this.app.canvas.getBoundingClientRect();
      const local = this.getCellCenter(r, c);
      return {
        x: rect.left + local.x,
        y: rect.top + local.y
      };
    }

    /**
     * 캔버스 내부 좌표 -> 셀 키 ("r,c") 변환
     */
    pointToCell(x, y) {
      const rx = x - this.offsetX;
      const ry = y - this.offsetY;
      if (rx < 0 || ry < 0) return null;
      const step = this.tileSize + this.gap;
      const c = Math.floor(rx / step);
      const r = Math.floor(ry / step);
      if (r < 0 || r >= this.rows || c < 0 || c >= this.cols) return null;
      return { r, c, key: `${r},${c}` };
    }

    /**
     * 클린 체커보드 그리드 배경 렌더링 (화이트/다크 테마 대응)
     */
    _drawBoardGrid() {
      this.bgLayer.removeChildren();

      const gridW = this.cols * this.tileSize + (this.cols - 1) * this.gap;
      const gridH = this.rows * this.tileSize + (this.rows - 1) * this.gap;
      const isWhite = this.theme !== 'dark';

      // 외곽 입체 베벨 프레임 (화이트: 깔끔한 블루-펄 프레임 / 다크: 다크 골드 프레임)
      const frame = new PIXI.Graphics();
      const pad = 7;
      if (isWhite) {
        frame
          .roundRect(this.offsetX - pad, this.offsetY - pad + 3, gridW + pad * 2, gridH + pad * 2, 18)
          .fill({ color: 0x3b6cb7, alpha: 0.22 });
        frame
          .roundRect(this.offsetX - pad, this.offsetY - pad, gridW + pad * 2, gridH + pad * 2, 18)
          .fill({ color: 0xd9e8fc, alpha: 0.98 })
          .stroke({ color: 0x568fe8, width: 3.2, alpha: 0.92 });
      } else {
        frame
          .roundRect(this.offsetX - pad, this.offsetY - pad, gridW + pad * 2, gridH + pad * 2, 16)
          .fill({ color: 0x0f0a12, alpha: 0.82 })
          .stroke({ color: 0xd4af37, width: 1.8, alpha: 0.5 });
      }
      this.bgLayer.addChild(frame);

      // 개별 체커보드 타일
      const g = new PIXI.Graphics();
      const radius = Math.max(8, Math.floor(this.tileSize * 0.18));
      for (let r = 0; r < this.rows; r++) {
        for (let c = 0; c < this.cols; c++) {
          const x = this.offsetX + c * (this.tileSize + this.gap);
          const y = this.offsetY + r * (this.tileSize + this.gap);
          const isAlt = (r + c) % 2 === 0;
          if (isWhite) {
            g.roundRect(x, y, this.tileSize, this.tileSize, radius)
              .fill({ color: isAlt ? 0xf6faff : 0xe4effc, alpha: 1 })
              .stroke({ color: 0xc5daf7, width: 1, alpha: 0.75 });
          } else {
            g.roundRect(x, y, this.tileSize, this.tileSize, radius)
              .fill({ color: isAlt ? 0x1a121d : 0x231828, alpha: 0.94 })
              .stroke({ color: 0xd4af37, width: 0.8, alpha: 0.14 });
          }
        }
      }
      this.bgLayer.addChild(g);
    }

    /**
     * 선택 셀 및 드래그 합성 가능 대상 하이라이트 렌더링
     */
    _drawHighlights() {
      this.highlightLayer.removeChildren();
      const radius = Math.max(8, Math.floor(this.tileSize * 0.18));
      const isWhite = this.theme !== 'dark';

      // 선택된 셀 강조
      if (this.selectedKey && this.cells[this.selectedKey]) {
        const [r, c] = this.selectedKey.split(',').map(Number);
        if (r < this.rows && c < this.cols) {
          const x = this.offsetX + c * (this.tileSize + this.gap);
          const y = this.offsetY + r * (this.tileSize + this.gap);
          const sel = new PIXI.Graphics();
          sel
            .roundRect(x - 1, y - 1, this.tileSize + 2, this.tileSize + 2, radius + 1)
            .fill({ color: isWhite ? 0x568fe8 : 0xd4af37, alpha: isWhite ? 0.18 : 0.14 })
            .stroke({ color: isWhite ? 0x3b82f6 : 0xf7d87c, width: 2.5, alpha: 0.95 });
          this.highlightLayer.addChild(sel);
        }
      }

      // 드래그 중 합성 가능 타겟 강조
      if (this.drag.dragging && this.drag.validTargets.size > 0) {
        const g = new PIXI.Graphics();
        this.drag.validTargets.forEach((tKey) => {
          const [r, c] = tKey.split(',').map(Number);
          const x = this.offsetX + c * (this.tileSize + this.gap);
          const y = this.offsetY + r * (this.tileSize + this.gap);
          g.roundRect(x - 1.5, y - 1.5, this.tileSize + 3, this.tileSize + 3, radius + 2)
            .fill({ color: isWhite ? 0x34d399 : 0xffd76b, alpha: 0.24 })
            .stroke({ color: isWhite ? 0x10b981 : 0xffe48f, width: 2.8, alpha: 0.98 });
        });
        this.highlightLayer.addChild(g);
      }
    }

    /**
     * 시작 시 보드 위 아이템 및 핵심 3D SVG 텍스처를 즉시 프리로드
     * (네트워크 404 대기 중 플랫 이모지가 잠깐 보였다가 색이 바뀌며 3D로 교체되는 현상 완전 제거)
     */
    async _preloadCore3DTextures(state) {
      if (!VIP.ICONS3D) return;
      const ids = new Set();
      // 현재 보드 위 모든 아이템
      Object.values((state && state.board && state.board.cells) || {}).forEach((c) => {
        if (c && c.id) ids.add(c.id);
      });
      // 전체 트리 1~3단계 + 생성기 + 에너지 프리로드
      Object.keys(VIP.DATA.ITEM_TREES).forEach((t) => {
        ids.add(`gen_${t}`);
        ids.add(`${t}_1`);
        ids.add(`${t}_2`);
        ids.add(`${t}_3`);
      });
      ids.add('energy_1');
      ids.add('energy_2');
      ids.add('energy_3');

      await Promise.all(
        Array.from(ids).map(async (id) => {
          const img = await VIP.ICONS3D.load3DImage(id);
          if (img && !this.textureCache.has(id)) {
            try {
              this.textureCache.set(id, { tex: PIXI.Texture.from(img), isReal: false });
            } catch (_) {}
          }
        })
      );
    }

    /**
     * 아이템 텍스처 즉시 확보 + 백그라운드 실사 에셋 프로브
     * - 1단계: 내장 2.5D/3D SVG를 즉시 로드 (네트워크 지연 0ms, 이모지 플래시/색상 변조 방지)
     * - 2단계: ./assets/items/ 실사 PNG·WebP가 실제로 존재할 때만 조용히 고해상도 교체
     */
    _ensureItemTexture(meta) {
      if (!meta) return null;
      const cacheKey = meta.id;
      const existing = this.textureCache.get(cacheKey);

      // 실사 PNG/WebP는 백그라운드에서 1회만 조용히 확인 (있을 때만 교체, 404 시 기존 3D 유지)
      if (meta.assetBase && !this.realAssetProbed.has(cacheKey)) {
        this.realAssetProbed.add(cacheKey);
        VIP.DATA.probeImageAsset(meta.assetBase).then((res) => {
          if (res && res.img) {
            try {
              const tex = PIXI.Texture.from(res.img);
              this.textureCache.set(cacheKey, { tex, isReal: true });
              if (this.ready) this._swapTextureInPlace(cacheKey);
            } catch (_) {}
          }
        });
      }

      if (existing) return existing;

      if (!this.texturePending.has(cacheKey) && VIP.ICONS3D) {
        this.texturePending.add(cacheKey);
        VIP.ICONS3D.load3DImage(cacheKey).then((img) => {
          this.texturePending.delete(cacheKey);
          if (img && !this.textureCache.has(cacheKey)) {
            try {
              this.textureCache.set(cacheKey, { tex: PIXI.Texture.from(img), isReal: false });
              if (this.ready) this._swapTextureInPlace(cacheKey);
            } catch (_) {}
          }
        });
      }
      return null;
    }

    /**
     * 진행 중인 비행/바운스 애니메이션을 끊지 않고 해당 아이템 노드만 조용히 텍스처 갱신
     */
    _swapTextureInPlace(itemId) {
      let needRebuild = false;
      this.itemNodes.forEach((node) => {
        if (node.cell && node.cell.id === itemId) needRebuild = true;
      });
      if (!needRebuild) return;

      // 현재 진행 중인 애니메이션 상태 보존 후 노드만 갱신
      const savedAnims = new Map();
      this.itemNodes.forEach((node, key) => {
        if (node.bounceT > 0) {
          savedAnims.set(key, {
            bounceT: node.bounceT,
            bounceDur: node.bounceDur,
            bounceAmp: node.bounceAmp
          });
        }
      });
      this._rebuildItems();
      savedAnims.forEach((anim, key) => {
        const n = this.itemNodes.get(key);
        if (n) {
          n.bounceT = anim.bounceT;
          n.bounceDur = anim.bounceDur;
          n.bounceAmp = anim.bounceAmp;
        }
      });
    }

    /**
     * 클린 2.5D/3D 아이템 오브젝트 생성
     * - 네모 카드 박스 및 텍스트 라벨(Lv.1, A, B, A생성 등) 완전 제거
     * - 순수 입체 오브젝트 이미지만 크게 표시
     */
    _createItemDisplay(cell, isGhost) {
      const meta = VIP.DATA.getItemMeta(cell.id);
      if (!meta) return null;

      const cont = new PIXI.Container();
      const s = this.tileSize;
      const isGen = meta.kind === 'generator';

      const texEntry = this._ensureItemTexture(meta);
      if (texEntry && texEntry.tex) {
        // 사용자 커스텀 실사 PNG가 교체 투입된 경우에도 네모 틀 없이 부드러운 바닥 그림자만 추가
        if (texEntry.isReal) {
          const sh = new PIXI.Graphics();
          sh.ellipse(0, s * 0.34, s * 0.32, s * 0.1).fill({ color: 0x162238, alpha: 0.28 });
          cont.addChild(sh);
        }

        const spr = new PIXI.Sprite(texEntry.tex);
        spr.anchor.set(0.5);
        const maxDim = s * (isGen ? 0.95 : 0.92);
        const scale = Math.min(maxDim / (texEntry.tex.width || 128), maxDim / (texEntry.tex.height || 128));
        spr.scale.set(scale);
        cont.addChild(spr);
      } else {
        // 텍스처 로딩 직전 1프레임 폴백 (네모 박스 없이 바닥 그림자 + 심볼만)
        const sh = new PIXI.Graphics();
        sh.ellipse(0, s * 0.32, s * 0.28, s * 0.09).fill({ color: 0x162238, alpha: 0.25 });
        cont.addChild(sh);

        const iconTxt = new PIXI.Text({
          text: meta.icon || '✨',
          style: {
            fontFamily: 'Segoe UI Emoji, Apple Color Emoji, Noto Color Emoji, sans-serif',
            fontSize: Math.max(22, Math.floor(s * 0.58)),
            align: 'center'
          }
        });
        iconTxt.anchor.set(0.5);
        cont.addChild(iconTxt);
      }

      // 생성기 쿨타임 오버레이 (재충전 중일 때만 깔끔한 원형 오버레이 표시)
      let cooldownG = null;
      let cooldownTxt = null;
      if (isGen && !isGhost) {
        cooldownG = new PIXI.Graphics();
        cont.addChild(cooldownG);
        cooldownTxt = new PIXI.Text({
          text: '',
          style: {
            fontFamily: 'Pretendard, sans-serif',
            fontSize: Math.max(11, Math.floor(s * 0.23)),
            fontWeight: '800',
            fill: '#ffffff'
          }
        });
        cooldownTxt.anchor.set(0.5);
        cont.addChild(cooldownTxt);
      }

      return { cont, meta, cooldownG, cooldownTxt };
    }

    /**
     * 전체 보드 아이템 디스플레이 재구축
     */
    _rebuildItems() {
      this.itemLayer.removeChildren();
      this.auraLayer.removeChildren();
      this.itemNodes.clear();

      Object.keys(this.cells).forEach((key) => {
        const cell = this.cells[key];
        if (!cell) return;
        const [r, c] = key.split(',').map(Number);
        if (r >= this.rows || c >= this.cols) return;

        const built = this._createItemDisplay(cell, false);
        if (!built) return;

        const center = this.getCellCenter(r, c);
        built.cont.x = center.x;
        built.cont.y = center.y;
        this.itemLayer.addChild(built.cont);

        // 생성기 · Lv.6+ · 크로스 머지 / 조각 지속 오라 생성 (생성기는 고유 골드 맥동으로 즉각 식별)
        let auraG = null;
        if (built.meta.kind === 'generator' || built.meta.hasAura || built.meta.isCross || built.meta.isFragment) {
          auraG = new PIXI.Graphics();
          auraG.x = center.x;
          auraG.y = center.y;
          this.auraLayer.addChild(auraG);
        }

        this.itemNodes.set(key, {
          key,
          r,
          c,
          cell,
          meta: built.meta,
          cont: built.cont,
          cooldownG: built.cooldownG,
          cooldownTxt: built.cooldownTxt,
          auraG,
          bounceT: 0,
          bounceDur: 0.38,
          bounceAmp: 0
        });
      });

      // 드래그 중 원본 셀 숨김 유지
      if (this.drag.dragging && this.drag.fromKey) {
        const src = this.itemNodes.get(this.drag.fromKey);
        if (src) src.cont.alpha = 0.28;
      }
    }

    /**
     * 스폰 포물선 비행 연출
     */
    playSpawnAnimation(fromKey, toKey) {
      if (!this.ready) return;
      const [fr, fc] = fromKey.split(',').map(Number);
      const [tr, tc] = toKey.split(',').map(Number);
      const start = this.getCellCenter(fr, fc);
      const end = this.getCellCenter(tr, tc);

      // 생성기 눌림 바운스
      const genNode = this.itemNodes.get(fromKey);
      if (genNode) {
        genNode.bounceT = 0.24;
        genNode.bounceDur = 0.24;
        genNode.bounceAmp = 0.2;
      }

      // 도착 노드 비행 등록
      const targetNode = this.itemNodes.get(toKey);
      if (targetNode) {
        targetNode.cont.x = start.x;
        targetNode.cont.y = start.y;
        targetNode.cont.scale.set(0.5);
        this.flightAnims.push({
          key: toKey,
          sx: start.x,
          sy: start.y,
          ex: end.x,
          ey: end.y,
          t: 0,
          dur: 0.22
        });
      }

      this._emitParticles(end.x, end.y, 8, 0xf7d87c, 90);
    }

    /**
     * 합성 시 글로우 링 + 탄성 바운스 + 스파크 파티클 폭발
     */
    playMergeEffect(targetKey, isCross, accentColor) {
      if (!this.ready) return;
      const [r, c] = targetKey.split(',').map(Number);
      const center = this.getCellCenter(r, c);
      const node = this.itemNodes.get(targetKey);
      if (node) {
        const bDur = isCross ? 0.52 : 0.36;
        node.bounceT = bDur;
        node.bounceDur = bDur;
        node.bounceAmp = isCross ? 0.38 : 0.26;
      }

      const color = accentColor || (isCross ? 0xffd76a : 0xf4c47a);
      this.rings.push({
        x: center.x,
        y: center.y,
        r: this.tileSize * 0.25,
        maxR: this.tileSize * (isCross ? 1.85 : 1.05),
        color,
        life: 0,
        dur: isCross ? 0.65 : 0.38,
        width: isCross ? 4 : 2.5
      });

      if (isCross) {
        this.rings.push({
          x: center.x,
          y: center.y,
          r: this.tileSize * 0.1,
          maxR: this.tileSize * 1.4,
          color: 0xff5e8a,
          life: 0,
          dur: 0.52,
          width: 3
        });
      }

      this._emitParticles(center.x, center.y, isCross ? 32 : 16, color, isCross ? 220 : 135);
      if (isCross) {
        this._emitParticles(center.x, center.y, 18, 0xffffff, 170);
      }
    }

    /**
     * 보드 확장(5×7 → 6×8 → 7×9) 신규 행·열 해금 광원 연출
     */
    playBoardExpansionEffect(oldCols, oldRows, newCols, newRows) {
      if (!this.ready) return;
      for (let r = 0; r < newRows; r++) {
        for (let c = 0; c < newCols; c++) {
          if (r >= oldRows || c >= oldCols) {
            const center = this.getCellCenter(r, c);
            this.expandFlashes.push({
              x: center.x,
              y: center.y,
              delay: (r + c) * 0.03,
              life: 0,
              dur: 0.85
            });
            this._emitParticles(center.x, center.y, 5, 0xffdf7a, 95);
          }
        }
      }
    }

    _emitParticles(x, y, count, color, speed) {
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.5;
        const spd = speed * (0.45 + Math.random() * 0.75);
        this.particles.push({
          x,
          y,
          vx: Math.cos(angle) * spd,
          vy: Math.sin(angle) * spd,
          size: 2 + Math.random() * 3.2,
          color,
          life: 0,
          dur: 0.35 + Math.random() * 0.35
        });
      }
    }

    /**
     * 프레임 단위 WebGL 애니메이션 업데이트
     */
    _tick(dt) {
      this.elapsed += dt;
      const now = Date.now();
      const s = this.tileSize - 6;

      // 1. 아이템 바운스 / 생성기 쿨타임 / Lv.6+ & 크로스 골드 오라
      this.itemNodes.forEach((node) => {
        if (node.bounceT > 0) {
          node.bounceT = Math.max(0, node.bounceT - dt);
          const dur = node.bounceDur || 0.38;
          const p = Math.min(1, Math.max(0, 1 - node.bounceT / dur));
          const decay = node.bounceT / dur;
          const sc = 1 + Math.sin(p * Math.PI * 2) * node.bounceAmp * decay;
          node.cont.scale.set(Math.max(0.75, sc));
        } else {
          node.cont.scale.set(1);
        }

        // 생성기 / Lv.6+ / 크로스 머지 은은한 바닥 원형 빛 (네모 테두리 없이 깔끔하게)
        if (node.auraG) {
          const pulse = 0.5 + 0.5 * Math.sin(this.elapsed * 3.2 + node.r + node.c);
          node.auraG.clear();
          if (node.meta.kind === 'generator') {
            const rad = this.tileSize * (0.4 + pulse * 0.05);
            node.auraG.circle(0, 2, rad).fill({ color: 0xffd24c, alpha: 0.14 + pulse * 0.14 });
          } else {
            const radius = this.tileSize * (0.42 + pulse * 0.06);
            const auraColor = node.meta.isCross ? 0xffc83b : node.meta.isFragment ? 0xc066ff : 0xf5b942;
            node.auraG.circle(0, 0, radius).fill({ color: auraColor, alpha: 0.14 + pulse * 0.12 });

            const orbA = this.elapsed * 2.2 + node.r * 1.1;
            const ox = Math.cos(orbA) * (this.tileSize * 0.36);
            const oy = Math.sin(orbA) * (this.tileSize * 0.36);
            node.auraG.circle(ox, oy, 2.6).fill({ color: 0xffffff, alpha: 0.85 });
          }
        }

        // 생성기 쿨타임 오버레이 (원형 반투명 뱃지)
        if (node.cooldownG && node.cell.cooldownEnd) {
          const rem = node.cell.cooldownEnd - now;
          node.cooldownG.clear();
          if (rem > 0) {
            node.cooldownG.circle(0, 0, this.tileSize * 0.34).fill({ color: 0x0f172a, alpha: 0.72 });
            node.cooldownTxt.text = `${Math.ceil(rem / 1000)}s`;
            node.cooldownTxt.visible = true;
          } else {
            node.cooldownTxt.visible = false;
          }
        } else if (node.cooldownTxt) {
          node.cooldownTxt.visible = false;
        }
      });

      // 2. 스폰 비행 애니메이션
      for (let i = this.flightAnims.length - 1; i >= 0; i--) {
        const f = this.flightAnims[i];
        f.t += dt;
        const p = Math.min(1, f.t / f.dur);
        const ease = 1 - Math.pow(1 - p, 3);
        const node = this.itemNodes.get(f.key);
        if (node) {
          const arc = Math.sin(p * Math.PI) * 26;
          node.cont.x = f.sx + (f.ex - f.sx) * ease;
          node.cont.y = f.sy + (f.ey - f.sy) * ease - arc;
          node.cont.scale.set(0.5 + 0.5 * ease);
        }
        if (p >= 1) {
          if (node) {
            node.cont.x = f.ex;
            node.cont.y = f.ey;
            node.bounceT = 0.24;
            node.bounceDur = 0.24;
            node.bounceAmp = 0.18;
          }
          this.flightAnims.splice(i, 1);
        }
      }

      // 3. FX 레이어 (링, 파티클, 확장 플래시)
      this.fxLayer.removeChildren();
      if (this.rings.length || this.particles.length || this.expandFlashes.length) {
        const fx = new PIXI.Graphics();

        // 보드 확장 플래시
        for (let i = this.expandFlashes.length - 1; i >= 0; i--) {
          const ef = this.expandFlashes[i];
          if (ef.delay > 0) {
            ef.delay -= dt;
            continue;
          }
          ef.life += dt;
          const p = ef.life / ef.dur;
          if (p >= 1) {
            this.expandFlashes.splice(i, 1);
            continue;
          }
          const alpha = Math.sin(p * Math.PI) * 0.65;
          const half = this.tileSize / 2;
          fx.roundRect(ef.x - half, ef.y - half, this.tileSize, this.tileSize, 8)
            .fill({ color: 0xffdf7a, alpha: alpha * 0.45 })
            .stroke({ color: 0xffe89c, width: 2.2, alpha });
        }

        // 확장 링
        for (let i = this.rings.length - 1; i >= 0; i--) {
          const rg = this.rings[i];
          rg.life += dt;
          const p = rg.life / rg.dur;
          if (p >= 1) {
            this.rings.splice(i, 1);
            continue;
          }
          const ease = 1 - Math.pow(1 - p, 2);
          const curR = rg.r + (rg.maxR - rg.r) * ease;
          fx.circle(rg.x, rg.y, curR).stroke({
            color: rg.color,
            width: rg.width * (1 - p * 0.5),
            alpha: (1 - p) * 0.9
          });
        }

        // 스파크 파티클
        for (let i = this.particles.length - 1; i >= 0; i--) {
          const pt = this.particles[i];
          pt.life += dt;
          if (pt.life >= pt.dur) {
            this.particles.splice(i, 1);
            continue;
          }
          pt.x += pt.vx * dt;
          pt.y += pt.vy * dt;
          pt.vx *= 0.93;
          pt.vy *= 0.93;
          const alpha = 1 - pt.life / pt.dur;
          fx.circle(pt.x, pt.y, pt.size * alpha).fill({ color: pt.color, alpha });
        }

        this.fxLayer.addChild(fx);
      }
    }

    /**
     * 포인터 입력 처리 (PC 마우스 & 모바일 터치 공용)
     */
    _getLocalPos(e) {
      const rect = this.app.canvas.getBoundingClientRect();
      return {
        x: e.clientX - rect.left,
        y: e.clientY - rect.top
      };
    }

    _onPointerDown(e) {
      if (!this.ready) return;
      VIP.AUDIO.unlockOnGesture();

      const pos = this._getLocalPos(e);
      const hit = this.pointToCell(pos.x, pos.y);
      if (!hit || !this.cells[hit.key]) {
        this.selectedKey = null;
        this._drawHighlights();
        if (this.cb.onSelect) this.cb.onSelect(null);
        return;
      }

      try {
        this.app.canvas.setPointerCapture(e.pointerId);
      } catch (_) {}

      this.drag.active = true;
      this.drag.dragging = false;
      this.drag.pointerId = e.pointerId;
      this.drag.fromKey = hit.key;
      this.drag.startX = pos.x;
      this.drag.startY = pos.y;
      this.drag.curX = pos.x;
      this.drag.curY = pos.y;
      this.drag.validTargets.clear();

      this.selectedKey = hit.key;
      this._drawHighlights();
      if (this.cb.onSelect) this.cb.onSelect(hit.key);
    }

    _onPointerMove(e) {
      const pos = this._getLocalPos(e);
      if (!this.drag.active) {
        const hit = this.pointToCell(pos.x, pos.y);
        this.app.canvas.style.cursor = hit && this.cells[hit.key] ? 'grab' : 'default';
        return;
      }
      if (e.pointerId !== this.drag.pointerId) return;
      this.drag.curX = pos.x;
      this.drag.curY = pos.y;

      const dist = Math.hypot(pos.x - this.drag.startX, pos.y - this.drag.startY);
      const dragThreshold = e.pointerType === 'touch' ? 12 : 8;
      if (!this.drag.dragging && dist > dragThreshold) {
        this._startDragGhost();
      }

      if (this.drag.dragging && this.drag.ghost) {
        this.drag.ghost.x = pos.x;
        this.drag.ghost.y = pos.y;
      }
    }

    _startDragGhost() {
      const cell = this.cells[this.drag.fromKey];
      if (!cell) return;

      this.drag.dragging = true;
      this.app.canvas.style.cursor = 'grabbing';
      const srcNode = this.itemNodes.get(this.drag.fromKey);
      if (srcNode) srcNode.cont.alpha = 0.28;

      const built = this._createItemDisplay(cell, true);
      if (built) {
        built.cont.x = this.drag.curX;
        built.cont.y = this.drag.curY;
        built.cont.scale.set(1.14);
        this.dragLayer.removeChildren();
        this.dragLayer.addChild(built.cont);
        this.drag.ghost = built.cont;
      }

      // 합성 가능한 모든 셀 계산하여 골드 하이라이트
      this.drag.validTargets.clear();
      Object.keys(this.cells).forEach((k) => {
        if (k === this.drag.fromKey) return;
        const other = this.cells[k];
        if (!other) return;
        const res = VIP.DATA.getMergeResult(cell.id, other.id, this.playerLevel);
        if (res && !res.locked) {
          this.drag.validTargets.add(k);
        }
      });
      this._drawHighlights();
    }

    _onPointerUp(e) {
      if (!this.drag.active || e.pointerId !== this.drag.pointerId) return;
      try {
        this.app.canvas.releasePointerCapture(e.pointerId);
      } catch (_) {}

      const pos = this._getLocalPos(e);
      const fromKey = this.drag.fromKey;
      const wasDragging = this.drag.dragging;

      // 고스트 정리
      this.dragLayer.removeChildren();
      const srcNode = this.itemNodes.get(fromKey);
      if (srcNode) srcNode.cont.alpha = 1;

      this.drag.active = false;
      this.drag.dragging = false;
      this.app.canvas.style.cursor = 'default';
      this.drag.pointerId = null;
      this.drag.fromKey = null;
      this.drag.ghost = null;
      this.drag.validTargets.clear();
      this._drawHighlights();

      if (!wasDragging) {
        // 클릭 / 탭 처리 (생성기 스폰 또는 에너지 사용)
        if (this.cb.onCellTap) this.cb.onCellTap(fromKey);
        return;
      }

      // 드롭 위치 계산
      const hit = this.pointToCell(pos.x, pos.y);
      if (!hit || hit.key === fromKey) return;

      if (this.cb.onCellDrop) {
        this.cb.onCellDrop(fromKey, hit.key);
      }
    }
  }

  VIP.MergeBoardEngine = MergeBoardEngine;
})(window);
