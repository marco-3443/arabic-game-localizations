import '../styles/theme.css';
import { escapeHtml, initFooter, initShell } from '../ui/shell.js';
import { initSlidingPill, refreshPageJuice } from '../ui/juice-engine.js';
import { supabase } from '../core/supabase.js';
import { getSiteSettings } from '../core/theme-engine.js';
import { getSiteLang, t, translateStatus } from '../lib/i18n.js';
import { verifyGamesJsonOrBlock } from '../security/shield.js';

const BASE = import.meta.env.BASE_URL;
const CACHE_BUSTER = Date.now();

const heroTitleEl = document.getElementById('heroTitle');
const heroSubtitleEl = document.getElementById('heroSubtitle');
const statsBarEl = document.getElementById('statsBar');
const gamesCatalogEl = document.getElementById('gamesCatalog');
const searchBarWrapper = document.getElementById('searchBarWrapper');
const filtersRow = document.getElementById('filtersRow');
const typeFilterWrapper = document.getElementById('typeFilterWrapper');
const filterDivider = document.getElementById('filterDivider');
const statusFilterWrapper = document.getElementById('statusFilterWrapper');
const heroSpotlight = document.getElementById('heroSpotlight');
const gamesGrid = document.getElementById('gamesGrid');
const searchInput = document.getElementById('searchInput');
const filterPills = document.getElementById('filterPills');
const typeFilterPills = document.getElementById('typeFilterPills');
const statTotal = document.getElementById('statTotal');
const statCompleted = document.getElementById('statCompleted');
const statInProgress = document.getElementById('statInProgress');
const statUpcoming = document.getElementById('statUpcoming');

let publishedGames = [];
let allGames = [];
let activeFilter = 'all';
let activeTypeFilter = 'all';
let searchQuery = '';

