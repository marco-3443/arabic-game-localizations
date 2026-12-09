import '../styles/platform.css';
import { isAdminUser, supabase } from '../core/supabase.js';
import {
  DARK_THEMES,
  DEFAULT_SITE_SETTINGS,
  DEFAULT_THEME_ID,
  applyThemeById,
  getActiveThemeId,
  getSiteSettings,
  getStoredCustomColors,
  getThemeById,
  previewCustomColors,
  previewSiteSettings,
  saveCustomSiteTheme,
  saveSiteSettings,
  saveSiteTheme,
} from '../core/theme-engine.js';
import { autoTranslateToEn } from '../lib/auto-translate.js';
import { escapeHtml, initFooter, initShell } from '../ui/layout.js';
import { guardAdminEnvironment, initShield } from '../security/shield.js';

const BASE = import.meta.env.BASE_URL;

const settingsDenied = document.getElementById('settingsDenied');
const settingsWorkspace = document.getElementById('settingsWorkspace');
const siteSettingsSaveStatus = document.getElementById('siteSettingsSaveStatus');
const saveSiteSettingsBtn = document.getElementById('saveSiteSettingsBtn');
const resetSiteSettingsBtn = document.getElementById('resetSiteSettingsBtn');
const exportSettingsBtn = document.getElementById('exportSettingsBtn');
const importSettingsInput = document.getElementById('importSettingsInput');

const tabsNav = document.getElementById('settingsTabsNav');
const tabPanels = document.querySelectorAll('.settings-tab-panel');

const settingBrandName = document.getElementById('settingBrandName');
const settingDeveloperTag = document.getElementById('settingDeveloperTag');
const settingLogoMode = document.getElementById('settingLogoMode');
const settingCustomLogoUrl = document.getElementById('settingCustomLogoUrl');
const settingLogoSizePx = document.getElementById('settingLogoSizePx');
const settingHeroTitle = document.getElementById('settingHeroTitle');
const settingHeroSubtitle = document.getElementById('settingHeroSubtitle');
const settingFooterCopyright = document.getElementById('settingFooterCopyright');
const settingFooterDescription = document.getElementById('settingFooterDescription');

const themeCatalogGrid = document.getElementById('themeCatalogGrid');
const customActiveBadge = document.getElementById('customActiveBadge');
const pickBgMain = document.getElementById('pickBgMain');
const hexBgMain = document.getElementById('hexBgMain');
const pickBgCard = document.getElementById('pickBgCard');
const hexBgCard = document.getElementById('hexBgCard');
const pickAccentPrimary = document.getElementById('pickAccentPrimary');
const hexAccentPrimary = document.getElementById('hexAccentPrimary');
const pickAccentSecondary = document.getElementById('pickAccentSecondary');
const hexAccentSecondary = document.getElementById('hexAccentSecondary');
const saveCustomColorsBtn = document.getElementById('saveCustomColorsBtn');
const resetThemeBtn = document.getElementById('resetThemeBtn');
const themeSaveStatus = document.getElementById('themeSaveStatus');
const settingSurfaceOpacity = document.getElementById('settingSurfaceOpacity');
const valSurfaceOpacity = document.getElementById('valSurfaceOpacity');
const settingGlassBlur = document.getElementById('settingGlassBlur');
const valGlassBlur = document.getElementById('valGlassBlur');
const settingBaseFontScale = document.getElementById('settingBaseFontScale');
const valBaseFontScale = document.getElementById('valBaseFontScale');
const settingHeadingWeight = document.getElementById('settingHeadingWeight');
const settingCustomCss = document.getElementById('settingCustomCss');

const settingGridColumns = document.getElementById('settingGridColumns');
const settingRadiusMode = document.getElementById('settingRadiusMode');
const settingHoverEffect = document.getElementById('settingHoverEffect');
const settingDefaultSort = document.getElementById('settingDefaultSort');
const settingShowStatsBar = document.getElementById('settingShowStatsBar');
const settingShowSearchBar = document.getElementById('settingShowSearchBar');
const settingShowTypeFilters = document.getElementById('settingShowTypeFilters');
const settingShowStatusFilters = document.getElementById('settingShowStatusFilters');

const settingCardAspectRatio = document.getElementById('settingCardAspectRatio');
const settingCardImageFit = document.getElementById('settingCardImageFit');
const settingCardShowVersion = document.getElementById('settingCardShowVersion');
const settingCardShowSize = document.getElementById('settingCardShowSize');
const settingCardShowEngine = document.getElementById('settingCardShowEngine');
const settingCardShowWorkHours = document.getElementById('settingCardShowWorkHours');
const settingCardShowDate = document.getElementById('settingCardShowDate');
const settingCardShowProgress = document.getElementById('settingCardShowProgress');
const settingDownloadBtnLabel = document.getElementById('settingDownloadBtnLabel');
const settingLockedBtnLabel = document.getElementById('settingLockedBtnLabel');
const settingUpcomingBtnLabel = document.getElementById('settingUpcomingBtnLabel');

const settingSpotlightEnabled = document.getElementById('settingSpotlightEnabled');
const settingSpotlightGameId = document.getElementById('settingSpotlightGameId');
const settingSpotlightBadgeText = document.getElementById('settingSpotlightBadgeText');
const settingSpotlightCustomNote = document.getElementById('settingSpotlightCustomNote');

