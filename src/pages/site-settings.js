import '../styles/theme.css';
import { isAdminUser, supabase } from '../core/supabase.js';
import { initSlidingPill } from '../ui/juice-engine.js';
import { autoTranslateToEn } from '../lib/auto-translate.js';
import { escapeHtml, initFooter, initShell } from '../ui/shell.js';
import {
  DARK_THEMES,
  DEFAULT_SITE_SETTINGS,
  DEFAULT_THEME_ID,
  getActiveThemeId,
  getSiteSettings,
  getStoredCustomColors,
  getThemeById,
  initSiteTheme,
  previewCustomColors,
  previewSiteSettings,
  saveCustomSiteTheme,
  saveSiteSettings,
  saveSiteTheme,
} from '../core/theme-engine.js';
import { guardAdminEnvironment, shieldSanitizeText } from '../security/shield.js';

const BASE = import.meta.env.BASE_URL;

const root = document.getElementById('siteSettingsRoot');
const tabsNav = document.getElementById('settingsTabsNav');
const tabPanels = document.querySelectorAll('.settings-tab-panel');

const saveSiteSettingsBtn = document.getElementById('saveSiteSettingsBtn');
const resetSiteSettingsBtn = document.getElementById('resetSiteSettingsBtn');
const siteSettingsSaveStatus = document.getElementById('siteSettingsSaveStatus');

const settingBrandName = document.getElementById('settingBrandName');
const settingDeveloperTag = document.getElementById('settingDeveloperTag');
const settingLogoMode = document.getElementById('settingLogoMode');
const settingCustomLogoUrl = document.getElementById('settingCustomLogoUrl');
const settingLogoSizePx = document.getElementById('settingLogoSizePx');
const settingHeroTitle = document.getElementById('settingHeroTitle');
const settingHeroSubtitle = document.getElementById('settingHeroSubtitle');
const settingFooterCopyright = document.getElementById('settingFooterCopyright');
const settingFooterDescription = document.getElementById('settingFooterDescription');

const themesGrid = document.getElementById('themesGrid');
const themeSaveStatus = document.getElementById('themeSaveStatus');
const resetDefaultThemeBtn = document.getElementById('resetDefaultThemeBtn');
const customActiveBadge = document.getElementById('customActiveBadge');
const pickBgMain = document.getElementById('pickBgMain');
const hexBgMain = document.getElementById('hexBgMain');
const pickBgCard = document.getElementById('pickBgCard');
const hexBgCard = document.getElementById('hexBgCard');
const pickAccentPrimary = document.getElementById('pickAccentPrimary');
const hexAccentPrimary = document.getElementById('hexAccentPrimary');
const pickAccentSecondary = document.getElementById('pickAccentSecondary');
const hexAccentSecondary = document.getElementById('hexAccentSecondary');
const saveCustomThemeBtn = document.getElementById('saveCustomThemeBtn');
const previewResetBtn = document.getElementById('previewResetBtn');
const customSaveStatus = document.getElementById('customSaveStatus');

const settingTextPrimaryColor = document.getElementById('settingTextPrimaryColor');
const settingTextSecondaryColor = document.getElementById('settingTextSecondaryColor');
const settingBorderColorHex = document.getElementById('settingBorderColorHex');
const settingHeadingFontWeight = document.getElementById('settingHeadingFontWeight');
const settingSurfaceOpacity = document.getElementById('settingSurfaceOpacity');
const settingGlassBlur = document.getElementById('settingGlassBlur');
const settingBaseFontScale = document.getElementById('settingBaseFontScale');
const settingCustomCss = document.getElementById('settingCustomCss');
const valSurfaceOpacity = document.getElementById('valSurfaceOpacity');
const valGlassBlur = document.getElementById('valGlassBlur');
const valBaseFontScale = document.getElementById('valBaseFontScale');

const settingLayoutMode = document.getElementById('settingLayoutMode');
const settingSidebarWidth = document.getElementById('settingSidebarWidth');
const valSidebarWidth = document.getElementById('valSidebarWidth');
const settingGridColumns = document.getElementById('settingGridColumns');
const settingCardAspectRatio = document.getElementById('settingCardAspectRatio');
const settingCardImageFit = document.getElementById('settingCardImageFit');
const settingBorderRadiusMode = document.getElementById('settingBorderRadiusMode');
const settingCardHoverEffect = document.getElementById('settingCardHoverEffect');
const settingDefaultSort = document.getElementById('settingDefaultSort');
const settingShowStatsBar = document.getElementById('settingShowStatsBar');
const settingShowSearchBar = document.getElementById('settingShowSearchBar');
const settingShowTypeFilters = document.getElementById('settingShowTypeFilters');
const settingShowStatusFilters = document.getElementById('settingShowStatusFilters');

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
const settingBannerType = document.getElementById('settingBannerType');
const settingBannerDismissible = document.getElementById('settingBannerDismissible');
const settingBannerText = document.getElementById('settingBannerText');
const settingBannerLink = document.getElementById('settingBannerLink');
const settingBannerLinkLabel = document.getElementById('settingBannerLinkLabel');
const settingWelcomeModalEnabled = document.getElementById('settingWelcomeModalEnabled');
const settingWelcomeModalTitle = document.getElementById('settingWelcomeModalTitle');
const settingWelcomeModalBody = document.getElementById('settingWelcomeModalBody');

