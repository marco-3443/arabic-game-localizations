import { supabase } from './supabase.js';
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
  banner_enabled: false,
  banner_text: '',
  banner_link: '',
  banner_type: 'info',
  spotlight_enabled: true,
  spotlight_game_id: 'auto',
  maintenance_mode: false,
  maintenance_message: 'الموقع تحت الصيانة والتطوير حالياً، سنعود قريباً.',
  comments_enabled: true,
  suggestions_enabled: true,
  reports_enabled: true,
  grid_columns: 3,
  default_sort: 'newest',
  border_radius_mode: 'rounded',
  hero_title: 'مكتبة التعريبات العربية',
  hero_subtitle: 'تعريبات احترافية عالية الجودة للألعاب والبرامج بالذكاء الاصطناعي والهندسة العكسية',
};

function normalizeSiteSettings(raw = {}) {
  const cols = Number(raw?.grid_columns);
  const validCols = cols === 2 || cols === 3 || cols === 4 ? cols : 3;
  const validSort = ['newest', 'alphabetical', 'progress'].includes(raw?.default_sort)
    ? raw.default_sort
    : 'newest';
  const validRadius = ['sharp', 'rounded', 'pill'].includes(raw?.border_radius_mode)
    ? raw.border_radius_mode
    : 'rounded';
  const validBannerType = ['info', 'warning', 'success', 'urgent'].includes(raw?.banner_type)
    ? raw.banner_type
    : 'info';

  return {
    banner_enabled: Boolean(raw?.banner_enabled),
    banner_text: typeof raw?.banner_text === 'string' ? raw.banner_text : DEFAULT_SITE_SETTINGS.banner_text,
    banner_link: typeof raw?.banner_link === 'string' ? raw.banner_link : DEFAULT_SITE_SETTINGS.banner_link,
    banner_type: validBannerType,
    spotlight_enabled: raw?.spotlight_enabled !== undefined ? Boolean(raw.spotlight_enabled) : true,
    spotlight_game_id:
      typeof raw?.spotlight_game_id === 'string' && raw.spotlight_game_id.trim()
        ? raw.spotlight_game_id.trim()
        : 'auto',
    maintenance_mode: Boolean(raw?.maintenance_mode),
    maintenance_message:
      typeof raw?.maintenance_message === 'string' && raw.maintenance_message.trim()
        ? raw.maintenance_message
        : DEFAULT_SITE_SETTINGS.maintenance_message,
    comments_enabled: raw?.comments_enabled !== undefined ? Boolean(raw.comments_enabled) : true,
    suggestions_enabled: raw?.suggestions_enabled !== undefined ? Boolean(raw.suggestions_enabled) : true,
    reports_enabled: raw?.reports_enabled !== undefined ? Boolean(raw.reports_enabled) : true,
    grid_columns: validCols,
    default_sort: validSort,
    border_radius_mode: validRadius,
    hero_title:
      typeof raw?.hero_title === 'string' && raw.hero_title.trim()
        ? raw.hero_title
        : DEFAULT_SITE_SETTINGS.hero_title,
    hero_subtitle:
      typeof raw?.hero_subtitle === 'string' && raw.hero_subtitle.trim()
        ? raw.hero_subtitle
        : DEFAULT_SITE_SETTINGS.hero_subtitle,
  };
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

export function applyRadiusMode(mode) {
  const valid = ['sharp', 'rounded', 'pill'].includes(mode) ? mode : 'rounded';
  document.documentElement.dataset.radiusMode = valid;
}

function applyRuntimeSettings(rawSettings) {
  const normalized = normalizeSiteSettings(rawSettings);
  applyRadiusMode(normalized.border_radius_mode);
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
applyRadiusMode(getSiteSettings().border_radius_mode);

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
  const merged = normalizeSiteSettings({ ...getSiteSettings(), ...patch });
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