const settingBannerEnabled = document.getElementById('settingBannerEnabled');
const settingBannerText = document.getElementById('settingBannerText');
const settingBannerType = document.getElementById('settingBannerType');
const settingBannerLink = document.getElementById('settingBannerLink');
const settingBannerLinkLabel = document.getElementById('settingBannerLinkLabel');
const settingBannerDismissible = document.getElementById('settingBannerDismissible');
const settingWelcomeEnabled = document.getElementById('settingWelcomeEnabled');
const settingWelcomeTitle = document.getElementById('settingWelcomeTitle');
const settingWelcomeBody = document.getElementById('settingWelcomeBody');

const settingNavMethodology = document.getElementById('settingNavMethodology');
const settingNavSuggestions = document.getElementById('settingNavSuggestions');
const settingNavReports = document.getElementById('settingNavReports');
const settingNavPatreon = document.getElementById('settingNavPatreon');
const settingPatreonLabel = document.getElementById('settingPatreonLabel');

const settingCommentsEnabled = document.getElementById('settingCommentsEnabled');
const settingCommentsMinLen = document.getElementById('settingCommentsMinLen');
const settingCommentsMaxLen = document.getElementById('settingCommentsMaxLen');
const settingSuggestionsEnabled = document.getElementById('settingSuggestionsEnabled');
const settingSuggestionsRequireSteam = document.getElementById('settingSuggestionsRequireSteam');
const settingReportsEnabled = document.getElementById('settingReportsEnabled');
const settingReportsAllowImages = document.getElementById('settingReportsAllowImages');
const settingMaintenanceMode = document.getElementById('settingMaintenanceMode');
const settingMaintenanceTitle = document.getElementById('settingMaintenanceTitle');
const settingMaintenanceMessage = document.getElementById('settingMaintenanceMessage');

const settingAntiCopyText = document.getElementById('settingAntiCopyText');
const settingAntiRightClick = document.getElementById('settingAntiRightClick');
const settingShowSecurityBadge = document.getElementById('settingShowSecurityBadge');
const settingMetaDescription = document.getElementById('settingMetaDescription');
const settingMetaKeywords = document.getElementById('settingMetaKeywords');

const upcomingSteamUrl = document.getElementById('upcomingSteamUrl');
const upcomingAppId = document.getElementById('upcomingAppId');
const fetchSteamUpcomingBtn = document.getElementById('fetchSteamUpcomingBtn');
const upcomingPreviewCard = document.getElementById('upcomingPreviewCard');
const upcomingPreviewCover = document.getElementById('upcomingPreviewCover');
const upcomingPreviewAppId = document.getElementById('upcomingPreviewAppId');
const upcomingPreviewTitle = document.getElementById('upcomingPreviewTitle');
const upcomingPreviewLink = document.getElementById('upcomingPreviewLink');
const upcomingDevNote = document.getElementById('upcomingDevNote');
const saveUpcomingGameBtn = document.getElementById('saveUpcomingGameBtn');
const upcomingGamesList = document.getElementById('upcomingGamesList');
const upcomingStatusMsg = document.getElementById('upcomingStatusMsg');

const lockGameSelect = document.getElementById('lockGameSelect');
const lockGameStateSelect = document.getElementById('lockGameStateSelect');
const lockGameReasonAr = document.getElementById('lockGameReasonAr');
const saveGameLockBtn = document.getElementById('saveGameLockBtn');
const gameLockStatusMsg = document.getElementById('gameLockStatusMsg');
const gameLocksList = document.getElementById('gameLocksList');

let allGamesCatalog = [];
let gameLocksMap = new Map();

let currentAdmin = null;
let fetchedUpcomingGame = null;

function setStatus(el, msg, ok = true) {
  if (!el) return;
  el.textContent = msg;
  el.className = ok
    ? 'text-xs sm:text-sm font-extrabold text-emerald-300'
    : 'text-xs sm:text-sm font-extrabold text-red-300';
}

tabsNav?.addEventListener('click', (e) => {
  const btn = e.target.closest('button[data-tab]');
  if (!btn) return;
  const targetId = btn.getAttribute('data-tab');
  if (!targetId) return;

  tabsNav.querySelectorAll('button[data-tab]').forEach((b) => b.classList.remove('active'));
  btn.classList.add('active');

  tabPanels.forEach((panel) => {
    panel.classList.toggle('hidden', panel.id !== targetId);
  });
});

function syncRangeReadouts() {
  if (valSurfaceOpacity && settingSurfaceOpacity) valSurfaceOpacity.textContent = settingSurfaceOpacity.value;
  if (valGlassBlur && settingGlassBlur) valGlassBlur.textContent = settingGlassBlur.value;
  if (valBaseFontScale && settingBaseFontScale) valBaseFontScale.textContent = settingBaseFontScale.value;
}

