import { supabase } from './supabase.js';
import { autoTranslateToEn } from '../lib/auto-translate.js';
import {
  DARK_THEMES,
  DEFAULT_THEME_ID,
  buildCustomTheme,
  getThemeById,
} from './themes.js';

const STORAGE_ID_KEY = 'site_active_theme';
const STORAGE_CUSTOM_KEY = 'site_custom_theme_colors';
const STORAGE_SETTINGS_KEY = 'site_runtime_settings';

export const DEFAULT_SITE_SETTINGS = {
  site_brand_name: 'تعريب',
  site_developer_tag: 'wessam alghamdy63',
  logo_mode: 'svg_crest',
  custom_logo_url: '',
  logo_size_px: 48,
  hero_title: 'مكتبة التعريبات العربية',
  hero_subtitle: 'تعريبات احترافية عالية الجودة للألعاب والبرامج بالذكاء الاصطناعي والهندسة العكسية',
  hero_title_en: 'Arabic Localizations Library',
  hero_subtitle_en: 'High-quality Arabic localizations for games and software powered by AI & reverse engineering',
  footer_copyright: 'منصة تعريب © 2026 — wessam alghamdy63',
  footer_description:
    'منصة تعريب لتعريب الألعاب والبرامج بالذكاء الاصطناعي والهندسة العكسية مجاناً — تابع موقعنا الرسمي دائماً للحصول على أحدث التحديثات.',
  footer_copyright_en: 'Taarib © 2026 — wessam alghamdy63',
  footer_description_en:
    'Free high-quality Arabic localizations for games and software powered by AI and reverse engineering.',
  text_primary_color: '#f4f4f5',
  text_secondary_color: '#a1a1aa',
  border_color_hex: '#27272a',
  surface_opacity: 95,
  glass_blur_px: 12,
  base_font_scale: 100,
  heading_font_weight: 800,
  custom_css_overrides: '',
  layout_mode: 'sidebar_right',
  sidebar_width_px: 260,
  grid_columns: 3,
  card_aspect_ratio: '16/9',
  card_image_fit: 'cover',
  border_radius_mode: 'rounded',
  card_hover_effect: 'lift',
  show_stats_bar: true,
  show_search_bar: true,
  show_type_filters: true,
  show_status_filters: true,
  default_sort: 'newest',
  card_show_version: true,
  card_show_size: true,
  card_show_engine: true,
  card_show_work_hours: true,
  card_show_date: true,
  card_show_progress: true,
  download_btn_label: 'عرض وتحميل',
  locked_btn_label: 'مغلق',
  upcoming_btn_label: 'قريباً للتعريب',
  spotlight_enabled: true,
  spotlight_game_id: 'auto',
  spotlight_badge_text: 'إصدار مميز',
  spotlight_custom_note: '',
  banner_enabled: false,
  banner_text: '',
  banner_text_en: '',
  banner_link: '',
  banner_link_label: 'التفاصيل',
  banner_link_label_en: 'Details',
  banner_type: 'info',
  banner_dismissible: true,
  welcome_modal_enabled: false,
  welcome_modal_title: 'مرحباً بك في منصة تعريب',
  welcome_modal_title_en: 'Welcome to Taarib Platform',
  welcome_modal_body: '',
  welcome_modal_body_en: '',
  nav_show_methodology: true,
  nav_show_suggestions: true,
  nav_show_reports: true,
  nav_show_patreon: true,
  patreon_btn_label: 'ادعمنا على Patreon',
  maintenance_mode: false,
  maintenance_title: 'الموقع قيد التحديث والصيانة',
  maintenance_title_en: 'Site Under Maintenance',
  maintenance_message: 'نعمل حالياً على تحسين المنصة وإضافة تعريبات جديدة، سنعود للعمل قريباً.',
  maintenance_message_en:
    'We are currently upgrading the platform and adding new localizations. We will be back soon.',
  comments_enabled: true,
  comments_min_length: 5,
  comments_max_length: 500,
  suggestions_enabled: true,
  suggestions_require_steam: true,
  reports_enabled: true,
  reports_allow_images: true,
  anti_copy_text: false,
  anti_right_click_images: false,
  show_security_badge: true,
  meta_description: 'منصة تعريب الألعاب والبرامج باللغة العربية باحترافية عالية.',
  meta_keywords: 'تعريب ألعاب, ترجمة ألعاب, تعريب عربي, ألعاب معربة',
};

