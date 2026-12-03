import './style.css';
import { supabase } from './supabaseClient.js';
import { escapeHtml, initNavbarAuth } from './authNav.js';
import { initFooter } from './footer.js';
import { fetchMessagesGrouped } from './reportChat.js';
import {
  initSecurityWasm,
  wasmCheckRateLimit,
  wasmSanitizeFilename,
  wasmSanitizeText,
} from './securityWasm.js';
import { getRequestShieldToken } from './security/shield.js';

const BASE = import.meta.env.BASE_URL;

const loginRequiredBox = document.getElementById('loginRequiredBox');
const loginRedirectBtn = document.getElementById('loginRedirectBtn');
const reportForm = document.getElementById('reportForm');
const reportGame = document.getElementById('reportGame');
const reportTitle = document.getElementById('reportTitle');
const reportDesc = document.getElementById('reportDesc');
const dropZone = document.getElementById('dropZone');
const imageInput = document.getElementById('imageInput');
const previewGrid = document.getElementById('previewGrid');
const reportFeedback = document.getElementById('reportFeedback');
const reportSubmitBtn = document.getElementById('reportSubmitBtn');
const myReportsSection = document.getElementById('myReportsSection');
const myReportsList = document.getElementById('myReportsList');

const lightboxModal = document.getElementById('lightboxModal');
const lightboxImg = document.getElementById('lightboxImg');
const lightboxClose = document.getElementById('lightboxClose');

let currentUser = null;
let gamesMap = new Map();
let queuedFiles = [];

function showFeedback(msg, isError = false) {
  reportFeedback.textContent = msg;
  reportFeedback.className = `text-sm sm:text-base font-bold rounded-xl p-3.5 border ${
    isError
      ? 'bg-red-500/15 border-red-400/50 text-red-200'
      : 'bg-emerald-500/15 border-emerald-400/50 text-emerald-200'
  }`;
  reportFeedback.classList.remove('hidden');
}

function addFiles(fileList) {
  let added = false;
  const allowedTypes = new Set(['image/png', 'image/jpeg', 'image/webp']);
  const maxBytes = 5 * 1024 * 1024;
  for (const file of fileList) {
    if (!allowedTypes.has(file.type)) {
      showFeedback('يُسمح فقط برفع صور PNG أو JPEG أو WEBP.', true);
      continue;
    }
    if (file.size > maxBytes) {
      showFeedback('الحد الأقصى لحجم الصورة الواحدة هو 5 ميجابايت.', true);
      continue;
    }
    queuedFiles.push(file);
    added = true;
  }
  if (added) {
    dropZone.classList.remove('border-red-500');
    dropZone.classList.add('border-[#1e293b]');
    reportFeedback.classList.add('hidden');
  }
  renderPreviews();
}

function renderPreviews() {
  previewGrid.innerHTML = '';
  queuedFiles.forEach((file, idx) => {
    const url = URL.createObjectURL(file);
    const wrap = document.createElement('div');
    wrap.className = 'relative rounded-xl overflow-hidden border border-[#1e293b] bg-[#060911] aspect-video';
    wrap.innerHTML = `
      <img src="${url}" alt="${escapeHtml(file.name)}" class="w-full h-full object-cover" />
      <button type="button" data-idx="${idx}" class="absolute top-1.5 left-1.5 w-7 h-7 rounded-full bg-black/85 text-white text-sm font-black cursor-pointer">✕</button>
    `;
    wrap.querySelector('button').addEventListener('click', () => {
      queuedFiles.splice(idx, 1);
      renderPreviews();
    });
    previewGrid.appendChild(wrap);
  });
}

function statusBadgeClass(status) {
  if (status === 'تم الحل') return 'bg-emerald-500 text-[#060911]';
  if (status === 'مغلق') return 'bg-slate-600 text-white';
  return 'bg-[#fbbf24] text-[#060911]';
}

function openLightbox(src) {
  lightboxImg.src = src;
  lightboxModal.classList.remove('hidden');
  lightboxModal.classList.add('flex');
}