function syncSettingsForm(settings) {
  const s = settings || getSiteSettings();
  if (settingBrandName) settingBrandName.value = s.site_brand_name;
  if (settingDeveloperTag) settingDeveloperTag.value = s.site_developer_tag;
  if (settingLogoMode) settingLogoMode.value = s.logo_mode;
  if (settingCustomLogoUrl) settingCustomLogoUrl.value = s.custom_logo_url;
  if (settingLogoSizePx) settingLogoSizePx.value = String(s.logo_size_px);
  if (settingHeroTitle) settingHeroTitle.value = s.hero_title;
  if (settingHeroSubtitle) settingHeroSubtitle.value = s.hero_subtitle;
  if (settingFooterCopyright) settingFooterCopyright.value = s.footer_copyright;
  if (settingFooterDescription) settingFooterDescription.value = s.footer_description;

  if (settingSurfaceOpacity) settingSurfaceOpacity.value = String(s.surface_opacity);
  if (settingGlassBlur) settingGlassBlur.value = String(s.glass_blur_px);
  if (settingBaseFontScale) settingBaseFontScale.value = String(s.base_font_scale);
  if (settingHeadingWeight) settingHeadingWeight.value = String(s.heading_font_weight);
  if (settingCustomCss) settingCustomCss.value = s.custom_css_overrides;

  if (settingGridColumns) settingGridColumns.value = String(s.grid_columns);
  if (settingRadiusMode) settingRadiusMode.value = s.border_radius_mode;
  if (settingHoverEffect) settingHoverEffect.value = s.card_hover_effect;
  if (settingDefaultSort) settingDefaultSort.value = s.default_sort;
  if (settingShowStatsBar) settingShowStatsBar.checked = Boolean(s.show_stats_bar);
  if (settingShowSearchBar) settingShowSearchBar.checked = Boolean(s.show_search_bar);
  if (settingShowTypeFilters) settingShowTypeFilters.checked = Boolean(s.show_type_filters);
  if (settingShowStatusFilters) settingShowStatusFilters.checked = Boolean(s.show_status_filters);

  if (settingCardAspectRatio) settingCardAspectRatio.value = s.card_aspect_ratio;
  if (settingCardImageFit) settingCardImageFit.value = s.card_image_fit;
  if (settingCardShowVersion) settingCardShowVersion.checked = Boolean(s.card_show_version);
  if (settingCardShowSize) settingCardShowSize.checked = Boolean(s.card_show_size);
  if (settingCardShowEngine) settingCardShowEngine.checked = Boolean(s.card_show_engine);
  if (settingCardShowWorkHours) settingCardShowWorkHours.checked = Boolean(s.card_show_work_hours);
  if (settingCardShowDate) settingCardShowDate.checked = Boolean(s.card_show_date);
  if (settingCardShowProgress) settingCardShowProgress.checked = Boolean(s.card_show_progress);
  if (settingDownloadBtnLabel) settingDownloadBtnLabel.value = s.download_btn_label;
  if (settingLockedBtnLabel) settingLockedBtnLabel.value = s.locked_btn_label;
  if (settingUpcomingBtnLabel) settingUpcomingBtnLabel.value = s.upcoming_btn_label;

  if (settingSpotlightEnabled) settingSpotlightEnabled.checked = Boolean(s.spotlight_enabled);
  if (settingSpotlightGameId) settingSpotlightGameId.value = s.spotlight_game_id;
  if (settingSpotlightBadgeText) settingSpotlightBadgeText.value = s.spotlight_badge_text;
  if (settingSpotlightCustomNote) settingSpotlightCustomNote.value = s.spotlight_custom_note;

  if (settingBannerEnabled) settingBannerEnabled.checked = Boolean(s.banner_enabled);
  if (settingBannerText) settingBannerText.value = s.banner_text;
  if (settingBannerType) settingBannerType.value = s.banner_type;
  if (settingBannerLink) settingBannerLink.value = s.banner_link;
  if (settingBannerLinkLabel) settingBannerLinkLabel.value = s.banner_link_label;
  if (settingBannerDismissible) settingBannerDismissible.checked = Boolean(s.banner_dismissible);
  if (settingWelcomeEnabled) settingWelcomeEnabled.checked = Boolean(s.welcome_modal_enabled);
  if (settingWelcomeTitle) settingWelcomeTitle.value = s.welcome_modal_title;
  if (settingWelcomeBody) settingWelcomeBody.value = s.welcome_modal_body;

  if (settingNavMethodology) settingNavMethodology.checked = Boolean(s.nav_show_methodology);
  if (settingNavSuggestions) settingNavSuggestions.checked = Boolean(s.nav_show_suggestions);
  if (settingNavReports) settingNavReports.checked = Boolean(s.nav_show_reports);
  if (settingNavPatreon) settingNavPatreon.checked = Boolean(s.nav_show_patreon);
  if (settingPatreonLabel) settingPatreonLabel.value = s.patreon_btn_label;

  if (settingCommentsEnabled) settingCommentsEnabled.checked = Boolean(s.comments_enabled);
  if (settingCommentsMinLen) settingCommentsMinLen.value = String(s.comments_min_length);
  if (settingCommentsMaxLen) settingCommentsMaxLen.value = String(s.comments_max_length);
  if (settingSuggestionsEnabled) settingSuggestionsEnabled.checked = Boolean(s.suggestions_enabled);
  if (settingSuggestionsRequireSteam) settingSuggestionsRequireSteam.checked = Boolean(s.suggestions_require_steam);
  if (settingReportsEnabled) settingReportsEnabled.checked = Boolean(s.reports_enabled);
  if (settingReportsAllowImages) settingReportsAllowImages.checked = Boolean(s.reports_allow_images);
  if (settingMaintenanceMode) settingMaintenanceMode.checked = Boolean(s.maintenance_mode);
  if (settingMaintenanceTitle) settingMaintenanceTitle.value = s.maintenance_title;
  if (settingMaintenanceMessage) settingMaintenanceMessage.value = s.maintenance_message;

  if (settingAntiCopyText) settingAntiCopyText.checked = Boolean(s.anti_copy_text);
  if (settingAntiRightClick) settingAntiRightClick.checked = Boolean(s.anti_right_click_images);
  if (settingShowSecurityBadge) settingShowSecurityBadge.checked = Boolean(s.show_security_badge);
  if (settingMetaDescription) settingMetaDescription.value = s.meta_description;
  if (settingMetaKeywords) settingMetaKeywords.value = s.meta_keywords;

  syncRangeReadouts();
}