function clampInt(val, min, max, fallback) {
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, Math.round(n)));
}

function safeHex(val, fallback) {
  const s = String(val || '').trim();
  return /^#[0-9a-fA-F]{6}$/.test(s) ? s.toLowerCase() : fallback;
}

function safeStr(val, fallback = '') {
  return typeof val === 'string' ? val : fallback;
}

function safeNonEmptyStr(val, fallback) {
  return typeof val === 'string' && val.trim() ? val.trim() : fallback;
}

function safeBool(val, fallback) {
  return val !== undefined && val !== null ? Boolean(val) : fallback;
}

function safeEnum(val, allowed, fallback) {
  return allowed.includes(val) ? val : fallback;
}

export function normalizeSiteSettings(raw = {}) {
  const minLen = clampInt(raw?.comments_min_length, 1, 200, DEFAULT_SITE_SETTINGS.comments_min_length);
  const maxLen = clampInt(raw?.comments_max_length, Math.max(minLen + 10, 50), 2000, DEFAULT_SITE_SETTINGS.comments_max_length);

  return {
    site_brand_name: safeNonEmptyStr(raw?.site_brand_name, DEFAULT_SITE_SETTINGS.site_brand_name),
    site_developer_tag: safeNonEmptyStr(raw?.site_developer_tag, DEFAULT_SITE_SETTINGS.site_developer_tag),
    logo_mode: safeEnum(raw?.logo_mode, ['svg_crest', 'custom_url', 'text_only'], DEFAULT_SITE_SETTINGS.logo_mode),
    custom_logo_url: safeStr(raw?.custom_logo_url, DEFAULT_SITE_SETTINGS.custom_logo_url).trim(),
    logo_size_px: clampInt(raw?.logo_size_px, 28, 72, DEFAULT_SITE_SETTINGS.logo_size_px),
    hero_title: safeNonEmptyStr(raw?.hero_title, DEFAULT_SITE_SETTINGS.hero_title),
    hero_subtitle: safeNonEmptyStr(raw?.hero_subtitle, DEFAULT_SITE_SETTINGS.hero_subtitle),
    hero_title_en: safeNonEmptyStr(raw?.hero_title_en, DEFAULT_SITE_SETTINGS.hero_title_en),
    hero_subtitle_en: safeNonEmptyStr(raw?.hero_subtitle_en, DEFAULT_SITE_SETTINGS.hero_subtitle_en),
    footer_copyright: safeNonEmptyStr(raw?.footer_copyright, DEFAULT_SITE_SETTINGS.footer_copyright),
    footer_description: safeNonEmptyStr(raw?.footer_description, DEFAULT_SITE_SETTINGS.footer_description),
    footer_copyright_en: safeNonEmptyStr(raw?.footer_copyright_en, DEFAULT_SITE_SETTINGS.footer_copyright_en),
    footer_description_en: safeNonEmptyStr(raw?.footer_description_en, DEFAULT_SITE_SETTINGS.footer_description_en),
    text_primary_color: safeHex(raw?.text_primary_color, DEFAULT_SITE_SETTINGS.text_primary_color),
    text_secondary_color: safeHex(raw?.text_secondary_color, DEFAULT_SITE_SETTINGS.text_secondary_color),
    border_color_hex: safeHex(raw?.border_color_hex, DEFAULT_SITE_SETTINGS.border_color_hex),
    surface_opacity: clampInt(raw?.surface_opacity, 50, 100, DEFAULT_SITE_SETTINGS.surface_opacity),
    glass_blur_px: clampInt(raw?.glass_blur_px, 0, 24, DEFAULT_SITE_SETTINGS.glass_blur_px),
    base_font_scale: clampInt(raw?.base_font_scale, 85, 120, DEFAULT_SITE_SETTINGS.base_font_scale),
    heading_font_weight: safeEnum(Number(raw?.heading_font_weight), [700, 800, 900], DEFAULT_SITE_SETTINGS.heading_font_weight),
    custom_css_overrides: safeStr(raw?.custom_css_overrides, ''),
    layout_mode: safeEnum(raw?.layout_mode, ['sidebar_right', 'sidebar_left', 'topbar'], DEFAULT_SITE_SETTINGS.layout_mode),
    sidebar_width_px: clampInt(raw?.sidebar_width_px, 220, 320, DEFAULT_SITE_SETTINGS.sidebar_width_px),
    grid_columns: safeEnum(Number(raw?.grid_columns), [2, 3, 4], DEFAULT_SITE_SETTINGS.grid_columns),
    card_aspect_ratio: safeEnum(raw?.card_aspect_ratio, ['16/9', '4/3', '16/10'], DEFAULT_SITE_SETTINGS.card_aspect_ratio),
    card_image_fit: safeEnum(raw?.card_image_fit, ['cover', 'contain'], DEFAULT_SITE_SETTINGS.card_image_fit),
    border_radius_mode: safeEnum(raw?.border_radius_mode, ['sharp', 'rounded', 'pill'], DEFAULT_SITE_SETTINGS.border_radius_mode),
    card_hover_effect: safeEnum(raw?.card_hover_effect, ['lift', 'glow', 'none'], DEFAULT_SITE_SETTINGS.card_hover_effect),
    show_stats_bar: safeBool(raw?.show_stats_bar, DEFAULT_SITE_SETTINGS.show_stats_bar),
    show_search_bar: safeBool(raw?.show_search_bar, DEFAULT_SITE_SETTINGS.show_search_bar),
    show_type_filters: safeBool(raw?.show_type_filters, DEFAULT_SITE_SETTINGS.show_type_filters),
    show_status_filters: safeBool(raw?.show_status_filters, DEFAULT_SITE_SETTINGS.show_status_filters),
    default_sort: safeEnum(raw?.default_sort, ['newest', 'alphabetical', 'progress'], DEFAULT_SITE_SETTINGS.default_sort),
    card_show_version: safeBool(raw?.card_show_version, DEFAULT_SITE_SETTINGS.card_show_version),
    card_show_size: safeBool(raw?.card_show_size, DEFAULT_SITE_SETTINGS.card_show_size),
    card_show_engine: safeBool(raw?.card_show_engine, DEFAULT_SITE_SETTINGS.card_show_engine),
    card_show_work_hours: safeBool(raw?.card_show_work_hours, DEFAULT_SITE_SETTINGS.card_show_work_hours),
    card_show_date: safeBool(raw?.card_show_date, DEFAULT_SITE_SETTINGS.card_show_date),
    card_show_progress: safeBool(raw?.card_show_progress, DEFAULT_SITE_SETTINGS.card_show_progress),
    download_btn_label: safeNonEmptyStr(raw?.download_btn_label, DEFAULT_SITE_SETTINGS.download_btn_label),
    locked_btn_label: safeNonEmptyStr(raw?.locked_btn_label, DEFAULT_SITE_SETTINGS.locked_btn_label),
    upcoming_btn_label: safeNonEmptyStr(raw?.upcoming_btn_label, DEFAULT_SITE_SETTINGS.upcoming_btn_label),
    spotlight_enabled: safeBool(raw?.spotlight_enabled, DEFAULT_SITE_SETTINGS.spotlight_enabled),
    spotlight_game_id: safeNonEmptyStr(raw?.spotlight_game_id, DEFAULT_SITE_SETTINGS.spotlight_game_id),
    spotlight_badge_text: safeNonEmptyStr(raw?.spotlight_badge_text, DEFAULT_SITE_SETTINGS.spotlight_badge_text),
    spotlight_custom_note: safeStr(raw?.spotlight_custom_note, ''),
    banner_enabled: safeBool(raw?.banner_enabled, DEFAULT_SITE_SETTINGS.banner_enabled),
    banner_text: safeStr(raw?.banner_text, ''),
    banner_text_en: safeStr(raw?.banner_text_en, ''),
    banner_link: safeStr(raw?.banner_link, '').trim(),
    banner_link_label: safeNonEmptyStr(raw?.banner_link_label, DEFAULT_SITE_SETTINGS.banner_link_label),
    banner_link_label_en: safeNonEmptyStr(raw?.banner_link_label_en, DEFAULT_SITE_SETTINGS.banner_link_label_en),
    banner_type: safeEnum(raw?.banner_type, ['info', 'warning', 'success', 'urgent'], DEFAULT_SITE_SETTINGS.banner_type),
    banner_dismissible: safeBool(raw?.banner_dismissible, DEFAULT_SITE_SETTINGS.banner_dismissible),
    welcome_modal_enabled: safeBool(raw?.welcome_modal_enabled, DEFAULT_SITE_SETTINGS.welcome_modal_enabled),
    welcome_modal_title: safeNonEmptyStr(raw?.welcome_modal_title, DEFAULT_SITE_SETTINGS.welcome_modal_title),
    welcome_modal_title_en: safeNonEmptyStr(raw?.welcome_modal_title_en, DEFAULT_SITE_SETTINGS.welcome_modal_title_en),
    welcome_modal_body: safeStr(raw?.welcome_modal_body, ''),
    welcome_modal_body_en: safeStr(raw?.welcome_modal_body_en, ''),
    nav_show_methodology: safeBool(raw?.nav_show_methodology, DEFAULT_SITE_SETTINGS.nav_show_methodology),
    nav_show_suggestions: safeBool(raw?.nav_show_suggestions, DEFAULT_SITE_SETTINGS.nav_show_suggestions),
    nav_show_reports: safeBool(raw?.nav_show_reports, DEFAULT_SITE_SETTINGS.nav_show_reports),
    nav_show_patreon: safeBool(raw?.nav_show_patreon, DEFAULT_SITE_SETTINGS.nav_show_patreon),
    patreon_btn_label: safeNonEmptyStr(raw?.patreon_btn_label, DEFAULT_SITE_SETTINGS.patreon_btn_label),
    maintenance_mode: safeBool(raw?.maintenance_mode, DEFAULT_SITE_SETTINGS.maintenance_mode),
    maintenance_title: safeNonEmptyStr(raw?.maintenance_title, DEFAULT_SITE_SETTINGS.maintenance_title),
    maintenance_title_en: safeNonEmptyStr(raw?.maintenance_title_en, DEFAULT_SITE_SETTINGS.maintenance_title_en),
    maintenance_message: safeNonEmptyStr(raw?.maintenance_message, DEFAULT_SITE_SETTINGS.maintenance_message),
    maintenance_message_en: safeNonEmptyStr(raw?.maintenance_message_en, DEFAULT_SITE_SETTINGS.maintenance_message_en),
    comments_enabled: safeBool(raw?.comments_enabled, DEFAULT_SITE_SETTINGS.comments_enabled),
    comments_min_length: minLen,
    comments_max_length: maxLen,
    suggestions_enabled: safeBool(raw?.suggestions_enabled, DEFAULT_SITE_SETTINGS.suggestions_enabled),
    suggestions_require_steam: safeBool(raw?.suggestions_require_steam, DEFAULT_SITE_SETTINGS.suggestions_require_steam),
    reports_enabled: safeBool(raw?.reports_enabled, DEFAULT_SITE_SETTINGS.reports_enabled),
    reports_allow_images: safeBool(raw?.reports_allow_images, DEFAULT_SITE_SETTINGS.reports_allow_images),
    anti_copy_text: safeBool(raw?.anti_copy_text, DEFAULT_SITE_SETTINGS.anti_copy_text),
    anti_right_click_images: safeBool(raw?.anti_right_click_images, DEFAULT_SITE_SETTINGS.anti_right_click_images),
    show_security_badge: safeBool(raw?.show_security_badge, DEFAULT_SITE_SETTINGS.show_security_badge),
    meta_description: safeNonEmptyStr(raw?.meta_description, DEFAULT_SITE_SETTINGS.meta_description),
    meta_keywords: safeNonEmptyStr(raw?.meta_keywords, DEFAULT_SITE_SETTINGS.meta_keywords),
  };
}

