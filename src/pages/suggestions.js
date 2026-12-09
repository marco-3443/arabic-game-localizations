import '../styles/platform.css';
import { isAdminUser, supabase } from '../core/supabase.js';
import { autoTranslateToEn, hasArabicText, translateText } from '../lib/auto-translate.js';
import { getSiteLang, t } from '../lib/i18n.js';
import { escapeHtml, initFooter, initShell } from '../ui/layout.js';
import {
  getRequestShieldToken,
  initShield,
  shieldCheckRateLimit,
  shieldSanitizeText,
} from '../security/shield.js';

const suggLoginBox = document.getElementById('suggLoginBox');
const suggComposerBox = document.getElementById('suggComposerBox');
const steamSearchInput = document.getElementById('steamSearchInput');
const steamSearchBtn = document.getElementById('steamSearchBtn');
const steamUrlInput = document.getElementById('steamUrlInput');
const steamUrlVerifyBtn = document.getElementById('steamUrlVerifyBtn');
const appModeBtn = document.getElementById('appModeBtn');
const steamResultsGrid = document.getElementById('steamResultsGrid');
const appCustomBox = document.getElementById('appCustomBox');
const appTitleInput = document.getElementById('appTitleInput');
const appLinkInput = document.getElementById('appLinkInput');
const confirmAppBtn = document.getElementById('confirmAppBtn');
const confirmedCard = document.getElementById('confirmedCard');
const confirmedImg = document.getElementById('confirmedImg');
const confirmedTitle = document.getElementById('confirmedTitle');
const confirmedMeta = document.getElementById('confirmedMeta');
const clearConfirmedBtn = document.getElementById('clearConfirmedBtn');
const suggestionForm = document.getElementById('suggestionForm');
const suggestionNotes = document.getElementById('suggestionNotes');
const suggFeedback = document.getElementById('suggFeedback');
const submitSuggestionBtn = document.getElementById('submitSuggestionBtn');
const suggestionFilterPills = document.getElementById('suggestionFilterPills');
const suggestionsGrid = document.getElementById('suggestionsGrid');
const translateAllBtn = document.getElementById('translateAllSuggestionsBtn');

let currentUser = null;
let isAdmin = false;
let allSuggestions = [];
let userVotesSet = new Set();
let activeStatusFilter = 'all';
let selectedProject = null;
let searchDebounce = null;

function showFeedback(msg, isError = false) {
  suggFeedback.textContent = msg;
  suggFeedback.className = `text-xs sm:text-sm font-extrabold ${isError ? 'text-red-300' : 'text-emerald-300'}`;
  suggFeedback.classList.remove('hidden');
}

function clearSelection() {
  selectedProject = null;
  confirmedCard.classList.add('hidden');
  confirmedImg.classList.add('hidden');
  confirmedImg.src = '';
  confirmedTitle.textContent = '';
  confirmedMeta.textContent = '';
}

function setConfirmedProject(proj) {
  selectedProject = proj;
  confirmedTitle.textContent = proj.title;
  confirmedMeta.textContent = proj.steam_app_id.startsWith('app:') ? proj.steam_url : `Steam #${proj.steam_app_id}`;
  if (proj.header_image) {
    confirmedImg.src = proj.header_image;
    confirmedImg.classList.remove('hidden');
  } else {
    confirmedImg.classList.add('hidden');
  }
  confirmedCard.classList.remove('hidden');
  steamResultsGrid.classList.add('hidden');
  appCustomBox.classList.add('hidden');
}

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
      // Try next proxy
    }
  }
  throw new Error('Steam API unreachable');
}