function readSettingsForm() {
  const cur = getSiteSettings();
  return {
    ...cur,
    site_brand_name: settingBrandName?.value.trim() || DEFAULT_SITE_SETTINGS.site_brand_name,
    site_developer_tag: settingDeveloperTag?.value.trim() || DEFAULT_SITE_SETTINGS.site_developer_tag,
    logo_mode: settingLogoMode?.value || 'svg_crest',
    custom_logo_url: settingCustomLogoUrl?.value.trim() || '',
    logo_size_px: Number(settingLogoSizePx?.value) || 44,
    hero_title: settingHeroTitle?.value.trim() || DEFAULT_SITE_SETTINGS.hero_title,
    hero_subtitle: settingHeroSubtitle?.value.trim() || DEFAULT_SITE_SETTINGS.hero_subtitle,
    footer_copyright: settingFooterCopyright?.value.trim() || DEFAULT_SITE_SETTINGS.footer_copyright,
    footer_description: settingFooterDescription?.value.trim() || DEFAULT_SITE_SETTINGS.footer_description,

    surface_opacity: Number(settingSurfaceOpacity?.value) || 100,
    glass_blur_px: Number(settingGlassBlur?.value) || 0,
    base_font_scale: Number(settingBaseFontScale?.value) || 100,
    heading_font_weight: Number(settingHeadingWeight?.value) || 800,
    custom_css_overrides: settingCustomCss?.value || '',

    grid_columns: Number(settingGridColumns?.value) || 3,
    border_radius_mode: settingRadiusMode?.value || 'rounded',
    card_hover_effect: settingHoverEffect?.value || 'lift',
    default_sort: settingDefaultSort?.value || 'newest',
    show_stats_bar: Boolean(settingShowStatsBar?.checked),
    show_search_bar: Boolean(settingShowSearchBar?.checked),
    show_type_filters: Boolean(settingShowTypeFilters?.checked),
    show_status_filters: Boolean(settingShowStatusFilters?.checked),

    card_aspect_ratio: settingCardAspectRatio?.value || '16/9',
    card_image_fit: settingCardImageFit?.value || 'cover',
    card_show_version: Boolean(settingCardShowVersion?.checked),
    card_show_size: Boolean(settingCardShowSize?.checked),
    card_show_engine: Boolean(settingCardShowEngine?.checked),
    card_show_work_hours: Boolean(settingCardShowWorkHours?.checked),
    card_show_date: Boolean(settingCardShowDate?.checked),
    card_show_progress: Boolean(settingCardShowProgress?.checked),
    download_btn_label: settingDownloadBtnLabel?.value.trim() || DEFAULT_SITE_SETTINGS.download_btn_label,
    locked_btn_label: settingLockedBtnLabel?.value.trim() || DEFAULT_SITE_SETTINGS.locked_btn_label,
    upcoming_btn_label: settingUpcomingBtnLabel?.value.trim() || DEFAULT_SITE_SETTINGS.upcoming_btn_label,

    spotlight_enabled: Boolean(settingSpotlightEnabled?.checked),
    spotlight_game_id: settingSpotlightGameId?.value || 'auto',
    spotlight_badge_text: settingSpotlightBadgeText?.value.trim() || DEFAULT_SITE_SETTINGS.spotlight_badge_text,
    spotlight_custom_note: settingSpotlightCustomNote?.value.trim() || '',

    banner_enabled: Boolean(settingBannerEnabled?.checked),
    banner_text: settingBannerText?.value.trim() || '',
    banner_type: settingBannerType?.value || 'info',
    banner_link: settingBannerLink?.value.trim() || '',
    banner_link_label: settingBannerLinkLabel?.value.trim() || DEFAULT_SITE_SETTINGS.banner_link_label,
    banner_dismissible: Boolean(settingBannerDismissible?.checked),
    welcome_modal_enabled: Boolean(settingWelcomeEnabled?.checked),
    welcome_modal_title: settingWelcomeTitle?.value.trim() || DEFAULT_SITE_SETTINGS.welcome_modal_title,
    welcome_modal_body: settingWelcomeBody?.value.trim() || '',

    nav_show_methodology: Boolean(settingNavMethodology?.checked),
    nav_show_suggestions: Boolean(settingNavSuggestions?.checked),
    nav_show_reports: Boolean(settingNavReports?.checked),
    nav_show_patreon: Boolean(settingNavPatreon?.checked),
    patreon_btn_label: settingPatreonLabel?.value.trim() || DEFAULT_SITE_SETTINGS.patreon_btn_label,

    comments_enabled: Boolean(settingCommentsEnabled?.checked),
    comments_min_length: Number(settingCommentsMinLen?.value) || 5,
    comments_max_length: Number(settingCommentsMaxLen?.value) || 500,
    suggestions_enabled: Boolean(settingSuggestionsEnabled?.checked),
    suggestions_require_steam: Boolean(settingSuggestionsRequireSteam?.checked),
    reports_enabled: Boolean(settingReportsEnabled?.checked),
    reports_allow_images: Boolean(settingReportsAllowImages?.checked),
    maintenance_mode: Boolean(settingMaintenanceMode?.checked),
    maintenance_title: settingMaintenanceTitle?.value.trim() || DEFAULT_SITE_SETTINGS.maintenance_title,
    maintenance_message: settingMaintenanceMessage?.value.trim() || DEFAULT_SITE_SETTINGS.maintenance_message,

    anti_copy_text: Boolean(settingAntiCopyText?.checked),
    anti_right_click_images: Boolean(settingAntiRightClick?.checked),
    show_security_badge: Boolean(settingShowSecurityBadge?.checked),
    meta_description: settingMetaDescription?.value.trim() || DEFAULT_SITE_SETTINGS.meta_description,
    meta_keywords: settingMetaKeywords?.value.trim() || DEFAULT_SITE_SETTINGS.meta_keywords,
  };
}