const settingNavShowMethodology = document.getElementById('settingNavShowMethodology');
const settingNavShowSuggestions = document.getElementById('settingNavShowSuggestions');
const settingNavShowReports = document.getElementById('settingNavShowReports');
const settingNavShowPatreon = document.getElementById('settingNavShowPatreon');
const settingPatreonBtnLabel = document.getElementById('settingPatreonBtnLabel');

const settingMaintenanceMode = document.getElementById('settingMaintenanceMode');
const settingMaintenanceTitle = document.getElementById('settingMaintenanceTitle');
const settingMaintenanceMessage = document.getElementById('settingMaintenanceMessage');
const settingCommentsEnabled = document.getElementById('settingCommentsEnabled');
const settingCommentsMinLength = document.getElementById('settingCommentsMinLength');
const settingCommentsMaxLength = document.getElementById('settingCommentsMaxLength');
const settingSuggestionsEnabled = document.getElementById('settingSuggestionsEnabled');
const settingSuggestionsRequireSteam = document.getElementById('settingSuggestionsRequireSteam');
const settingReportsEnabled = document.getElementById('settingReportsEnabled');
const settingReportsAllowImages = document.getElementById('settingReportsAllowImages');

const settingAntiCopyText = document.getElementById('settingAntiCopyText');
const settingAntiRightClickImages = document.getElementById('settingAntiRightClickImages');
const settingShowSecurityBadge = document.getElementById('settingShowSecurityBadge');
const settingMetaDescription = document.getElementById('settingMetaDescription');
const settingMetaKeywords = document.getElementById('settingMetaKeywords');

const exportSettingsBtn = document.getElementById('exportSettingsBtn');
const importSettingsInput = document.getElementById('importSettingsInput');

const upcomingSteamUrl = document.getElementById('upcomingSteamUrl');
const upcomingAppId = document.getElementById('upcomingAppId');
const fetchSteamUpcomingBtn = document.getElementById('fetchSteamUpcomingBtn');
const upcomingPreviewCard = document.getElementById('upcomingPreviewCard');
const upcomingPreviewCover = document.getElementById('upcomingPreviewCover');
const upcomingPreviewTitle = document.getElementById('upcomingPreviewTitle');
const upcomingPreviewAppId = document.getElementById('upcomingPreviewAppId');
const upcomingPreviewLink = document.getElementById('upcomingPreviewLink');
const upcomingDevNote = document.getElementById('upcomingDevNote');
const saveUpcomingGameBtn = document.getElementById('saveUpcomingGameBtn');
const upcomingGamesList = document.getElementById('upcomingGamesList');
const upcomingStatusMsg = document.getElementById('upcomingStatusMsg');

let currentAdmin = null;
let fetchedUpcomingGame = null;

function setStatus(el, msg, ok = true) {
  if (!el) return;
  el.textContent = msg;
  el.className = ok
    ? 'text-xs sm:text-sm font-extrabold text-emerald-300'
    : 'text-xs sm:text-sm font-extrabold text-red-300';
}

const syncSettingsTabPill = initSlidingPill(tabsNav, 'button[data-tab]', 'active');

tabsNav?.addEventListener('click', (e) => {
  const btn = e.target.closest('button[data-tab]');
  if (!btn) return;
  const targetId = btn.getAttribute('data-tab');
  if (!targetId) return;

  tabsNav.querySelectorAll('button[data-tab]').forEach((b) => b.classList.remove('active'));
  btn.classList.add('active');
  syncSettingsTabPill();

  tabPanels.forEach((panel) => {
    panel.classList.toggle('hidden', panel.id !== targetId);
  });
});

const floatingSaveBar = document.getElementById('floatingSaveBar');
const floatingSaveBtn = document.getElementById('floatingSaveBtn');
document.querySelectorAll('.settings-tab-panel input, .settings-tab-panel select, .settings-tab-panel textarea').forEach((el) => {
  el.addEventListener('input', () => {
    floatingSaveBar?.classList.remove('hidden');
  });
  el.addEventListener('change', () => {
    floatingSaveBar?.classList.remove('hidden');
  });
});
floatingSaveBtn?.addEventListener('click', () => {
  saveSiteSettingsBtn?.click();
  floatingSaveBar?.classList.add('hidden');
});
saveSiteSettingsBtn?.addEventListener('click', () => {
  floatingSaveBar?.classList.add('hidden');
});

