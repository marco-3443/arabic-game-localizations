import './style.css';
import { supabase } from './supabaseClient.js';
import { escapeHtml, initNavbarAuth } from './authNav.js';
import { initFooter } from './footer.js';
import { fetchMessagesGrouped } from './reportChat.js';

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
  reportFeedback.className = `text-xs sm:text-sm rounded-xl p-3 border ${
    isError
      ? 'bg-red-500/15 border-red-400/40 text-red-300'
      : 'bg-emerald-500/15 border-emerald-400/40 text-emerald-300'
  }`;
  reportFeedback.classList.remove('hidden');
}

function addFiles(fileList) {
  let added = false;
  for (const file of fileList) {
    if (file.type.startsWith('image/')) {
      queuedFiles.push(file);
      added = true;
    }
  }
  if (added) {
    dropZone.classList.remove('border-red-500');
    dropZone.classList.add('border-slate-700');
    reportFeedback.classList.add('hidden');
  }
  renderPreviews();
}

function renderPreviews() {
  previewGrid.innerHTML = '';
  queuedFiles.forEach((file, idx) => {
    const url = URL.createObjectURL(file);
    const wrap = document.createElement('div');
    wrap.className = 'relative rounded-xl overflow-hidden border border-slate-800 bg-obsidian aspect-video';
    wrap.innerHTML = `
      <img src="${url}" alt="${escapeHtml(file.name)}" class="w-full h-full object-cover" />
      <button type="button" data-idx="${idx}" class="absolute top-1.5 left-1.5 w-6 h-6 rounded-full bg-black/80 text-white text-xs font-bold cursor-pointer">✕</button>
    `;
    wrap.querySelector('button').addEventListener('click', () => {
      queuedFiles.splice(idx, 1);
      renderPreviews();
    });
    previewGrid.appendChild(wrap);
  });
}

function statusBadgeClass(status) {
  if (status === 'تم الحل') return 'bg-emerald-500/20 text-emerald-300 border-emerald-400/40';
  if (status === 'مغلق') return 'bg-slate-700/40 text-slate-300 border-slate-600';
  return 'bg-amber-500/20 text-amber-300 border-amber-400/40';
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
  const games = Array.isArray(data.games) ? data.games : [];
  reportGame.innerHTML = games
    .map((g) => {
      gamesMap.set(g.id, g.title_en);
      return `<option value="${escapeHtml(g.id)}">${escapeHtml(g.title_en)}</option>`;
    })
    .join('');

  const preselect = new URLSearchParams(window.location.search).get('game');
  if (preselect && gamesMap.has(preselect)) {
    reportGame.value = preselect;
  }
}

async function loadMyReports() {
  if (!currentUser) return;
  const { data, error } = await supabase
    .from('reports')
    .select('*')
    .eq('user_id', currentUser.id)
    .order('created_at', { ascending: false });

  if (error) {
    myReportsList.innerHTML = `<div class="bg-card border border-red-400/35 rounded-xl p-5 text-base text-red-200">تعذر جلب البلاغات: ${escapeHtml(error.message)}</div>`;
    return;
  }

  if (!data || data.length === 0) {
    myReportsList.innerHTML = `<div class="bg-card border border-slate-700 rounded-xl p-6 text-center text-base text-[#e2e8f0]">لم تقم بإرسال أي بلاغات حتى الآن.</div>`;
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
                (u) => `<img src="${escapeHtml(u)}" data-lightbox="${escapeHtml(u)}" class="rounded-lg border border-slate-700 aspect-video object-cover cursor-pointer hover:opacity-90" />`
              )
              .join('')}
          </div>`
        : '';

      const msgs = messagesByReport.get(r.id) || [];
      const hasDevReply =
        Boolean(r.admin_reply) || msgs.some((m) => Boolean(m.is_admin));

      const ticketBtnHtml = hasDevReply
        ? `<a
            href="${escapeHtml(`${BASE}tickets.html?id=${encodeURIComponent(r.id)}`)}"
            class="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm sm:text-base font-extrabold bg-gradient-to-r from-sky-500 to-sky-400 text-obsidian hover:brightness-110 transition"
          >
            فتح التذكرة / المحادثة ←
          </a>`
        : `<span class="text-sm text-[#cbd5e1]">بانتظار رد المطور لفتح التذكرة...</span>`;

      return `
        <article class="bg-card border border-slate-700 rounded-2xl p-5 sm:p-6 space-y-3">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span class="text-sm font-bold text-sky-300" dir="ltr">${escapeHtml(r.game_title || r.game_id)}</span>
              <h4 class="text-lg font-extrabold text-[#f8fafc] mt-0.5">${escapeHtml(r.title)}</h4>
            </div>
            <span class="px-3.5 py-1 rounded-full text-sm font-bold border ${statusBadgeClass(r.status)}">${escapeHtml(r.status || 'قيد المراجعة')}</span>
          </div>
          <p class="text-base text-[#e2e8f0] leading-relaxed">${escapeHtml(r.description)}</p>
          ${imgsHtml}
          <div class="pt-3 border-t border-slate-700/80 flex flex-wrap items-center justify-between gap-2">
            <span class="text-sm text-[#cbd5e1]">${new Date(r.created_at).toLocaleString('ar-SA')}</span>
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
  dropZone.classList.add('border-sky-400');
});
dropZone.addEventListener('dragleave', () => dropZone.classList.remove('border-sky-400'));
dropZone.addEventListener('drop', (e) => {
  e.preventDefault();
  dropZone.classList.remove('border-sky-400');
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
    dropZone.classList.remove('border-slate-700');
    dropZone.classList.add('border-red-500');
    showFeedback('يرجى إرفاق صورة واحدة على الأقل توضح المشكلة قبل إرسال البلاغ.', true);
    dropZone.scrollIntoView({ behavior: 'smooth', block: 'center' });
    return;
  }

  reportSubmitBtn.disabled = true;
  reportSubmitBtn.textContent = 'جاري رفع الصور وإرسال البلاغ...';

  try {
    const uploadedUrls = [];
    for (let i = 0; i < queuedFiles.length; i++) {
      const file = queuedFiles[i];
      const ext = file.name.includes('.') ? file.name.split('.').pop() : 'png';
      const path = `${currentUser.id}/${Date.now()}-${i}.${ext}`;
      const { error: upErr } = await supabase.storage
        .from('report-images')
        .upload(path, file, { contentType: file.type, upsert: false });
      if (upErr) throw upErr;
      const { data: pub } = supabase.storage.from('report-images').getPublicUrl(path);
      uploadedUrls.push(pub.publicUrl);
    }

    const gameId = reportGame.value;
    const { error: insErr } = await supabase.from('reports').insert({
      user_id: currentUser.id,
      user_email: currentUser.email,
      game_id: gameId,
      game_title: gamesMap.get(gameId) || gameId,
      title: reportTitle.value.trim(),
      description: reportDesc.value.trim(),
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
  currentUser = await initNavbarAuth();
  await loadGames();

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
