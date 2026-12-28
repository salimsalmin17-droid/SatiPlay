/* SatiPlay — Shared Utilities (Pure JavaScript, no dependencies) */

(function (global) {
  'use strict';

  var STORAGE_SOUND = 'satiplay_sound_enabled';
  var audioCtx = null;

  var ICON_SOUND_ON =
    '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon>' +
    '<path d="M15.54 8.46a5 5 0 0 1 0 7.07"></path>' +
    '<path d="M19.07 4.93a10 10 0 0 1 0 14.14"></path>' +
    '</svg>';

  var ICON_SOUND_OFF =
    '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon>' +
    '<line x1="23" y1="9" x2="17" y2="15"></line>' +
    '<line x1="17" y1="9" x2="23" y2="15"></line>' +
    '</svg>';

  function safeGetStorage(key) {
    try {
      return window.localStorage.getItem(key);
    } catch (e) {
      return null;
    }
  }

  function safeSetStorage(key, value) {
    try {
      window.localStorage.setItem(key, value);
    } catch (e) {
      // Ignore storage errors (private mode / quota)
    }
  }

  function getSoundEnabled() {
    var saved = safeGetStorage(STORAGE_SOUND);
    if (saved === null) return true;
    return saved === '1';
  }

  function setSoundEnabled(enabled) {
    safeSetStorage(STORAGE_SOUND, enabled ? '1' : '0');
    updateSoundButtons();
    if (enabled) {
      playClick();
    }
  }

  function toggleSound() {
    setSoundEnabled(!getSoundEnabled());
    return getSoundEnabled();
  }

  function updateSoundButtons() {
    var enabled = getSoundEnabled();
    var buttons = document.querySelectorAll('[data-sound-toggle]');
    for (var i = 0; i < buttons.length; i++) {
      var btn = buttons[i];
      btn.setAttribute('aria-pressed', enabled ? 'true' : 'false');
      btn.setAttribute('aria-label', enabled ? 'Mute sound effects' : 'Enable sound effects');
      btn.innerHTML = (enabled ? ICON_SOUND_ON : ICON_SOUND_OFF) + '<span>' + (enabled ? 'Sound On' : 'Sound Off') + '</span>';
    }
  }

  function ensureAudioContext() {
    if (!getSoundEnabled()) return null;
    var AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return null;
    if (!audioCtx) {
      audioCtx = new AudioContextClass();
    }
    if (audioCtx.state === 'suspended') {
      audioCtx.resume().catch(function () {});
    }
    return audioCtx;
  }

  function playTone(freq, duration, type, volume, delay) {
    var ctx = ensureAudioContext();
    if (!ctx) return;
    var now = ctx.currentTime + (delay || 0);
    var osc = ctx.createOscillator();
    var gain = ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(volume || 0.14, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + (duration || 0.18));
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + (duration || 0.18) + 0.02);
  }

  function playClick() {
    playTone(520, 0.07, 'triangle', 0.08, 0);
  }

  function playSlice() {
    var ctx = ensureAudioContext();
    if (!ctx) return;
    var now = ctx.currentTime;
    var bufferSize = Math.floor(ctx.sampleRate * 0.09);
    var buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    var data = buffer.getChannelData(0);
    for (var i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
    }
    var noise = ctx.createBufferSource();
    noise.buffer = buffer;

    var filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1600, now);
    filter.frequency.exponentialRampToValueAtTime(3400, now + 0.08);
    filter.Q.value = 1.4;

    var gain = ctx.createGain();
    gain.gain.setValueAtTime(0.16, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start(now);
  }

  function playChord(notes, duration) {
    for (var i = 0; i < notes.length; i++) {
      playTone(notes[i], duration || 0.32, 'sine', 0.09, i * 0.055);
    }
  }

  function playPop(pitchVariation) {
    var ctx = ensureAudioContext();
    if (!ctx) return;
    var now = ctx.currentTime;
    var mult = pitchVariation || 0.9 + Math.random() * 0.28;

    // Pitch-drop body (elastic bubble pop)
    var osc = ctx.createOscillator();
    var oscGain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(640 * mult, now);
    osc.frequency.exponentialRampToValueAtTime(115 * mult, now + 0.058);
    oscGain.gain.setValueAtTime(0.0001, now);
    oscGain.gain.exponentialRampToValueAtTime(0.24, now + 0.006);
    oscGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.068);
    osc.connect(oscGain);
    oscGain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.075);

    // Crisp plastic snap burst
    var bufferSize = Math.floor(ctx.sampleRate * 0.028);
    var buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    var data = buffer.getChannelData(0);
    for (var i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / bufferSize, 1.8);
    }
    var noise = ctx.createBufferSource();
    noise.buffer = buffer;

    var filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1900 * mult, now);
    filter.Q.value = 1.6;

    var nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.18, now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.028);

    noise.connect(filter);
    filter.connect(nGain);
    nGain.connect(ctx.destination);
    noise.start(now);
  }

  function getBestScore(gameId) {
    var raw = safeGetStorage('satiplay_best_' + gameId);
    if (raw === null) return null;
    var num = parseFloat(raw);
    return isNaN(num) ? null : num;
  }

  function saveBestScore(gameId, score, higherIsBetter) {
    if (higherIsBetter === undefined) higherIsBetter = true;
    var current = getBestScore(gameId);
    var isNew = false;
    if (current === null || (higherIsBetter ? score > current : score < current)) {
      safeSetStorage('satiplay_best_' + gameId, String(score));
      isNew = true;
    }
    return { isNew: isNew, best: isNew ? score : current };
  }

  function getDailyBest(gameId, dateKey) {
    var raw = safeGetStorage('satiplay_daily_' + gameId + '_' + dateKey);
    if (raw === null) return null;
    var num = parseFloat(raw);
    return isNaN(num) ? null : num;
  }

  function saveDailyBest(gameId, dateKey, score) {
    var current = getDailyBest(gameId, dateKey);
    var isNew = current === null || score > current;
    if (isNew) {
      safeSetStorage('satiplay_daily_' + gameId + '_' + dateKey, String(score));
    }
    return { isNew: isNew, best: isNew ? score : current };
  }

  function getTodayUTCKey() {
    var now = new Date();
    var y = now.getUTCFullYear();
    var m = String(now.getUTCMonth() + 1).padStart(2, '0');
    var d = String(now.getUTCDate()).padStart(2, '0');
    return y + '-' + m + '-' + d;
  }

  function formatDisplayDate(utcKey) {
    var parts = utcKey.split('-');
    var date = new Date(Date.UTC(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2])));
    try {
      return date.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        timeZone: 'UTC',
      });
    } catch (e) {
      return utcKey;
    }
  }

  function hashString(str) {
    var h = 2166136261 >>> 0;
    for (var i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function createSeededRandom(seedStr) {
    var a = hashString(String(seedStr));
    return function () {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  var toastTimer = null;
  function showToast(message) {
    var toast = document.getElementById('satiplay-toast');
    if (!toast) {
      toast = document.createElement('div');
      toast.id = 'satiplay-toast';
      toast.className = 'toast';
      toast.setAttribute('role', 'status');
      toast.setAttribute('aria-live', 'polite');
      document.body.appendChild(toast);
    }
    toast.textContent = message;
    toast.classList.add('is-visible');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      toast.classList.remove('is-visible');
    }, 2200);
  }

  function fallbackCopy(text) {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.top = '-9999px';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    var ok = false;
    try {
      ok = document.execCommand('copy');
    } catch (e) {
      ok = false;
    }
    document.body.removeChild(ta);
    return ok;
  }

  function copyText(text, buttonEl) {
    function done(success) {
      if (success) {
        playTone(660, 0.09, 'sine', 0.07, 0);
        showToast('Score copied to clipboard');
        if (buttonEl) {
          var original = buttonEl.getAttribute('data-original-label') || buttonEl.textContent;
          buttonEl.setAttribute('data-original-label', original);
          buttonEl.textContent = 'Copied!';
          setTimeout(function () {
            buttonEl.textContent = original;
          }, 1800);
        }
      } else {
        showToast('Could not copy automatically');
      }
    }

    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(
        function () {
          done(true);
        },
        function () {
          done(fallbackCopy(text));
        }
      );
    } else {
      done(fallbackCopy(text));
    }
  }

  function initSharedUI() {
    updateSoundButtons();
    var soundButtons = document.querySelectorAll('[data-sound-toggle]');
    for (var i = 0; i < soundButtons.length; i++) {
      soundButtons[i].addEventListener('click', function () {
        toggleSound();
      });
    }

    var menuBtn = document.querySelector('[data-menu-toggle]');
    var mobileNav = document.querySelector('[data-mobile-nav]');
    if (menuBtn && mobileNav) {
      menuBtn.addEventListener('click', function () {
        var open = mobileNav.classList.toggle('open');
        menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
      });
    }

    var years = document.querySelectorAll('[data-current-year]');
    var y = String(new Date().getFullYear());
    for (var j = 0; j < years.length; j++) {
      years[j].textContent = y;
    }

    var bestEls = document.querySelectorAll('[data-best-game]');
    for (var k = 0; k < bestEls.length; k++) {
      var el = bestEls[k];
      var id = el.getAttribute('data-best-game');
      var suffix = el.getAttribute('data-best-suffix') || '';
      var label = el.getAttribute('data-best-label') || 'Best';
      var decAttr = el.getAttribute('data-best-decimals');
      var decimals = decAttr === null ? 1 : parseInt(decAttr, 10);
      var best = getBestScore(id);
      el.textContent = best === null ? 'No score yet' : label + ': ' + best.toFixed(isNaN(decimals) ? 1 : decimals) + suffix;
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initSharedUI);
  } else {
    initSharedUI();
  }

  global.SatiPlay = {
    getSoundEnabled: getSoundEnabled,
    setSoundEnabled: setSoundEnabled,
    toggleSound: toggleSound,
    playTone: playTone,
    playClick: playClick,
    playSlice: playSlice,
    playChord: playChord,
    playPop: playPop,
    getBestScore: getBestScore,
    saveBestScore: saveBestScore,
    getDailyBest: getDailyBest,
    saveDailyBest: saveDailyBest,
    getTodayUTCKey: getTodayUTCKey,
    formatDisplayDate: formatDisplayDate,
    createSeededRandom: createSeededRandom,
    copyText: copyText,
    showToast: showToast,
  };
})(window);