function syncRangeReadouts() {
  if (valSurfaceOpacity && settingSurfaceOpacity) valSurfaceOpacity.textContent = settingSurfaceOpacity.value;
  if (valGlassBlur && settingGlassBlur) valGlassBlur.textContent = settingGlassBlur.value;
  if (valBaseFontScale && settingBaseFontScale) valBaseFontScale.textContent = settingBaseFontScale.value;
  if (valSidebarWidth && settingSidebarWidth) valSidebarWidth.textContent = settingSidebarWidth.value;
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

  if (settingTextPrimaryColor) settingTextPrimaryColor.value = s.text_primary_color;
  if (settingTextSecondaryColor) settingTextSecondaryColor.value = s.text_secondary_color;
  if (settingBorderColorHex) settingBorderColorHex.value = s.border_color_hex;
  if (settingHeadingFontWeight) settingHeadingFontWeight.value = String(s.heading_font_weight);
  if (settingSurfaceOpacity) settingSurfaceOpacity.value = String(s.surface_opacity);
  if (settingGlassBlur) settingGlassBlur.value = String(s.glass_blur_px);
  if (settingBaseFontScale) settingBaseFontScale.value = String(s.base_font_scale);
  if (settingCustomCss) settingCustomCss.value = s.custom_css_overrides;

  if (settingLayoutMode) settingLayoutMode.value = s.layout_mode;
  if (settingSidebarWidth) settingSidebarWidth.value = String(s.sidebar_width_px);
  if (settingGridColumns) settingGridColumns.value = String(s.grid_columns);
  if (settingCardAspectRatio) settingCardAspectRatio.value = s.card_aspect_ratio;
  if (settingCardImageFit) settingCardImageFit.value = s.card_image_fit;
  if (settingBorderRadiusMode) settingBorderRadiusMode.value = s.border_radius_mode;
  if (settingCardHoverEffect) settingCardHoverEffect.value = s.card_hover_effect;
  if (settingDefaultSort) settingDefaultSort.value = s.default_sort;
  if (settingShowStatsBar) settingShowStatsBar.checked = Boolean(s.show_stats_bar);
  if (settingShowSearchBar) settingShowSearchBar.checked = Boolean(s.show_search_bar);
  if (settingShowTypeFilters) settingShowTypeFilters.checked = Boolean(s.show_type_filters);
  if (settingShowStatusFilters) settingShowStatusFilters.checked = Boolean(s.show_status_filters);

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
  if (settingBannerType) settingBannerType.value = s.banner_type;
  if (settingBannerDismissible) settingBannerDismissible.checked = Boolean(s.banner_dismissible);
  if (settingBannerText) settingBannerText.value = s.banner_text;
  if (settingBannerLink) settingBannerLink.value = s.banner_link;
  if (settingBannerLinkLabel) settingBannerLinkLabel.value = s.banner_link_label;
  if (settingWelcomeModalEnabled) settingWelcomeModalEnabled.checked = Boolean(s.welcome_modal_enabled);
  if (settingWelcomeModalTitle) settingWelcomeModalTitle.value = s.welcome_modal_title;
  if (settingWelcomeModalBody) settingWelcomeModalBody.value = s.welcome_modal_body;

  if (settingNavShowMethodology) settingNavShowMethodology.checked = Boolean(s.nav_show_methodology);
  if (settingNavShowSuggestions) settingNavShowSuggestions.checked = Boolean(s.nav_show_suggestions);
  if (settingNavShowReports) settingNavShowReports.checked = Boolean(s.nav_show_reports);
  if (settingNavShowPatreon) settingNavShowPatreon.checked = Boolean(s.nav_show_patreon);
  if (settingPatreonBtnLabel) settingPatreonBtnLabel.value = s.patreon_btn_label;

  if (settingMaintenanceMode) settingMaintenanceMode.checked = Boolean(s.maintenance_mode);
  if (settingMaintenanceTitle) settingMaintenanceTitle.value = s.maintenance_title;
  if (settingMaintenanceMessage) settingMaintenanceMessage.value = s.maintenance_message;
  if (settingCommentsEnabled) settingCommentsEnabled.checked = Boolean(s.comments_enabled);
  if (settingCommentsMinLength) settingCommentsMinLength.value = String(s.comments_min_length);
  if (settingCommentsMaxLength) settingCommentsMaxLength.value = String(s.comments_max_length);
  if (settingSuggestionsEnabled) settingSuggestionsEnabled.checked = Boolean(s.suggestions_enabled);
  if (settingSuggestionsRequireSteam) settingSuggestionsRequireSteam.checked = Boolean(s.suggestions_require_steam);
  if (settingReportsEnabled) settingReportsEnabled.checked = Boolean(s.reports_enabled);
  if (settingReportsAllowImages) settingReportsAllowImages.checked = Boolean(s.reports_allow_images);

  if (settingAntiCopyText) settingAntiCopyText.checked = Boolean(s.anti_copy_text);
  if (settingAntiRightClickImages) settingAntiRightClickImages.checked = Boolean(s.anti_right_click_images);
  if (settingShowSecurityBadge) settingShowSecurityBadge.checked = Boolean(s.show_security_badge);
  if (settingMetaDescription) settingMetaDescription.value = s.meta_description;
  if (settingMetaKeywords) settingMetaKeywords.value = s.meta_keywords;

  syncRangeReadouts();
}