let activeProtectionSettings = { ...DEFAULT_SITE_SETTINGS };
let protectionListenersBound = false;

function bindProtectionListeners() {
  if (protectionListenersBound) return;
  protectionListenersBound = true;

  document.addEventListener('contextmenu', (e) => {
    if (!activeProtectionSettings.anti_right_click_images) return;
    if (e.target instanceof HTMLImageElement) {
      e.preventDefault();
    }
  });

  document.addEventListener('copy', (e) => {
    if (!activeProtectionSettings.anti_copy_text) return;
    const tag = e.target?.tagName?.toLowerCase();
    if (tag === 'input' || tag === 'textarea') return;
    e.preventDefault();
  });
}

function applyDomFromSettings(settings) {
  const root = document.documentElement;
  root.dataset.radiusMode = settings.border_radius_mode;
  root.dataset.layoutMode = settings.layout_mode;
  root.dataset.hoverEffect = settings.card_hover_effect;
  root.dataset.antiCopy = settings.anti_copy_text ? 'true' : 'false';

  root.style.setProperty('--text-primary', settings.text_primary_color);
  root.style.setProperty('--text-secondary', settings.text_secondary_color);
  root.style.setProperty('--border-color-custom', settings.border_color_hex);
  root.style.setProperty('--surface-opacity', String(settings.surface_opacity / 100));
  root.style.setProperty('--glass-blur', `${settings.glass_blur_px}px`);
  root.style.setProperty('--font-scale', String(settings.base_font_scale / 100));
  root.style.setProperty('--heading-weight', String(settings.heading_font_weight));
  root.style.setProperty('--sidebar-width', `${settings.sidebar_width_px}px`);

  let styleEl = document.getElementById('aglCustomCssOverrides');
  if (!styleEl) {
    styleEl = document.createElement('style');
    styleEl.id = 'aglCustomCssOverrides';
    document.head.appendChild(styleEl);
  }
  styleEl.textContent = settings.custom_css_overrides || '';

  const descMeta = document.querySelector('meta[name="description"]');
  if (descMeta && settings.meta_description) {
    descMeta.setAttribute('content', settings.meta_description);
  }
  let kwMeta = document.querySelector('meta[name="keywords"]');
  if (!kwMeta && settings.meta_keywords) {
    kwMeta = document.createElement('meta');
    kwMeta.setAttribute('name', 'keywords');
    document.head.appendChild(kwMeta);
  }
  if (kwMeta && settings.meta_keywords) {
    kwMeta.setAttribute('content', settings.meta_keywords);
  }

  activeProtectionSettings = settings;
  bindProtectionListeners();
}

