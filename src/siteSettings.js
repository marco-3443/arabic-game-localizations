import './style.css';
import { supabase, isAdminUser } from './supabaseClient.js';
import { escapeHtml, initNavbarAuth } from './authNav.js';
import { initFooter } from './footer.js';
import {
  DARK_THEMES,
  DEFAULT_THEME_ID,
  getActiveThemeId,
  getStoredCustomColors,
  initSiteTheme,
  previewCustomColors,
  saveCustomSiteTheme,
  saveSiteTheme,
} from './themeManager.js';
import { getThemeById } from './themes.js';
import { guardAdminEnvironment } from './security/shield.js';

const BASE = import.meta.env.BASE_URL;

const root = document.getElementById('siteSettingsRoot');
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

let currentAdmin = null;

function setStatus(el, msg, ok = true) {
  if (!el) return;
  el.textContent = msg;
  el.className = ok
    ? 'text-sm font-extrabold text-emerald-300'
    : 'text-sm font-extrabold text-red-300';
}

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
            : 'border-[var(--border-subtle)] hover:border-[var(--accent-secondary)]'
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
              ? '<span class="px-2 py-0.5 rounded text-[11px] font-black bg-emerald-500 text-[#09090b] shrink-0">✅ نشط</span>'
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
      if (themeSaveStatus) {
        themeSaveStatus.textContent = 'جاري تطبيق وحفظ الثيم للجميع...';
        themeSaveStatus.className = 'text-sm font-extrabold text-[var(--accent-secondary)]';
      }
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
  setStatus(customSaveStatus, 'تمت المعاينة محلياً — اضغط "حفظ" لتعميمها على الزوار.', true);
});

saveCustomThemeBtn?.addEventListener('click', async () => {
  const colors = readCustomPickerValues();
  saveCustomThemeBtn.disabled = true;
  if (customSaveStatus) {
    customSaveStatus.textContent = 'جاري حفظ الألوان المخصصة...';
    customSaveStatus.className = 'text-sm font-extrabold text-[var(--accent-secondary)]';
  }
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
  void initNavbarAuth();
  await initSiteTheme((id, customColors) => {
    renderThemesGrid();
    syncPickersFromTheme(id, customColors);
  });
  renderThemesGrid();
  syncPickersFromTheme(getActiveThemeId(), getStoredCustomColors());
}

init();