function readSettingsForm() {
  return {
    site_brand_name: shieldSanitizeText(settingBrandName?.value?.trim() || '') || DEFAULT_SITE_SETTINGS.site_brand_name,
    site_developer_tag:
      shieldSanitizeText(settingDeveloperTag?.value?.trim() || '') || DEFAULT_SITE_SETTINGS.site_developer_tag,
    logo_mode: settingLogoMode?.value || 'svg_crest',
    custom_logo_url: settingCustomLogoUrl?.value?.trim() || '',
    logo_size_px: Number(settingLogoSizePx?.value) || 48,
    hero_title: shieldSanitizeText(settingHeroTitle?.value?.trim() || '') || DEFAULT_SITE_SETTINGS.hero_title,
    hero_subtitle:
      shieldSanitizeText(settingHeroSubtitle?.value?.trim() || '') || DEFAULT_SITE_SETTINGS.hero_subtitle,
    footer_copyright:
      shieldSanitizeText(settingFooterCopyright?.value?.trim() || '') || DEFAULT_SITE_SETTINGS.footer_copyright,
    footer_description:
      shieldSanitizeText(settingFooterDescription?.value?.trim() || '') || DEFAULT_SITE_SETTINGS.footer_description,
    text_primary_color: settingTextPrimaryColor?.value || '#f4f4f5',
    text_secondary_color: settingTextSecondaryColor?.value || '#a1a1aa',
    border_color_hex: settingBorderColorHex?.value || '#27272a',
    heading_font_weight: Number(settingHeadingFontWeight?.value) || 800,
    surface_opacity: Number(settingSurfaceOpacity?.value) || 95,
    glass_blur_px: Number(settingGlassBlur?.value) ?? 12,
    base_font_scale: Number(settingBaseFontScale?.value) || 100,
    custom_css_overrides: settingCustomCss?.value || '',
    layout_mode: settingLayoutMode?.value || 'sidebar_right',
    sidebar_width_px: Number(settingSidebarWidth?.value) || 260,
    grid_columns: Number(settingGridColumns?.value) || 3,
    card_aspect_ratio: settingCardAspectRatio?.value || '16/9',
    card_image_fit: settingCardImageFit?.value || 'cover',
    border_radius_mode: settingBorderRadiusMode?.value || 'rounded',
    card_hover_effect: settingCardHoverEffect?.value || 'lift',
    default_sort: settingDefaultSort?.value || 'newest',
    show_stats_bar: Boolean(settingShowStatsBar?.checked),
    show_search_bar: Boolean(settingShowSearchBar?.checked),
    show_type_filters: Boolean(settingShowTypeFilters?.checked),
    show_status_filters: Boolean(settingShowStatusFilters?.checked),
    card_show_version: Boolean(settingCardShowVersion?.checked),
    card_show_size: Boolean(settingCardShowSize?.checked),
    card_show_engine: Boolean(settingCardShowEngine?.checked),
    card_show_work_hours: Boolean(settingCardShowWorkHours?.checked),
    card_show_date: Boolean(settingCardShowDate?.checked),
    card_show_progress: Boolean(settingCardShowProgress?.checked),
    download_btn_label:
      shieldSanitizeText(settingDownloadBtnLabel?.value?.trim() || '') || DEFAULT_SITE_SETTINGS.download_btn_label,
    locked_btn_label:
      shieldSanitizeText(settingLockedBtnLabel?.value?.trim() || '') || DEFAULT_SITE_SETTINGS.locked_btn_label,
    upcoming_btn_label:
      shieldSanitizeText(settingUpcomingBtnLabel?.value?.trim() || '') || DEFAULT_SITE_SETTINGS.upcoming_btn_label,
    spotlight_enabled: Boolean(settingSpotlightEnabled?.checked),
    spotlight_game_id: settingSpotlightGameId?.value || 'auto',
    spotlight_badge_text:
      shieldSanitizeText(settingSpotlightBadgeText?.value?.trim() || '') || DEFAULT_SITE_SETTINGS.spotlight_badge_text,
    spotlight_custom_note: shieldSanitizeText(settingSpotlightCustomNote?.value?.trim() || ''),
    banner_enabled: Boolean(settingBannerEnabled?.checked),
    banner_type: settingBannerType?.value || 'info',
    banner_dismissible: Boolean(settingBannerDismissible?.checked),
    banner_text: shieldSanitizeText(settingBannerText?.value?.trim() || ''),
    banner_link: settingBannerLink?.value?.trim() || '',
    banner_link_label:
      shieldSanitizeText(settingBannerLinkLabel?.value?.trim() || '') || DEFAULT_SITE_SETTINGS.banner_link_label,
    welcome_modal_enabled: Boolean(settingWelcomeModalEnabled?.checked),
    welcome_modal_title:
      shieldSanitizeText(settingWelcomeModalTitle?.value?.trim() || '') || DEFAULT_SITE_SETTINGS.welcome_modal_title,
    welcome_modal_body: shieldSanitizeText(settingWelcomeModalBody?.value?.trim() || ''),
    nav_show_methodology: Boolean(settingNavShowMethodology?.checked),
    nav_show_suggestions: Boolean(settingNavShowSuggestions?.checked),
    nav_show_reports: Boolean(settingNavShowReports?.checked),
    nav_show_patreon: Boolean(settingNavShowPatreon?.checked),
    patreon_btn_label:
      shieldSanitizeText(settingPatreonBtnLabel?.value?.trim() || '') || DEFAULT_SITE_SETTINGS.patreon_btn_label,
    maintenance_mode: Boolean(settingMaintenanceMode?.checked),
    maintenance_title:
      shieldSanitizeText(settingMaintenanceTitle?.value?.trim() || '') || DEFAULT_SITE_SETTINGS.maintenance_title,
    maintenance_message:
      shieldSanitizeText(settingMaintenanceMessage?.value?.trim() || '') || DEFAULT_SITE_SETTINGS.maintenance_message,
    comments_enabled: Boolean(settingCommentsEnabled?.checked),
    comments_min_length: Number(settingCommentsMinLength?.value) || 5,
    comments_max_length: Number(settingCommentsMaxLength?.value) || 500,
    suggestions_enabled: Boolean(settingSuggestionsEnabled?.checked),
    suggestions_require_steam: Boolean(settingSuggestionsRequireSteam?.checked),
    reports_enabled: Boolean(settingReportsEnabled?.checked),
    reports_allow_images: Boolean(settingReportsAllowImages?.checked),
    anti_copy_text: Boolean(settingAntiCopyText?.checked),
    anti_right_click_images: Boolean(settingAntiRightClickImages?.checked),
    show_security_badge: Boolean(settingShowSecurityBadge?.checked),
    meta_description:
      shieldSanitizeText(settingMetaDescription?.value?.trim() || '') || DEFAULT_SITE_SETTINGS.meta_description,
    meta_keywords:
      shieldSanitizeText(settingMetaKeywords?.value?.trim() || '') || DEFAULT_SITE_SETTINGS.meta_keywords,
  };
}