[
  settingBrandName,
  settingDeveloperTag,
  settingLogoMode,
  settingCustomLogoUrl,
  settingLogoSizePx,
  settingSurfaceOpacity,
  settingGlassBlur,
  settingBaseFontScale,
  settingHeadingWeight,
  settingCustomCss,
  settingRadiusMode,
  settingHoverEffect,
  settingNavMethodology,
  settingNavSuggestions,
  settingNavReports,
  settingNavPatreon,
  settingPatreonLabel,
  settingShowSecurityBadge,
  settingAntiCopyText,
  settingAntiRightClick,
  settingBannerEnabled,
  settingBannerText,
  settingBannerType,
  settingBannerLink,
  settingBannerLinkLabel,
  settingBannerDismissible,
].forEach((el) => {
  el?.addEventListener('input', () => {
    syncRangeReadouts();
    previewSiteSettings(readSettingsForm());
  });
  el?.addEventListener('change', () => {
    syncRangeReadouts();
    previewSiteSettings(readSettingsForm());
  });
});

async function loadSpotlightGames() {
  try {
    const res = await fetch(`${BASE}data/games.json?t=${Date.now()}`, { cache: 'no-store' });
    const data = await res.json();
    allGamesCatalog = Array.isArray(data.games) ? data.games : [];

    if (settingSpotlightGameId) {
      const unlockedGames = allGamesCatalog.filter((g) => !g.is_locked);
      const currentVal = getSiteSettings().spotlight_game_id;
      settingSpotlightGameId.innerHTML =
        '<option value="auto">تلقائي (أحدث لعبة مكتملة)</option>' +
        unlockedGames.map((g) => `<option value="${escapeHtml(g.id)}">${escapeHtml(g.title_en)}</option>`).join('');
      settingSpotlightGameId.value = currentVal || 'auto';
    }

    if (lockGameSelect) {
      lockGameSelect.innerHTML = allGamesCatalog
        .map((g) => `<option value="${escapeHtml(g.id)}">${escapeHtml(g.title_en)}</option>`)
        .join('');
    }
  } catch {
    // Ignore
  }
}

function syncLockFormForSelectedGame() {
  if (!lockGameSelect) return;
  const gameId = lockGameSelect.value;
  const dbLock = gameLocksMap.get(gameId);
  const jsonGame = allGamesCatalog.find((g) => g.id === gameId);
  const locked = dbLock ? Boolean(dbLock.is_locked) : Boolean(jsonGame?.is_locked);
  const reasonAr = dbLock?.lock_message || jsonGame?.lock_message || '';
  if (lockGameStateSelect) lockGameStateSelect.value = locked ? 'locked' : 'unlocked';
  if (lockGameReasonAr) lockGameReasonAr.value = reasonAr;
}

lockGameSelect?.addEventListener('change', syncLockFormForSelectedGame);

async function loadGameLocksManager() {
  if (!gameLocksList) return;
  const { data, error } = await supabase
    .from('game_locks')
    .select('*')
    .order('updated_at', { ascending: false });

  if (error) {
    gameLocksList.innerHTML = `<div class="text-xs font-bold text-red-300">${escapeHtml(error.message)}</div>`;
    return;
  }

  gameLocksMap = new Map();
  const rows = Array.isArray(data) ? data : [];
  for (const r of rows) {
    if (r?.game_id) gameLocksMap.set(r.game_id, r);
  }
  syncLockFormForSelectedGame();

  if (rows.length === 0) {
    gameLocksList.innerHTML = '<div class="theme-elevated p-3 text-xs font-bold text-zinc-400">لا توجد سجلات أقفال مخصصة في قاعدة البيانات حالياً.</div>';
    return;
  }

  gameLocksList.innerHTML = rows
    .map((r) => {
      const gameObj = allGamesCatalog.find((g) => g.id === r.game_id);
      const title = gameObj?.title_en || r.game_id;
      return `
        <div class="theme-elevated p-3 flex items-center justify-between gap-3">
          <div class="min-w-0 space-y-0.5">
            <div class="flex items-center gap-2">
              <span class="text-xs font-black text-white truncate" dir="ltr">${escapeHtml(title)}</span>
              <span class="px-2 py-0.5 rounded text-[10px] font-black ${
                r.is_locked
                  ? 'bg-rose-500/15 text-rose-300 border border-rose-500/35'
                  : 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/35'
              }">${r.is_locked ? '🔒 مقفلة' : '🔓 مفتوحة'}</span>
            </div>
            <p class="text-[11px] font-bold text-zinc-400 truncate">${escapeHtml(r.lock_message || '—')}</p>
          </div>
          <div class="flex items-center gap-1.5 shrink-0">
            <button type="button" data-edit-lock="${escapeHtml(r.game_id)}" class="btn-ghost px-2.5 py-1 text-xs">تعديل</button>
            ${
              r.is_locked
                ? `<button type="button" data-unlock-game="${escapeHtml(r.game_id)}" class="btn-sky px-2.5 py-1 text-xs">فتح</button>`
                : ''
            }
          </div>
        </div>
      `;
    })
    .join('');

  gameLocksList.querySelectorAll('button[data-edit-lock]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (!lockGameSelect) return;
      lockGameSelect.value = btn.getAttribute('data-edit-lock') || '';
      syncLockFormForSelectedGame();
    });
  });

  gameLocksList.querySelectorAll('button[data-unlock-game]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const gid = btn.getAttribute('data-unlock-game');
      if (!gid || !currentAdmin) return;
      btn.disabled = true;
      try {
        const { error: upErr } = await supabase
          .from('game_locks')
          .update({
            is_locked: false,
            updated_by: currentAdmin.email,
            updated_at: new Date().toISOString(),
          })
          .eq('game_id', gid);
        if (upErr) throw upErr;
        setStatus(gameLockStatusMsg, '✓ تم فتح اللعبة بنجاح.', true);
        await loadGameLocksManager();
      } catch (err) {
        setStatus(gameLockStatusMsg, err.message, false);
      } finally {
        btn.disabled = false;
      }
    });
  });
}

