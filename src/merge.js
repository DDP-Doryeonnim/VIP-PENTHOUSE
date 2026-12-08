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

      // 레이아웃 지표
      this.tileSize = 64;
      this.gap = 5;
      this.offsetX = 0;
      this.offsetY = 0;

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

      // 텍스처 캐시 (itemId -> PIXI.Texture | null)
      this.textureCache = new Map();
      this.texturePending = new Set();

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
      this.syncState(initialState, false);

      // 메인 WebGL 애니메이션 루프
      this.app.ticker.add((ticker) => {
        const dt = Math.min(0.05, (ticker.deltaMS || 16.6) / 1000);
        this._tick(dt);
      });
    }

    /**
     * 컨테이너 크기 변화에 따른 보드 타일 자동 계산 및 리렌더
     */
    resize() {
      if (!this.ready || !this.app) return;
      const rect = this.container.getBoundingClientRect();
      const w = Math.max(260, Math.floor(rect.width));
      const h = Math.max(300, Math.floor(rect.height));
      if (w <= 0 || h <= 0) return;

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
      this.offsetY = Math.floor((h - gridH) / 2);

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
        this.resize();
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
     * 다크 럭셔리 펜트하우스 그리드 배경 렌더링
     */
    _drawBoardGrid() {
      this.bgLayer.removeChildren();

      const gridW = this.cols * this.tileSize + (this.cols - 1) * this.gap;
      const gridH = this.rows * this.tileSize + (this.rows - 1) * this.gap;

      // 외곽 럭셔리 글래스 프레임
      const frame = new PIXI.Graphics();
      const pad = 5;
      frame
        .roundRect(this.offsetX - pad, this.offsetY - pad, gridW + pad * 2, gridH + pad * 2, 14)
        .fill({ color: 0x0f0a12, alpha: 0.78 })
        .stroke({ color: 0xd4af37, width: 1.5, alpha: 0.45 });
      this.bgLayer.addChild(frame);

      // 개별 셀 타일
      const g = new PIXI.Graphics();
      const radius = Math.max(6, Math.floor(this.tileSize * 0.16));
      for (let r = 0; r < this.rows; r++) {
        for (let c = 0; c < this.cols; c++) {
          const x = this.offsetX + c * (this.tileSize + this.gap);
          const y = this.offsetY + r * (this.tileSize + this.gap);
          const isAlt = (r + c) % 2 === 0;
          g.roundRect(x, y, this.tileSize, this.tileSize, radius)
            .fill({ color: isAlt ? 0x1a121d : 0x221726, alpha: 0.92 })
            .stroke({ color: 0xd4af37, width: 0.8, alpha: 0.14 });
        }
      }
      this.bgLayer.addChild(g);
    }

    /**
     * 선택 셀 및 드래그 합성 가능 대상 하이라이트 렌더링
     */
    _drawHighlights() {
      this.highlightLayer.removeChildren();
      const radius = Math.max(6, Math.floor(this.tileSize * 0.16));

      // 선택된 셀 테두리
      if (this.selectedKey && this.cells[this.selectedKey]) {
        const [r, c] = this.selectedKey.split(',').map(Number);
        if (r < this.rows && c < this.cols) {
          const x = this.offsetX + c * (this.tileSize + this.gap);
          const y = this.offsetY + r * (this.tileSize + this.gap);
          const sel = new PIXI.Graphics();
          sel
            .roundRect(x - 1, y - 1, this.tileSize + 2, this.tileSize + 2, radius + 1)
            .fill({ color: 0xd4af37, alpha: 0.14 })
            .stroke({ color: 0xf7d87c, width: 2.2, alpha: 0.95 });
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
            .fill({ color: 0xffd76b, alpha: 0.2 })
            .stroke({ color: 0xffe48f, width: 2.6, alpha: 0.98 });
        });
        this.highlightLayer.addChild(g);
      }
    }

    /**
     * ./assets/items/ 실사 PNG/WebP 텍스처 비동기 자동 로드 (존재 시 즉시 교체)
     */
    _ensureItemTexture(meta) {
      if (!meta || !meta.assetBase) return null;
      const cacheKey = meta.id;
      if (this.textureCache.has(cacheKey)) {
        return this.textureCache.get(cacheKey);
      }
      if (this.texturePending.has(cacheKey)) return null;

      this.texturePending.add(cacheKey);
      VIP.DATA.probeImageAsset(meta.assetBase).then((res) => {
        this.texturePending.delete(cacheKey);
        if (res && res.img) {
          try {
            const tex = PIXI.Texture.from(res.img);
            this.textureCache.set(cacheKey, tex);
            if (this.ready) this._rebuildItems();
          } catch (e) {
            this.textureCache.set(cacheKey, null);
          }
        } else {
          this.textureCache.set(cacheKey, null);
        }
      });
      return null;
    }

    /**
     * 단일 아이템 카드 컨테이너 생성 (실사 텍스처 우선 + 다크 럭셔리 벡터 폴백)
     */
    _createItemDisplay(cell, isGhost) {
      const meta = VIP.DATA.getItemMeta(cell.id);
      if (!meta) return null;

      const cont = new PIXI.Container();
      const s = this.tileSize - 6;
      const half = s / 2;
      const rad = Math.max(6, Math.floor(s * 0.18));

      // 카드 배경 및 럭셔리 테두리
      const card = new PIXI.Graphics();
      const isGen = meta.kind === 'generator';
      const isEnergy = meta.kind === 'energy';
      const isCross = meta.isCross;
      const isFrag = meta.isFragment;
      const isHigh = meta.hasAura || isCross || isFrag;

      // 3종 시각적 완전 분리:
      // 1) 생성기(번개): 찬란한 골드·앰버 2중 금테 + 상단 번개 원형 배지 + 하단 [A⚡] 리본
      // 2) 에너지 앰플: 선명한 에메랄드 민트 캡슐 스타일
      // 3) 일반 머지 아이템: 다크 벨벳 카드 + 트리 컬러 테두리 + Lv 배지
      const bgColor = isGen
        ? 0x462d0d
        : isEnergy
        ? 0x0b3a30
        : isCross
        ? 0x3b1227
        : isFrag
        ? 0x241236
        : parseInt((meta.bgHex || '#1c1220').replace('#', ''), 16);

      const borderColor = isGen
        ? 0xffe066
        : isEnergy
        ? 0x42ffce
        : isCross
        ? 0xffdf7a
        : isHigh
        ? 0xffd76a
        : meta.color || 0xd4af37;

      // 미세 그림자
      card
        .roundRect(-half + 1, -half + 2, s, s, rad)
        .fill({ color: 0x000000, alpha: 0.48 });

      // 메인 카드 바디
      card
        .roundRect(-half, -half, s, s, rad)
        .fill({ color: bgColor, alpha: 0.98 })
        .stroke({ color: borderColor, width: isGen ? 2.8 : isEnergy || isCross ? 2.2 : isHigh ? 1.8 : 1.15, alpha: 0.96 });

      // 생성기 전용: 내부 발광 링 + 코너 골드 프레임으로 머지 아이템과 즉시 구별
      if (isGen) {
        card
          .roundRect(-half + 3, -half + 3, s - 6, s - 6, Math.max(4, rad - 2))
          .fill({ color: 0xffc845, alpha: 0.14 })
          .stroke({ color: 0xfff0a8, width: 1.1, alpha: 0.72 });
      } else if (isEnergy) {
        card
          .circle(0, -1, s * 0.34)
          .fill({ color: 0x42ffce, alpha: 0.18 })
          .stroke({ color: 0x6bffd8, width: 1.2, alpha: 0.65 });
      } else {
        // 상단 유리 광택 하이라이트 (일반 머지 아이템)
        card
          .roundRect(-half + 2, -half + 2, s - 4, s * 0.36, rad - 2)
          .fill({ color: 0xffffff, alpha: isCross ? 0.15 : 0.06 });
        if (isHigh) {
          card
            .roundRect(-half + 3.5, -half + 3.5, s - 7, s - 7, Math.max(4, rad - 3))
            .stroke({ color: 0xffdf85, width: 0.8, alpha: 0.45 });
        }
      }
      cont.addChild(card);

      // 실사 PNG/WebP 텍스처 체크
      const tex = this._ensureItemTexture(meta);
      if (tex) {
        const spr = new PIXI.Sprite(tex);
        spr.anchor.set(0.5);
        const maxDim = s - (isGen ? 12 : 8);
        const scale = Math.min(maxDim / (tex.width || 64), maxDim / (tex.height || 64));
        spr.scale.set(scale);
        spr.y = isGen ? -3 : 0;
        cont.addChild(spr);
      } else {
        // 럭셔리 심볼 플레이스홀더
        const halo = new PIXI.Graphics();
        halo
          .circle(0, isGen ? -3 : -2, s * (isGen ? 0.28 : 0.3))
          .fill({ color: isGen ? 0xffdd66 : meta.color || 0xd4af37, alpha: isGen ? 0.28 : isHigh ? 0.24 : 0.13 });
        cont.addChild(halo);

        const iconTxt = new PIXI.Text({
          text: meta.icon || '✨',
          style: {
            fontFamily: 'Segoe UI Emoji, Apple Color Emoji, Noto Color Emoji, sans-serif',
            fontSize: Math.max(17, Math.floor(s * (isGen ? 0.4 : isCross ? 0.48 : 0.44))),
            align: 'center'
          }
        });
        iconTxt.anchor.set(0.5);
        iconTxt.y = isGen ? -4 : -2;
        cont.addChild(iconTxt);
      }

      // 생성기 전용 식별 표식: 우상단 밝은 번개 원형 배지 + 하단 풀폭 골드 리본 (예: A⚡★)
      if (isGen) {
        const boltR = Math.max(8, Math.floor(s * 0.17));
        const bx = half - boltR - 1;
        const by = -half + boltR + 1;
        const boltBadge = new PIXI.Graphics();
        boltBadge
          .circle(bx, by, boltR)
          .fill({ color: 0xffd23f, alpha: 1 })
          .stroke({ color: 0x261504, width: 1.4, alpha: 0.95 });
        cont.addChild(boltBadge);

        const boltTxt = new PIXI.Text({
          text: '⚡',
          style: {
            fontFamily: 'Segoe UI Emoji, Apple Color Emoji, sans-serif',
            fontSize: Math.max(9, Math.floor(boltR * 1.15)),
            fontWeight: '900',
            fill: '#1f1002'
          }
        });
        boltTxt.anchor.set(0.5);
        boltTxt.x = bx;
        boltTxt.y = by;
        cont.addChild(boltTxt);

        // 하단 골드 리본 ("A 생성 ★")
        const ribH = Math.max(14, Math.floor(s * 0.24));
        const rib = new PIXI.Graphics();
        rib
          .roundRect(-half + 2.5, half - ribH - 2, s - 5, ribH, 4)
          .fill({ color: 0xffd452, alpha: 0.95 });
        cont.addChild(rib);

        const gLv = cell.genLevel || 1;
        const treeCode = (meta.tree || '').toUpperCase();
        const ribTxt = new PIXI.Text({
          text: `${treeCode}생성 ${'★'.repeat(gLv)}`,
          style: {
            fontFamily: 'Pretendard, sans-serif',
            fontSize: Math.max(8, Math.floor(s * 0.155)),
            fontWeight: '800',
            fill: '#1c0f03'
          }
        });
        ribTxt.anchor.set(0.5);
        ribTxt.x = 0;
        ribTxt.y = half - ribH / 2 - 2;
        cont.addChild(ribTxt);
      } else if (meta.kind === 'item') {
        // 일반 머지 아이템: 좌상단 트리 배지 (A~F)
        const badgeW = Math.max(15, Math.floor(s * 0.26));
        const badgeH = Math.max(13, Math.floor(s * 0.22));
        const b = new PIXI.Graphics();
        b.roundRect(-half + 2.5, -half + 2.5, badgeW, badgeH, 4)
          .fill({ color: 0x0b080d, alpha: 0.85 })
          .stroke({ color: borderColor, width: 0.9, alpha: 0.8 });
        cont.addChild(b);

        const t = new PIXI.Text({
          text: meta.treeCode,
          style: {
            fontFamily: 'Pretendard, sans-serif',
            fontSize: Math.max(8, Math.floor(s * 0.16)),
            fontWeight: '800',
            fill: meta.accentHex || '#f5d08a'
          }
        });
        t.anchor.set(0.5);
        t.x = -half + 2.5 + badgeW / 2;
        t.y = -half + 2.5 + badgeH / 2;
        cont.addChild(t);
      }

      // 우하단 레벨 / 등급 배지 (생성기는 하단 리본으로 대체)
      let pillText = '';
      let pillBg = 0x120c16;
      let pillFg = '#f5d996';

      if (meta.kind === 'item') {
        pillText = meta.lv === meta.maxLevel ? 'MAX' : `Lv.${meta.lv}`;
        if (meta.lv === meta.maxLevel) {
          pillBg = 0x7c1d3d;
          pillFg = '#ffe69a';
        }
      } else if (isEnergy) {
        pillText = `+${meta.amount}⚡`;
        pillBg = 0x093d31;
        pillFg = '#72ffd8';
      } else if (isCross) {
        pillText = 'VIP';
        pillBg = 0x7d183b;
        pillFg = '#ffe999';
      } else if (isFrag) {
        pillText = '조각';
        pillBg = 0x3b1866;
        pillFg = '#f2c8ff';
      }

      if (pillText) {
        const fs = Math.max(8, Math.floor(s * 0.165));
        const pTxt = new PIXI.Text({
          text: pillText,
          style: {
            fontFamily: 'Pretendard, sans-serif',
            fontSize: fs,
            fontWeight: '700',
            fill: pillFg
          }
        });
        const pw = Math.max(20, pTxt.width + 7);
        const ph = Math.max(13, fs + 4);
        const pill = new PIXI.Graphics();
        pill
          .roundRect(half - pw - 2, half - ph - 2, pw, ph, 4)
          .fill({ color: pillBg, alpha: 0.92 })
          .stroke({ color: borderColor, width: 0.8, alpha: 0.75 });
        cont.addChild(pill);

        pTxt.anchor.set(0.5);
        pTxt.x = half - pw / 2 - 2;
        pTxt.y = half - ph / 2 - 2;
        cont.addChild(pTxt);
      }

      // 생성기 쿨타임 오버레이 (런타임 갱신)
      let cooldownG = null;
      let cooldownTxt = null;
      if (isGen && !isGhost) {
        cooldownG = new PIXI.Graphics();
        cont.addChild(cooldownG);
        cooldownTxt = new PIXI.Text({
          text: '',
          style: {
            fontFamily: 'Pretendard, sans-serif',
            fontSize: Math.max(10, Math.floor(s * 0.22)),
            fontWeight: '700',
            fill: '#ffe49e'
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
        genNode.bounceT = 0.25;
        genNode.bounceAmp = 0.22;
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
        node.bounceT = isCross ? 0.55 : 0.38;
        node.bounceAmp = isCross ? 0.42 : 0.28;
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
          const p = 1 - node.bounceT / 0.4;
          const sc = 1 + Math.sin(p * Math.PI * 2.2) * node.bounceAmp * (node.bounceT / 0.4);
          node.cont.scale.set(Math.max(0.7, sc));
        } else {
          node.cont.scale.set(1);
        }

        // 생성기 / Lv.6+ / 크로스 머지 지속 골드 오라
        if (node.auraG) {
          const pulse = 0.5 + 0.5 * Math.sin(this.elapsed * 3.4 + node.r + node.c);
          node.auraG.clear();
          if (node.meta.kind === 'generator') {
            const halfTile = this.tileSize / 2;
            const padG = 1.5 + pulse * 1.5;
            node.auraG
              .roundRect(-halfTile - padG, -halfTile - padG, this.tileSize + padG * 2, this.tileSize + padG * 2, 10)
              .stroke({ color: 0xffdf66, width: 1.8, alpha: 0.3 + pulse * 0.45 });
          } else {
            const radius = this.tileSize * (0.44 + pulse * 0.07);
            const auraColor = node.meta.isCross ? 0xffd76a : node.meta.isFragment ? 0xd980ff : 0xf4c47a;
            node.auraG.circle(0, 0, radius).fill({ color: auraColor, alpha: 0.11 + pulse * 0.12 });
            node.auraG.circle(0, 0, radius * 0.92).stroke({ color: 0xffe999, width: 1.4, alpha: 0.35 + pulse * 0.35 });

            const orbA = this.elapsed * 2.2 + node.r * 1.1;
            const ox = Math.cos(orbA) * (this.tileSize * 0.38);
            const oy = Math.sin(orbA) * (this.tileSize * 0.38);
            node.auraG.circle(ox, oy, 2.2).fill({ color: 0xffffff, alpha: 0.75 });
          }
        }

        // 생성기 쿨타임 오버레이
        if (node.cooldownG && node.cell.cooldownEnd) {
          const rem = node.cell.cooldownEnd - now;
          node.cooldownG.clear();
          if (rem > 0) {
            const cfg = VIP.DATA.GENERATOR_UPGRADES[node.cell.genLevel || 1] || VIP.DATA.GENERATOR_UPGRADES[1];
            const ratio = Math.min(1, rem / cfg.cooldownMs);
            const half = s / 2;
            const h = s * ratio;
            node.cooldownG
              .roundRect(-half, half - h, s, h, 6)
              .fill({ color: 0x09050c, alpha: 0.74 });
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
            node.bounceT = 0.25;
            node.bounceAmp = 0.2;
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
      if (!this.drag.dragging && dist > 8) {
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
