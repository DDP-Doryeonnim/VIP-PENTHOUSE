/**
 * VIP PENTHOUSE — Web Audio API 합성 효과음 및 BGM 자동 로드 훅 모듈
 * ./assets/audio/bgm.mp3 존재 시 첫 사용자 인터랙션 후 자동 루프 재생
 */
(function (global) {
  'use strict';

  const VIP = (global.VIP = global.VIP || {});

  let audioCtx = null;
  let bgmAudio = null;
  let bgmAvailable = false;
  let bgmTried = false;

  const settings = {
    sfxEnabled: true,
    bgmEnabled: true,
    sfxVolume: 0.7,
    bgmVolume: 0.4
  };

  function ensureContext() {
    if (!audioCtx) {
      const Ctx = global.AudioContext || global.webkitAudioContext;
      if (Ctx) {
        audioCtx = new Ctx();
      }
    }
    if (audioCtx && audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  }

  /**
   * 설정 동기화
   */
  function applySettings(newSettings) {
    Object.assign(settings, newSettings || {});
    if (bgmAudio) {
      bgmAudio.volume = Math.max(0, Math.min(1, settings.bgmVolume));
      if (settings.bgmEnabled && bgmAvailable) {
        bgmAudio.play().catch(() => {});
      } else {
        bgmAudio.pause();
      }
    }
  }

  /**
   * ./assets/audio/bgm.mp3 존재 여부 비동기 확인 및 자동 로드
   */
  function initBgmHook() {
    if (bgmTried) return;
    bgmTried = true;

    const audio = new Audio();
    audio.loop = true;
    audio.preload = 'metadata';
    audio.volume = Math.max(0, Math.min(1, settings.bgmVolume));

    audio.addEventListener('canplaythrough', () => {
      bgmAvailable = true;
      bgmAudio = audio;
      if (settings.bgmEnabled) {
        bgmAudio.play().catch(() => {});
      }
    }, { once: true });

    audio.addEventListener('error', () => {
      bgmAvailable = false;
      bgmAudio = null;
    }, { once: true });

    audio.src = './assets/audio/bgm.mp3';
  }

  /**
   * 첫 클릭/터치 시 오디오 컨텍스트 및 BGM 언락
   */
  function unlockOnGesture() {
    ensureContext();
    if (!bgmTried) {
      initBgmHook();
    } else if (bgmAudio && bgmAvailable && settings.bgmEnabled && bgmAudio.paused) {
      bgmAudio.play().catch(() => {});
    }
  }

  // 기본 톤 합성 헬퍼
  function playTone(freq, duration, type, volumeScale, delaySec, endFreq) {
    if (!settings.sfxEnabled) return;
    const ctx = ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime + (delaySec || 0);
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq) {
      osc.frequency.exponentialRampToValueAtTime(endFreq, now + duration);
    }

    const peak = Math.max(0.001, (volumeScale || 0.25) * settings.sfxVolume);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(peak, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  // 1. 생성기 탭 (아이템 스폰 팝 사운드)
  function playSpawn() {
    playTone(440, 0.09, 'triangle', 0.22, 0, 680);
    playTone(880, 0.08, 'sine', 0.12, 0.04, 1046);
  }

  // 2. 일반 합성 (레벨에 따라 음높이 상승하는 크리스탈 차임)
  function playMerge(level) {
    const lv = Math.min(10, Math.max(1, level || 2));
    const base = 360 + lv * 52;
    playTone(base, 0.14, 'sine', 0.26, 0, base * 1.25);
    playTone(base * 1.5, 0.18, 'triangle', 0.18, 0.05, base * 1.52);
    if (lv >= 6) {
      playTone(base * 2, 0.28, 'sine', 0.16, 0.09, base * 2.1);
    }
  }

  // 3. 크로스 머지 (화려한 골드 아르페지오)
  function playCrossMerge() {
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    notes.forEach((n, idx) => {
      playTone(n, 0.32, 'triangle', 0.24, idx * 0.065, n * 1.02);
      playTone(n * 2, 0.24, 'sine', 0.1, idx * 0.065 + 0.02);
    });
  }

  // 4. 의뢰 완료 (부드러운 샴페인 잔 울림 화음)
  function playOrderComplete() {
    const chord = [587.33, 739.99, 880.0, 1174.66];
    chord.forEach((n, idx) => {
      playTone(n, 0.36, 'sine', 0.2, idx * 0.055);
    });
  }

  // 5. 스테이지 / 의상 / 보드 확장 해금 팡파레
  function playStageUnlock() {
    const melody = [440, 554.37, 659.25, 880, 1108.73, 1318.51];
    melody.forEach((n, idx) => {
      playTone(n, 0.42, 'triangle', 0.22, idx * 0.08);
      playTone(n * 0.5, 0.42, 'sine', 0.12, idx * 0.08);
    });
  }

  // 6. UI 가벼운 클릭 / 에러
  function playClick() {
    playTone(620, 0.05, 'sine', 0.12, 0, 520);
  }

  function playError() {
    playTone(210, 0.14, 'sawtooth', 0.12, 0, 150);
  }

  function playEnergy() {
    playTone(520, 0.12, 'sine', 0.22, 0, 920);
    playTone(920, 0.18, 'triangle', 0.18, 0.07, 1280);
  }

  VIP.AUDIO = {
    applySettings,
    unlockOnGesture,
    playSpawn,
    playMerge,
    playCrossMerge,
    playOrderComplete,
    playStageUnlock,
    playClick,
    playError,
    playEnergy,
    isBgmLoaded: () => bgmAvailable
  };
})(window);
