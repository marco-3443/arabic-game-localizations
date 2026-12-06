/* ============================================================================
   Taarib Game Juice Physics Engine (60fps GPU-Accelerated)
   ============================================================================ */

const REDUCED_MOTION = () =>
  typeof window !== 'undefined' &&
  window.matchMedia &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const pillObservers = new WeakMap();

/**
 * Attaches 3D magnetic tilt + specular sheen to matching elements.
 * Uses requestAnimationFrame to stay locked at 60fps.
 */
export function initMagneticTilt(root = document, selector = '[data-juice-tilt]') {
  if (REDUCED_MOTION()) return;
  const isTouch = typeof window !== 'undefined' && window.matchMedia?.('(hover: none)').matches;
  if (isTouch) return;

  const cards = root.querySelectorAll(selector);
  cards.forEach((card) => {
    if (card.dataset.juiceTiltBound === '1') return;
    card.dataset.juiceTiltBound = '1';

    const maxDeg = Number(card.getAttribute('data-juice-tilt-max')) || 4.2;
    let rafId = 0;
    let latestX = 0;
    let latestY = 0;

    const updateTransform = () => {
      rafId = 0;
      const rect = card.getBoundingClientRect();
      if (!rect.width || !rect.height) return;

      const relX = Math.max(0, Math.min(1, (latestX - rect.left) / rect.width));
      const relY = Math.max(0, Math.min(1, (latestY - rect.top) / rect.height));

      const rotateY = (relX - 0.5) * (maxDeg * 2);
      const rotateX = (0.5 - relY) * (maxDeg * 2);

      card.style.setProperty('--juice-mx', `${(relX * 100).toFixed(2)}%`);
      card.style.setProperty('--juice-my', `${(relY * 100).toFixed(2)}%`);
      card.style.transform = `perspective(1000px) rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg) translate3d(0, -2px, 0)`;
    };

    card.addEventListener('pointerenter', () => {
      card.classList.add('is-tilting');
    });

    card.addEventListener('pointermove', (e) => {
      latestX = e.clientX;
      latestY = e.clientY;
      if (!rafId) {
        rafId = requestAnimationFrame(updateTransform);
      }
    });

    card.addEventListener('pointerleave', () => {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
      card.classList.remove('is-tilting');
      card.style.transform = '';
    });
  });
}

/**
 * Applies staggered entrance delays (40ms step, capped at 12 items for snappy feel).
 */
export function applyStaggerChoreography(root = document, selector = '[data-juice-stagger]') {
  const items = root.querySelectorAll(selector);
  items.forEach((el, index) => {
    const capped = Math.min(index, 12);
    el.style.setProperty('--juice-idx', String(capped));
    el.classList.remove('juice-stagger-item');
    void el.offsetWidth;
    el.classList.add('juice-stagger-item');
  });
}

/**
 * Positions and animates a sliding pill indicator inside a track container.
 * Works identically in both RTL and LTR layouts using offsetLeft / offsetTop.
 */
export function initSlidingPill(container, itemSelector = '.filter-btn', activeClass = 'active', pillClass = 'juice-sliding-pill') {
  if (!container) return () => {};

  container.classList.add(pillClass === 'juice-sidebar-pill' ? 'juice-sidebar-track' : 'juice-pill-track');

  let pill = container.querySelector(`:scope > .${pillClass}`);
  if (!pill) {
    pill = document.createElement('span');
    pill.className = pillClass;
    pill.setAttribute('aria-hidden', 'true');
    container.prepend(pill);
  }

  const sync = () => {
    const activeEl = container.querySelector(`${itemSelector}.${activeClass}`);
    if (!activeEl) {
      pill.style.opacity = '0';
      return;
    }

    const x = activeEl.offsetLeft;
    const y = activeEl.offsetTop;
    const w = activeEl.offsetWidth;
    const h = activeEl.offsetHeight;

    if (w <= 0 || h <= 0) {
      pill.style.opacity = '0';
      return;
    }

    pill.style.width = `${w}px`;
    pill.style.height = `${h}px`;
    pill.style.transform = `translate3d(${x}px, ${y}px, 0)`;
    pill.style.opacity = '1';
  };

  requestAnimationFrame(sync);

  if (!pillObservers.has(container)) {
    const ro = new ResizeObserver(() => requestAnimationFrame(sync));
    ro.observe(container);
    pillObservers.set(container, ro);
    window.addEventListener('agl:lang-updated', () => setTimeout(sync, 40));
  }

  return sync;
}

/**
 * Triggers a crisp pop animation on an element (e.g. upvote button).
 */
export function triggerPop(el, className = 'juice-upvote-pop') {
  if (!el || REDUCED_MOTION()) return;
  el.classList.remove(className);
  void el.offsetWidth;
  el.classList.add(className);
}

/**
 * Convenience initializer for common page Juice elements.
 */
export function refreshPageJuice(root = document) {
  initMagneticTilt(root);
  applyStaggerChoreography(root);
}
