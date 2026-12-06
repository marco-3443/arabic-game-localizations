/* ============================================================================
   Zero-Lag Self-Healing Performance Watchdog
   Detects frame drops (>22ms for 3 consecutive frames) or long tasks and
   instantly activates data-perf-mode="turbo" across the session.
   ============================================================================ */

const PERF_STORAGE_KEY = 'agl_perf_mode';
const FRAME_BUDGET_MS = 22;
const CONSECUTIVE_SLOW_LIMIT = 3;
const TAB_SWITCH_THRESHOLD_MS = 250;

let watchdogStarted = false;
let currentMode = 'normal';

function readStoredPerfMode() {
  try {
    return sessionStorage.getItem(PERF_STORAGE_KEY) === 'turbo' ? 'turbo' : 'normal';
  } catch {
    return 'normal';
  }
}

export function getPerfMode() {
  if (document.documentElement.getAttribute('data-perf-mode') === 'turbo') {
    return 'turbo';
  }
  return currentMode;
}

export function getPerfBadgeText(lang = 'ar') {
  const isEn = lang === 'en';
  if (getPerfMode() === 'turbo') {
    return isEn ? '⚡ Turbo Performance Active' : '⚡ وضع الأداء الفائق مُفعّل تلقائياً';
  }
  return '⚡ 60 FPS';
}

export function activateTurboMode(reason = 'LAG_DETECTED') {
  if (currentMode === 'turbo' && document.documentElement.getAttribute('data-perf-mode') === 'turbo') {
    return;
  }
  currentMode = 'turbo';
  document.documentElement.setAttribute('data-perf-mode', 'turbo');
  try {
    sessionStorage.setItem(PERF_STORAGE_KEY, 'turbo');
  } catch {
    // Ignore storage errors
  }
  window.dispatchEvent(new CustomEvent('agl:perf-mode-changed', { detail: { mode: 'turbo', reason } }));
}

export function initPerfWatchdog() {
  const stored = readStoredPerfMode();
  if (stored === 'turbo') {
    currentMode = 'turbo';
    document.documentElement.setAttribute('data-perf-mode', 'turbo');
  }

  if (watchdogStarted || currentMode === 'turbo') return;
  watchdogStarted = true;

  let slowStreak = 0;
  let lastFrameTime = performance.now();

  const onFrame = (now) => {
    if (currentMode === 'turbo') return;

    const delta = now - lastFrameTime;
    lastFrameTime = now;

    if (document.visibilityState === 'visible' && delta < TAB_SWITCH_THRESHOLD_MS) {
      if (delta > FRAME_BUDGET_MS) {
        slowStreak += 1;
        if (slowStreak >= CONSECUTIVE_SLOW_LIMIT) {
          activateTurboMode('LAG_DETECTED');
          return;
        }
      } else {
        slowStreak = 0;
      }
    } else {
      slowStreak = 0;
    }

    requestAnimationFrame(onFrame);
  };

  requestAnimationFrame(onFrame);

  if (typeof PerformanceObserver !== 'undefined') {
    try {
      const supported = PerformanceObserver.supportedEntryTypes || [];
      if (supported.includes('longtask')) {
        const observer = new PerformanceObserver((list) => {
          if (currentMode === 'turbo') {
            observer.disconnect();
            return;
          }
          for (const entry of list.getEntries()) {
            if (entry.duration > 55 && document.visibilityState === 'visible') {
              activateTurboMode('LAG_DETECTED_LONGTASK');
              observer.disconnect();
              break;
            }
          }
        });
        observer.observe({ entryTypes: ['longtask'] });
      }
    } catch {
      // Ignore unsupported longtask observer
    }
  }
}

// Immediately sync stored turbo state before First Paint
if (typeof document !== 'undefined' && readStoredPerfMode() === 'turbo') {
  currentMode = 'turbo';
  document.documentElement.setAttribute('data-perf-mode', 'turbo');
}
