import './style.css';

const BASE = import.meta.env.BASE_URL;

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
const modalSubtitle = document.getElementById('modalSubtitle');
const modalVersion = document.getElementById('modalVersion');
const modalDesc = document.getElementById('modalDesc');
const modalEngine = document.getElementById('modalEngine');
const modalProgress = document.getElementById('modalProgress');
const modalSize = document.getElementById('modalSize');
const modalUpdated = document.getElementById('modalUpdated');
const modalFeatures = document.getElementById('modalFeatures');
const modalSteps = document.getElementById('modalSteps');
const modalChangelog = document.getElementById('modalChangelog');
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

function resolveAsset(path) {
  if (!path) return '';
  if (/^https?:\/\//i.test(path)) return path;
  return `${BASE}${path.replace(/^\/+/, '')}`;
}

function isContainCover(game) {
  return game.cover_mode === 'contain' || (game.cover && game.cover.endsWith('.png'));
}

function updateStats(games) {
  statTotal.textContent = String(games.length);
  statCompleted.textContent = String(games.filter((g) => g.status === 'مكتمل').length);
  statInProgress.textContent = String(games.filter((g) => g.status === 'قيد التطوير').length);
}

function openModal(game) {
  const contain = isContainCover(game);
  modalCover.src = resolveAsset(game.cover);
  modalCover.alt = game.title_en;
  modalCover.className = contain
    ? 'w-full h-full object-contain p-5'
    : 'w-full h-full object-cover object-center';

  const isDone = game.status === 'مكتمل';
  modalStatus.textContent = game.status;
  modalStatus.className = `absolute bottom-3 right-4 px-3 py-1 rounded-full text-xs font-bold backdrop-blur-md border ${
    isDone
      ? 'bg-emerald-500/20 text-emerald-300 border-emerald-400/40'
      : 'bg-amber-500/20 text-amber-300 border-amber-400/40'
  }`;

  modalTitle.textContent = game.title_en;
  modalSubtitle.textContent = `${game.genre || game.type || 'لعبة'} • ${game.release_tag}`;
  modalVersion.textContent = game.version || 'v1.0';
  modalDesc.textContent = game.description || '';
  modalEngine.textContent = `${game.engine || '-'} (${game.type || 'لعبة'})`;
  modalProgress.textContent = `${game.progress}%`;
  modalSize.textContent = game.file_size || 'غير محدد';
  modalUpdated.textContent = game.updated_at || '-';

  modalFeatures.innerHTML = '';
  (game.features || ['تعريب احترافي متكامل.']).forEach((feat) => {
    const li = document.createElement('li');
    li.textContent = feat;
    modalFeatures.appendChild(li);
  });

  modalSteps.innerHTML = '';
  (game.install_steps || []).forEach((step) => {
    const li = document.createElement('li');
    li.textContent = step;
    modalSteps.appendChild(li);
  });

  modalChangelog.innerHTML = '';
  const logs = game.changelog && game.changelog.length
    ? game.changelog
    : [{ version: game.version, date: game.updated_at, notes: game.stage_note || 'تحديث.' }];
  logs.forEach((entry) => {
    const li = document.createElement('li');
    li.innerHTML = `<span class="text-sky-300 font-bold">${escapeHtml(entry.version)}</span> <span class="text-slate-500">(${escapeHtml(entry.date)})</span>: ${escapeHtml(entry.notes)}`;
    modalChangelog.appendChild(li);
  });

  modalDownloadBtn.href = game.download_url || '#';
  modal.classList.remove('hidden');
  modal.classList.add('flex');
  document.body.style.overflow = 'hidden';
}

function closeModal() {
  modal.classList.add('hidden');
  modal.classList.remove('flex');
  document.body.style.overflow = '';
}

function renderGames() {
  const q = searchQuery.trim().toLowerCase();
  const filtered = allGames.filter((g) => {
    if (activeFilter !== 'all' && g.status !== activeFilter) return false;
    if (!q) return true;
    return [g.title_en, g.engine, g.genre, g.type, g.release_tag]
      .join(' ')
      .toLowerCase()
      .includes(q);
  });

  if (filtered.length === 0) {
    gamesGrid.innerHTML =
      '<div class="col-span-full text-center py-12 bg-card border border-dashed border-slate-800 rounded-2xl text-slate-400">لا توجد نتائج مطابقة لبحثك حالياً.</div>';
    return;
  }

  gamesGrid.innerHTML = filtered
    .map((game) => {
      const isDone = game.status === 'مكتمل';
      const contain = isContainCover(game);
      const badgeCls = isDone
        ? 'bg-emerald-500/20 text-emerald-300 border-emerald-400/40'
        : 'bg-amber-500/20 text-amber-300 border-amber-400/40';
      const imgCls = contain
        ? 'w-full h-full object-contain p-4'
        : 'w-full h-full object-cover object-center';

      return `
        <article
          class="game-card group bg-card hover:bg-cardHover border border-slate-800 hover:border-sky-400/40 rounded-2xl overflow-hidden flex flex-col transition duration-200 hover:-translate-y-1 cursor-pointer"
          data-id="${escapeHtml(game.id)}"
          tabindex="0"
        >
          <div class="relative aspect-video w-full bg-gradient-to-br from-slate-900 to-[#090d16] overflow-hidden">
            <img src="${escapeHtml(resolveAsset(game.cover))}" alt="${escapeHtml(game.title_en)}" class="${imgCls}" loading="lazy" />
            <span class="absolute top-3 left-3 px-2.5 py-0.5 rounded-full text-[11px] font-bold backdrop-blur-md border ${badgeCls}">
              ${escapeHtml(game.status)}
            </span>
          </div>

          <div class="p-4 flex flex-col gap-3 flex-1">
            <div class="flex items-start justify-between gap-2">
              <div class="min-w-0">
                <h3 dir="ltr" class="text-base sm:text-lg font-extrabold text-slate-100 truncate text-start">
                  ${escapeHtml(game.title_en)}
                </h3>
                <div class="text-xs text-slate-400">${escapeHtml(game.genre || game.type || '')}</div>
              </div>
              <span class="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-sky-400/10 text-sky-300 border border-sky-400/30 shrink-0">
                ${escapeHtml(game.version)}
              </span>
            </div>

            <div class="flex flex-wrap gap-1.5 text-[11px] text-slate-300">
              <span class="px-2 py-0.5 rounded-md bg-obsidian/80 border border-slate-800">${escapeHtml(game.type || 'لعبة')}</span>
              <span class="px-2 py-0.5 rounded-md bg-obsidian/80 border border-slate-800">${escapeHtml(game.engine || '')}</span>
              <span class="px-2 py-0.5 rounded-md bg-obsidian/80 border border-slate-800">${escapeHtml(game.file_size || '')}</span>
            </div>

            <div class="mt-auto pt-1">
              <div class="flex justify-between text-xs text-slate-400 mb-1.5">
                <span class="truncate">${escapeHtml(game.stage_note || game.status)}</span>
                <strong class="text-slate-200">${Number(game.progress)}%</strong>
              </div>
              <div class="h-1.5 rounded-full bg-slate-800 overflow-hidden">
                <div class="h-full rounded-full bg-gradient-to-r from-amber-500 to-sky-400" style="width: ${Number(game.progress)}%"></div>
              </div>
            </div>

            <div class="flex items-center justify-between pt-2.5 border-t border-slate-800/90 text-xs text-slate-500">
              <span>تحديث: ${escapeHtml(game.updated_at)}</span>
              <span class="text-amber-400 font-bold group-hover:text-sky-300 transition">التفاصيل والتحميل ←</span>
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
    const res = await fetch(`${BASE}data/games.json?t=${Date.now()}`, { cache: 'no-store' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    allGames = Array.isArray(data.games) ? data.games : [];
    updateStats(allGames);
    renderGames();
  } catch (err) {
    gamesGrid.innerHTML = `<div class="col-span-full text-center py-12 bg-card border border-dashed border-slate-800 rounded-2xl text-red-400">تعذر تحميل بيانات التعريبات (${escapeHtml(err.message)}).</div>`;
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
  if (e.key === 'Escape' && !modal.classList.contains('hidden')) closeModal();
});

init();
