import '../styles/theme.css';
import { isAdminUser, supabase } from '../core/supabase.js';
import { getSiteSettings } from '../core/theme-engine.js';
import { autoTranslateToEn, hasArabicText, translateText } from '../lib/auto-translate.js';
import { getSiteLang, t } from '../lib/i18n.js';
import { escapeHtml, initFooter, initShell } from '../ui/shell.js';
import { initSlidingPill, refreshPageJuice, triggerPop } from '../ui/juice-engine.js';
import {
  getRequestShieldToken,
  initShield,
  shieldCheckRateLimit,
  shieldSanitizeText,
} from '../security/shield.js';

const BASE = import.meta.env.BASE_URL;

const suggestionsCount = document.getElementById('suggestionsCount');
const suggestionsLoginBox = document.getElementById('suggestionsLoginBox');
const suggestionForm = document.getElementById('suggestionForm');
const steamSearchInput = document.getElementById('steamSearchInput');
const steamSearchBtn = document.getElementById('steamSearchBtn');
const steamUrlInput = document.getElementById('steamUrlInput');
const steamUrlVerifyBtn = document.getElementById('steamUrlVerifyBtn');
const steamSearchStatus = document.getElementById('steamSearchStatus');
const steamResultsGrid = document.getElementById('steamResultsGrid');
const confirmedGameCard = document.getElementById('confirmedGameCard');
const confirmedCover = document.getElementById('confirmedCover');
const confirmedTitle = document.getElementById('confirmedTitle');
const confirmedAppId = document.getElementById('confirmedAppId');
const clearConfirmedBtn = document.getElementById('clearConfirmedBtn');
const duplicateAlertBox = document.getElementById('duplicateAlertBox');
const duplicateVoteBtn = document.getElementById('duplicateVoteBtn');
const suggestionNotes = document.getElementById('suggestionNotes');
const suggestionFeedback = document.getElementById('suggestionFeedback');
const submitSuggestionBtn = document.getElementById('submitSuggestionBtn');
const suggestionFilterPills = document.getElementById('suggestionFilterPills');
const translateAllSuggestionsBtn = document.getElementById('translateAllSuggestionsBtn');
const suggestionsGrid = document.getElementById('suggestionsGrid');
const modeGameBtn = document.getElementById('modeGameBtn');
const modeAppBtn = document.getElementById('modeAppBtn');
const steamLookupBox = document.getElementById('steamLookupBox');
const appLookupBox = document.getElementById('appLookupBox');
const appTitleInput = document.getElementById('appTitleInput');
const appUrlInput = document.getElementById('appUrlInput');
const confirmAppBtn = document.getElementById('confirmAppBtn');

let currentUser = null;
let isAdmin = false;
let allSuggestions = [];
let myVotesSet = new Set();
let selectedSteamGame = null;
let activeStatusFilter = 'all';
let searchDebounce = null;

const STATUS_OPTIONS = [
  'قيد المراجعة',
  'مقبول / قيد التخطيط',
  'جاري التعريب',
  'مرفوض',
];

function getStatusBannerMeta(status) {
  if (status === 'مقبول / قيد التخطيط') {
    return {
      label: '✅ تمت الموافقة — قيد التخطيط',
      bannerCls: 'bg-emerald-500/20 border-emerald-400/60 text-emerald-200',
      badgeCls: 'bg-emerald-500 text-[#09090b]',
    };
  }
  if (status === 'جاري التعريب') {
    return {
      label: '🚀 جاري التعريب حالياً',
      bannerCls: 'bg-[var(--bg-elevated)] border-[var(--accent-secondary)] text-[var(--accent-secondary)]',
      badgeCls: 'bg-[var(--accent-secondary)] text-[#09090b]',
    };
  }
  if (status === 'مرفوض') {
    return {
      label: '❌ مرفوض',
      bannerCls: 'bg-red-500/20 border-red-400/60 text-red-200',
      badgeCls: 'bg-red-500 text-white',
    };
  }
  return {
    label: '⏳ قيد المراجعة',
    bannerCls: 'bg-amber-500/20 border-amber-400/60 text-amber-200',
    badgeCls: 'bg-[var(--accent-primary)] text-[var(--accent-contrast)]',
  };
}