saveGameLockBtn?.addEventListener('click', async () => {
  if (!isAdminUser(currentAdmin) || !lockGameSelect) return;
  const gameId = lockGameSelect.value;
  if (!gameId) return;
  const isLocked = lockGameStateSelect?.value === 'locked';
  const reasonAr = lockGameReasonAr?.value.trim() || 'تم التوقف العمل عنها الي اشعار اخر';

  saveGameLockBtn.disabled = true;
  setStatus(gameLockStatusMsg, 'جاري الترجمة التلقائية والحفظ...', true);
  try {
    const reasonEn = isLocked
      ? await autoTranslateToEn(reasonAr, 'Work on this localization has been suspended until further notice.')
      : '';
    const { error } = await supabase.from('game_locks').upsert(
      {
        game_id: gameId,
        is_locked: isLocked,
        lock_message: reasonAr,
        lock_message_en: reasonEn || '',
        updated_by: currentAdmin.email,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'game_id' }
    );
    if (error) throw error;
    setStatus(gameLockStatusMsg, isLocked ? '✓ تم قفل اللعبة وحفظ السبب باللغتين.' : '✓ تم فتح اللعبة بنجاح.', true);
    await loadGameLocksManager();
  } catch (err) {
    setStatus(gameLockStatusMsg, `تعذر الحفظ: ${err.message}`, false);
  } finally {
    saveGameLockBtn.disabled = false;
  }
});

saveSiteSettingsBtn?.addEventListener('click', async () => {
  if (!isAdminUser(currentAdmin)) return;
  saveSiteSettingsBtn.disabled = true;
  setStatus(siteSettingsSaveStatus, 'جاري الترجمة التلقائية والحفظ...', true);
  try {
    const saved = await saveSiteSettings(readSettingsForm());
    syncSettingsForm(saved);
    setStatus(siteSettingsSaveStatus, '✓ تم حفظ كافة الإعدادات وتطبيقها فوراً!', true);
  } catch (err) {
    setStatus(siteSettingsSaveStatus, `تعذر الحفظ: ${err.message}`, false);
  } finally {
    saveSiteSettingsBtn.disabled = false;
  }
});

resetSiteSettingsBtn?.addEventListener('click', async () => {
  if (!isAdminUser(currentAdmin)) return;
  resetSiteSettingsBtn.disabled = true;
  try {
    const saved = await saveSiteSettings({ ...DEFAULT_SITE_SETTINGS });
    syncSettingsForm(saved);
    setStatus(siteSettingsSaveStatus, '✓ تمت استعادة الإعدادات الافتراضية الكاملة.', true);
  } catch (err) {
    setStatus(siteSettingsSaveStatus, `تعذر الاستعادة: ${err.message}`, false);
  } finally {
    resetSiteSettingsBtn.disabled = false;
  }
});

