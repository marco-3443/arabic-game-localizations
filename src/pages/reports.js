import '../styles/theme.css';
import { supabase } from '../core/supabase.js';
import { getSiteSettings } from '../core/theme-engine.js';
import { escapeHtml, initFooter, initShell } from '../ui/shell.js';
import { fetchMessagesGrouped } from '../ui/ticket-chat.js';
import {
  getRequestShieldToken,
  initShield,
  shieldCheckRateLimit,
  shieldSanitizeFilename,
  shieldSanitizeText,
} from '../security/shield.js';

const BASE = import.meta.env.BASE_URL;

const loginRequiredBox = document.getElementById('loginRequiredBox');
const loginRedirectBtn = document.getElementById('loginRedirectBtn');
const reportForm = document.getElementById('reportForm');
const reportGame = document.getElementById('reportGame');
const reportTitle = document.getElementById('reportTitle');
const reportDesc = document.getElementById('reportDesc');
const dropZone = document.getElementById('dropZone');
const imageInput = document.getElementById('imageInput');
const imagePreviews = document.getElementById('imagePreviews');
const reportFeedback = document.getElementById('reportFeedback');
const reportSubmitBtn = document.getElementById('reportSubmitBtn');
const myReportsSection = document.getElementById('myReportsSection');
const myReportsList = document.getElementById('myReportsList');

const lightboxModal = document.getElementById('lightboxModal');
const lightboxImg = document.getElementById('lightboxImg');
const lightboxClose = document.getElementById('lightboxClose');

let currentUser = null;
let queuedFiles = [];
const gamesMap = new Map();

function showFeedback(msg, isError = false) {
  reportFeedback.textContent = msg;
  reportFeedback.className = `text-sm font-extrabold ${isError ? 'text-red-300' : 'text-emerald-300'}`;
  reportFeedback.classList.remove('hidden');
}

function renderPreviews() {
  if (queuedFiles.length === 0) {
    imagePreviews.classList.add('hidden');
    imagePreviews.innerHTML = '';
    return;
  }
  imagePreviews.classList.remove('hidden');
  imagePreviews.innerHTML = queuedFiles
    .map(
      (f, idx) => `
      <div class="relative rounded-xl overflow-hidden border border-white/10 bg-[var(--bg-elevated)] aspect-video">
        <img src="${URL.createObjectURL(f)}" class="w-full h-full object-cover" />
        <button type="button" data-rm-idx="${idx}" class="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-black/80 text-white text-xs font-black cursor-pointer">✕</button>
      </div>
    `
    )
    .join('');

  imagePreviews.querySelectorAll('button[data-rm-idx]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = Number(btn.getAttribute('data-rm-idx'));
      queuedFiles.splice(idx, 1);
      renderPreviews();
    });
  });
}

function addFiles(files) {
  const valid = Array.from(files || []).filter((f) => f.type.startsWith('image/'));
  queuedFiles.push(...valid.slice(0, 5 - queuedFiles.length));
  renderPreviews();
}

dropZone.addEventListener('click', () => imageInput.click());
imageInput.addEventListener('change', (e) => {
  addFiles(e.target.files);
  imageInput.value = '';
});
dropZone.addEventListener('dragover', (e) => {
  e.preventDefault();
});
dropZone.addEventListener('drop', (e) => {
  e.preventDefault();
  addFiles(e.dataTransfer.files);
});
window.addEventListener('paste', (e) => {
  const items = Array.from(e.clipboardData?.items || []);
  const imgs = items.filter((it) => it.type.startsWith('image/')).map((it) => it.getAsFile()).filter(Boolean);
  if (imgs.length > 0) addFiles(imgs);
});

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