async function searchSteamGames(query) {
  const q = String(query || '').trim();
  if (q.length < 2) {
    steamResultsGrid.classList.add('hidden');
    return;
  }
  try {
    const url = `https://store.steampowered.com/api/storesearch/?term=${encodeURIComponent(q)}&l=english&cc=US`;
    const data = await fetchJsonWithCorsFallback(url);
    const items = Array.isArray(data?.items) ? data.items.slice(0, 6) : [];
    if (items.length === 0) {
      steamResultsGrid.classList.remove('hidden');
      steamResultsGrid.innerHTML = `<div class="col-span-full text-xs font-bold text-zinc-400 p-3">${escapeHtml(
        getSiteLang() === 'en' ? 'No Steam results found.' : 'لم يتم العثور على نتائج في Steam.'
      )}</div>`;
      return;
    }
    steamResultsGrid.classList.remove('hidden');
    steamResultsGrid.innerHTML = items
      .map(
        (it) => `
        <button type="button" data-pick-steam="${escapeHtml(it.id)}" class="text-start theme-elevated p-2.5 flex items-center gap-3 hover:border-[var(--accent-primary)] transition cursor-pointer">
          <img src="${escapeHtml(it.tiny_image)}" alt="" class="w-16 h-10 object-cover rounded shrink-0" />
          <div class="min-w-0">
            <div dir="ltr" class="text-xs font-black text-white truncate">${escapeHtml(it.name)}</div>
            <div dir="ltr" class="text-[11px] font-bold text-zinc-400">App #${escapeHtml(it.id)}</div>
          </div>
        </button>
      `
      )
      .join('');

    steamResultsGrid.querySelectorAll('button[data-pick-steam]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-pick-steam');
        const found = items.find((x) => String(x.id) === String(id));
        if (!found) return;
        setConfirmedProject({
          steam_app_id: String(found.id),
          game_title: found.name,
          title: found.name,
          steam_url: `https://store.steampowered.com/app/${found.id}/`,
          header_image: `https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/${found.id}/header.jpg`,
        });
      });
    });
  } catch (err) {
    showFeedback(err.message, true);
  }
}

async function verifySteamUrl() {
  const raw = steamUrlInput.value.trim();
  const match = raw.match(/store\.steampowered\.com\/app\/(\d+)/i);
  if (!match) {
    showFeedback(getSiteLang() === 'en' ? 'Invalid Steam store URL.' : 'رابط Steam غير صالح.', true);
    return;
  }
  const appId = match[1];
  try {
    const url = `https://store.steampowered.com/api/appdetails?appids=${appId}&l=english`;
    const data = await fetchJsonWithCorsFallback(url);
    const info = data?.[appId];
    if (!info?.success || !info.data?.name) {
      throw new Error(getSiteLang() === 'en' ? 'Game not found on Steam.' : 'لم يتم العثور على اللعبة في Steam.');
    }
    setConfirmedProject({
      steam_app_id: appId,
      game_title: info.data.name,
      title: info.data.name,
      steam_url: `https://store.steampowered.com/app/${appId}/`,
      header_image: info.data.header_image || `https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/${appId}/header.jpg`,
    });
  } catch (err) {
    showFeedback(err.message, true);
  }
}

appModeBtn?.addEventListener('click', () => {
  appCustomBox.classList.toggle('hidden');
  steamResultsGrid.classList.add('hidden');
});

confirmAppBtn?.addEventListener('click', () => {
  const title = shieldSanitizeText(appTitleInput.value.trim());
  const link = appLinkInput.value.trim();
  if (!title || !/^https?:\/\//i.test(link)) {
    showFeedback(getSiteLang() === 'en' ? 'Enter a valid app name and URL.' : 'أدخل اسم البرنامج والرابط الرسمي الصحيح.', true);
    return;
  }
  const slug = `app:${title.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 32)}`;
  setConfirmedProject({
    steam_app_id: slug,
    game_title: title,
    title,
    steam_url: link,
    header_image: '',
  });
});

