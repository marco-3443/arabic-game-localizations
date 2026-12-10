import '../styles/platform.css';
import { supabase } from '../core/supabase.js';
import { getSiteLang, t } from '../lib/i18n.js';
import { applyDynamicGameLocks, fetchGameLocksMap } from '../lib/game-locks.js';
import { escapeHtml, initFooter, initShell } from '../ui/layout.js';
import { fetchMessagesGrouped } from '../ui/ticket-chat.js';
import {
  getRequestShieldToken,
  initShield,
  shieldCheckRateLimit,
  shieldSanitizeFilename,
  shieldSanitizeText,
  verifyGamesJsonOrBlock,
} from '../security/shield.js';

const BASE = import.meta.env.BASE_URL;

const loginRequiredBox = document.getElementById('loginRequiredBox');
const reportForm = document.getElementById('reportForm');
const reportGame = document.getElementById('reportGame');
const reportTitle = document.getElementById('reportTitle');
const reportDesc = document.getElementById('reportDesc');
const reportImages = document.getElementById('reportImages');
const reportPreviews = document.getElementById('reportPreviews');
const reportFeedback = document.getElementById('reportFeedback');
const reportSubmitBtn = document.getElementById('reportSubmitBtn');
const myReportsList = document.getElementById('myReportsList');
const lightboxModal = document.getElementById('lightboxModal');
const lightboxImg = document.getElementById('lightboxImg');
const lightboxClose = document.getElementById('lightboxClose');

let currentUser = null;
let queuedFiles = [];
const gamesMap = new Map();

lightboxClose.addEventListener('click', () => {
  lightboxModal.classList.add('hidden');
  lightboxModal.classList.remove('flex');
});

lightboxModal.addEventListener('click', (e) => {
  if (e.target === lightboxModal) {
    lightboxModal.classList.add('hidden');
    lightboxModal.classList.remove('flex');
  }
});

function showFeedback(msg, isError = false) {
  reportFeedback.textContent = msg;
  reportFeedback.className = `text-xs sm:text-sm font-extrabold ${isError ? 'text-red-300' : 'text-emerald-300'}`;
  reportFeedback.classList.remove('hidden');
}

function renderPreviews() {
  if (queuedFiles.length === 0) {
    reportPreviews.classList.add('hidden');
    reportPreviews.innerHTML = '';
    return;
  }
  reportPreviews.classList.remove('hidden');
  reportPreviews.innerHTML = queuedFiles
    .map((f, idx) => {
      const url = URL.createObjectURL(f);
      return `
        <div class="relative rounded-lg overflow-hidden border border-white/10 aspect-video bg-[#09090b]">
          <img src="${url}" class="w-full h-full object-cover" />
          <button type="button" data-rm-idx="${idx}" class="absolute top-1 left-1 w-5 h-5 rounded-full bg-red-600 text-white text-[10px] font-black cursor-pointer">✕</button>
        </div>
      `;
    })
    .join('');

  reportPreviews.querySelectorAll('button[data-rm-idx]').forEach((btn) => {
    btn.addEventListener('click', () => {
      queuedFiles.splice(Number(btn.getAttribute('data-rm-idx')), 1);
      renderPreviews();
    });
  });
}

function addFiles(files) {
  const valid = Array.from(files || []).filter((f) => f.type.startsWith('image/'));
  for (const f of valid) {
    if (queuedFiles.length < 5) queuedFiles.push(f);
  }
  renderPreviews();
}

reportImages.addEventListener('change', (e) => {
  addFiles(e.target.files);
  reportImages.value = '';
});

document.addEventListener('paste', (e) => {
  if (!currentUser || reportForm.classList.contains('hidden')) return;
  const items = Array.from(e.clipboardData?.items || []);
  const imgs = items.filter((it) => it.type.startsWith('image/')).map((it) => it.getAsFile()).filter(Boolean);
  if (imgs.length > 0) {
    e.preventDefault();
    addFiles(imgs);
  }
});