root?.addEventListener('input', (e) => {
  const target = e.target;
  if (!(target instanceof HTMLElement)) return;
  if (!target.id.startsWith('setting')) return;
  syncRangeReadouts();
  previewSiteSettings(readSettingsForm());
});

async function populateSpotlightGameOptions() {
  if (!settingSpotlightGameId) return;
  try {
    const res = await fetch(`${BASE}data/games.json?t=${Date.now()}`, { cache: 'no-store' });
    if (!res.ok) return;
    const data = await res.json();
    const games = Array.isArray(data.games) ? data.games.filter((g) => !g.is_locked) : [];
    const currentValue = settingSpotlightGameId.value || getSiteSettings().spotlight_game_id || 'auto';

    settingSpotlightGameId.innerHTML = [
      '<option value="auto">تلقائي (أحدث تعريب مكتمل 100%)</option>',
      ...games.map(
        (g) => `<option value="${escapeHtml(g.id)}">${escapeHtml(g.title_en)} (${escapeHtml(g.status)})</option>`
      ),
    ].join('');

    settingSpotlightGameId.value = currentValue;
  } catch {
    // Keep auto option only
  }
}

saveSiteSettingsBtn?.addEventListener('click', async () => {
  if (!isAdminUser(currentAdmin)) return;
  saveSiteSettingsBtn.disabled = true;
  setStatus(siteSettingsSaveStatus, 'جاري حفظ كافة إعدادات الموقع...', true);
  try {
    const saved = await saveSiteSettings(readSettingsForm());
    syncSettingsForm(saved);
    setStatus(siteSettingsSaveStatus, '✓ تم حفظ وتطبيق جميع الإعدادات للزوار فوراً!', true);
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

  if (customActiveBadge) {
    if (themeId === 'custom') {
      customActiveBadge.classList.remove('hidden');
    } else {
      customActiveBadge.classList.add('hidden');
    }
  }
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

function renderThemesGrid() {
  if (!themesGrid || !isAdminUser(currentAdmin)) return;
  const activeId = getActiveThemeId();

  themesGrid.innerHTML = DARK_THEMES.map((t) => {
    const active = t.id === activeId;
    return `
      <button
        type="button"
        data-theme-pick="${escapeHtml(t.id)}"
        class="text-start p-3.5 rounded-xl border transition cursor-pointer flex flex-col gap-2.5 ${
          active
            ? 'border-[var(--accent-primary)] ring-2 ring-[var(--accent-primary)]/40'
            : 'border-white/10 hover:border-[var(--accent-secondary)]'
        }"
        style="background-color: ${t.bgCard};"
      >
        <div class="flex items-start justify-between gap-2">
          <div class="min-w-0">
            <span class="text-sm font-black text-white block truncate">${escapeHtml(t.name_ar)}</span>
            <span class="text-[11px] font-bold text-slate-400 block truncate" dir="ltr">${escapeHtml(t.name_en)}</span>
          </div>
          ${
            active
              ? '<span class="px-2 py-0.5 rounded text-[11px] font-black bg-emerald-500 text-[#08090d] shrink-0">✅ نشط</span>'
              : ''
          }
        </div>
        <div class="flex items-center gap-1.5" dir="ltr">
          <span class="w-5 h-5 rounded-full border border-white/25" style="background-color: ${t.bgMain};" title="الخلفية"></span>
          <span class="w-5 h-5 rounded-full border border-white/25" style="background-color: ${t.bgCard};" title="البطاقة"></span>
          <span class="w-5 h-5 rounded-full border border-white/25" style="background-color: ${t.accentPrimary};" title="التمييز الأساسي"></span>
          <span class="w-5 h-5 rounded-full border border-white/25" style="background-color: ${t.accentSecondary};" title="التمييز الثانوي"></span>
        </div>
      </button>
    `;
  }).join('');

  themesGrid.querySelectorAll('button[data-theme-pick]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const nextId = btn.getAttribute('data-theme-pick');
      if (!nextId) return;
      setStatus(themeSaveStatus, 'جاري تطبيق وحفظ الثيم للجميع...', true);
      try {
        const saved = await saveSiteTheme(nextId);
        renderThemesGrid();
        syncPickersFromTheme(saved.id);
        setStatus(themeSaveStatus, `✓ تم تفعيل "${saved.name_ar}" لجميع الزوار!`, true);
      } catch (err) {
        setStatus(themeSaveStatus, `خطأ في الحفظ: ${err.message}`, false);
      }
    });
  });
}

