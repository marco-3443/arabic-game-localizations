import './style.css';
import { initNavbarAuth, escapeHtml } from './authNav.js';
import { initFooter } from './footer.js';

const BASE = import.meta.env.BASE_URL;
const CACHE_BUSTER = Date.now();

const spotlightHero = document.getElementById('spotlightHero');
const gamesGrid = document.getElementById('gamesGrid');
const searchInput = document.getElementById('searchInput');
const filterPills = document.getElementById('filterPills');
const statTotal = document.getElementById('statTotal');
const statCompleted = document.getElementById('statCompleted');
const statInProgress = document.getElementById('statInProgress');

let allGames = [];
let activeFilter = 'all';
let searchQuery = '';

function resolveAsset(path) {
  if (!path) return '';
  if (/^https?:\/\//i.test(path)) return path;
  return `${BASE}${path.replace(/^\/+/, '')}?v=${CACHE_BUSTER}`;
}

function isContainCover(game) {
  return game.cover_mode === 'contain' || (game.cover && game.cover.endsWith('.png'));
}

function updateStats(games) {
  statTotal.textContent = String(games.length);
  statCompleted.textContent = String(games.filter((g) => g.status === 'مكتمل').length);
  statInProgress.textContent = String(games.filter((g) => g.status === 'قيد التطوير').length);
}

function renderSpotlight(games) {
  if (!spotlightHero || games.length === 0) return;
  const featured = games.find((g) => g.id === 'phantom-blade-zero') || games[0];
  const gameHref = `${BASE}game.html?id=${encodeURIComponent(featured.id)}`;
  const coverUrl = resolveAsset(featured.cover);

  spotlightHero.innerHTML = `
    <img
      src="${escapeHtml(coverUrl)}"
      alt="${escapeHtml(featured.title_en)}"
      class="absolute inset-0 w-full h-full object-cover object-center opacity-50 scale-105"
    />
    <div class="absolute inset-0 bg-gradient-to-t from-[#050811] via-[#050811]/75 to-transparent"></div>
    <div class="absolute inset-0 bg-gradient-to-l from-[#050811]/90 via-[#050811]/40 to-transparent"></div>

    <div class="relative z-10 w-full p-6 sm:p-9 lg:p-10 space-y-4">
      <div class="flex flex-wrap items-center gap-2.5">
        <span class="px-3 py-1 rounded-full text-xs font-extrabold bg-gradient-to-r from-sky-500/30 to-violet-500/30 text-sky-200 border border-sky-400/40">
          ✨ المشروع المميز حالياً
        </span>
        <span class="px-3 py-1 rounded-full text-xs font-bold bg-violet-500/20 text-violet-200 border border-violet-400/35">
          ${escapeHtml(featured.engine || 'UE5')} • ${escapeHtml(featured.version)}
        </span>
      </div>

      <h2 dir="ltr" class="text-3xl sm:text-5xl font-extrabold text-white tracking-tight text-start">
        ${escapeHtml(featured.title_en)}
      </h2>

      <p class="text-sm sm:text-base text-slate-200 max-w-2xl leading-relaxed">
        ${escapeHtml(featured.description || '')}
      </p>

      <div class="max-w-xl space-y-2 pt-1">
        <div class="flex justify-between text-xs sm:text-sm font-bold">
          <span class="text-sky-300">${escapeHtml(featured.stage_note || featured.status)}</span>
          <span class="text-white">${Number(featured.progress)}%</span>
        </div>
        <div class="h-3 rounded-full bg-white/10 overflow-hidden border border-white/10">
          <div class="h-full rounded-full bg-gradient-to-r from-sky-400 via-indigo-400 to-violet-500" style="width: ${Number(featured.progress)}%"></div>
        </div>
      </div>

      <div class="flex flex-wrap items-center gap-3 pt-2">
        <a href="${escapeHtml(gameHref)}" class="btn-gold px-6 py-3 text-sm sm:text-base">
          عرض الصفحة والتحميل ←
        </a>
        <a href="#gamesCatalog" class="btn-ghost px-5 py-3 text-sm">
          تصفح جميع المشاريع
        </a>
      </div>
    </div>
  `;
}

function renderGames() {
  const q = searchQuery.trim().toLowerCase();
  const filtered = allGames.filter((g) => {
    if (activeFilter !== 'all' && g.status !== activeFilter) return false;
    if (!q) return true;
    return [g.title_en, g.engine, g.genre, g.type, g.release_tag, g.id]
      .join(' ')
      .toLowerCase()
      .includes(q);
  });

  if (filtered.length === 0) {
    gamesGrid.innerHTML =
      '<div class="col-span-full text-center py-14 glass-card rounded-3xl text-slate-400">لا توجد نتائج مطابقة لبحثك حالياً.</div>';
    return;
  }

  gamesGrid.innerHTML = filtered
    .map((game) => {
      const isDone = game.status === 'مكتمل';
      const contain = isContainCover(game);
      const badgeCls = isDone
        ? 'bg-sky-500/25 text-sky-200 border-sky-400/50'
        : 'bg-violet-500/25 text-violet-200 border-violet-400/50';
      const imgCls = contain
        ? 'w-full h-full object-contain p-6 transition duration-300 group-hover:scale-105'
        : 'w-full h-full object-cover object-center transition duration-300 group-hover:scale-105';
      const gameHref = `${BASE}game.html?id=${encodeURIComponent(game.id)}`;

      return `
        <a
          href="${escapeHtml(gameHref)}"
          class="group glass-card-hover rounded-3xl overflow-hidden flex flex-col hover:scale-[1.02] transition duration-300"
        >
          <div class="relative aspect-video w-full bg-gradient-to-br from-slate-900 to-[#050811] overflow-hidden">
            <img src="${escapeHtml(resolveAsset(game.cover))}" alt="${escapeHtml(game.title_en)}" class="${imgCls}" loading="lazy" />
            <div class="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-[#0f172a] to-transparent"></div>
            <span class="absolute top-3.5 left-3.5 px-3 py-1 rounded-full text-xs font-extrabold backdrop-blur-md border ${badgeCls}">
              ${escapeHtml(game.status)}
            </span>
          </div>

          <div class="p-6 flex flex-col gap-4 flex-1">
            <div class="flex items-start justify-between gap-3">
              <div class="min-w-0">
                <h3 dir="ltr" class="text-xl sm:text-2xl font-extrabold text-white truncate text-start group-hover:text-sky-300 transition">
                  ${escapeHtml(game.title_en)}
                </h3>
                <div class="text-xs sm:text-sm text-slate-400 mt-0.5">${escapeHtml(game.genre || game.type || '')}</div>
              </div>
              <span class="px-3 py-1 rounded-full text-xs font-bold bg-sky-500/15 text-sky-300 border border-sky-400/35 shrink-0">
                ${escapeHtml(game.version)}
              </span>
            </div>

            <div class="flex flex-wrap gap-2 text-xs text-slate-300">
              <span class="px-2.5 py-1 rounded-lg bg-[#050811]/80 border border-white/10">${escapeHtml(game.type || 'لعبة')}</span>
              <span class="px-2.5 py-1 rounded-lg bg-[#050811]/80 border border-white/10">${escapeHtml(game.engine || '')}</span>
              <span class="px-2.5 py-1 rounded-lg bg-[#050811]/80 border border-white/10">${escapeHtml(game.file_size || '')}</span>
              ${
                Number(game.progress) === 100 && Number(game.workHours) > 0
                  ? `<span class="px-2.5 py-1 rounded-lg bg-amber-500/15 border border-amber-400/35 text-amber-300 font-bold">⏱️ مدة العمل: ${Number(game.workHours)} ساعة</span>`
                  : ''
              }
            </div>

            <div class="mt-auto pt-2">
              <div class="flex justify-between text-xs sm:text-sm text-slate-300 mb-2">
                <span class="truncate">${escapeHtml(game.stage_note || game.status)}</span>
                <strong class="text-sky-300">${Number(game.progress)}%</strong>
              </div>
              <div class="h-2 rounded-full bg-white/10 overflow-hidden">
                <div class="h-full rounded-full bg-gradient-to-r from-sky-400 via-indigo-400 to-violet-500" style="width: ${Number(game.progress)}%"></div>
              </div>
            </div>

            <div class="pt-3 border-t border-white/10 flex items-center justify-between gap-2">
              <span class="text-xs text-slate-500">تحديث: ${escapeHtml(game.updated_at)}</span>
              <span class="px-4 py-2 rounded-xl text-xs sm:text-sm font-extrabold bg-gradient-to-r from-sky-500/20 to-violet-500/20 text-sky-200 border border-sky-400/35 group-hover:from-sky-500 group-hover:to-violet-500 group-hover:text-white transition">
                عرض الصفحة والتحميل
              </span>
            </div>
          </div>
        </a>
      `;
    })
    .join('');
}

async function init() {
  void initNavbarAuth();
  initFooter();
  try {
    const res = await fetch(`${BASE}data/games.json?t=${Date.now()}`, { cache: 'no-store' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    allGames = Array.isArray(data.games) ? data.games : [];
    updateStats(allGames);
    renderSpotlight(allGames);
    renderGames();
  } catch (err) {
    gamesGrid.innerHTML = `<div class="col-span-full text-center py-12 glass-card rounded-3xl text-red-400">تعذر تحميل بيانات التعريبات (${escapeHtml(err.message)}).</div>`;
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

init();