function showFeedback(msg, isError = false) {
  suggestionFeedback.textContent = msg;
  suggestionFeedback.className = `text-sm font-extrabold ${isError ? 'text-red-300' : 'text-emerald-300'}`;
  suggestionFeedback.classList.remove('hidden');
}

async function fetchSteamJsonWithFallback(targetUrl) {
  const candidates = [
    targetUrl,
    `https://corsproxy.io/?url=${encodeURIComponent(targetUrl)}`,
    `https://api.allorigins.win/raw?url=${encodeURIComponent(targetUrl)}`,
  ];
  for (const url of candidates) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 7000);
      const res = await fetch(url, { signal: controller.signal });
      clearTimeout(timer);
      if (!res.ok) continue;
      return await res.json();
    } catch {
      // Try next fallback
    }
  }
  throw new Error('تعذر الاتصال بمتجر Steam حالياً. جرّب لصق رابط اللعبة المباشر.');
}

function clearSelection() {
  selectedSteamGame = null;
  confirmedGameCard.classList.add('hidden');
  duplicateAlertBox.classList.add('hidden');
  submitSuggestionBtn.disabled = true;
}

function selectSteamGame(game) {
  selectedSteamGame = game;
  if (game.header_image) {
    confirmedCover.src = game.header_image;
    confirmedCover.alt = game.title;
    confirmedCover.classList.remove('hidden');
  } else {
    confirmedCover.removeAttribute('src');
    confirmedCover.classList.add('hidden');
  }
  confirmedTitle.textContent = game.title;
  confirmedAppId.textContent = String(game.app_id).startsWith('app:')
    ? `💻 برنامج • ${game.steam_url}`
    : `Steam App ID: ${game.app_id}`;
  confirmedGameCard.classList.remove('hidden');
  steamResultsGrid.classList.add('hidden');
  steamSearchStatus.classList.add('hidden');
  suggestionFeedback.classList.add('hidden');

  const existing = allSuggestions.find((s) => String(s.steam_app_id) === String(game.app_id));
  if (existing) {
    duplicateAlertBox.classList.remove('hidden');
    submitSuggestionBtn.disabled = true;
    duplicateVoteBtn.onclick = async () => {
      await toggleVote(existing.id);
      clearSelection();
    };
  } else {
    duplicateAlertBox.classList.add('hidden');
    submitSuggestionBtn.disabled = false;
  }
}