function getStatusMeta(status) {
  const isEn = getSiteLang() === 'en';
  const map = {
    'قيد التصويت': {
      label: isEn ? 'Voting Open' : 'قيد التصويت',
      badgeCls: 'bg-zinc-900 text-zinc-200 border border-white/10',
      bannerCls: 'bg-[#18181b] border-white/10 text-zinc-200',
    },
    مقبول: {
      label: isEn ? 'Approved for Localization' : 'مقبول للتعريب',
      badgeCls: 'bg-sky-500/15 text-sky-300 border border-sky-500/35',
      bannerCls: 'bg-sky-500/10 border-sky-500/30 text-sky-200',
    },
    'جاري التعريب': {
      label: isEn ? 'Localization in Progress' : 'جاري التعريب الآن',
      badgeCls: 'bg-[var(--accent-primary)]/15 text-[var(--accent-secondary)] border border-[var(--border-accent)]',
      bannerCls: 'bg-[var(--accent-primary)]/10 border-[var(--border-accent)] text-[var(--accent-secondary)]',
    },
    مكتمل: {
      label: isEn ? 'Completed & Published' : 'مكتمل ومنشور بالمكتبة',
      badgeCls: 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/35',
      bannerCls: 'bg-emerald-500/10 border-emerald-500/30 text-emerald-200',
    },
    مرفوض: {
      label: isEn ? 'Declined' : 'مرفوض',
      badgeCls: 'bg-rose-500/15 text-rose-300 border border-rose-500/35',
      bannerCls: 'bg-rose-500/10 border-rose-500/30 text-rose-200',
    },
  };
  return map[status] || map['قيد التصويت'];
}

function updateFilterCounts() {
  const allEl = suggestionFilterPills?.querySelector('[data-count="all"]');
  if (allEl) allEl.textContent = String(allSuggestions.length);
  ['قيد التصويت', 'مقبول', 'جاري التعريب', 'مكتمل', 'مرفوض'].forEach((st) => {
    const el = suggestionFilterPills?.querySelector(`[data-count="${st}"]`);
    if (el) el.textContent = String(allSuggestions.filter((s) => s.status === st).length);
  });
}

async function toggleTranslateSuggestion(btn) {
  const id = btn.getAttribute('data-translate-sugg');
  if (!id) return;
  const outEl = suggestionsGrid.querySelector(`[data-sugg-tr-out="${CSS.escape(id)}"]`);
  const s = allSuggestions.find((x) => String(x.id) === String(id));
  if (!outEl || !s) return;

  if (!outEl.classList.contains('hidden')) {
    outEl.classList.add('hidden');
    btn.textContent = t('tr_translate');
    return;
  }

  const targetLang = getSiteLang() === 'en' ? 'en' : 'ar';
  btn.disabled = true;
  btn.textContent = t('tr_translating');
  try {
    const parts = [];
    if (s.notes) parts.push(await translateText(s.notes, targetLang));
    if (s.admin_note) parts.push(await translateText(s.admin_note, targetLang));
    outEl.textContent = parts.join('\n\n');
    outEl.classList.remove('hidden');
    btn.textContent = t('tr_show_original');
  } catch {
    outEl.textContent = t('tr_error');
    outEl.classList.remove('hidden');
  } finally {
    btn.disabled = false;
  }
}

async function toggleVote(suggestionId) {
  if (!currentUser) {
    window.location.href = './auth.html?redirect=suggestions.html';
    return;
  }
  const hasVoted = userVotesSet.has(String(suggestionId));
  if (hasVoted) {
    await supabase
      .from('suggestion_votes')
      .delete()
      .eq('suggestion_id', suggestionId)
      .eq('user_id', currentUser.id);
  } else {
    await supabase
      .from('suggestion_votes')
      .insert({ suggestion_id: suggestionId, user_id: currentUser.id });
  }
  await loadSuggestions();
}