export function getSiteSettings() {
  try {
    const raw = localStorage.getItem(STORAGE_SETTINGS_KEY);
    if (!raw) return { ...DEFAULT_SITE_SETTINGS };
    const parsed = JSON.parse(raw);
    return normalizeSiteSettings(parsed);
  } catch {
    return { ...DEFAULT_SITE_SETTINGS };
  }
}

export function previewSiteSettings(patch) {
  const merged = normalizeSiteSettings({ ...getSiteSettings(), ...patch });
  applyDomFromSettings(merged);
  window.dispatchEvent(new CustomEvent('agl:settings-updated', { detail: merged }));
  return merged;
}

function applyRuntimeSettings(rawSettings) {
  const normalized = normalizeSiteSettings(rawSettings);
  applyDomFromSettings(normalized);
  try {
    localStorage.setItem(STORAGE_SETTINGS_KEY, JSON.stringify(normalized));
  } catch {
    // Ignore storage errors
  }
  window.dispatchEvent(new CustomEvent('agl:settings-updated', { detail: normalized }));
  return normalized;
}

function applyThemeObject(theme, customColors = null) {
  const root = document.documentElement;
  root.style.setProperty('--bg-main', theme.bgMain);
  root.style.setProperty('--bg-card', theme.bgCard);
  root.style.setProperty('--bg-elevated', theme.bgElevated);
  root.style.setProperty('--border-subtle', theme.borderSubtle);
  root.style.setProperty('--border-accent', theme.borderAccent);
  root.style.setProperty('--accent-primary', theme.accentPrimary);
  root.style.setProperty('--accent-primary-hover', theme.accentPrimaryHover);
  root.style.setProperty('--accent-contrast', theme.accentContrast);
  root.style.setProperty('--accent-secondary', theme.accentSecondary);
  root.style.setProperty('--glow-shadow', theme.glowShadow);
  root.dataset.themeId = theme.id;

  try {
    localStorage.setItem(STORAGE_ID_KEY, theme.id);
    if (customColors && typeof customColors === 'object') {
      localStorage.setItem(STORAGE_CUSTOM_KEY, JSON.stringify(customColors));
    }
  } catch {
    // Ignore storage errors
  }
  return theme;
}

