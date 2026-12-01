(() => {
  const gamesGrid = document.getElementById('gamesGrid');
  const searchInput = document.getElementById('searchInput');
  const filterPills = document.getElementById('filterPills');
  const statTotal = document.getElementById('statTotal');
  const statCompleted = document.getElementById('statCompleted');
  const statInProgress = document.getElementById('statInProgress');
  const yearNow = document.getElementById('yearNow');

  const modal = document.getElementById('gameModal');
  const modalCloseBtn = document.getElementById('modalCloseBtn');
  const modalCloseFooter = document.getElementById('modalCloseFooter');
  const modalCover = document.getElementById('modalCover');
  const modalStatus = document.getElementById('modalStatus');
  const modalTitle = document.getElementById('modalTitle');
  const modalTitleEn = document.getElementById('modalTitleEn');
  const modalVersion = document.getElementById('modalVersion');
  const modalDesc = document.getElementById('modalDesc');
  const modalEngine = document.getElementById('modalEngine');
  const modalProgress = document.getElementById('modalProgress');
  const modalSize = document.getElementById('modalSize');
  const modalUpdated = document.getElementById('modalUpdated');
  const modalSteps = document.getElementById('modalSteps');
  const modalDownloadBtn = document.getElementById('modalDownloadBtn');

  if (yearNow) {
    yearNow.textContent = String(new Date().getFullYear());
  }

  let allGames = [];
  let activeFilter = 'all';
  let searchQuery = '';

  function escapeHtml(value) {
    return String(value ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function updateStats(games) {
    const total = games.length;
    const completed = games.filter((g) => g.status === 'مكتمل').length;
    const wip = games.filter((g) => g.status === 'قيد التطوير').length;
    statTotal.textContent = String(total);
    statCompleted.textContent = String(completed);
    statInProgress.textContent = String(wip);
  }

  function openModal(game) {
    modalCover.src = game.cover;
    modalCover.alt = game.title_en;
    modalCover.className = game.cover && game.cover.endsWith('.png') ? 'cover-contain' : '';
    modalStatus.textContent = game.status;
    modalStatus.className = `modal-badge ${
      game.status === 'مكتمل' ? 'status-complete' : 'status-wip'
    }`;
    modalTitle.textContent = game.title_en;
    modalTitleEn.textContent = `${game.genre || game.type || 'لعبة'} • ${game.release_tag}`;
    modalVersion.textContent = game.version || 'v1.0';
    modalDesc.textContent = game.description || '';
    modalEngine.textContent = `${game.engine || '-'} (${game.type || 'لعبة'})`;
    modalProgress.textContent = `${game.progress}% — ${game.stage_note || ''}`;
    modalSize.textContent = game.file_size || 'غير محدد';
    modalUpdated.textContent = game.updated_at || '-';

    modalSteps.innerHTML = '';
    (game.install_steps || []).forEach((step) => {
      const li = document.createElement('li');
      li.textContent = step;
      modalSteps.appendChild(li);
    });

    modalDownloadBtn.href = game.download_url || '#';
    modal.hidden = false;
    document.body.style.overflow = 'hidden';
  }

  function closeModal() {
    modal.hidden = true;
    document.body.style.overflow = '';
  }

  function renderGames() {
    const q = searchQuery.trim().toLowerCase();
    const filtered = allGames.filter((g) => {
      const matchesStatus = activeFilter === 'all' || g.status === activeFilter;
      if (!matchesStatus) return false;
      if (!q) return true;
      const haystack = [
        g.title_en,
        g.engine,
        g.genre,
        g.type,
        g.release_tag,
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });

    if (filtered.length === 0) {
      gamesGrid.innerHTML =
        '<div class="empty-state">لا توجد نتائج مطابقة لبحثك حالياً.</div>';
      return;
    }

    gamesGrid.innerHTML = filtered
      .map((game) => {
        const isComplete = game.status === 'مكتمل';
        const statusClass = isComplete ? 'status-complete' : 'status-wip';
        return `
          <article class="game-card" data-id="${escapeHtml(game.id)}" tabindex="0">
            <div class="card-cover">
              <img src="${escapeHtml(game.cover)}" alt="${escapeHtml(game.title_en)}" class="${
          game.cover && game.cover.endsWith('.png') ? 'cover-contain' : ''
        }" loading="lazy" />
              <span class="status-badge ${statusClass}">${escapeHtml(game.status)}</span>
            </div>
            <div class="card-body">
              <div class="card-title-row">
                <div>
                  <h3 class="card-title" dir="ltr">${escapeHtml(game.title_en)}</h3>
                  <div class="card-title-en">${escapeHtml(game.genre || game.type || '')}</div>
                </div>
                <span class="version-chip">${escapeHtml(game.version)}</span>
              </div>
              <div class="card-meta">
                <span>${escapeHtml(game.type || 'لعبة')}</span>
                <span>${escapeHtml(game.engine || '')}</span>
                <span>${escapeHtml(game.file_size || '')}</span>
              </div>
              <div class="progress-wrap">
                <div class="progress-head">
                  <span>${escapeHtml(game.stage_note || game.status)}</span>
                  <strong>${Number(game.progress)}%</strong>
                </div>
                <div class="progress-bar">
                  <div class="progress-fill" style="width: ${Number(game.progress)}%"></div>
                </div>
              </div>
              <div class="card-footer">
                <span>آخر تحديث: ${escapeHtml(game.updated_at)}</span>
                <span class="card-action">التفاصيل والتحميل ←</span>
              </div>
            </div>
          </article>
        `;
      })
      .join('');

    gamesGrid.querySelectorAll('.game-card').forEach((card) => {
      const id = card.getAttribute('data-id');
      const game = allGames.find((g) => g.id === id);
      if (!game) return;
      card.addEventListener('click', () => openModal(game));
      card.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          openModal(game);
        }
      });
    });
  }

  async function init() {
    try {
      const res = await fetch('games.json', { cache: 'no-store' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      allGames = Array.isArray(data.games) ? data.games : [];
      updateStats(allGames);
      renderGames();
    } catch (err) {
      gamesGrid.innerHTML = `<div class="empty-state">تعذر تحميل بيانات التعريبات (${escapeHtml(
        err.message
      )}).</div>`;
    }
  }

  searchInput.addEventListener('input', (e) => {
    searchQuery = e.target.value;
    renderGames();
  });

  filterPills.addEventListener('click', (e) => {
    const btn = e.target.closest('.filter-btn');
    if (!btn) return;
    filterPills.querySelectorAll('.filter-btn').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    activeFilter = btn.getAttribute('data-filter') || 'all';
    renderGames();
  });

  modalCloseBtn.addEventListener('click', closeModal);
  modalCloseFooter.addEventListener('click', closeModal);
  modal.addEventListener('click', (e) => {
    if (e.target === modal) closeModal();
  });
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !modal.hidden) closeModal();
  });

  init();
})();