function resolveAsset(path) {
  if (!path) return '';
  if (/^https?:\/\//i.test(path)) return path;
  return `${BASE}${path.replace(/^\/+/, '')}?v=${CACHE_BUSTER}`;
}

function updateStats(games) {
  statTotal.textContent = String(games.length);
  statCompleted.textContent = String(games.filter((g) => !g.is_locked && g.status === 'مكتمل').length);
  statInProgress.textContent = String(games.filter((g) => !g.is_locked && g.status === 'قيد التطوير').length);
  if (statUpcoming) {
    statUpcoming.textContent = String(games.filter((g) => g.isUpcoming).length);
  }
}

function applyGridColumns(cols) {
  if (!gamesGrid) return;
  const colClass =
    cols === 2
      ? 'grid grid-cols-1 md:grid-cols-2 gap-5 pb-4'
      : cols === 4
        ? 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5 pb-4'
        : 'grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5 pb-4';
  gamesGrid.className = colClass;
}

function applyHomeVisibilityAndTexts(settings) {
  const isEn = getSiteLang() === 'en';
  if (heroTitleEl) {
    heroTitleEl.textContent = isEn
      ? settings.hero_title_en || 'Arabic Localizations Library'
      : settings.hero_title || 'مكتبة التعريبات العربية';
  }
  if (heroSubtitleEl) {
    heroSubtitleEl.textContent = isEn
      ? settings.hero_subtitle_en ||
        'High-quality Arabic localizations for games and software powered by AI & reverse engineering.'
      : settings.hero_subtitle;
  }
  statsBarEl?.classList.toggle('hidden', !settings.show_stats_bar);
  searchBarWrapper?.classList.toggle('hidden', !settings.show_search_bar);
  typeFilterWrapper?.classList.toggle('hidden', !settings.show_type_filters);
  statusFilterWrapper?.classList.toggle('hidden', !settings.show_status_filters);
  filterDivider?.classList.toggle('hidden', !(settings.show_type_filters && settings.show_status_filters));
  filtersRow?.classList.toggle('hidden', !(settings.show_type_filters || settings.show_status_filters));
  gamesCatalogEl?.classList.toggle(
    'hidden',
    !(settings.show_search_bar || settings.show_type_filters || settings.show_status_filters)
  );
}

function renderHeroSpotlight(games, settings) {
  if (!heroSpotlight) return;
  if (!settings.spotlight_enabled) {
    heroSpotlight.classList.add('hidden');
    return;
  }

  let featured = null;
  if (settings.spotlight_game_id && settings.spotlight_game_id !== 'auto') {
    featured = games.find((g) => g.id === settings.spotlight_game_id && !g.is_locked) || null;
  }

  if (!featured) {
    const completed = games.filter(
      (g) => !g.is_locked && (g.status === 'مكتمل' || Number(g.progress) === 100)
    );
    if (completed.length > 0) {
      featured = [...completed].sort((a, b) =>
        String(b.updated_at || '').localeCompare(String(a.updated_at || ''))
      )[0];
    }
  }

  if (!featured) {
    heroSpotlight.classList.add('hidden');
    return;
  }

  const isEn = getSiteLang() === 'en';
  const arrow = isEn ? '→' : '←';
  const gameHref = `${BASE}game.html?id=${encodeURIComponent(featured.id)}`;
  const workDurationLabel = isEn
    ? featured.work_hours_en || (Number(featured.workHours) > 0 ? `${Number(featured.workHours)} Hours` : '')
    : featured.workDuration
      ? String(featured.workDuration)
      : Number(featured.workHours) > 0
        ? `${Number(featured.workHours)} ساعة`
        : '';
  const summaryParts = [
    settings.card_show_version ? featured.version : '',
    settings.card_show_size ? (isEn ? featured.file_size_en || featured.file_size : featured.file_size) : '',
    settings.card_show_engine ? featured.engine : '',
  ].filter(Boolean);
  if (settings.card_show_work_hours && workDurationLabel) {
    summaryParts.push(`${t('home_work_hours')} ${workDurationLabel}`);
  }
  const pct = Number(featured.progress) || 100;
  const badgeText =
    isEn && settings.spotlight_badge_text === 'إصدار مميز'
      ? 'Featured Release'
      : settings.spotlight_badge_text || 'إصدار مميز';
  const downloadLabel = t('hero_download_btn');
  const noteText =
    String(settings.spotlight_custom_note || '').trim() ||
    (isEn ? featured.description_en || featured.description : featured.description) ||
    (isEn ? featured.status_note_en || t('home_spotlight_ready') : featured.stage_note || t('home_spotlight_ready'));
  const stageText = isEn
    ? featured.status_note_en || t('home_spotlight_ready')
    : featured.stage_note || t('home_spotlight_ready');

  const featuredIsApp = featured.type === 'برنامج' || featured.type === 'أداة تعديل';
  const featuredContain =
    featuredIsApp || featured.cover_mode === 'contain' || (featured.cover && featured.cover.endsWith('.png'));
  const featuredCoverUrl = resolveAsset(featured.cover);

  heroSpotlight.classList.remove('hidden');
  heroSpotlight.setAttribute('data-juice-tilt', '');
  heroSpotlight.setAttribute('data-juice-tilt-max', '2.2');
  heroSpotlight.removeAttribute('data-juice-tilt-bound');
  heroSpotlight.innerHTML = `
    <div class="relative overflow-hidden">
      <img
        src="${escapeHtml(featuredCoverUrl)}"
        alt=""
        aria-hidden="true"
        class="absolute inset-0 w-full h-full object-cover opacity-20 blur-2xl scale-125 pointer-events-none select-none"
      />
      <div class="absolute inset-0 bg-gradient-to-t from-[var(--bg-main)] via-[var(--bg-card)]/80 to-[var(--bg-card)]/60 backdrop-blur-2xl pointer-events-none"></div>

      <div class="relative z-10 grid grid-cols-1 lg:grid-cols-12 items-stretch">
        <div class="lg:col-span-5 flex items-center justify-center p-5 sm:p-7">
          <div class="relative w-full h-full min-h-[220px] max-h-[280px] rounded-2xl overflow-hidden border border-white/[0.08] bg-[#08090d]/70 shadow-2xl flex items-center justify-center ${featuredContain ? 'p-5' : ''}">
            <img
              src="${escapeHtml(featuredCoverUrl)}"
              alt="${escapeHtml(featured.title_en)}"
              class="w-full h-full max-h-[260px] ${featuredContain ? 'object-contain' : 'object-cover object-center'} rounded-xl"
            />
          </div>
        </div>

        <div class="lg:col-span-7 p-5 sm:p-8 flex flex-col justify-between gap-6">
          <div class="space-y-3.5">
            <div class="flex flex-wrap items-center gap-2.5">
              <span class="px-3 py-1 rounded-full text-xs font-black bg-[var(--accent-primary)]/18 text-[var(--accent-secondary)] border border-[var(--border-accent)]">
                ✨ ${escapeHtml(badgeText)}
              </span>
              <span class="px-3 py-1 rounded-full text-xs font-black bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                ${escapeHtml(translateStatus(featured.status || 'مكتمل'))} ${pct}%
              </span>
              ${
                settings.card_show_date
                  ? `<span class="text-xs font-bold text-slate-400 ms-auto">${escapeHtml(featured.updated_at || '')}</span>`
                  : ''
              }
            </div>

            <div>
              <h2 dir="ltr" class="text-2xl sm:text-4xl font-black text-white tracking-tight text-start">${escapeHtml(featured.title_en)}</h2>
              <p class="text-sm sm:text-base text-slate-300 font-bold mt-2.5 leading-relaxed max-w-2xl">
                ${escapeHtml(noteText)}
              </p>
            </div>
          </div>

          <div class="space-y-4">
            <div class="space-y-2">
              <div class="flex items-center justify-between text-xs sm:text-sm font-extrabold">
                <span class="text-slate-300">${escapeHtml(stageText)}</span>
                <span class="text-emerald-300 font-black">${pct}%</span>
              </div>
              <div class="h-2.5 bg-[#08090d]/85 border border-white/[0.08] juice-liquid-bar">
                <div class="h-full juice-liquid-fill" style="width: ${pct}%"></div>
              </div>
            </div>

            <div class="flex flex-wrap items-center justify-between gap-4 pt-3 border-t border-white/[0.08]">
              <div class="text-xs sm:text-sm font-bold text-slate-300/90 tracking-wide">
                ${escapeHtml(summaryParts.join('  ·  '))}
              </div>
              <a href="${escapeHtml(gameHref)}" class="btn-gold text-sm sm:text-base px-6 py-3 shadow-xl">
                <span>${escapeHtml(downloadLabel)}</span>
                <span aria-hidden="true">${arrow}</span>
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  `;
  refreshPageJuice(heroSpotlight.parentElement || document);
}

function sortGames(list, sortMode) {
  const copy = [...list];
  if (sortMode === 'alphabetical') {
    return copy.sort((a, b) => String(a.title_en || '').localeCompare(String(b.title_en || '')));
  }
  if (sortMode === 'progress') {
    return copy.sort((a, b) => (Number(b.progress) || 0) - (Number(a.progress) || 0));
  }
  return copy.sort((a, b) => String(b.updated_at || '').localeCompare(String(a.updated_at || '')));
}

function getAspectClass(ratio) {
  if (ratio === '4/3') return 'aspect-[4/3]';
  if (ratio === '16/10') return 'aspect-[16/10]';
  return 'aspect-[16/9]';
}

function renderGames() {
  const settings = getSiteSettings();
  const isEn = getSiteLang() === 'en';
  const arrow = isEn ? '→' : '←';
  applyGridColumns(settings.grid_columns);
  const aspectCls = getAspectClass(settings.card_aspect_ratio);
  const imgFitCls = settings.card_image_fit === 'contain' ? 'object-contain p-2' : 'object-cover object-center';

  const q = settings.show_search_bar ? searchQuery.trim().toLowerCase() : '';
  const typeFilter = settings.show_type_filters ? activeTypeFilter : 'all';
  const statusFilter = settings.show_status_filters ? activeFilter : 'all';

  const filtered = sortGames(
    allGames.filter((g) => {
      const projectType = g.type === 'برنامج' || g.type === 'أداة تعديل' ? 'برنامج' : 'لعبة';
      if (typeFilter !== 'all' && projectType !== typeFilter) return false;
      if (statusFilter !== 'all' && g.status !== statusFilter) return false;
      if (!q) return true;
      return [g.title_en, g.engine, g.genre, projectType, g.release_tag, g.id]
        .join(' ')
        .toLowerCase()
        .includes(q);
    }),
    settings.default_sort
  );

  if (filtered.length === 0) {
    gamesGrid.innerHTML = `<div class="col-span-full text-center py-12 surface-card rounded-2xl text-lg font-bold text-white">${escapeHtml(t('home_empty'))}</div>`;
    return;
  }

  const hasArabic = (str) => /[\u0600-\u06FF]/.test(String(str || ''));
  const downloadLabel =
    isEn && hasArabic(settings.download_btn_label)
      ? t('hero_download_btn')
      : settings.download_btn_label || t('hero_download_btn');
  const lockedLabel =
    isEn && hasArabic(settings.locked_btn_label) ? 'Locked' : settings.locked_btn_label || 'مغلق';
  const upcomingLabel =
    isEn && hasArabic(settings.upcoming_btn_label)
      ? 'Coming Soon'
      : settings.upcoming_btn_label || 'قريباً للتعريب';

  gamesGrid.innerHTML = filtered
    .map((game) => {
      if (game.isUpcoming) {
        const upcomingHref = `${BASE}game.html?upcoming=${encodeURIComponent(game.steam_app_id)}`;
        return `
          <a
            href="${escapeHtml(upcomingHref)}"
            data-juice-tilt
            data-juice-stagger
            class="group surface-card-hover rounded-2xl overflow-hidden flex flex-col"
          >
            <div class="relative ${aspectCls} w-full bg-[#08090d] overflow-hidden border-b border-white/[0.06]">
              <img src="${escapeHtml(game.cover)}" alt="${escapeHtml(game.title_en)}" class="w-full h-full ${imgFitCls} transition duration-500 group-hover:scale-[1.04]" loading="lazy" />
              <div class="absolute inset-0 bg-gradient-to-t from-[#08090d]/85 via-transparent to-transparent"></div>
              <span class="absolute top-3 start-3 px-2.5 py-1 rounded-full text-[11px] font-extrabold bg-[#08090d]/80 backdrop-blur-md text-slate-200 border border-white/10">
                ${escapeHtml(t('home_type_game'))}
              </span>
              <span class="absolute top-3 end-3 px-2.5 py-1 rounded-full text-[11px] font-black bg-[#08090d]/85 backdrop-blur-md text-[var(--accent-secondary)] border border-[var(--border-accent)]">
                ⏳ ${escapeHtml(translateStatus(game.status))}
              </span>
            </div>

            <div class="p-5 flex flex-col gap-3.5 flex-1">
              <div class="min-w-0 space-y-1">
                <h2 dir="ltr" class="text-lg sm:text-xl font-black text-white truncate text-start group-hover:text-[var(--accent-secondary)] transition">
                  ${escapeHtml(game.title_en)}
                </h2>
                <div class="text-xs font-bold text-slate-400 tracking-wide">
                  Steam #${escapeHtml(game.steam_app_id)} · ${escapeHtml(t('home_upcoming_prep'))}
                </div>
              </div>

              <p class="text-xs sm:text-sm font-bold text-slate-300/90 leading-relaxed line-clamp-2">
                ${escapeHtml(
                  isEn
                    ? game.developer_note_en ||
                        (hasArabic(game.developer_note) ? t('home_upcoming_default_note') : game.developer_note) ||
                        t('home_upcoming_default_note')
                    : game.developer_note || t('home_upcoming_default_note')
                )}
              </p>

              <div class="mt-auto pt-3 border-t border-white/[0.06] flex items-center justify-between gap-2">
                ${
                  settings.card_show_date
                    ? `<span class="text-xs text-slate-400 font-bold">${escapeHtml(game.updated_at)}</span>`
                    : '<span></span>'
                }
                <span class="px-3.5 py-1.5 rounded-xl text-xs font-extrabold bg-[var(--bg-elevated)] text-slate-300 border border-white/[0.07]">
                  🔒 ${escapeHtml(upcomingLabel)}
                </span>
              </div>
            </div>
          </a>
        `;
      }

      const isLocked = Boolean(game.is_locked || game.id === 'pbz-ar');
      const isDone = !isLocked && (game.status === 'مكتمل' || Number(game.progress) === 100);
      const isApp = game.type === 'برنامج' || game.type === 'أداة تعديل';
      const isContain = isApp || game.cover_mode === 'contain' || (game.cover && game.cover.endsWith('.png'));
      const cardCoverUrl = resolveAsset(game.cover);
      const cardCoverFit = isContain ? 'object-contain p-5 relative z-10' : imgFitCls;
      const cardCoverBg = isContain ? 'bg-[#090b12]' : 'bg-[#08090d]';
      const typeBadgeLabel = isApp ? t('home_type_app') : t('home_type_game');
      const gameHref = `${BASE}game.html?id=${encodeURIComponent(game.id)}`;
      const genreText = isEn ? game.genre_en || game.genre || '' : game.genre || game.type || '';
      const stageNoteText = isEn
        ? game.status_note_en || translateStatus(game.status)
        : game.stage_note || game.status;

      const badgeCls = isLocked
        ? 'bg-[#1a1014]/95 text-rose-300 border border-rose-500/40'
        : isDone
          ? 'bg-emerald-500/95 text-[#08090d]'
          : 'bg-[var(--accent-primary)] text-[var(--accent-contrast)]';
      const badgeText = isLocked ? t('home_discontinued_badge') : translateStatus(game.status);

      const workDurationLabel =
        !isLocked && Number(game.progress) === 100
          ? isEn
            ? game.work_hours_en || (Number(game.workHours) > 0 ? `${Number(game.workHours)} Hours` : '')
            : game.workDuration
              ? String(game.workDuration)
              : Number(game.workHours) > 0
                ? `${Number(game.workHours)} ساعة`
                : ''
          : '';

      const techSummaryParts = [
        settings.card_show_version ? game.version : '',
        settings.card_show_size ? (isEn ? game.file_size_en || game.file_size : game.file_size) : '',
        settings.card_show_engine ? game.engine : '',
        settings.card_show_work_hours && workDurationLabel ? `⏱️ ${workDurationLabel}` : '',
      ].filter(Boolean);
      const techSummary = techSummaryParts.join('  ·  ');

      const coverBackdropHtml = isContain
        ? `<img src="${escapeHtml(cardCoverUrl)}" alt="" aria-hidden="true" class="absolute inset-0 w-full h-full object-cover opacity-20 blur-2xl scale-125 pointer-events-none" />`
        : '';

      if (isLocked) {
        const lockReason = isEn
          ? game.status_note_en || t('home_pbz_lock_reason')
          : game.lock_message || t('home_pbz_lock_reason');

        return `
          <div data-juice-tilt data-juice-stagger class="surface-card rounded-2xl overflow-hidden flex flex-col border-rose-500/25">
            <div class="relative ${aspectCls} w-full ${cardCoverBg} overflow-hidden border-b border-white/[0.06]">
              ${coverBackdropHtml}
              <img src="${escapeHtml(cardCoverUrl)}" alt="${escapeHtml(game.title_en)}" class="w-full h-full ${cardCoverFit} opacity-80" loading="lazy" />
              <div class="absolute inset-0 bg-gradient-to-t from-[#08090d]/85 via-transparent to-transparent"></div>
              <span class="absolute top-3 start-3 z-10 px-2.5 py-1 rounded-full text-[11px] font-extrabold bg-[#08090d]/80 backdrop-blur-md text-slate-200 border border-white/10">
                ${escapeHtml(typeBadgeLabel)}
              </span>
              <span class="absolute top-3 end-3 z-10 px-2.5 py-1 rounded-full text-[11px] font-black ${badgeCls}">
                ${escapeHtml(badgeText)}
              </span>
            </div>

            <div class="p-5 flex flex-col gap-3.5 flex-1">
              <div class="min-w-0 space-y-1">
                <h2 dir="ltr" class="text-lg sm:text-xl font-black text-white truncate text-start">
                  ${escapeHtml(game.title_en)}
                </h2>
                <div class="text-xs font-bold text-slate-400 truncate tracking-wide">
                  ${escapeHtml(genreText)} ${techSummary ? ` · ${escapeHtml(techSummary)}` : ''}
                </div>
              </div>

              <div class="rounded-xl bg-rose-950/35 border border-rose-500/30 px-3.5 py-2.5 text-xs sm:text-sm font-extrabold text-rose-200 leading-relaxed">
                ${escapeHtml(lockReason)}
              </div>

              <div class="mt-auto pt-3 border-t border-white/[0.06] flex items-center justify-between gap-2">
                <a href="${escapeHtml(gameHref)}" class="text-xs font-bold text-slate-400 hover:text-white transition">
                  ${escapeHtml(t('home_official_details'))}
                </a>
                <button
                  type="button"
                  disabled
                  class="px-3.5 py-1.5 rounded-xl text-xs font-extrabold bg-rose-950/40 text-rose-300 border border-rose-500/30 cursor-not-allowed"
                >
                  🔒 ${escapeHtml(lockedLabel)}
                </button>
              </div>
            </div>
          </div>
        `;
      }

      const progressPct = Number(game.progress) || 0;

      return `
        <a
          href="${escapeHtml(gameHref)}"
          data-juice-tilt
          data-juice-stagger
          class="group surface-card-hover rounded-2xl overflow-hidden flex flex-col"
        >
          <div class="relative ${aspectCls} w-full ${cardCoverBg} overflow-hidden border-b border-white/[0.06]">
            ${coverBackdropHtml}
            <img src="${escapeHtml(cardCoverUrl)}" alt="${escapeHtml(game.title_en)}" class="w-full h-full ${cardCoverFit} transition duration-500 group-hover:scale-[1.04]" loading="lazy" />
            <div class="absolute inset-0 bg-gradient-to-t from-[#08090d]/85 via-transparent to-transparent"></div>
            <span class="absolute top-3 start-3 z-10 px-2.5 py-1 rounded-full text-[11px] font-extrabold bg-[#08090d]/80 backdrop-blur-md text-slate-200 border border-white/10">
              ${escapeHtml(typeBadgeLabel)}
            </span>
            <span class="absolute top-3 end-3 z-10 px-2.5 py-1 rounded-full text-[11px] font-black shadow ${badgeCls}">
              ${escapeHtml(badgeText)}
            </span>
          </div>

          <div class="p-5 flex flex-col gap-3.5 flex-1">
            <div class="min-w-0 space-y-1">
              <h2 dir="ltr" class="text-lg sm:text-xl font-black text-white truncate text-start group-hover:text-[var(--accent-secondary)] transition">
                ${escapeHtml(game.title_en)}
              </h2>
              <div class="text-xs font-bold text-slate-400 truncate">
                ${escapeHtml(genreText)}
              </div>
            </div>

            ${
              techSummary
                ? `<div class="text-xs font-bold text-slate-300/85 truncate tracking-wide">
                     ${escapeHtml(techSummary)}
                   </div>`
                : ''
            }

            ${
              settings.card_show_progress
                ? `<div class="mt-auto space-y-2 pt-1">
                     <div class="flex items-center justify-between text-xs font-bold">
                       <span class="truncate text-slate-400">${escapeHtml(stageNoteText)}</span>
                       <strong class="theme-secondary-text font-black shrink-0">${progressPct}%</strong>
                     </div>
                     <div class="h-2 bg-[#08090d] border border-white/[0.06] juice-liquid-bar">
                       <div class="h-full juice-liquid-fill" style="width: ${progressPct}%"></div>
                     </div>
                   </div>`
                : '<div class="mt-auto"></div>'
            }

            <div class="pt-3 border-t border-white/[0.06] flex items-center justify-between gap-2">
              ${
                settings.card_show_date
                  ? `<span class="text-xs text-slate-400 font-bold">${escapeHtml(game.updated_at)}</span>`
                  : '<span></span>'
              }
              <span class="juice-spring px-4 py-1.5 rounded-xl text-xs font-extrabold bg-[var(--accent-primary)] text-[var(--accent-contrast)] group-hover:bg-[var(--accent-primary-hover)]">
                ${escapeHtml(downloadLabel)} ${arrow}
              </span>
            </div>
          </div>
        </a>
      `;
    })
    .join('');

  refreshPageJuice(gamesGrid);
}

async function init() {
  void initShell();
  initFooter();
  applyHomeVisibilityAndTexts(getSiteSettings());

  const syncStatusPill = initSlidingPill(filterPills, 'button[data-filter]', 'active');
  const syncTypePill = initSlidingPill(typeFilterPills, 'button[data-type-filter]', 'active');

  window.addEventListener('agl:settings-updated', (e) => {
    const s = e?.detail || getSiteSettings();
    applyHomeVisibilityAndTexts(s);
    renderHeroSpotlight(publishedGames, s);
    renderGames();
    syncStatusPill();
    syncTypePill();
  });

  window.addEventListener('agl:lang-updated', () => {
    const s = getSiteSettings();
    applyHomeVisibilityAndTexts(s);
    renderHeroSpotlight(publishedGames, s);
    renderGames();
    syncStatusPill();
    syncTypePill();
  });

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
    syncStatusPill();
    renderGames();
  });

  typeFilterPills?.addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-type-filter]');
    if (!btn) return;
    activeTypeFilter = btn.getAttribute('data-type-filter') || 'all';
    typeFilterPills.querySelectorAll('button[data-type-filter]').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    syncTypePill();
    renderGames();
  });

  try {
    const res = await fetch(`${BASE}data/games.json?t=${Date.now()}`, { cache: 'no-store' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const rawText = await res.text();
    const data = await verifyGamesJsonOrBlock(rawText);
    publishedGames = Array.isArray(data.games) ? data.games : [];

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
          developer_note_en: u.developer_note_en || '',
          updated_at: u.created_at ? new Date(u.created_at).toISOString().slice(0, 10) : '',
          isUpcoming: true,
        }));
      }
    } catch {
      // Keep published games if upcoming fetch fails
    }

    allGames = [...publishedGames, ...upcomingList];
    const currentSettings = getSiteSettings();
    updateStats(allGames);
    applyHomeVisibilityAndTexts(currentSettings);
    renderHeroSpotlight(publishedGames, currentSettings);
    renderGames();
  } catch (err) {
    gamesGrid.innerHTML = `<div class="col-span-full text-center py-12 surface-card rounded-2xl text-red-300 font-bold">${escapeHtml(t('home_load_error'))} ${escapeHtml(err.message)}</div>`;
  }
}

init();