function renderSuggestions() {
  updateFilterCounts();
  const isEn = getSiteLang() === 'en';
  const filtered =
    activeStatusFilter === 'all'
      ? allSuggestions
      : allSuggestions.filter((s) => s.status === activeStatusFilter);

  if (filtered.length === 0) {
    suggestionsGrid.innerHTML = `<div class="col-span-full text-center py-12 bento-card text-sm font-bold text-zinc-400">${escapeHtml(t('sugg_empty_filter'))}</div>`;
    return;
  }

  suggestionsGrid.innerHTML = filtered
    .map((s) => {
      const voted = userVotesSet.has(String(s.id));
      const isMine = currentUser && s.user_id === currentUser.id;
      const meta = getStatusMeta(s.status);
      const proposerName = s.user_email ? s.user_email.split('@')[0] : 'Member';
      const reasonDisplayText = isEn ? s.reason_en || s.notes || '' : s.notes || '';
      const adminDisplayText = isEn ? s.admin_note_en || s.admin_note || '' : s.admin_note || '';

      const adminNoteHtml = s.admin_note
        ? `<div class="rounded-lg bg-[#09090b] border border-[var(--border-accent)] px-3 py-2 text-xs font-bold text-zinc-200">
             <span class="text-[var(--accent-secondary)] font-black">👑 ${escapeHtml(isEn ? 'Developer Note:' : 'رد المطور:')}</span>
             <span data-auto-en="${isEn && !s.admin_note_en && hasArabicText(s.admin_note) ? '1' : '0'}">${escapeHtml(adminDisplayText)}</span>
           </div>`
        : '';

      const adminControlsHtml = isAdmin
        ? `<div class="pt-3 border-t border-white/[0.08] space-y-2">
             <div class="flex gap-2">
               <select data-admin-status="${escapeHtml(s.id)}" class="ui-select text-xs py-1.5 flex-1">
                 ${['قيد التصويت', 'مقبول', 'جاري التعريب', 'مكتمل', 'مرفوض']
                   .map((st) => `<option value="${st}" ${s.status === st ? 'selected' : ''}>${st}</option>`)
                   .join('')}
               </select>
               <button type="button" data-del-suggestion="${escapeHtml(s.id)}" class="px-2.5 py-1.5 rounded-lg bg-red-500/10 text-red-300 border border-red-400/30 text-xs font-bold cursor-pointer">🗑️</button>
             </div>
             <div class="flex gap-2">
               <input type="text" data-admin-note="${escapeHtml(s.id)}" value="${escapeHtml(s.admin_note || '')}" placeholder="ملاحظة المطور..." class="ui-input text-xs py-1.5 flex-1" />
               <button type="button" data-save-admin="${escapeHtml(s.id)}" class="btn-sky text-xs py-1.5 px-3">حفظ</button>
             </div>
           </div>`
        : '';

      return `
        <article class="suggestion-card surface-card-hover overflow-hidden flex flex-col">
          <div class="relative aspect-video w-full bg-[#09090b] border-b border-white/[0.08] overflow-hidden">
            ${
              s.header_image
                ? `<img src="${escapeHtml(s.header_image)}" alt="${escapeHtml(s.game_title)}" class="w-full h-full object-cover" loading="lazy" />`
                : `<div class="w-full h-full flex flex-col items-center justify-center gap-1.5 bg-[#0e0e12]">
                     <span class="text-3xl">💻</span>
                     <span class="text-xs font-extrabold text-[var(--accent-secondary)]">${escapeHtml(isEn ? 'Software / Tool' : 'برنامج / أداة')}</span>
                   </div>`
            }
            ${
              isMine
                ? `<span class="absolute top-2.5 start-2.5 px-2.5 py-0.5 rounded-md text-[11px] font-black bg-[#09090b]/90 text-[var(--accent-primary)] border border-[var(--border-accent)]">
                    ⭐ ${escapeHtml(isEn ? 'Yours' : 'اقتراحك')}
                  </span>`
                : ''
            }
            <span class="absolute top-2.5 end-2.5 px-2.5 py-0.5 rounded-md text-[11px] font-black ${meta.badgeCls}">
              ${escapeHtml(meta.label)}
            </span>
          </div>

          <div class="p-4 flex flex-col gap-3 flex-1">
            <div>
              <h3 dir="ltr" class="text-lg font-black text-white text-start truncate" title="${escapeHtml(s.game_title)}">
                ${escapeHtml(s.game_title)}
              </h3>
              <div class="flex flex-wrap items-center justify-between gap-2 mt-1.5 text-xs">
                <a href="${escapeHtml(s.steam_url)}" target="_blank" rel="noopener noreferrer" class="text-[var(--accent-secondary)] hover:underline font-extrabold">
                  ${String(s.steam_app_id || '').startsWith('app:') ? '🔗 Official / GitHub' : `🔗 Steam (#${escapeHtml(s.steam_app_id)})`}
                </a>
                <span class="text-zinc-400 font-bold">${escapeHtml(isEn ? 'By:' : 'اقترحه:')} <strong class="text-white">${escapeHtml(proposerName)}</strong></span>
              </div>
            </div>

            ${s.notes ? `<p data-auto-en="${isEn && !s.reason_en && hasArabicText(s.notes) ? '1' : '0'}" class="text-xs sm:text-sm text-zinc-200 whitespace-pre-wrap">${escapeHtml(reasonDisplayText)}</p>` : ''}
            ${adminNoteHtml}
            ${
              s.notes || s.admin_note
                ? `<div class="space-y-1.5">
                     <button type="button" data-translate-sugg="${escapeHtml(s.id)}" class="text-[11px] font-bold text-[var(--accent-secondary)] hover:underline cursor-pointer">
                       ${escapeHtml(t('tr_translate'))}
                     </button>
                     <div data-sugg-tr-out="${escapeHtml(s.id)}" class="hidden rounded-lg bg-[#09090b] border border-white/10 p-2.5 text-xs text-zinc-200 whitespace-pre-wrap"></div>
                   </div>`
                : ''
            }

            <div class="mt-auto pt-3 border-t border-white/[0.08] flex items-center justify-between gap-3">
              <div class="flex items-center gap-1.5">
                <span class="text-lg font-black text-[var(--accent-primary)]">${Number(s.votes_count) || 0}</span>
                <span class="text-xs font-bold text-zinc-400">${escapeHtml(isEn ? 'votes' : 'صوت')}</span>
              </div>
              <button
                type="button"
                data-vote-id="${escapeHtml(s.id)}"
                class="px-3.5 py-1.5 rounded-lg text-xs font-extrabold transition cursor-pointer ${
                  voted
                    ? 'bg-emerald-500 text-[#09090b] hover:bg-emerald-400'
                    : 'bg-[var(--bg-elevated)] text-white border border-white/10 hover:border-[var(--accent-primary)]'
                }"
              >
                ${voted ? (isEn ? '✓ Voted' : '✓ تم التصويت') : isEn ? '👍 Vote' : '👍 صوّت للتعريب'}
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
      void toggleVote(btn.getAttribute('data-vote-id'));
    });
  });

  suggestionsGrid.querySelectorAll('button[data-del-suggestion]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const id = btn.getAttribute('data-del-suggestion');
      if (!confirm(isEn ? 'Delete this suggestion?' : 'هل تريد حذف هذا الاقتراح؟')) return;
      const { error } = await supabase.from('game_suggestions').delete().eq('id', id);
      if (!error) await loadSuggestions();
    });
  });

  suggestionsGrid.querySelectorAll('button[data-save-admin]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const id = btn.getAttribute('data-save-admin');
      const statusSel = suggestionsGrid.querySelector(`select[data-admin-status="${CSS.escape(id)}"]`);
      const noteInput = suggestionsGrid.querySelector(`input[data-admin-note="${CSS.escape(id)}"]`);
      const adminNote = shieldSanitizeText(noteInput?.value?.trim() || '');
      const adminNoteEn = adminNote ? await autoTranslateToEn(adminNote, '') : '';
      const { error } = await supabase
        .from('game_suggestions')
        .update({
          status: statusSel?.value || 'قيد التصويت',
          admin_note: adminNote,
          admin_note_en: adminNoteEn || '',
        })
        .eq('id', id);
      if (!error) await loadSuggestions();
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
    suggestionsGrid.innerHTML = `<div class="col-span-full bento-card p-6 text-red-300 font-bold">${escapeHtml(error.message)}</div>`;
    return;
  }

  allSuggestions = suggestions || [];
  userVotesSet = new Set();

  if (currentUser) {
    const { data: votes } = await supabase
      .from('suggestion_votes')
      .select('suggestion_id')
      .eq('user_id', currentUser.id);
    for (const v of votes || []) {
      userVotesSet.add(String(v.suggestion_id));
    }
  }

  renderSuggestions();
}

