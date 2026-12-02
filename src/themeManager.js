import { supabase } from './supabaseClient.js';
import { DARK_THEMES, DEFAULT_THEME_ID, getThemeById } from './themes.js';

const STORAGE_KEY = 'site_active_theme';

export function applyThemeById(themeId) {
  const theme = getThemeById(themeId);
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
    localStorage.setItem(STORAGE_KEY, theme.id);
  } catch {
    // Ignore storage errors
  }
  return theme;
}

export function getActiveThemeId() {
  try {
    return document.documentElement.dataset.themeId || localStorage.getItem(STORAGE_KEY) || DEFAULT_THEME_ID;
  } catch {
    return DEFAULT_THEME_ID;
  }
}

// Zero-Flash Theme Loader: apply cached theme synchronously on module load
applyThemeById(getActiveThemeId());

let themeSubscribed = false;

export async function initSiteTheme(onThemeChange) {
  try {
    const { data, error } = await supabase
      .from('site_theme_settings')
      .select('active_theme_id')
      .eq('id', 1)
      .maybeSingle();

    if (!error && data?.active_theme_id) {
      const applied = applyThemeById(data.active_theme_id);
      if (typeof onThemeChange === 'function') onThemeChange(applied.id);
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
          if (nextId) {
            const applied = applyThemeById(nextId);
            if (typeof onThemeChange === 'function') onThemeChange(applied.id);
          }
        }
      )
      .subscribe();
  }
}

export async function saveSiteTheme(themeId) {
  const theme = getThemeById(themeId);
  applyThemeById(theme.id);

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

export { DARK_THEMES };