export function getStoredCustomColors() {
  try {
    const raw = localStorage.getItem(STORAGE_CUSTOM_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : null;
  } catch {
    return null;
  }
}

export function applyThemeById(themeId, customColors = getStoredCustomColors()) {
  const theme = getThemeById(themeId, customColors);
  return applyThemeObject(theme, themeId === 'custom' ? customColors : null);
}

export function previewCustomColors(customColors) {
  const theme = buildCustomTheme(customColors);
  return applyThemeObject(theme, customColors);
}

export function getActiveThemeId() {
  try {
    return document.documentElement.dataset.themeId || localStorage.getItem(STORAGE_ID_KEY) || DEFAULT_THEME_ID;
  } catch {
    return DEFAULT_THEME_ID;
  }
}

applyThemeById(getActiveThemeId(), getStoredCustomColors());
applyDomFromSettings(getSiteSettings());

let themeSubscribed = false;

export async function initSiteTheme(onThemeChange) {
  let latestSettings = getSiteSettings();

  try {
    const { data, error } = await supabase
      .from('site_theme_settings')
      .select('*')
      .eq('id', 1)
      .maybeSingle();

    if (!error && data) {
      latestSettings = applyRuntimeSettings(data);
      if (data.active_theme_id) {
        const applied = applyThemeById(data.active_theme_id, data.custom_colors || getStoredCustomColors());
        if (typeof onThemeChange === 'function') {
          onThemeChange(applied.id, data.custom_colors || null, latestSettings);
        }
      }
    }
  } catch {
    // Keep cached/default theme if offline
  }

  if (!themeSubscribed) {
    themeSubscribed = true;
    supabase
      .channel('site-theme-live')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'site_theme_settings', filter: 'id=eq.1' },
        (payload) => {
          const row = payload?.new;
          if (!row) return;
          const updatedSettings = applyRuntimeSettings(row);
          if (row.active_theme_id) {
            const applied = applyThemeById(row.active_theme_id, row.custom_colors || null);
            if (typeof onThemeChange === 'function') {
              onThemeChange(applied.id, row.custom_colors || null, updatedSettings);
            }
          }
        }
      )
      .subscribe();
  }

  return latestSettings;
}