async function loadGames() {
  const res = await fetch(`${BASE}data/games.json?t=${Date.now()}`, { cache: 'no-store' });
  const data = await res.json();
  const rawGames = Array.isArray(data.games) ? data.games : [];
  const games = rawGames.filter((g) => !g.is_locked);

  reportGame.innerHTML = games
    .map((g) => {
      gamesMap.set(g.id, g.title_en);
      return `<option value="${escapeHtml(g.id)}">${escapeHtml(g.title_en)}</option>`;
    })
    .join('');

  const preselect = new URLSearchParams(window.location.search).get('game');
  if (preselect && !gamesMap.has(preselect)) {
    const lockedMatch = rawGames.find((g) => g.id === preselect && g.is_locked);
    if (lockedMatch) {
      loginRequiredBox.classList.remove('hidden');
      loginRequiredBox.innerHTML =
        '<p class="text-lg text-white font-extrabold">🔒 الإبلاغ عن المشاكل مغلق لهذه اللعبة.</p><a href="./" class="btn-sky">← العودة للرئيسية</a>';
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
  const { data, error } = await supabase
    .from('reports')
    .select('*')
    .eq('user_id', currentUser.id)
    .order('created_at', { ascending: false });

  if (error) {
    myReportsList.innerHTML = `<div class="surface-card rounded-2xl p-5 text-red-300 font-bold">تعذر جلب البلاغات: ${escapeHtml(error.message)}</div>`;
    return;
  }

  const rows = data || [];
  if (rows.length === 0) {
    myReportsList.innerHTML = '<div class="surface-card rounded-2xl p-6 text-center text-slate-300 font-bold">لم ترسل أي بلاغات بعد.</div>';
    return;
  }

  const msgsMap = await fetchMessagesGrouped(rows.map((r) => r.id));

  myReportsList.innerHTML = rows
    .map((r) => {
      const msgCount = (msgsMap.get(r.id) || []).length;
      const imgs = Array.isArray(r.image_urls) ? r.image_urls : [];
      return `
        <article class="surface-card rounded-2xl p-5 space-y-3">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span class="text-xs font-black text-[var(--accent-secondary)]" dir="ltr">${escapeHtml(r.game_title || r.game_id)}</span>
              <h3 class="text-lg font-black text-white">${escapeHtml(r.title)}</h3>
            </div>
            <span class="px-3 py-1 rounded-lg text-xs font-black bg-[var(--bg-elevated)] border border-white/10 text-[var(--accent-primary)]">
              ${escapeHtml(r.status)}
            </span>
          </div>
          <p class="text-sm text-slate-200 whitespace-pre-wrap">${escapeHtml(r.description)}</p>
          ${
            imgs.length
              ? `<div class="grid grid-cols-2 sm:grid-cols-5 gap-2">
                  ${imgs.map((u) => `<img src="${escapeHtml(u)}" data-lb="${escapeHtml(u)}" class="rounded-lg border border-white/10 aspect-video object-cover cursor-pointer" />`).join('')}
                </div>`
              : ''
          }
          <div class="flex items-center justify-between text-xs text-slate-400 pt-2 border-t border-white/10">
            <span>${new Date(r.created_at).toLocaleString('ar-SA')}</span>
            <a href="./tickets.html" class="text-[var(--accent-secondary)] font-extrabold hover:underline">💬 متابعة التذكرة (${msgCount})</a>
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
  if (!shieldCheckRateLimit('submit_report')) {
    showFeedback('يرجى الانتظار لحظات قبل إرسال بلاغ آخر.', true);
    return;
  }
  if (queuedFiles.length === 0) {
    showFeedback('يرجى إرفاق صورة واحدة على الأقل للمشكلة.', true);
    return;
  }

  reportSubmitBtn.disabled = true;
  reportSubmitBtn.textContent = 'جاري الرفع والإرسال...';

  try {
    const shieldToken = await getRequestShieldToken('submit_report');
    if (!shieldToken) throw new Error('تعذر توليد بصمة الأمان.');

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
    showFeedback('تم إرسال البلاغ بنجاح! عند رد المطور ستُفتح التذكرة في صفحة "تذاكري".');
    await loadMyReports();
  } catch (err) {
    showFeedback(err.message || 'تعذر إرسال البلاغ.', true);
  } finally {
    reportSubmitBtn.disabled = false;
    reportSubmitBtn.textContent = 'إرسال البلاغ';
  }
});

async function init() {
  initFooter();
  await initShield();
  currentUser = await initShell();
  const params = new URLSearchParams(window.location.search);
  if (params.has('upcoming') || String(params.get('game') || '').startsWith('upcoming-')) {
    loginRequiredBox.classList.remove('hidden');
    loginRequiredBox.innerHTML =
      '<p class="text-lg text-white font-extrabold">🔒 الإبلاغ عن المشاكل مغلق للألعاب القادمة حتى صدور أول نسخة للتعريب.</p><a href="./" class="btn-sky">← العودة للرئيسية</a>';
    return;
  }

  const gamesOk = await loadGames();
  if (!gamesOk) return;

  const siteSettings = getSiteSettings();
  if (!siteSettings.reports_enabled) {
    loginRequiredBox.classList.remove('hidden');
    loginRequiredBox.innerHTML =
      '<p class="text-lg text-white font-extrabold">🛠️ استقبال البلاغات الجديدة متوقف مؤقتاً من إدارة الموقع.</p><a href="./tickets.html" class="btn-sky">💬 متابعة تذاكري السابقة</a>';
    return;
  }

  if (!currentUser) {
    const redirectTarget = `reports.html${window.location.search}`;
    loginRedirectBtn.href = `${BASE}auth.html?redirect=${encodeURIComponent(redirectTarget)}`;
    loginRequiredBox.classList.remove('hidden');
    return;
  }

  reportForm.classList.remove('hidden');
  if (!siteSettings.reports_allow_images) {
    dropZone?.classList.add('hidden');
    imagePreviews?.classList.add('hidden');
    queuedFiles.length = 0;
  }
  myReportsSection.classList.remove('hidden');
  await loadMyReports();
}

init();