async function searchSteamGames(query) {
  const term = query.trim();
  if (term.length < 2) {
    steamResultsGrid.classList.add('hidden');
    steamSearchStatus.classList.add('hidden');
    return;
  }

  steamSearchStatus.textContent = 'جاري البحث في متجر Steam...';
  steamSearchStatus.classList.remove('hidden');
  steamResultsGrid.classList.add('hidden');

  try {
    const apiUrl = `https://store.steampowered.com/api/storesearch/?term=${encodeURIComponent(term)}&l=english&cc=SA`;
    const json = await fetchSteamJsonWithFallback(apiUrl);
    const items = Array.isArray(json?.items) ? json.items : [];

    if (items.length === 0) {
      steamSearchStatus.textContent = 'لم يتم العثور على ألعاب مطابقة في Steam.';
      return;
    }

    steamSearchStatus.classList.add('hidden');
    steamResultsGrid.innerHTML = items
      .slice(0, 9)
      .map((item) => {
        const appId = String(item.id);
        const title = item.name || `App ${appId}`;
        const img = `https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/${appId}/header.jpg`;
        return `
          <button
            type="button"
            data-steam-pick='${escapeHtml(JSON.stringify({ app_id: appId, title, header_image: img }))}'
            class="flex items-center gap-3 p-2.5 rounded-xl bg-[var(--bg-elevated)] border border-white/10 hover:border-[var(--accent-secondary)] text-start transition cursor-pointer"
          >
            <img src="${escapeHtml(img)}" alt="${escapeHtml(title)}" class="w-20 h-11 object-cover rounded-lg shrink-0" />
            <div class="min-w-0">
              <div dir="ltr" class="text-sm font-black text-white truncate">${escapeHtml(title)}</div>
              <div class="text-xs font-bold text-[var(--accent-secondary)]">App ID: ${escapeHtml(appId)}</div>
            </div>
          </button>
        `;
      })
      .join('');

    steamResultsGrid.classList.remove('hidden');
    steamResultsGrid.querySelectorAll('button[data-steam-pick]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const picked = JSON.parse(btn.getAttribute('data-steam-pick'));
        selectSteamGame({
          app_id: picked.app_id,
          title: picked.title,
          steam_url: `https://store.steampowered.com/app/${picked.app_id}/`,
          header_image: picked.header_image,
        });
      });
    });
  } catch (err) {
    steamSearchStatus.textContent = err.message;
  }
}

async function verifySteamUrl() {
  const url = steamUrlInput.value.trim();
  const match = url.match(/store\.steampowered\.com\/app\/(\d+)/i);
  if (!match) {
    showFeedback('يرجى إدخال رابط Steam صحيح مثل: https://store.steampowered.com/app/367520/', true);
    return;
  }
  const appId = match[1];
  steamUrlVerifyBtn.disabled = true;
  steamUrlVerifyBtn.textContent = 'جاري التحقق...';

  try {
    const detailsUrl = `https://store.steampowered.com/api/appdetails?appids=${appId}&l=english`;
    const json = await fetchSteamJsonWithFallback(detailsUrl);
    const entry = json?.[appId];
    if (!entry?.success || !entry?.data?.name) {
      throw new Error('لم يتم العثور على لعبة صالحة بهذا الرابط في Steam.');
    }
    selectSteamGame({
      app_id: appId,
      title: entry.data.name,
      steam_url: `https://store.steampowered.com/app/${appId}/`,
      header_image:
        entry.data.header_image ||
        `https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/${appId}/header.jpg`,
    });
  } catch (err) {
    showFeedback(err.message, true);
  } finally {
    steamUrlVerifyBtn.disabled = false;
    steamUrlVerifyBtn.textContent = 'تحقق';
  }
}

async function toggleVote(suggestionId) {
  if (!currentUser) {
    window.location.href = `${BASE}auth.html?redirect=suggestions.html`;
    return;
  }

  const alreadyVoted = myVotesSet.has(suggestionId);
  if (alreadyVoted) {
    const { error } = await supabase
      .from('suggestion_votes')
      .delete()
      .eq('suggestion_id', suggestionId)
      .eq('user_id', currentUser.id);
    if (error) alert(`تعذر إلغاء التصويت: ${error.message}`);
  } else {
    const { error } = await supabase
      .from('suggestion_votes')
      .insert({ suggestion_id: suggestionId, user_id: currentUser.id });
    if (error) alert(`تعذر التصويت: ${error.message}`);
  }
  await loadSuggestions();
}

function updateFilterCounts() {
  suggestionsCount.textContent = String(allSuggestions.length);
  const countElAll = suggestionFilterPills?.querySelector('[data-count="all"]');
  if (countElAll) countElAll.textContent = String(allSuggestions.length);

  for (const st of STATUS_OPTIONS) {
    const el = suggestionFilterPills?.querySelector(`[data-count="${st}"]`);
    if (el) {
      el.textContent = String(allSuggestions.filter((s) => s.status === st).length);
    }
  }
}