export async function saveSiteTheme(themeId) {
  const theme = getThemeById(themeId);
  applyThemeObject(theme);

  const { error } = await supabase
    .from('site_theme_settings')
    .upsert(
      {
        id: 1,
        active_theme_id: theme.id,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'id' }
    );

  if (error) throw error;
  return theme;
}

export async function saveCustomSiteTheme(customColors) {
  const theme = buildCustomTheme(customColors);
  const payloadColors = {
    bgMain: theme.bgMain,
    bgCard: theme.bgCard,
    accentPrimary: theme.accentPrimary,
    accentSecondary: theme.accentSecondary,
  };
  applyThemeObject(theme, payloadColors);

  const { error } = await supabase
    .from('site_theme_settings')
    .upsert(
      {
        id: 1,
        active_theme_id: 'custom',
        custom_colors: payloadColors,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'id' }
    );

  if (error) throw error;
  return { theme, customColors: payloadColors };
}

export async function saveSiteSettings(patch) {
  const prev = getSiteSettings();
  const draft = normalizeSiteSettings({ ...prev, ...patch });

  const [
    heroTitleEn,
    heroSubtitleEn,
    bannerTextEn,
    bannerLinkLabelEn,
    welcomeTitleEn,
    welcomeBodyEn,
    maintTitleEn,
    maintMessageEn,
    footerCopyEn,
    footerDescEn,
  ] = await Promise.all([
    autoTranslateToEn(draft.hero_title, draft.hero_title_en),
    autoTranslateToEn(draft.hero_subtitle, draft.hero_subtitle_en),
    autoTranslateToEn(draft.banner_text, draft.banner_text_en),
    autoTranslateToEn(draft.banner_link_label, draft.banner_link_label_en),
    autoTranslateToEn(draft.welcome_modal_title, draft.welcome_modal_title_en),
    autoTranslateToEn(draft.welcome_modal_body, draft.welcome_modal_body_en),
    autoTranslateToEn(draft.maintenance_title, draft.maintenance_title_en),
    autoTranslateToEn(draft.maintenance_message, draft.maintenance_message_en),
    autoTranslateToEn(draft.footer_copyright, draft.footer_copyright_en),
    autoTranslateToEn(draft.footer_description, draft.footer_description_en),
  ]);

  const merged = normalizeSiteSettings({
    ...draft,
    hero_title_en: heroTitleEn,
    hero_subtitle_en: heroSubtitleEn,
    banner_text_en: bannerTextEn,
    banner_link_label_en: bannerLinkLabelEn,
    welcome_modal_title_en: welcomeTitleEn,
    welcome_modal_body_en: welcomeBodyEn,
    maintenance_title_en: maintTitleEn,
    maintenance_message_en: maintMessageEn,
    footer_copyright_en: footerCopyEn,
    footer_description_en: footerDescEn,
  });

  applyRuntimeSettings(merged);

  const { error } = await supabase
    .from('site_theme_settings')
    .upsert(
      {
        id: 1,
        ...merged,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'id' }
    );

  if (error) throw error;
  return merged;
}

export { DARK_THEMES, DEFAULT_THEME_ID, getThemeById };
