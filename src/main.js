import './style.css';
import { initNavbarAuth } from './authNav.js';
import { initFooter } from './footer.js';

const BASE = import.meta.env.BASE_URL;

const gamesGrid = document.getElementById('gamesGrid');
const searchInput = document.getElementById('searchInput');
const filterPills = document.getElementById('filterPills');
const statTotal = document.getElementById('statTotal');
const statCompleted = document.getElementById('statCompleted');
const statInProgress = document.getElementById('statInProgress');
const yearNow = document.getElementById('yearNow');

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
  return `${import.meta.env.BASE_URL}${path.replace(/^\/+/, '')}?v=${CACHE_BUSTER}`;
}

const CACHE_BUSTER = Date.now();

function isContainCover(game) {
  return game.cover_mode === 'contain' || (game.cover && game.cover.endsWith('.png'));
}

function updateStats(games) {
  statTotal.textContent = String(games.length);
  statCompleted.textContent = String(games.filter((g) => g.status === 'مكتمل').length);
  statInProgress.textContent = String(games.filter((g) => g.status === 'قيد التطوير').length);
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
      const gameHref = `${BASE}game.html?id=${encodeURIComponent(game.id)}`;

      return `
        <a
          href="${escapeHtml(gameHref)}"
          class="group bg-card hover:bg-cardHover border border-slate-800 hover:border-sky-400/40 rounded-2xl overflow-hidden flex flex-col transition duration-200 hover:-translate-y-1"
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
              ${
                Number(game.progress) === 100 && Number(game.workHours) > 0
                  ? `<span class="px-2 py-0.5 rounded-md bg-amber-500/10 border border-amber-400/30 text-amber-300 font-bold">⏱️ مدة العمل: ${Number(game.workHours)} ساعة</span>`
                  : ''
              }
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

            <div class="pt-2.5 border-t border-slate-800/90 flex items-center justify-between gap-2">
              <span class="text-[11px] text-slate-500">تحديث: ${escapeHtml(game.updated_at)}</span>
              <span class="px-3 py-1.5 rounded-lg text-xs font-bold bg-amber-500/15 text-amber-300 border border-amber-400/30 group-hover:bg-amber-400 group-hover:text-obsidian transition">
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
    const res = await fetch(`${import.meta.env.BASE_URL}data/games.json?t=${Date.now()}`, {
      cache: 'no-store',
    });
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

init();