async function loadGamesDropdown() {
  const res = await fetch(`${BASE}data/games.json?t=${Date.now()}`, { cache: 'no-store' });
  const rawText = await res.text();
  const data = await verifyGamesJsonOrBlock(rawText);
  const locksMap = await fetchGameLocksMap();
  const rawGames = applyDynamicGameLocks(Array.isArray(data.games) ? data.games : [], locksMap);
  const games = rawGames.filter((g) => !g.is_locked);

  reportGame.innerHTML =
    `<option value="" disabled selected data-i18n="rep_select_game_placeholder">${escapeHtml(t('rep_select_game_placeholder'))}</option>` +
    games
      .map((g) => {
        gamesMap.set(g.id, g.title_en);
        return `<option value="${escapeHtml(g.id)}">${escapeHtml(g.title_en)}</option>`;
      })
      .join('');

  const params = new URLSearchParams(window.location.search);
  const preselect = params.get('game');
  if (preselect && !gamesMap.has(preselect)) {
    const lockedMatch = rawGames.find((g) => g.id === preselect && g.is_locked);
    if (lockedMatch) {
      loginRequiredBox.classList.remove('hidden');
      loginRequiredBox.innerHTML =
        `<p class="text-base text-white font-extrabold">🔒 ${escapeHtml(getSiteLang() === 'en' ? 'Issue reporting is locked for this game.' : 'الإبلاغ عن المشاكل مغلق لهذه اللعبة.')}</p><a href="./" class="btn-sky">${escapeHtml(getSiteLang() === 'en' ? '← Back to Library' : '← العودة للرئيسية')}</a>`;
      reportForm.classList.add('hidden');
      return false;
    }
  }
  if (preselect && gamesMap.has(preselect)) {
    reportGame.value = preselect;
  }
  return true;
}

async function loadMyReports() {
  if (!currentUser) return;
  const isEn = getSiteLang() === 'en';
  const { data, error } = await supabase
    .from('reports')
    .select('*')
    .eq('user_id', currentUser.id)
    .order('created_at', { ascending: false });

  if (error) {
    myReportsList.innerHTML = `<div class="bento-card p-5 text-red-300 font-bold">${escapeHtml(error.message)}</div>`;
    return;
  }

  const rows = data || [];
  if (rows.length === 0) {
    myReportsList.innerHTML = `<div class="bento-card p-6 text-center text-zinc-400 font-bold">${escapeHtml(isEn ? 'You have not submitted any reports yet.' : 'لم ترسل أي بلاغات بعد.')}</div>`;
    return;
  }

  const msgsMap = await fetchMessagesGrouped(rows.map((r) => r.id));

  myReportsList.innerHTML = rows
    .map((r) => {
      const msgCount = (msgsMap.get(r.id) || []).length;
      const imgs = Array.isArray(r.image_urls) ? r.image_urls : [];
      return `
        <article class="bento-card p-5 space-y-3">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span class="text-xs font-black text-[var(--accent-secondary)]" dir="ltr">${escapeHtml(r.game_title || r.game_id)}</span>
              <h3 class="text-base sm:text-lg font-black text-white">${escapeHtml(r.title)}</h3>
            </div>
            <span class="px-2.5 py-1 rounded-md text-xs font-black bg-[var(--bg-elevated)] border border-white/10 text-[var(--accent-primary)]">
              ${escapeHtml(r.status)}
            </span>
          </div>
          <p class="text-sm text-zinc-200 whitespace-pre-wrap">${escapeHtml(r.description)}</p>
          ${
            imgs.length
              ? `<div class="grid grid-cols-2 sm:grid-cols-5 gap-2">
                  ${imgs.map((u) => `<img src="${escapeHtml(u)}" data-lb="${escapeHtml(u)}" class="rounded-lg border border-white/10 aspect-video object-cover cursor-pointer" />`).join('')}
                </div>`
              : ''
          }
          <div class="flex items-center justify-between text-xs text-zinc-400 pt-2 border-t border-white/[0.08]">
            <span>${new Date(r.created_at).toLocaleString(isEn ? 'en-US' : 'ar-SA')}</span>
            <a href="./tickets.html" class="text-[var(--accent-secondary)] font-extrabold hover:underline">💬 ${escapeHtml(isEn ? `Open Ticket (${msgCount})` : `متابعة التذكرة (${msgCount})`)}</a>
          </div>
        </article>
      `;
    })
    .join('');

  myReportsList.querySelectorAll('img[data-lb]').forEach((img) => {
    img.addEventListener('click', () => {
      lightboxImg.src = img.getAttribute('data-lb');
      lightboxModal.classList.remove('hidden');
      lightboxModal.classList.add('flex');
    });
  });
}

reportForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (!currentUser) return;
  const isEn = getSiteLang() === 'en';
  const selectedGameId = reportGame.value;
  if (!selectedGameId) {
    showFeedback(t('rep_select_game_required'), true);
    reportGame.focus();
    return;
  }
  if (!shieldCheckRateLimit('submit_report')) {
    showFeedback(isEn ? 'Please wait a moment before submitting another report.' : 'يرجى الانتظار لحظات قبل إرسال بلاغ آخر.', true);
    return;
  }
  if (queuedFiles.length === 0) {
    showFeedback(isEn ? 'Please attach at least one screenshot.' : 'يرجى إرفاق صورة واحدة على الأقل للمشكلة.', true);
    return;
  }

  reportSubmitBtn.disabled = true;
  reportSubmitBtn.textContent = isEn ? 'Uploading & Sending...' : 'جاري الرفع والإرسال...';

  try {
    const shieldToken = await getRequestShieldToken('submit_report');
    if (!shieldToken) throw new Error('Security verification failed.');

    const uploadedUrls = [];
    for (let i = 0; i < queuedFiles.length; i++) {
      const file = queuedFiles[i];
      const safeName = shieldSanitizeFilename(file.name);
      const ext = safeName.includes('.') ? safeName.split('.').pop() : 'png';
      const path = `${currentUser.id}/${Date.now()}-${i}.${ext}`;
      const { error: upErr } = await supabase.storage
        .from('report-images')
        .upload(path, file, { contentType: file.type, upsert: false });
      if (upErr) throw upErr;
      const { data: pub } = supabase.storage.from('report-images').getPublicUrl(path);
      uploadedUrls.push(pub.publicUrl);
    }

    const gameId = reportGame.value;
    const cleanTitle = shieldSanitizeText(reportTitle.value.trim());
    const cleanDesc = shieldSanitizeText(reportDesc.value.trim());
    const { error: insErr } = await supabase.from('reports').insert({
      user_id: currentUser.id,
      user_email: currentUser.email,
      game_id: gameId,
      game_title: gamesMap.get(gameId) || gameId,
      title: cleanTitle,
      description: cleanDesc,
      image_urls: uploadedUrls,
      status: 'قيد المراجعة',
    });
    if (insErr) throw insErr;

    reportTitle.value = '';
    reportDesc.value = '';
    queuedFiles = [];
    renderPreviews();
    showFeedback(isEn ? 'Report sent! Track replies in My Tickets.' : 'تم إرسال البلاغ بنجاح! عند رد المطور ستُفتح التذكرة في صفحة "تذاكري".');
    await loadMyReports();
  } catch (err) {
    showFeedback(err.message || (isEn ? 'Failed to submit report.' : 'تعذر إرسال البلاغ.'), true);
  } finally {
    reportSubmitBtn.disabled = false;
    reportSubmitBtn.textContent = isEn ? 'Submit Report' : 'إرسال البلاغ';
  }
});

async function init() {
  void initShield();
  initFooter();
  currentUser = await initShell();
  const canReport = await loadGamesDropdown();

  if (!currentUser) {
    if (canReport) loginRequiredBox.classList.remove('hidden');
    return;
  }

  if (canReport) reportForm.classList.remove('hidden');
  await loadMyReports();
}

init();
