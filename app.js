(() => {
  const grid = document.getElementById('gamesGrid');
  const emptyState = document.getElementById('emptyState');
  const searchInput = document.getElementById('searchInput');
  const filterBtns = Array.from(document.querySelectorAll('.filter-btn'));

  const countAll = document.getElementById('countAll');
  const countCompleted = document.getElementById('countCompleted');
  const countProgress = document.getElementById('countProgress');

  const modal = document.getElementById('gameModal');
  const modalClose = document.getElementById('modalClose');
  const modalCover = document.getElementById('modalCover');
  const modalBadge = document.getElementById('modalBadge');
  const modalTitle = document.getElementById('modalTitle');
  const modalSubtitle = document.getElementById('modalSubtitle');
  const modalEngine = document.getElementById('modalEngine');
  const modalVersion = document.getElementById('modalVersion');
  const modalSize = document.getElementById('modalSize');
  const modalPlatform = document.getElementById('modalPlatform');
  const modalDescription = document.getElementById('modalDescription');
  const modalFeatures = document.getElementById('modalFeatures');
  const modalSteps = document.getElementById('modalSteps');
  const modalDownloadBtn = document.getElementById('modalDownloadBtn');
  const modalDownloadLabel = document.getElementById('modalDownloadLabel');
  const modalDownloadHint = document.getElementById('modalDownloadHint');

  let allGames = [];
  let activeFilter = 'all';
  let searchQuery = '';

  function createEl(tag, className, textContent) {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (textContent !== undefined) el.textContent = textContent;
    return el;
  }

  function updateCounts() {
    countAll.textContent = String(allGames.length);
    countCompleted.textContent = String(allGames.filter((g) => g.status === 'completed').length);
    countProgress.textContent = String(allGames.filter((g) => g.status !== 'completed').length);
  }

  function getFilteredGames() {
    const q = searchQuery.trim().toLowerCase();
    return allGames.filter((game) => {
      const matchesFilter =
        activeFilter === 'all' ||
        (activeFilter === 'completed' && game.status === 'completed') ||
        (activeFilter === 'in_progress' && game.status !== 'completed');

      if (!matchesFilter) return false;
      if (!q) return true;

      return (
        game.titleAr.toLowerCase().includes(q) ||
        game.titleEn.toLowerCase().includes(q) ||
        game.engine.toLowerCase().includes(q)
      );
    });
  }

  function openModal(game) {
    modalCover.src = game.cover;
    modalCover.alt = game.titleEn;

    modalBadge.className = `status-badge ${game.status === 'completed' ? 'completed' : 'in_progress'}`;
    modalBadge.textContent = game.statusLabel;

    modalTitle.textContent = game.titleAr;
    modalSubtitle.textContent = game.titleEn;
    modalEngine.textContent = game.engine;
    modalVersion.textContent = game.version;
    modalSize.textContent = game.fileSize;
    modalPlatform.textContent = game.platform;
    modalDescription.textContent = game.description;

    modalFeatures.replaceChildren(
      ...game.features.map((feat) => createEl('li', '', feat))
    );
    modalSteps.replaceChildren(
      ...game.installSteps.map((step) => createEl('li', '', step))
    );

    const hasRealUrl = game.downloadUrl && game.downloadUrl !== '#';
    modalDownloadBtn.href = hasRealUrl ? game.downloadUrl : '#';
    modalDownloadBtn.classList.toggle('is-placeholder', !hasRealUrl);
    modalDownloadLabel.textContent = hasRealUrl
      ? 'تحميل التعريب مجاناً'
      : 'رابط التحميل قيد الإضافة (GitHub Release)';

    if (hasRealUrl) {
      modalDownloadBtn.setAttribute('target', '_blank');
      modalDownloadHint.classList.add('hidden');
      modalDownloadBtn.onclick = null;
    } else {
      modalDownloadBtn.removeAttribute('target');
      modalDownloadHint.textContent = 'أضف رابط GitHub Release في حقل downloadUrl داخل games.json لتفعيل التحميل المباشر.';
      modalDownloadHint.classList.remove('hidden');
      modalDownloadBtn.onclick = (e) => {
        e.preventDefault();
      };
    }

    modal.classList.remove('hidden');
    document.body.style.overflow = 'hidden';
  }

  function closeModal() {
    modal.classList.add('hidden');
    document.body.style.overflow = '';
  }

  function renderGames() {
    const filtered = getFilteredGames();
    grid.replaceChildren();

    if (filtered.length === 0) {
      emptyState.classList.remove('hidden');
      return;
    }

    emptyState.classList.add('hidden');

    filtered.forEach((game) => {
      const card = createEl('article', 'game-card');
      card.tabIndex = 0;

      const coverWrap = createEl('div', 'card-cover-wrap');
      const img = createEl('img', 'card-cover');
      img.src = game.cover;
      img.alt = game.titleEn;
      img.loading = 'lazy';

      const badgeOverlay = createEl('div', 'card-badge-overlay');
      const badge = createEl(
        'span',
        `status-badge ${game.status === 'completed' ? 'completed' : 'in_progress'}`,
        game.statusLabel
      );
      badgeOverlay.appendChild(badge);
      coverWrap.append(img, badgeOverlay);

      const body = createEl('div', 'card-body');
      const titles = createEl('div', 'card-titles');
      titles.append(
        createEl('h2', '', game.titleAr),
        createEl('div', 'card-title-en', game.titleEn)
      );

      const progressWrap = createEl('div', 'progress-wrap');
      const progressHeader = createEl('div', 'progress-header');
      progressHeader.append(
        createEl('span', '', 'نسبة الإنجاز'),
        createEl('strong', '', `${game.progress}%`)
      );
      const track = createEl('div', 'progress-track');
      const fill = createEl(
        'div',
        `progress-fill ${game.status === 'completed' ? 'completed' : ''}`
      );
      fill.style.width = `${Math.max(0, Math.min(100, game.progress))}%`;
      track.appendChild(fill);
      progressWrap.append(progressHeader, track);

      const meta = createEl('div', 'card-meta');
      meta.append(
        createEl('span', '', `الحجم: ${game.fileSize}`),
        createEl('span', '', `الإصدار: ${game.version}`)
      );

      const btn = createEl('button', 'card-action-btn', 'التفاصيل والتحميل');
      btn.type = 'button';

      card.addEventListener('click', () => openModal(game));
      card.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          openModal(game);
        }
      });

      body.append(titles, progressWrap, meta, btn);
      card.append(coverWrap, body);
      grid.appendChild(card);
    });
  }

  async function init() {
    try {
      const response = await fetch('games.json', { cache: 'no-store' });
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      allGames = await response.json();
      updateCounts();
      renderGames();
    } catch (err) {
      console.error('Failed to load games.json:', err);
      emptyState.classList.remove('hidden');
    }
  }

  searchInput.addEventListener('input', (e) => {
    searchQuery = e.target.value;
    renderGames();
  });

  filterBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      filterBtns.forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      activeFilter = btn.dataset.filter || 'all';
      renderGames();
    });
  });

  modalClose.addEventListener('click', closeModal);
  modal.addEventListener('click', (e) => {
    if (e.target === modal) closeModal();
  });
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !modal.classList.contains('hidden')) {
      closeModal();
    }
  });

  init();
})();