exportSettingsBtn?.addEventListener('click', () => {
  const payload = JSON.stringify(readSettingsForm(), null, 2);
  const blob = new Blob([payload], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `taarib-settings-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
  setStatus(siteSettingsSaveStatus, '✓ تم تصدير ملف الإعدادات JSON.', true);
});

importSettingsInput?.addEventListener('change', async (e) => {
  const file = e.target.files?.[0];
  importSettingsInput.value = '';
  if (!file || !isAdminUser(currentAdmin)) return;
  try {
    const text = await file.text();
    const parsed = JSON.parse(text);
    const saved = await saveSiteSettings(parsed);
    syncSettingsForm(saved);
    setStatus(siteSettingsSaveStatus, '✓ تم استيراد وحفظ الإعدادات بنجاح!', true);
  } catch (err) {
    setStatus(siteSettingsSaveStatus, `تعذر استيراد الملف: ${err.message}`, false);
  }
});

function readCustomPickerValues() {
  return {
    bgMain: hexBgMain.value.trim(),
    bgCard: hexBgCard.value.trim(),
    accentPrimary: hexAccentPrimary.value.trim(),
    accentSecondary: hexAccentSecondary.value.trim(),
  };
}

function syncPickersFromTheme(themeId, customColors = null) {
  const theme = getThemeById(themeId, customColors);
  pickBgMain.value = theme.bgMain;
  hexBgMain.value = theme.bgMain;
  pickBgCard.value = theme.bgCard;
  hexBgCard.value = theme.bgCard;
  pickAccentPrimary.value = theme.accentPrimary;
  hexAccentPrimary.value = theme.accentPrimary;
  pickAccentSecondary.value = theme.accentSecondary;
  hexAccentSecondary.value = theme.accentSecondary;
  customActiveBadge?.classList.toggle('hidden', themeId !== 'custom');
}

function bindColorPair(colorInput, hexInput) {
  colorInput.addEventListener('input', () => {
    hexInput.value = colorInput.value.toLowerCase();
    previewCustomColors(readCustomPickerValues());
  });
  hexInput.addEventListener('input', () => {
    const val = hexInput.value.trim();
    if (/^#[0-9a-fA-F]{6}$/.test(val)) {
      colorInput.value = val;
      previewCustomColors(readCustomPickerValues());
    }
  });
}

bindColorPair(pickBgMain, hexBgMain);
bindColorPair(pickBgCard, hexBgCard);
bindColorPair(pickAccentPrimary, hexAccentPrimary);
bindColorPair(pickAccentSecondary, hexAccentSecondary);

function renderThemeCatalog() {
  const themeId = getActiveThemeId();
  themeCatalogGrid.innerHTML = DARK_THEMES.map((t) => {
    const active = t.id === themeId;
    return `
      <div class="bento-card p-3.5 space-y-2.5 ${active ? 'border-[var(--accent-primary)]' : ''}">
        <div class="flex items-center justify-between gap-2">
          <div>
            <h4 class="text-xs sm:text-sm font-black text-white">${escapeHtml(t.name)}</h4>
            <span class="text-[11px] font-bold text-zinc-400">${escapeHtml(t.group)}</span>
          </div>
          ${active ? '<span class="px-2 py-0.5 rounded text-[10px] font-black bg-[var(--accent-primary)] text-[var(--accent-contrast)]">نشط</span>' : ''}
        </div>
        <div class="flex items-center gap-1.5">
          <span class="w-5 h-5 rounded border border-white/10" style="background:${t.bgMain}"></span>
          <span class="w-5 h-5 rounded border border-white/10" style="background:${t.bgCard}"></span>
          <span class="w-5 h-5 rounded border border-white/10" style="background:${t.accentPrimary}"></span>
          <span class="w-5 h-5 rounded border border-white/10" style="background:${t.accentSecondary}"></span>
        </div>
        <div class="flex gap-2">
          <button type="button" data-preview-theme="${escapeHtml(t.id)}" class="btn-ghost flex-1 py-1.5 text-xs">معاينة</button>
          <button type="button" data-save-theme="${escapeHtml(t.id)}" class="btn-primary flex-1 py-1.5 text-xs">تفعيل</button>
        </div>
      </div>
    `;
  }).join('');

  themeCatalogGrid.querySelectorAll('button[data-preview-theme]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-preview-theme');
      applyThemeById(id);
      syncPickersFromTheme(id);
    });
  });

  themeCatalogGrid.querySelectorAll('button[data-save-theme]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const id = btn.getAttribute('data-save-theme');
      btn.disabled = true;
      try {
        await saveSiteTheme(id);
        syncPickersFromTheme(id);
        renderThemeCatalog();
        setStatus(themeSaveStatus, '✓ تم تفعيل وحفظ الثيم بنجاح.', true);
      } catch (err) {
        setStatus(themeSaveStatus, err.message, false);
      } finally {
        btn.disabled = false;
      }
    });
  });
}

saveCustomColorsBtn?.addEventListener('click', async () => {
  saveCustomColorsBtn.disabled = true;
  try {
    const saved = await saveCustomSiteTheme(readCustomPickerValues());
    syncPickersFromTheme('custom', saved);
    renderThemeCatalog();
    setStatus(themeSaveStatus, '✓ تم حفظ الألوان المخصصة!', true);
  } catch (err) {
    setStatus(themeSaveStatus, err.message, false);
  } finally {
    saveCustomColorsBtn.disabled = false;
  }
});

resetThemeBtn?.addEventListener('click', async () => {
  resetThemeBtn.disabled = true;
  try {
    await saveSiteTheme(DEFAULT_THEME_ID);
    syncPickersFromTheme(DEFAULT_THEME_ID);
    renderThemeCatalog();
    setStatus(themeSaveStatus, '✓ تمت استعادة الثيم الافتراضي.', true);
  } catch (err) {
    setStatus(themeSaveStatus, err.message, false);
  } finally {
    resetThemeBtn.disabled = false;
  }
});

async function fetchJsonWithCorsFallback(url) {
  const attempts = [
    url,
    `https://corsproxy.io/?${encodeURIComponent(url)}`,
    `https://api.allorigins.win/raw?url=${encodeURIComponent(url)}`,
  ];
  for (const target of attempts) {
    try {
      const res = await fetch(target);
      if (res.ok) return await res.json();
    } catch {
      // Try next
    }
  }
  throw new Error('Steam API unreachable');
}

fetchSteamUpcomingBtn?.addEventListener('click', async () => {
  const urlVal = upcomingSteamUrl.value.trim();
  const match = urlVal.match(/store\.steampowered\.com\/app\/(\d+)/i);
  const appId = match ? match[1] : upcomingAppId.value.trim();
  if (!/^\d+$/.test(appId)) {
    setStatus(upcomingStatusMsg, 'أدخل رابط Steam أو App ID صحيح.', false);
    return;
  }
  upcomingAppId.value = appId;
  fetchSteamUpcomingBtn.disabled = true;
  setStatus(upcomingStatusMsg, 'جاري الجلب من Steam...', true);
  try {
    const data = await fetchJsonWithCorsFallback(
      `https://store.steampowered.com/api/appdetails?appids=${appId}&l=english`
    );
    const info = data?.[appId];
    if (!info?.success || !info.data?.name) throw new Error('لم يتم العثور على اللعبة.');
    fetchedUpcomingGame = {
      steam_app_id: appId,
      title: info.data.name,
      steam_url: `https://store.steampowered.com/app/${appId}/`,
      cover_url: info.data.header_image || `https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/${appId}/header.jpg`,
    };
    upcomingPreviewCover.src = fetchedUpcomingGame.cover_url;
    upcomingPreviewAppId.textContent = `Steam #${appId}`;
    upcomingPreviewTitle.textContent = fetchedUpcomingGame.title;
    upcomingPreviewLink.href = fetchedUpcomingGame.steam_url;
    upcomingPreviewLink.textContent = fetchedUpcomingGame.steam_url;
    upcomingPreviewCard.classList.remove('hidden');
    setStatus(upcomingStatusMsg, '✓ تم جلب البيانات بنجاح.', true);
  } catch (err) {
    setStatus(upcomingStatusMsg, err.message, false);
  } finally {
    fetchSteamUpcomingBtn.disabled = false;
  }
});

async function loadUpcomingGamesList() {
  const { data, error } = await supabase
    .from('upcoming_games')
    .select('*')
    .order('created_at', { ascending: false });
  if (error) {
    upcomingGamesList.innerHTML = `<div class="text-xs font-bold text-red-300">${escapeHtml(error.message)}</div>`;
    return;
  }
  const rows = data || [];
  if (rows.length === 0) {
    upcomingGamesList.innerHTML = '<div class="theme-elevated p-4 text-xs font-bold text-zinc-400">لا توجد ألعاب قادمة مسجلة حالياً.</div>';
    return;
  }
  upcomingGamesList.innerHTML = rows
    .map(
      (u) => `
      <div class="theme-elevated p-3 flex items-center gap-3">
        <img src="${escapeHtml(u.cover_url)}" alt="" class="w-20 h-12 object-cover rounded shrink-0" />
        <div class="flex-1 min-w-0">
          <div dir="ltr" class="text-xs font-black text-white truncate">${escapeHtml(u.title)}</div>
          <div class="text-[11px] font-bold text-zinc-400 truncate">${escapeHtml(u.developer_note || '')}</div>
        </div>
        <button type="button" data-del-upcoming="${escapeHtml(u.id)}" class="px-2.5 py-1 rounded bg-red-500/10 text-red-300 border border-red-400/30 text-xs font-bold cursor-pointer">🗑️</button>
      </div>
    `
    )
    .join('');

  upcomingGamesList.querySelectorAll('button[data-del-upcoming]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const id = btn.getAttribute('data-del-upcoming');
      const { error: delErr } = await supabase.from('upcoming_games').delete().eq('id', id);
      if (!delErr) await loadUpcomingGamesList();
    });
  });
}

