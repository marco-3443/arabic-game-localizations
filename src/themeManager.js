import { supabase } from './supabaseClient.js';
import {
  DARK_THEMES,
  DEFAULT_THEME_ID,
  buildCustomTheme,
  getThemeById,
} from './themes.js';

const STORAGE_ID_KEY = 'site_active_theme';
const STORAGE_CUSTOM_KEY = 'site_custom_theme_colors';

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

// Zero-Flash Theme Loader: apply cached theme synchronously on module load
applyThemeById(getActiveThemeId(), getStoredCustomColors());

let themeSubscribed = false;

export async function initSiteTheme(onThemeChange) {
  try {
    const { data, error } = await supabase
      .from('site_theme_settings')
      .select('active_theme_id, custom_colors')
      .eq('id', 1)
      .maybeSingle();

    if (!error && data?.active_theme_id) {
      const applied = applyThemeById(data.active_theme_id, data.custom_colors || getStoredCustomColors());
      if (typeof onThemeChange === 'function') onThemeChange(applied.id, data.custom_colors || null);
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
          const nextId = payload?.new?.active_theme_id;
          const nextCustom = payload?.new?.custom_colors || null;
          if (nextId) {
            const applied = applyThemeById(nextId, nextCustom);
            if (typeof onThemeChange === 'function') onThemeChange(applied.id, nextCustom);
          }
        }
      )
      .subscribe();
  }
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

  if (error) {
    throw error;
  }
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

  if (error) {
    throw error;
  }
  return { theme, customColors: payloadColors };
}

export { DARK_THEMES, DEFAULT_THEME_ID };