function closeLightbox() {
  lightboxModal.classList.add('hidden');
  lightboxModal.classList.remove('flex');
}

lightboxClose.addEventListener('click', closeLightbox);
lightboxModal.addEventListener('click', (e) => {
  if (e.target === lightboxModal) closeLightbox();
});

async function loadGames() {
  const res = await fetch(`${BASE}data/games.json?t=${Date.now()}`, { cache: 'no-store' });
  const data = await res.json();
  const games = (Array.isArray(data.games) ? data.games : []).filter((g) => !g.is_locked);
  reportGame.innerHTML = games
    .map((g) => {
      gamesMap.set(g.id, g.title_en);
      return `<option value="${escapeHtml(g.id)}">${escapeHtml(g.title_en)}</option>`;
    })
    .join('');

  const preselect = new URLSearchParams(window.location.search).get('game');
  if (preselect && !gamesMap.has(preselect)) {
    const rawGames = Array.isArray(data.games) ? data.games : [];
    const matched = rawGames.find((g) => g.id === preselect && g.is_locked);
    if (matched) {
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
    myReportsList.innerHTML = `<div class="surface-card border-red-400/50 rounded-2xl p-5 text-base text-red-200 font-bold">تعذر جلب البلاغات: ${escapeHtml(error.message)}</div>`;
    return;
  }

  if (!data || data.length === 0) {
    myReportsList.innerHTML = `<div class="surface-card rounded-2xl p-6 text-center text-base font-bold text-slate-200">لم تقم بإرسال أي بلاغات حتى الآن.</div>`;
    return;
  }

  const messagesByReport = await fetchMessagesGrouped(data.map((r) => r.id));

  myReportsList.innerHTML = data
    .map((r) => {
      const imgs = Array.isArray(r.image_urls) ? r.image_urls : [];
      const imgsHtml = imgs.length
        ? `<div class="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2">
            ${imgs
              .map(
                (u) => `<img src="${escapeHtml(u)}" data-lightbox="${escapeHtml(u)}" class="rounded-lg border border-[#1e293b] aspect-video object-cover cursor-pointer hover:opacity-90" />`
              )
              .join('')}
          </div>`
        : '';

      const msgs = messagesByReport.get(r.id) || [];
      const hasDevReply = Boolean(r.admin_reply) || msgs.some((m) => Boolean(m.is_admin));

      const ticketBtnHtml = hasDevReply
        ? `<a href="${escapeHtml(`${BASE}tickets.html?id=${encodeURIComponent(r.id)}`)}" class="btn-sky py-2 px-4 text-sm">
            فتح التذكرة / المحادثة ←
          </a>`
        : `<span class="text-sm font-bold text-slate-300">بانتظار رد المطور لفتح التذكرة...</span>`;

      return `
        <article class="surface-card rounded-2xl p-5 space-y-3">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span class="text-sm font-extrabold text-[#38bdf8]" dir="ltr">${escapeHtml(r.game_title || r.game_id)}</span>
              <h3 class="text-lg font-black text-white mt-0.5">${escapeHtml(r.title)}</h3>
            </div>
            <span class="px-3 py-1 rounded-lg text-xs sm:text-sm font-black ${statusBadgeClass(r.status)}">${escapeHtml(r.status || 'قيد المراجعة')}</span>
          </div>
          <p class="text-base text-white">${escapeHtml(r.description)}</p>
          ${imgsHtml}
          <div class="pt-3 border-t border-[#1e293b] flex flex-wrap items-center justify-between gap-2">
            <span class="text-xs sm:text-sm text-slate-300 font-semibold">${new Date(r.created_at).toLocaleString('ar-SA')}</span>
            ${ticketBtnHtml}
          </div>
        </article>
      `;
    })
    .join('');

  myReportsList.querySelectorAll('[data-lightbox]').forEach((img) => {
    img.addEventListener('click', () => openLightbox(img.getAttribute('data-lightbox')));
  });
}

dropZone.addEventListener('click', () => imageInput.click());
imageInput.addEventListener('change', () => {
  if (imageInput.files?.length) addFiles(imageInput.files);
  imageInput.value = '';
});

dropZone.addEventListener('dragover', (e) => {
  e.preventDefault();
  dropZone.classList.add('border-[#38bdf8]');
});
dropZone.addEventListener('dragleave', () => dropZone.classList.remove('border-[#38bdf8]'));
dropZone.addEventListener('drop', (e) => {
  e.preventDefault();
  dropZone.classList.remove('border-[#38bdf8]');
  if (e.dataTransfer?.files?.length) addFiles(e.dataTransfer.files);
});

window.addEventListener('paste', (e) => {
  if (!currentUser) return;
  const items = e.clipboardData?.items;
  if (!items) return;
  const pasted = [];
  for (const item of items) {
    if (item.type.startsWith('image/')) {
      const f = item.getAsFile();
      if (f) pasted.push(f);
    }
  }
  if (pasted.length > 0) addFiles(pasted);
});

reportForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (!currentUser) return;

  if (queuedFiles.length === 0) {
    dropZone.classList.remove('border-[#1e293b]');
    dropZone.classList.add('border-red-500');
    showFeedback('يرجى إرفاق صورة واحدة على الأقل توضح المشكلة قبل إرسال البلاغ.', true);
    dropZone.scrollIntoView({ behavior: 'smooth', block: 'center' });
    return;
  }

  const remainingMs = wasmCheckRateLimit(30000);
  if (remainingMs > 0) {
    const secs = Math.ceil(remainingMs / 1000);
    showFeedback(`يرجى الانتظار ${secs} ثانية قبل إرسال بلاغ جديد (حماية من الإغراق).`, true);
    return;
  }

  reportSubmitBtn.disabled = true;
  reportSubmitBtn.textContent = 'جاري رفع الصور وإرسال البلاغ...';

  try {
    const uploadedUrls = [];
    for (let i = 0; i < queuedFiles.length; i++) {
      const file = queuedFiles[i];
      const safeName = wasmSanitizeFilename(file.name);
      const ext = safeName.includes('.') ? safeName.split('.').pop() : 'png';
      const path = `${currentUser.id}/${Date.now()}-${i}.${ext}`;
      const { error: upErr } = await supabase.storage
        .from('report-images')
        .upload(path, file, { contentType: file.type, upsert: false });
      if (upErr) throw upErr;
      const { data: pub } = supabase.storage.from('report-images').getPublicUrl(path);
      uploadedUrls.push(pub.publicUrl);
    }

    const shieldToken = await getRequestShieldToken('submit_report');
    if (!shieldToken) throw new Error('تعذر توليد بصمة الأمان.');

    const gameId = reportGame.value;
    const cleanTitle = wasmSanitizeText(reportTitle.value.trim());
    const cleanDesc = wasmSanitizeText(reportDesc.value.trim());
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
  await initSecurityWasm();
  currentUser = await initNavbarAuth();
  const params = new URLSearchParams(window.location.search);
  if (params.has('upcoming') || String(params.get('game') || '').startsWith('upcoming-')) {
    loginRequiredBox.classList.remove('hidden');
    loginRequiredBox.innerHTML =
      '<p class="text-lg text-white font-extrabold">🔒 الإبلاغ عن المشاكل مغلق للألعاب القادمة حتى صدور أول نسخة للتعريب.</p><a href="./" class="btn-sky">← العودة للرئيسية</a>';
    return;
  }
  const gamesOk = await loadGames();
  if (!gamesOk) return;

  if (!currentUser) {
    const redirectTarget = `reports.html${window.location.search}`;
    loginRedirectBtn.href = `${BASE}auth.html?redirect=${encodeURIComponent(redirectTarget)}`;
    loginRequiredBox.classList.remove('hidden');
    return;
  }

  reportForm.classList.remove('hidden');
  myReportsSection.classList.remove('hidden');
  await loadMyReports();
}

init();