bindColorPair(pickBgMain, hexBgMain);
bindColorPair(pickBgCard, hexBgCard);
bindColorPair(pickAccentPrimary, hexAccentPrimary);
bindColorPair(pickAccentSecondary, hexAccentSecondary);

previewResetBtn?.addEventListener('click', () => {
  previewCustomColors(readCustomPickerValues());
  setStatus(customSaveStatus, 'تمت المعاينة محلياً — اضغط "حفظ" لتعميمها.', true);
});

saveCustomThemeBtn?.addEventListener('click', async () => {
  const colors = readCustomPickerValues();
  saveCustomThemeBtn.disabled = true;
  setStatus(customSaveStatus, 'جاري حفظ الألوان المخصصة...', true);
  try {
    await saveCustomSiteTheme(colors);
    renderThemesGrid();
    syncPickersFromTheme('custom', colors);
    setStatus(customSaveStatus, '✓ تم حفظ الألوان المخصصة وتطبيقها على كامل الموقع!', true);
  } catch (err) {
    setStatus(customSaveStatus, `تعذر الحفظ: ${err.message}`, false);
  } finally {
    saveCustomThemeBtn.disabled = false;
  }
});

resetDefaultThemeBtn?.addEventListener('click', async () => {
  try {
    const saved = await saveSiteTheme(DEFAULT_THEME_ID);
    renderThemesGrid();
    syncPickersFromTheme(saved.id);
    setStatus(themeSaveStatus, `✓ تمت استعادة الثيم الافتراضي "${saved.name_ar}".`, true);
  } catch (err) {
    setStatus(themeSaveStatus, `تعذر الاستعادة: ${err.message}`, false);
  }
});

async function fetchSteamJsonWithFallback(targetUrl) {
  const candidates = [
    targetUrl,
    `https://corsproxy.io/?url=${encodeURIComponent(targetUrl)}`,
    `https://api.allorigins.win/raw?url=${encodeURIComponent(targetUrl)}`,
  ];
  for (const url of candidates) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 8000);
      const res = await fetch(url, { signal: controller.signal });
      clearTimeout(timer);
      if (!res.ok) continue;
      return await res.json();
    } catch {
      // Try next fallback
    }
  }
  throw new Error('تعذر الاتصال بمتجر Steam حالياً. تحقق من الاتصال وحاول مجدداً.');
}

function extractSteamAppIdFromUrl(urlStr) {
  const match = String(urlStr || '').match(/store\.steampowered\.com\/app\/(\d+)/i);
  return match ? match[1] : '';
}

upcomingSteamUrl?.addEventListener('input', () => {
  const extracted = extractSteamAppIdFromUrl(upcomingSteamUrl.value.trim());
  if (extracted && upcomingAppId) {
    upcomingAppId.value = extracted;
  }
});