suggestionFilterPills.addEventListener('click', (e) => {
  const btn = e.target.closest('button[data-status-filter]');
  if (!btn) return;
  activeStatusFilter = btn.getAttribute('data-status-filter') || 'all';
  suggestionFilterPills.querySelectorAll('button[data-status-filter]').forEach((b) => b.classList.remove('active'));
  btn.classList.add('active');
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

suggestionForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (!currentUser) return;
  const isEn = getSiteLang() === 'en';
  if (!selectedProject) {
    showFeedback(isEn ? 'Select a Steam game or software first.' : 'يرجى اختيار لعبة من Steam أو تأكيد برنامج أولاً.', true);
    return;
  }
  if (!shieldCheckRateLimit('submit_suggestion')) {
    showFeedback(isEn ? 'Please wait before submitting another suggestion.' : 'يرجى الانتظار قبل إرسال اقتراح آخر.', true);
    return;
  }

  submitSuggestionBtn.disabled = true;
  try {
    const token = await getRequestShieldToken('submit_suggestion');
    if (!token) throw new Error('Security check failed');

    const cleanNotes = shieldSanitizeText(suggestionNotes.value.trim());
    const reasonEn = cleanNotes ? await autoTranslateToEn(cleanNotes, '') : '';

    const { error } = await supabase.from('game_suggestions').insert({
      user_id: currentUser.id,
      user_email: currentUser.email,
      steam_app_id: selectedProject.steam_app_id,
      game_title: selectedProject.game_title,
      steam_url: selectedProject.steam_url,
      header_image: selectedProject.header_image,
      notes: cleanNotes,
      reason_en: reasonEn || '',
      status: 'قيد التصويت',
    });
    if (error) throw error;

    suggestionNotes.value = '';
    clearSelection();
    showFeedback(isEn ? 'Suggestion added successfully!' : 'تم إرسال الاقتراح بنجاح!');
    await loadSuggestions();
  } catch (err) {
    showFeedback(err.message, true);
  } finally {
    submitSuggestionBtn.disabled = false;
  }
});

