import '../styles/main.css';
import { escapeHtml, initFooter, initNavbarAuth } from '../lib/layout.js';
import { supabase } from '../lib/supabase.js';
import { verifyGamesJsonOrBlock } from '../security/shield.js';

const BASE = import.meta.env.BASE_URL;
const CACHE_BUSTER = Date.now();

const gamesGrid = document.getElementById('gamesGrid');
const searchInput = document.getElementById('searchInput');
const filterPills = document.getElementById('filterPills');
const typeFilterPills = document.getElementById('typeFilterPills');
const statTotal = document.getElementById('statTotal');
const statCompleted = document.getElementById('statCompleted');
const statInProgress = document.getElementById('statInProgress');
const statUpcoming = document.getElementById('statUpcoming');

let allGames = [];
let activeFilter = 'all';
let activeTypeFilter = 'all';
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
  statCompleted.textContent = String(games.filter((g) => !g.is_locked && g.status === 'مكتمل').length);
  statInProgress.textContent = String(games.filter((g) => !g.is_locked && g.status === 'قيد التطوير').length);
  if (statUpcoming) {
    statUpcoming.textContent = String(games.filter((g) => g.isUpcoming).length);
  }
}

function renderGames() {
  const q = searchQuery.trim().toLowerCase();
  const filtered = allGames.filter((g) => {
    const projectType = g.type === 'برنامج' || g.type === 'أداة تعديل' ? 'برنامج' : 'لعبة';
    if (activeTypeFilter !== 'all' && projectType !== activeTypeFilter) return false;
    if (activeFilter !== 'all' && g.status !== activeFilter) return false;
    if (!q) return true;
    return [g.title_en, g.engine, g.genre, projectType, g.release_tag, g.id]
      .join(' ')
      .toLowerCase()
      .includes(q);
  });

  if (filtered.length === 0) {
    gamesGrid.innerHTML =
      '<div class="col-span-full text-center py-12 surface-card rounded-2xl text-lg font-bold text-white">لا توجد نتائج مطابقة لبحثك حالياً.</div>';
    return;
  }

  gamesGrid.innerHTML = filtered
    .map((game) => {
      if (game.isUpcoming) {
        const upcomingHref = `${BASE}game.html?upcoming=${encodeURIComponent(game.steam_app_id)}`;
        return `
          <a
            href="${escapeHtml(upcomingHref)}"
            class="group surface-card-hover rounded-2xl overflow-hidden flex flex-col"
          >
            <div class="relative aspect-video w-full bg-[var(--bg-elevated)] overflow-hidden border-b border-[var(--border-subtle)]">
              <img src="${escapeHtml(game.cover)}" alt="${escapeHtml(game.title_en)}" class="w-full h-full object-cover object-center transition duration-300 group-hover:scale-105 opacity-90" loading="lazy" />
              <span class="absolute top-3 left-3 px-3 py-1 rounded-lg text-xs sm:text-sm font-black bg-[var(--bg-main)]/95 text-[var(--accent-primary)] border border-[var(--border-accent)]">
                ⏳ ${escapeHtml(game.status)}
              </span>
              <span class="absolute top-3 right-3 px-2.5 py-1 rounded-lg text-xs font-extrabold bg-[var(--bg-main)]/90 text-white border border-[var(--border-subtle)]">
                🎮 لعبة
              </span>
            </div>

            <div class="p-5 flex flex-col gap-3 flex-1">
              <div class="flex items-start justify-between gap-2">
                <div class="min-w-0">
                  <h2 dir="ltr" class="text-xl font-black text-white truncate text-start group-hover:text-[var(--accent-primary)] transition">
                    ${escapeHtml(game.title_en)}
                  </h2>
                  <div class="text-sm text-[var(--accent-secondary)] font-bold mt-0.5">Steam #${escapeHtml(game.steam_app_id)}</div>
                </div>
                <span class="px-2.5 py-1 rounded-lg text-xs font-extrabold bg-[var(--bg-elevated)] text-slate-300 border border-[var(--border-subtle)] shrink-0">
                  قيد التحضير
                </span>
              </div>

              <div class="rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] px-3.5 py-2.5 text-sm font-bold text-slate-200">
                ${escapeHtml(game.developer_note || 'هذه اللعبة مدرجة ضمن قائمة التعريبات القادمة — ترقّبوا الإطلاق قريباً.')}
              </div>

              <div class="mt-auto pt-3 border-t border-[var(--border-subtle)] flex items-center justify-between gap-2">
                <span class="text-xs sm:text-sm text-slate-400 font-semibold">${escapeHtml(game.updated_at)}</span>
                <span class="px-4 py-2 rounded-xl text-sm font-extrabold bg-[var(--bg-elevated)] text-slate-300 border border-[var(--border-subtle)]">
                  🔒 التحميل مغلق • قريباً
                </span>
              </div>
            </div>
          </a>
        `;
      }

      const isLocked = Boolean(game.is_locked);
      const isDone = !isLocked && (game.status === 'مكتمل' || Number(game.progress) === 100);
      const workDurationLabel =
        !isLocked && Number(game.progress) === 100
          ? game.workDuration
            ? String(game.workDuration)
            : Number(game.workHours) > 0
              ? `${Number(game.workHours)} ساعة`
              : ''
          : '';
      const contain = isContainCover(game);
      const badgeCls = isLocked
        ? 'bg-[#1a1216] text-[#fda4af] border border-[#be123c]/50'
        : isDone
          ? 'bg-emerald-500 text-[#09090b]'
          : 'bg-[var(--accent-primary)] text-[var(--accent-contrast)]';
      const badgeText = isLocked ? 'تم إنهاء التعريب' : escapeHtml(game.status);
      const imgCls = contain
        ? 'w-full h-full object-contain p-5 transition duration-300 group-hover:scale-105'
        : 'w-full h-full object-cover object-center transition duration-300 group-hover:scale-105';
      const isApp = game.type === 'برنامج' || game.type === 'أداة تعديل';
      const typeBadgeLabel = isApp ? '💻 برنامج' : '🎮 لعبة';
      const gameHref = `${BASE}game.html?id=${encodeURIComponent(game.id)}`;

      const progressBlockHtml = isLocked
        ? `<div class="mt-auto pt-1">
             <div class="rounded-xl bg-[#141013] border border-[#be123c]/40 px-3.5 py-2 text-xs sm:text-sm font-extrabold text-[#fda4af]">
               ${escapeHtml(game.lock_message || 'تم إنهاء التعريب — التحميل مغلق.')}
             </div>
           </div>`
        : `<div class="mt-auto pt-1">
             <div class="flex justify-between text-sm font-bold text-white mb-1.5 gap-2">
               <span class="truncate text-slate-200">${escapeHtml(game.stage_note || game.status)}</span>
               <strong class="text-[var(--accent-primary)] font-black shrink-0">${Number(game.progress)}%</strong>
             </div>
             <div class="h-2.5 rounded-full bg-[var(--bg-elevated)] overflow-hidden border border-[var(--border-subtle)]">
               <div class="h-full rounded-full theme-progress-fill" style="width: ${Number(game.progress)}%"></div>
             </div>
           </div>`;

      const bottomCtaHtml = isLocked
        ? `<span class="px-4 py-2 rounded-xl text-sm font-extrabold bg-[#1a1216] text-[#fda4af] border border-[#be123c]/40">
             🔒 مغلق
           </span>`
        : `<span class="px-4 py-2 rounded-xl text-sm font-extrabold bg-[var(--accent-primary)] text-[var(--accent-contrast)] group-hover:bg-[var(--accent-primary-hover)] transition">
             عرض وتحميل ←
           </span>`;

      return `
        <a
          href="${escapeHtml(gameHref)}"
          class="group surface-card-hover rounded-2xl overflow-hidden flex flex-col"
        >
          <div class="relative aspect-video w-full bg-[var(--bg-elevated)] overflow-hidden border-b border-[var(--border-subtle)]">
            <img src="${escapeHtml(resolveAsset(game.cover))}" alt="${escapeHtml(game.title_en)}" class="${imgCls}" loading="lazy" />
            <span class="absolute top-3 left-3 px-3 py-1 rounded-lg text-xs sm:text-sm font-black shadow-md ${badgeCls}">
              ${badgeText}
            </span>
            <span class="absolute top-3 right-3 px-2.5 py-1 rounded-lg text-xs font-extrabold bg-[var(--bg-main)]/90 text-white border border-[var(--border-subtle)]">
              ${typeBadgeLabel}
            </span>
          </div>

          <div class="p-5 flex flex-col gap-3 flex-1">
            <div class="flex items-start justify-between gap-2">
              <div class="min-w-0">
                <h2 dir="ltr" class="text-xl font-black text-white truncate text-start group-hover:text-[var(--accent-primary)] transition">
                  ${escapeHtml(game.title_en)}
                </h2>
                <div class="text-sm text-[var(--accent-secondary)] font-bold mt-0.5">${escapeHtml(game.genre || game.type || '')}</div>
              </div>
              <span class="px-2.5 py-1 rounded-lg text-xs sm:text-sm font-extrabold bg-[var(--bg-elevated)] text-[var(--accent-secondary)] border border-[var(--border-subtle)] shrink-0">
                ${escapeHtml(game.version)}
              </span>
            </div>

            <div class="flex flex-wrap gap-2 text-xs sm:text-sm font-bold text-slate-200">
              <span class="px-2.5 py-1 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)]">${escapeHtml(game.engine || '')}</span>
              <span class="px-2.5 py-1 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)]">${escapeHtml(game.file_size || '')}</span>
              ${
                workDurationLabel
                  ? `<span class="px-2.5 py-1 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-accent)] text-[var(--accent-primary)] font-extrabold">⏱️ مدة العمل: ${escapeHtml(workDurationLabel)}</span>`
                  : ''
              }
            </div>

            ${progressBlockHtml}

            <div class="pt-3 border-t border-[var(--border-subtle)] flex items-center justify-between gap-2">
              <span class="text-xs sm:text-sm text-slate-300 font-semibold">${escapeHtml(game.updated_at)}</span>
              ${bottomCtaHtml}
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

  searchInput.addEventListener('input', (e) => {
    searchQuery = e.target.value || '';
    renderGames();
  });

  filterPills.addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-filter]');
    if (!btn) return;
    activeFilter = btn.getAttribute('data-filter') || 'all';
    filterPills.querySelectorAll('button[data-filter]').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    renderGames();
  });

  typeFilterPills?.addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-type-filter]');
    if (!btn) return;
    activeTypeFilter = btn.getAttribute('data-type-filter') || 'all';
    typeFilterPills.querySelectorAll('button[data-type-filter]').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    renderGames();
  });

  try {
    const res = await fetch(`${BASE}data/games.json?t=${Date.now()}`, { cache: 'no-store' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const rawText = await res.text();
    const data = await verifyGamesJsonOrBlock(rawText);
    const publishedGames = Array.isArray(data.games) ? data.games : [];

    let upcomingList = [];
    try {
      const { data: upData } = await supabase
        .from('upcoming_games')
        .select('*')
        .order('created_at', { ascending: false });
      if (Array.isArray(upData)) {
        upcomingList = upData.map((u) => ({
          id: `upcoming-${u.steam_app_id}`,
          steam_app_id: u.steam_app_id,
          steam_url: u.steam_url,
          title_en: u.title,
          type: 'لعبة',
          genre: 'قريباً للتعريب',
          engine: 'Steam',
          status: u.status_badge || 'قريباً للتعريب',
          cover: u.cover_url,
          developer_note: u.developer_note || '',
          updated_at: u.created_at ? new Date(u.created_at).toISOString().slice(0, 10) : '',
          isUpcoming: true,
        }));
      }
    } catch {
      // Keep published games if upcoming fetch fails
    }

    allGames = [...publishedGames, ...upcomingList];
    updateStats(allGames);
    renderGames();
  } catch (err) {
    gamesGrid.innerHTML = `<div class="col-span-full text-center py-12 surface-card rounded-2xl text-red-300 font-bold">تعذر تحميل بيانات الألعاب: ${escapeHtml(err.message)}</div>`;
  }
}

init();