upcomingAppId?.addEventListener('input', () => {
  const cleanId = upcomingAppId.value.replace(/\D/g, '');
  if (upcomingAppId.value !== cleanId) {
    upcomingAppId.value = cleanId;
  }
  if (cleanId && upcomingSteamUrl) {
    upcomingSteamUrl.value = `https://store.steampowered.com/app/${cleanId}/`;
  }
});

fetchSteamUpcomingBtn?.addEventListener('click', async () => {
  if (!isAdminUser(currentAdmin)) return;
  let appId = upcomingAppId?.value.replace(/\D/g, '') || '';
  if (!appId && upcomingSteamUrl?.value) {
    appId = extractSteamAppIdFromUrl(upcomingSteamUrl.value.trim());
    if (appId && upcomingAppId) upcomingAppId.value = appId;
  }
  if (!appId) {
    setStatus(upcomingStatusMsg, 'يرجى إدخال رابط Steam صحيح أو رقم App ID أولاً.', false);
    return;
  }

  fetchSteamUpcomingBtn.disabled = true;
  fetchSteamUpcomingBtn.textContent = 'جاري الجلب...';
  setStatus(upcomingStatusMsg, 'جاري جلب بيانات اللعبة من Steam...', true);

  try {
    const detailsUrl = `https://store.steampowered.com/api/appdetails?appids=${appId}&l=english`;
    const json = await fetchSteamJsonWithFallback(detailsUrl);
    const entry = json?.[appId];
    if (!entry?.success || !entry?.data?.name) {
      throw new Error(`لم يتم العثور على لعبة بالمعرّف ${appId} في Steam.`);
    }

    const title = String(entry.data.name).trim();
    const coverUrl =
      entry.data.header_image ||
      `https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/${appId}/header.jpg`;
    const libraryCoverUrl = `https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/${appId}/library_600x900.jpg`;
    const steamUrl = `https://store.steampowered.com/app/${appId}/`;

    if (upcomingSteamUrl) upcomingSteamUrl.value = steamUrl;
    fetchedUpcomingGame = {
      steam_app_id: appId,
      steam_url: steamUrl,
      title,
      cover_url: coverUrl,
      library_cover_url: libraryCoverUrl,
    };

    if (upcomingPreviewCover) {
      upcomingPreviewCover.src = coverUrl;
      upcomingPreviewCover.alt = title;
    }
    if (upcomingPreviewTitle) upcomingPreviewTitle.textContent = title;
    if (upcomingPreviewAppId) upcomingPreviewAppId.textContent = `App ID: ${appId}`;
    if (upcomingPreviewLink) {
      upcomingPreviewLink.href = steamUrl;
      upcomingPreviewLink.textContent = steamUrl;
    }
    upcomingPreviewCard?.classList.remove('hidden');
    setStatus(upcomingStatusMsg, `✓ تم جلب بيانات "${title}" بنجاح!`, true);
  } catch (err) {
    upcomingPreviewCard?.classList.add('hidden');
    fetchedUpcomingGame = null;
    setStatus(upcomingStatusMsg, err.message || 'تعذر جلب البيانات من Steam.', false);
  } finally {
    fetchSteamUpcomingBtn.disabled = false;
    fetchSteamUpcomingBtn.textContent = '🔍 جلب من Steam';
  }
});