let allSuggestionsTranslated = false;
translateAllBtn?.addEventListener('click', async () => {
  const btns = Array.from(suggestionsGrid.querySelectorAll('button[data-translate-sugg]'));
  if (btns.length === 0) return;
  translateAllBtn.disabled = true;
  translateAllBtn.textContent = t('tr_translating');
  try {
    const wantShow = !allSuggestionsTranslated;
    for (const b of btns) {
      const id = b.getAttribute('data-translate-sugg');
      const outEl = suggestionsGrid.querySelector(`[data-sugg-tr-out="${CSS.escape(id)}"]`);
      const isShowing = outEl && !outEl.classList.contains('hidden');
      if (wantShow && !isShowing) {
        await toggleTranslateSuggestion(b);
      } else if (!wantShow && isShowing) {
        await toggleTranslateSuggestion(b);
      }
    }
    allSuggestionsTranslated = wantShow;
  } finally {
    translateAllBtn.disabled = false;
    translateAllBtn.textContent = allSuggestionsTranslated ? t('tr_show_orig_all_sugg') : t('tr_translate_all_sugg');
  }
});

async function init() {
  void initShield();
  initFooter();
  currentUser = await initShell();
  isAdmin = isAdminUser(currentUser);

  if (currentUser) {
    suggComposerBox.classList.remove('hidden');
  } else {
    suggLoginBox.classList.remove('hidden');
  }

  window.addEventListener('agl:lang-updated', renderSuggestions);
  await loadSuggestions();
}

init();
