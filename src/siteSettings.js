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
import { guardAdminEnvironment, shieldSanitizeText } from './security/shield.js';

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
    fetchSteamUpcomingBtn.textContent = '🔍 جلب بيانات اللعبة من Steam';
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
      <div class="theme-elevated rounded-xl p-4 space-y-3 border border-[var(--border-subtle)]">
        <div class="flex items-start gap-3">
          <img src="${escapeHtml(g.cover_url)}" alt="${escapeHtml(g.title)}" class="w-28 h-16 object-cover rounded-lg border border-[var(--border-subtle)] shrink-0" />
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
          <button type="button" data-save-upcoming="${escapeHtml(g.id)}" class="btn-sky py-1.5 px-3 text-xs shrink-0">
            💾 حفظ
          </button>
          <button type="button" data-del-upcoming="${escapeHtml(g.id)}" class="px-3 py-1.5 rounded-xl bg-red-500/20 border border-red-400/40 text-red-200 text-xs font-extrabold hover:bg-red-500/30 cursor-pointer shrink-0">
            حذف
          </button>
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
      const { error: upErr } = await supabase
        .from('upcoming_games')
        .update({ developer_note: note || null })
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
  void initNavbarAuth();
  await initSiteTheme((id, customColors) => {
    renderThemesGrid();
    syncPickersFromTheme(id, customColors);
  });
  renderThemesGrid();
  syncPickersFromTheme(getActiveThemeId(), getStoredCustomColors());
  await loadUpcomingGamesList();
}

init();