saveUpcomingGameBtn?.addEventListener('click', async () => {
  if (!fetchedUpcomingGame) return;
  saveUpcomingGameBtn.disabled = true;
  try {
    const devNote = upcomingDevNote.value.trim() || 'قريباً للتعريب';
    const devNoteEn = await autoTranslateToEn(devNote, 'Upcoming Localization');
    const { error } = await supabase.from('upcoming_games').upsert(
      {
        steam_app_id: fetchedUpcomingGame.steam_app_id,
        title: fetchedUpcomingGame.title,
        steam_url: fetchedUpcomingGame.steam_url,
        cover_url: fetchedUpcomingGame.cover_url,
        developer_note: devNote,
        developer_note_en: devNoteEn || 'Upcoming Localization',
        status_badge: 'قريباً للتعريب',
        added_by_email: currentAdmin.email,
      },
      { onConflict: 'steam_app_id' }
    );
    if (error) throw error;
    upcomingDevNote.value = '';
    upcomingPreviewCard.classList.add('hidden');
    fetchedUpcomingGame = null;
    setStatus(upcomingStatusMsg, '✓ تمت إضافة اللعبة لقائمة قريباً للتعريب.', true);
    await loadUpcomingGamesList();
  } catch (err) {
    setStatus(upcomingStatusMsg, err.message, false);
  } finally {
    saveUpcomingGameBtn.disabled = false;
  }
});

async function init() {
  await initShield();
  initFooter();
  const user = await initShell();

  if (!user || !isAdminUser(user)) {
    settingsDenied.classList.remove('hidden');
    return;
  }

  const verified = await guardAdminEnvironment(user.email);
  if (!verified) return;

  currentAdmin = user;
  settingsWorkspace.classList.remove('hidden');

  const themeId = getActiveThemeId();
  const customColors = getStoredCustomColors();
  const settings = getSiteSettings();
  syncPickersFromTheme(themeId, customColors);
  renderThemeCatalog();
  syncSettingsForm(settings);
  await loadSpotlightGames();
  await loadGameLocksManager();
  await loadUpcomingGamesList();
}

init();