function renderSuggestions() {
  updateFilterCounts();

  const visible =
    activeStatusFilter === 'all'
      ? allSuggestions
      : allSuggestions.filter((s) => s.status === activeStatusFilter);

  if (visible.length === 0) {
    suggestionsGrid.innerHTML =
      `<div class="col-span-full text-center py-12 surface-card rounded-2xl text-base font-bold text-slate-200">${escapeHtml(t('sugg_empty_filter'))}</div>`;
    return;
  }

  suggestionsGrid.innerHTML = visible
    .map((s) => {
      const voted = myVotesSet.has(s.id);
      const isMine = Boolean(currentUser && currentUser.id === s.user_id);
      const canOwnerDelete = isMine && s.status === 'قيد المراجعة';
      const meta = getStatusBannerMeta(s.status);
      const proposerName = s.user_email ? s.user_email.split('@')[0] : 'لاعب';

      const isEn = getSiteLang() === 'en';
      const adminDisplayNote = isEn ? s.admin_note_en || s.admin_note : s.admin_note;
      const reasonDisplayText = isEn ? s.reason_en || s.notes : s.notes;
      const adminNoteHtml = s.admin_note
        ? `<div class="rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-accent)] p-3 space-y-1">
            <div class="text-xs sm:text-sm font-black text-[var(--accent-primary)]">💬 ${isEn ? 'Developer Reply:' : 'رد مطور التعريب:'}</div>
            <p data-sugg-admin-note="${escapeHtml(s.id)}" data-auto-en="${isEn && !s.admin_note_en && hasArabicText(s.admin_note) ? '1' : '0'}" class="text-sm text-white whitespace-pre-wrap">${escapeHtml(adminDisplayNote)}</p>
          </div>`
        : '';

      const adminControlsHtml = isAdmin
        ? `<div class="pt-3 border-t border-white/10 space-y-2">
            <div class="flex items-center gap-2">
              <select data-admin-status="${escapeHtml(s.id)}" class="ui-select py-1.5 text-sm flex-1 min-w-0">
                ${STATUS_OPTIONS.map(
                  (st) => `<option value="${escapeHtml(st)}" ${s.status === st ? 'selected' : ''}>${escapeHtml(st)}</option>`
                ).join('')}
              </select>
              <button type="button" data-del-suggestion="${escapeHtml(s.id)}" class="px-3 py-2 rounded-xl bg-red-500/20 border border-red-400/50 text-red-200 text-xs sm:text-sm font-extrabold hover:bg-red-500/30 cursor-pointer shrink-0">
                حذف
              </button>
            </div>
            <div class="flex items-center gap-2">
              <input
                type="text"
                data-admin-note="${escapeHtml(s.id)}"
                value="${escapeHtml(s.admin_note || '')}"
                placeholder="اكتب رد المطور أو سبب الموافقة/الرفض..."
                class="ui-input py-1.5 text-sm flex-1 min-w-0"
              />
              <button type="button" data-save-admin="${escapeHtml(s.id)}" class="btn-sky py-1.5 px-3 text-xs sm:text-sm shrink-0">
                حفظ
              </button>
            </div>
          </div>`
        : canOwnerDelete
          ? `<div class="pt-2 flex justify-end">
              <button type="button" data-del-suggestion="${escapeHtml(s.id)}" class="px-3 py-1 rounded-lg bg-red-500/15 border border-red-400/40 text-red-200 text-xs font-bold hover:bg-red-500/25 cursor-pointer">
                حذف اقتراحي
              </button>
            </div>`
          : '';

      return `
        <article data-juice-tilt data-juice-stagger class="surface-card-hover rounded-2xl overflow-hidden flex flex-col">
          <div class="relative aspect-video w-full bg-[var(--bg-elevated)] border-b border-white/10 overflow-hidden">
            ${
              s.header_image
                ? `<img src="${escapeHtml(s.header_image)}" alt="${escapeHtml(s.game_title)}" class="w-full h-full object-cover" loading="lazy" />`
                : `<div class="w-full h-full flex flex-col items-center justify-center gap-2 bg-[var(--bg-elevated)]">
                     <span class="text-4xl">💻</span>
                     <span class="text-xs font-extrabold text-[var(--accent-secondary)]">برنامج / أداة</span>
                   </div>`
            }
            ${
              isMine
                ? `<span class="absolute top-3 right-3 px-3 py-1 rounded-lg text-xs font-black bg-[var(--bg-main)]/90 text-[var(--accent-primary)] border border-[var(--border-accent)] shadow">
                    ⭐ اقتراحك
                  </span>`
                : ''
            }
            <span class="absolute top-3 left-3 px-3 py-1 rounded-lg text-xs font-black shadow ${meta.badgeCls}">
              ${escapeHtml(s.status)}
            </span>
          </div>

          <div class="p-4 sm:p-5 flex flex-col gap-3 flex-1">
            <div>
              <h3 dir="ltr" class="text-xl font-black text-white text-start truncate" title="${escapeHtml(s.game_title)}">
                ${escapeHtml(s.game_title)}
              </h3>

              <div class="mt-2 px-3.5 py-2 rounded-xl border text-sm sm:text-base font-black ${meta.bannerCls}">
                ${escapeHtml(meta.label)}
              </div>

              <div class="flex flex-wrap items-center justify-between gap-2 mt-2 text-xs sm:text-sm">
                <a href="${escapeHtml(s.steam_url)}" target="_blank" rel="noopener noreferrer" class="text-[var(--accent-secondary)] hover:underline font-extrabold">
                  ${
                    String(s.steam_app_id || '').startsWith('app:')
                      ? '🔗 الرابط الرسمي / GitHub'
                      : `🔗 Steam (#${escapeHtml(s.steam_app_id)})`
                  }
                </a>
                <span class="text-slate-300 font-bold">اقترحه: <strong class="text-white">${escapeHtml(proposerName)}</strong></span>
              </div>
            </div>

            ${s.notes ? `<p data-sugg-notes="${escapeHtml(s.id)}" data-auto-en="${isEn && !s.reason_en && hasArabicText(s.notes) ? '1' : '0'}" class="text-sm text-slate-200 whitespace-pre-wrap">${escapeHtml(reasonDisplayText)}</p>` : ''}
            ${adminNoteHtml}
            ${
              s.notes || s.admin_note
                ? `<div class="space-y-2">
                     <button type="button" data-translate-sugg="${escapeHtml(s.id)}" class="px-2.5 py-1 rounded-lg bg-[var(--bg-elevated)] border border-white/10 text-[11px] font-bold text-[var(--accent-secondary)] hover:border-[var(--accent-primary)] cursor-pointer">
                       ${escapeHtml(t('tr_translate'))}
                     </button>
                     <div data-sugg-tr-out="${escapeHtml(s.id)}" class="hidden rounded-xl bg-[#08090d] border border-white/10 p-3 text-xs sm:text-sm text-slate-200 space-y-1.5 whitespace-pre-wrap"></div>
                   </div>`
                : ''
            }

            <div class="mt-auto pt-3 border-t border-white/10 flex items-center justify-between gap-3">
              <div class="flex items-center gap-1.5">
                <span class="text-xl font-black text-[var(--accent-primary)]">${Number(s.votes_count) || 0}</span>
                <span class="text-sm font-bold text-slate-300">صوت</span>
              </div>
              <button
                type="button"
                data-vote-id="${escapeHtml(s.id)}"
                class="px-4 py-2 rounded-xl text-sm font-extrabold transition cursor-pointer ${
                  voted
                    ? 'bg-emerald-500 text-[#09090b] hover:bg-emerald-400'
                    : 'bg-[var(--bg-elevated)] text-white border border-white/10 hover:border-[var(--accent-primary)]'
                }"
              >
                ${voted ? '✓ تم التصويت' : '👍 صوّت للتعريب'}
              </button>
            </div>

            ${adminControlsHtml}
          </div>
        </article>
      `;
    })
    .join('');

  suggestionsGrid.querySelectorAll('[data-auto-en="1"]').forEach((el) => {
    const orig = el.textContent?.trim() || '';
    if (!orig) return;
    void autoTranslateToEn(orig, '').then((tr) => {
      if (tr) el.textContent = tr;
    });
  });

  suggestionsGrid.querySelectorAll('button[data-translate-sugg]').forEach((btn) => {
    btn.addEventListener('click', () => {
      void toggleTranslateSuggestion(btn);
    });
  });

  suggestionsGrid.querySelectorAll('button[data-vote-id]').forEach((btn) => {
    btn.addEventListener('click', () => {
      triggerPop(btn);
      toggleVote(btn.getAttribute('data-vote-id'));
    });
  });

  refreshPageJuice(suggestionsGrid);

  suggestionsGrid.querySelectorAll('button[data-del-suggestion]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const id = btn.getAttribute('data-del-suggestion');
      if (!confirm('هل تريد حذف هذا الاقتراح؟')) return;
      const { error } = await supabase.from('game_suggestions').delete().eq('id', id);
      if (!error) await loadSuggestions();
    });
  });

  suggestionsGrid.querySelectorAll('button[data-save-admin]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      if (!isAdmin) return;
      const id = btn.getAttribute('data-save-admin');
      const statusEl = suggestionsGrid.querySelector(`select[data-admin-status="${CSS.escape(id)}"]`);
      const noteEl = suggestionsGrid.querySelector(`input[data-admin-note="${CSS.escape(id)}"]`);
      const cleanNote = shieldSanitizeText(noteEl?.value?.trim() || '');
      const cleanNoteEn = await autoTranslateToEn(cleanNote, '');

      const { error } = await supabase
        .from('game_suggestions')
        .update({
          status: statusEl?.value || 'قيد المراجعة',
          admin_note: cleanNote || null,
          admin_note_en: cleanNoteEn || '',
          updated_at: new Date().toISOString(),
        })
        .eq('id', id);

      if (error) {
        alert(`تعذر تحديث الاقتراح: ${error.message}`);
      } else {
        await loadSuggestions();
      }
    });
  });
}

async function loadSuggestions() {
  const { data: suggestions, error } = await supabase
    .from('game_suggestions')
    .select('*')
    .order('votes_count', { ascending: false })
    .order('created_at', { ascending: false });

  if (error) {
    suggestionsGrid.innerHTML = `<div class="col-span-full surface-card border-red-400/50 rounded-2xl p-6 text-base text-red-200 font-bold">تعذر جلب الاقتراحات: ${escapeHtml(error.message)}</div>`;
    return;
  }

  allSuggestions = suggestions || [];
  myVotesSet = new Set();

  if (currentUser) {
    const { data: votes } = await supabase
      .from('suggestion_votes')
      .select('suggestion_id')
      .eq('user_id', currentUser.id);
    for (const v of votes || []) {
      myVotesSet.add(v.suggestion_id);
    }
  }

  renderSuggestions();
}

const syncSuggestionFilterPill = initSlidingPill(
  suggestionFilterPills,
  'button[data-status-filter]',
  'active'
);

suggestionFilterPills.addEventListener('click', (e) => {
  const btn = e.target.closest('button[data-status-filter]');
  if (!btn) return;
  activeStatusFilter = btn.getAttribute('data-status-filter') || 'all';
  suggestionFilterPills.querySelectorAll('button[data-status-filter]').forEach((b) => b.classList.remove('active'));
  btn.classList.add('active');
  syncSuggestionFilterPill();
  renderSuggestions();
});

steamSearchInput.addEventListener('input', () => {
  clearTimeout(searchDebounce);
  searchDebounce = setTimeout(() => {
    void searchSteamGames(steamSearchInput.value);
  }, 420);
});

steamSearchBtn.addEventListener('click', () => {
  void searchSteamGames(steamSearchInput.value);
});

steamUrlVerifyBtn.addEventListener('click', () => {
  void verifySteamUrl();
});

clearConfirmedBtn.addEventListener('click', clearSelection);

modeGameBtn?.addEventListener('click', () => {
  modeGameBtn.classList.add('active');
  modeAppBtn?.classList.remove('active');
  steamLookupBox?.classList.remove('hidden');
  appLookupBox?.classList.add('hidden');
  clearSelection();
});

modeAppBtn?.addEventListener('click', () => {
  modeAppBtn.classList.add('active');
  modeGameBtn?.classList.remove('active');
  appLookupBox?.classList.remove('hidden');
  steamLookupBox?.classList.add('hidden');
  steamResultsGrid?.classList.add('hidden');
  steamSearchStatus?.classList.add('hidden');
  clearSelection();
});

confirmAppBtn?.addEventListener('click', () => {
  const title = shieldSanitizeText(appTitleInput?.value?.trim() || '');
  const rawUrl = appUrlInput?.value?.trim() || '';
  if (!title || title.length < 2) {
    showFeedback('يرجى كتابة اسم البرنامج أو الأداة أولاً.', true);
    return;
  }
  let parsed;
  try {
    parsed = new URL(rawUrl);
  } catch {
    showFeedback('يرجى إدخال رابط رسمي صحيح يبدأ بـ https://', true);
    return;
  }
  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    showFeedback('الرابط يجب أن يكون بصيغة http أو https.', true);
    return;
  }
  const slug =
    title
      .toLowerCase()
      .replace(/[^a-z0-9\u0600-\u06ff]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 48) || 'program';
  selectSteamGame({
    app_id: `app:${slug}`,
    title,
    steam_url: parsed.toString(),
    header_image: '',
  });
});

suggestionForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (!currentUser || !selectedSteamGame) return;

  const remaining = shieldCheckRateLimit(30000);
  if (remaining > 0) {
    showFeedback(`يرجى الانتظار ${Math.ceil(remaining / 1000)} ثانية قبل إرسال اقتراح آخر.`, true);
    return;
  }

  submitSuggestionBtn.disabled = true;
  submitSuggestionBtn.textContent = 'جاري إرسال الاقتراح...';

  try {
    const shieldToken = await getRequestShieldToken('submit_suggestion');
    if (!shieldToken) throw new Error('تعذر توليد بصمة الأمان.');

    const cleanNotes = shieldSanitizeText(suggestionNotes.value.trim());
    const reasonEn = await autoTranslateToEn(cleanNotes, '');
    const { error } = await supabase.from('game_suggestions').insert({
      steam_app_id: selectedSteamGame.app_id,
      game_title: selectedSteamGame.title,
      steam_url: selectedSteamGame.steam_url,
      header_image: selectedSteamGame.header_image,
      user_id: currentUser.id,
      user_email: currentUser.email,
      notes: cleanNotes || null,
      reason_en: reasonEn || '',
    });

    if (error) {
      if (error.code === '23505') {
        showFeedback('هذا المشروع مقترح مسبقاً! يمكنك التصويت له في القائمة أدناه.', true);
      } else {
        throw error;
      }
    } else {
      suggestionNotes.value = '';
      steamSearchInput.value = '';
      steamUrlInput.value = '';
      clearSelection();
      showFeedback('تم نشر اقتراحك بنجاح!');
      await loadSuggestions();
    }
  } catch (err) {
    showFeedback(`تعذر إرسال الاقتراح: ${err.message}`, true);
    submitSuggestionBtn.disabled = false;
  } finally {
    submitSuggestionBtn.textContent = 'إرسال الاقتراح';
  }
});

async function init() {
  initFooter();
  await initShield();
  currentUser = await initShell();
  isAdmin = isAdminUser(currentUser);

  const siteSettings = getSiteSettings();
  if (!siteSettings.suggestions_enabled && !isAdmin) {
    suggestionsLoginBox.classList.remove('hidden');
    suggestionsLoginBox.innerHTML = `
      <div class="space-y-3 text-center">
        <p class="text-base sm:text-lg font-extrabold text-white">💡 استقبال الاقتراحات الجديدة متوقف مؤقتاً من إدارة الموقع.</p>
        <a href="./" class="btn-sky text-sm">← العودة للمكتبة الرئيسية</a>
      </div>
    `;
  } else if (!currentUser) {
    suggestionsLoginBox.classList.remove('hidden');
  } else {
    suggestionForm.classList.remove('hidden');
  }

  await loadSuggestions();
  window.addEventListener('agl:lang-updated', () => {
    renderSuggestions();
  });
}

async function toggleTranslateSuggestion(btn) {
  const id = btn.getAttribute('data-translate-sugg');
  if (!id) return;
  const outEl = suggestionsGrid.querySelector(`[data-sugg-tr-out="${CSS.escape(id)}"]`);
  if (!outEl) return;

  if (!outEl.classList.contains('hidden')) {
    outEl.classList.add('hidden');
    btn.textContent = t('tr_translate');
    return;
  }

  const notesEl = suggestionsGrid.querySelector(`[data-sugg-notes="${CSS.escape(id)}"]`);
  const adminNoteEl = suggestionsGrid.querySelector(`[data-sugg-admin-note="${CSS.escape(id)}"]`);
  const notesText = notesEl?.textContent?.trim() || '';
  const adminText = adminNoteEl?.textContent?.trim() || '';
  if (!notesText && !adminText) return;

  const targetLang = getSiteLang() === 'en' ? 'en' : 'ar';
  btn.disabled = true;
  btn.textContent = t('tr_translating');
  try {
    const [trNotes, trAdmin] = await Promise.all([
      notesText ? translateText(notesText, targetLang) : Promise.resolve(''),
      adminText ? translateText(adminText, targetLang) : Promise.resolve(''),
    ]);
    let html = '';
    if (trNotes) {
      html += `<div><strong class="text-[var(--accent-secondary)]">${escapeHtml(t('tr_translated_label'))}</strong> ${escapeHtml(trNotes)}</div>`;
    }
    if (trAdmin) {
      html += `<div><strong class="text-[var(--accent-primary)]">💬 ${getSiteLang() === 'en' ? 'Developer Reply:' : 'رد المطور:'}</strong> ${escapeHtml(trAdmin)}</div>`;
    }
    outEl.innerHTML = html;
    outEl.classList.remove('hidden');
    btn.textContent = t('tr_show_original');
  } catch {
    outEl.textContent = t('tr_error');
    outEl.classList.remove('hidden');
    btn.textContent = t('tr_translate');
  } finally {
    btn.disabled = false;
  }
}

translateAllSuggestionsBtn?.addEventListener('click', async () => {
  const btns = Array.from(suggestionsGrid.querySelectorAll('button[data-translate-sugg]'));
  if (btns.length === 0) return;
  translateAllSuggestionsBtn.disabled = true;
  translateAllSuggestionsBtn.textContent = t('tr_translating');
  try {
    await Promise.all(
      btns.map(async (btn) => {
        const id = btn.getAttribute('data-translate-sugg');
        const outEl = suggestionsGrid.querySelector(`[data-sugg-tr-out="${CSS.escape(id)}"]`);
        if (outEl && outEl.classList.contains('hidden')) {
          await toggleTranslateSuggestion(btn);
        }
      })
    );
  } finally {
    translateAllSuggestionsBtn.disabled = false;
    translateAllSuggestionsBtn.textContent = t('tr_translate_all');
  }
});

init();