async function loadUpcomingGamesList() {
  if (!upcomingGamesList || !isAdminUser(currentAdmin)) return;
  const { data, error } = await supabase
    .from('upcoming_games')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    upcomingGamesList.innerHTML = `<div class="col-span-full theme-elevated rounded-xl p-4 text-sm font-bold text-red-300">تعذر جلب القائمة: ${escapeHtml(error.message)}</div>`;
    return;
  }

  const rows = data || [];
  if (rows.length === 0) {
    upcomingGamesList.innerHTML =
      '<div class="col-span-full theme-elevated rounded-xl p-4 text-sm font-bold text-slate-300">لا توجد ألعاب قادمة مسجلة حالياً.</div>';
    return;
  }

  upcomingGamesList.innerHTML = rows
    .map(
      (g) => `
      <div class="theme-elevated rounded-xl p-4 space-y-3 border border-white/10">
        <div class="flex items-start gap-3">
          <img src="${escapeHtml(g.cover_url)}" alt="${escapeHtml(g.title)}" class="w-28 h-16 object-cover rounded-lg border border-white/10 shrink-0" />
          <div class="min-w-0 flex-1">
            <div class="flex items-center justify-between gap-2">
              <h4 dir="ltr" class="text-base font-black text-white truncate">${escapeHtml(g.title)}</h4>
              <span class="px-2 py-0.5 rounded text-[11px] font-black bg-[var(--bg-card)] text-[var(--accent-primary)] border border-[var(--border-accent)] shrink-0">
                ${escapeHtml(g.status_badge || 'قريباً للتعريب')}
              </span>
            </div>
            <a href="${escapeHtml(g.steam_url)}" target="_blank" rel="noopener noreferrer" dir="ltr" class="text-xs font-bold text-[var(--accent-secondary)] hover:underline block mt-0.5">
              Steam #${escapeHtml(g.steam_app_id)}
            </a>
          </div>
        </div>
        <div class="flex items-center gap-2">
          <input
            type="text"
            data-upcoming-note="${escapeHtml(g.id)}"
            value="${escapeHtml(g.developer_note || '')}"
            placeholder="ملاحظة المطور..."
            class="ui-input py-1.5 text-xs flex-1 min-w-0"
          />
          <button type="button" data-save-upcoming="${escapeHtml(g.id)}" class="btn-sky py-1.5 px-3 text-xs shrink-0">💾 حفظ</button>
          <button type="button" data-del-upcoming="${escapeHtml(g.id)}" class="px-3 py-1.5 rounded-xl bg-red-500/20 border border-red-400/40 text-red-200 text-xs font-extrabold hover:bg-red-500/30 cursor-pointer shrink-0">حذف</button>
        </div>
      </div>
    `
    )
    .join('');

  upcomingGamesList.querySelectorAll('button[data-save-upcoming]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      if (!isAdminUser(currentAdmin)) return;
      const id = btn.getAttribute('data-save-upcoming');
      const input = upcomingGamesList.querySelector(`input[data-upcoming-note="${CSS.escape(id)}"]`);
      const note = shieldSanitizeText(input?.value?.trim() || '');
      const noteEn = await autoTranslateToEn(note, '');
      const { error: upErr } = await supabase
        .from('upcoming_games')
        .update({ developer_note: note || null, developer_note_en: noteEn || '' })
        .eq('id', id);
      if (upErr) {
        setStatus(upcomingStatusMsg, `تعذر التحديث: ${upErr.message}`, false);
      } else {
        setStatus(upcomingStatusMsg, '✓ تم تحديث ملاحظة المطور.', true);
      }
    });
  });

  upcomingGamesList.querySelectorAll('button[data-del-upcoming]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      if (!isAdminUser(currentAdmin)) return;
      const id = btn.getAttribute('data-del-upcoming');
      const { error: delErr } = await supabase.from('upcoming_games').delete().eq('id', id);
      if (delErr) {
        setStatus(upcomingStatusMsg, `تعذر الحذف: ${delErr.message}`, false);
      } else {
        setStatus(upcomingStatusMsg, '✓ تم حذف اللعبة من قائمة قريباً.', true);
        await loadUpcomingGamesList();
      }
    });
  });
}

saveUpcomingGameBtn?.addEventListener('click', async () => {
  if (!isAdminUser(currentAdmin) || !fetchedUpcomingGame) return;
  saveUpcomingGameBtn.disabled = true;
  const note = shieldSanitizeText(upcomingDevNote?.value?.trim() || '');
  const noteEn = await autoTranslateToEn(note, '');

  try {
    const { error } = await supabase.from('upcoming_games').upsert(
      {
        steam_app_id: fetchedUpcomingGame.steam_app_id,
        steam_url: fetchedUpcomingGame.steam_url,
        title: fetchedUpcomingGame.title,
        cover_url: fetchedUpcomingGame.cover_url,
        library_cover_url: fetchedUpcomingGame.library_cover_url,
        status_badge: 'قريباً للتعريب',
        developer_note: note || null,
        developer_note_en: noteEn || '',
      },
      { onConflict: 'steam_app_id' }
    );
    if (error) throw error;

    setStatus(upcomingStatusMsg, `✓ تمت إضافة "${fetchedUpcomingGame.title}" إلى قائمة قريباً للتعريب!`, true);
    fetchedUpcomingGame = null;
    if (upcomingSteamUrl) upcomingSteamUrl.value = '';
    if (upcomingAppId) upcomingAppId.value = '';
    if (upcomingDevNote) upcomingDevNote.value = '';
    upcomingPreviewCard?.classList.add('hidden');
    await loadUpcomingGamesList();
  } catch (err) {
    setStatus(upcomingStatusMsg, `تعذر الحفظ: ${err.message}`, false);
  } finally {
    saveUpcomingGameBtn.disabled = false;
  }
});

async function init() {
  initFooter();
  const { data } = await supabase.auth.getUser();
  const user = data?.user ?? null;
  if (!isAdminUser(user)) {
    window.location.replace(BASE);
    return;
  }

  const envSafe = await guardAdminEnvironment();
  if (!envSafe) return;

  currentAdmin = user;
  root.classList.remove('hidden');
  void initShell();

  await populateSpotlightGameOptions();
  const settings = await initSiteTheme((id, customColors, nextSettings) => {
    renderThemesGrid();
    syncPickersFromTheme(id, customColors);
    if (nextSettings) syncSettingsForm(nextSettings);
  });

  syncSettingsForm(settings);
  renderThemesGrid();
  syncPickersFromTheme(getActiveThemeId(), getStoredCustomColors());
  await loadUpcomingGamesList();
}

init();
