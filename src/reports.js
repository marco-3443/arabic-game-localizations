import './style.css';
import { supabase } from './supabaseClient';
import { initAuthNav } from './authNav';

const BASE = import.meta.env.BASE_URL;
const formSection = document.getElementById('reportFormSection');
const myReportsSection = document.getElementById('myReportsSection');
const myReportsList = document.getElementById('myReportsList');

const lightboxModal = document.getElementById('lightboxModal');
const lightboxImg = document.getElementById('lightboxImg');
const lightboxClose = document.getElementById('lightboxClose');

let gamesList = [];
let pendingFiles = [];

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function openLightbox(url) {
  lightboxImg.src = url;
  lightboxModal.classList.remove('hidden');
  lightboxModal.classList.add('flex');
}

function closeLightbox() {
  lightboxModal.classList.add('hidden');
  lightboxModal.classList.remove('flex');
}

lightboxClose?.addEventListener('click', closeLightbox);
lightboxModal?.addEventListener('click', (e) => {
  if (e.target === lightboxModal) closeLightbox();
});
window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !lightboxModal.classList.contains('hidden')) closeLightbox();
});

function statusBadgeClass(status) {
  if (status === 'تم الحل') return 'bg-emerald-500/20 text-emerald-300 border-emerald-400/40';
  if (status === 'مغلق') return 'bg-slate-700/40 text-slate-300 border-slate-600';
  return 'bg-amber-500/20 text-amber-300 border-amber-400/40';
}

function renderNeedAuth(preselectedGame) {
  const redir = preselectedGame
    ? `reports.html?game=${encodeURIComponent(preselectedGame)}`
    : 'reports.html';
  formSection.innerHTML = `
    <div class="text-center py-6 space-y-4">
      <h3 class="text-lg font-extrabold text-white">يجب تسجيل الدخول أولاً</h3>
      <p class="text-sm text-slate-400">سجّل دخولك أو أنشئ حساباً مجانياً لإرسال بلاغ ورفع الصور ومتابعة رد المطور.</p>
      <a href="${BASE}auth.html?redirect=${encodeURIComponent(redir)}" class="inline-block px-6 py-3 rounded-xl text-sm font-extrabold bg-gradient-to-r from-amber-500 to-amber-400 text-obsidian hover:brightness-110 transition">
        تسجيل الدخول / إنشاء حساب
      </a>
    </div>
  `;
}

function renderPreviews() {
  const host = document.getElementById('imagePreviews');
  if (!host) return;
  if (pendingFiles.length === 0) {
    host.innerHTML = '';
    return;
  }
  host.innerHTML = pendingFiles
    .map((file, idx) => {
      const url = URL.createObjectURL(file);
      return `
        <div class="relative group rounded-xl overflow-hidden border border-slate-700 bg-obsidian aspect-video">
          <img src="${url}" alt="${escapeHtml(file.name)}" class="w-full h-full object-cover" />
          <button type="button" data-remove="${idx}" class="absolute top-1.5 left-1.5 w-6 h-6 rounded-full bg-rose-600 text-white text-xs font-bold grid place-items-center cursor-pointer">✕</button>
        </div>
      `;
    })
    .join('');

  host.querySelectorAll('[data-remove]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = Number(btn.getAttribute('data-remove'));
      pendingFiles.splice(idx, 1);
      renderPreviews();
    });
  });
}

function addFiles(files) {
  for (const f of files) {
    if (f.type.startsWith('image/')) {
      pendingFiles.push(f);
    }
  }
  renderPreviews();
}

function renderReportForm(user, preselectedGame) {
  const optionsHtml = gamesList
    .map(
      (g) =>
        `<option value="${escapeHtml(g.id)}" ${
          g.id === preselectedGame ? 'selected' : ''
        }>${escapeHtml(g.title_en)}</option>`
    )
    .join('');

  formSection.innerHTML = `
    <form id="reportForm" class="space-y-5">
      <div id="reportFeedback" class="hidden p-3.5 rounded-xl text-xs sm:text-sm font-semibold border"></div>

      <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label class="block text-xs font-bold text-slate-300 mb-1.5">اللعبة / التطبيق</label>
          <select id="gameSelect" required class="w-full px-3.5 py-2.5 rounded-xl bg-obsidian/80 border border-slate-800 focus:border-sky-400 text-sm text-white focus:outline-none">
            ${optionsHtml}
          </select>
        </div>
        <div>
          <label class="block text-xs font-bold text-slate-300 mb-1.5">نوع المشكلة</label>
          <select id="categorySelect" required class="w-full px-3.5 py-2.5 rounded-xl bg-obsidian/80 border border-slate-800 focus:border-sky-400 text-sm text-white focus:outline-none">
            <option value="خطأ ترجمة">خطأ ترجمة</option>
            <option value="تداخل نصوص">تداخل نصوص أو هوامش</option>
            <option value="كراش">كراش / إغلاق مفاجئ</option>
            <option value="مشكلة خط">مشكلة خط أو حروف مقطعة</option>
            <option value="أخرى">أخرى</option>
          </select>
        </div>
      </div>

      <div>
        <label class="block text-xs font-bold text-slate-300 mb-1.5">عنوان المشكلة</label>
        <input id="titleInput" type="text" required placeholder="مثال: تداخل النص العربي في قائمة الإعدادات" class="w-full px-3.5 py-2.5 rounded-xl bg-obsidian/80 border border-slate-800 focus:border-sky-400 text-sm text-white focus:outline-none" />
      </div>

      <div>
        <label class="block text-xs font-bold text-slate-300 mb-1.5">تفاصيل المشكلة</label>
        <textarea id="descInput" rows="4" required placeholder="اشرح مكان المشكلة وكيفية ظهورها..." class="w-full px-3.5 py-2.5 rounded-xl bg-obsidian/80 border border-slate-800 focus:border-sky-400 text-sm text-white focus:outline-none"></textarea>
      </div>

      <div>
        <label class="block text-xs font-bold text-slate-300 mb-1.5">إرفاق صور (جميع الصيغ — اختيار، سحب وإفلات، أو لصق Ctrl + V)</label>
        <div id="dropZone" class="border-2 border-dashed border-slate-700 hover:border-sky-400/60 rounded-2xl p-6 text-center bg-obsidian/50 transition cursor-pointer">
          <input id="fileInput" type="file" accept="image/*" multiple class="hidden" />
          <p class="text-sm font-bold text-slate-300">اسحب الصور وأفلتها هنا، أو اضغط للاختيار، أو الصق من الحافظة (Ctrl + V)</p>
          <p class="text-xs text-slate-500 mt-1">يدعم PNG, JPG, WEBP, GIF, BMP وغيرها</p>
        </div>
        <div id="imagePreviews" class="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-3"></div>
      </div>

      <button id="submitReportBtn" type="submit" class="w-full sm:w-auto px-7 py-3 rounded-xl text-sm font-extrabold bg-gradient-to-r from-amber-500 to-amber-400 text-obsidian hover:brightness-110 transition cursor-pointer">
        إرسال البلاغ
      </button>
    </form>
  `;

  const dropZone = document.getElementById('dropZone');
  const fileInput = document.getElementById('fileInput');

  dropZone.addEventListener('click', () => fileInput.click());
  fileInput.addEventListener('change', () => {
    if (fileInput.files) addFiles(fileInput.files);
    fileInput.value = '';
  });

  dropZone.addEventListener('dragover', (e) => {
    e.preventDefault();
    dropZone.classList.add('border-sky-400', 'bg-sky-500/5');
  });
  dropZone.addEventListener('dragleave', () => {
    dropZone.classList.remove('border-sky-400', 'bg-sky-500/5');
  });
  dropZone.addEventListener('drop', (e) => {
    e.preventDefault();
    dropZone.classList.remove('border-sky-400', 'bg-sky-500/5');
    if (e.dataTransfer?.files) addFiles(e.dataTransfer.files);
  });

  window.addEventListener('paste', (e) => {
    const items = e.clipboardData?.items;
    if (!items) return;
    const files = [];
    for (const item of items) {
      if (item.type.startsWith('image/')) {
        const f = item.getAsFile();
        if (f) files.push(f);
      }
    }
    if (files.length > 0) addFiles(files);
  });

  document.getElementById('reportForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = document.getElementById('submitReportBtn');
    const feedback = document.getElementById('reportFeedback');
    btn.disabled = true;
    btn.textContent = 'جاري الرفع والإرسال...';

    try {
      const gameId = document.getElementById('gameSelect').value;
      const gameObj = gamesList.find((g) => g.id === gameId);
      const gameTitle = gameObj ? gameObj.title_en : gameId;
      const category = document.getElementById('categorySelect').value;
      const title = document.getElementById('titleInput').value.trim();
      const description = document.getElementById('descInput').value.trim();

      const imageUrls = [];
      for (let i = 0; i < pendingFiles.length; i++) {
        const file = pendingFiles[i];
        const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
        const path = `${user.id}/${Date.now()}-${i}-${safeName}`;
        const { error: upErr } = await supabase.storage
          .from('report-images')
          .upload(path, file, { contentType: file.type, upsert: false });
        if (upErr) throw upErr;
        const { data: pub } = supabase.storage.from('report-images').getPublicUrl(path);
        if (pub?.publicUrl) imageUrls.push(pub.publicUrl);
      }

      const { error: insErr } = await supabase.from('reports').insert({
        user_id: user.id,
        user_email: user.email,
        game_id: gameId,
        game_title: gameTitle,
        category,
        title,
        description,
        image_urls: imageUrls,
        status: 'قيد المراجعة',
      });
      if (insErr) throw insErr;

      pendingFiles = [];
      renderPreviews();
      document.getElementById('reportForm').reset();
      feedback.className = 'p-3.5 rounded-xl text-xs sm:text-sm font-semibold border bg-emerald-500/10 border-emerald-500/30 text-emerald-300';
      feedback.textContent = 'تم إرسال البلاغ بنجاح! شكراً لمساهمتك في تحسين التعريب.';
      feedback.classList.remove('hidden');
      await loadMyReports(user);
    } catch (err) {
      feedback.className = 'p-3.5 rounded-xl text-xs sm:text-sm font-semibold border bg-rose-500/10 border-rose-500/30 text-rose-300';
      feedback.textContent = `حدث خطأ أثناء الإرسال: ${err.message}`;
      feedback.classList.remove('hidden');
    } finally {
      btn.disabled = false;
      btn.textContent = 'إرسال البلاغ';
    }
  });
}

async function loadMyReports(user) {
  myReportsSection.classList.remove('hidden');
  const { data, error } = await supabase
    .from('reports')
    .select('*')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false });

  if (error) {
    myReportsList.innerHTML = `<div class="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-sm">${escapeHtml(error.message)}</div>`;
    return;
  }

  if (!data || data.length === 0) {
    myReportsList.innerHTML = `<div class="p-6 rounded-2xl bg-card border border-dashed border-slate-800 text-slate-400 text-center text-sm">لم ترسل أي بلاغات بعد.</div>`;
    return;
  }

  myReportsList.innerHTML = data
    .map((r) => {
      const imgs = Array.isArray(r.image_urls) ? r.image_urls : [];
      const imgsHtml = imgs.length
        ? `<div class="grid grid-cols-3 sm:grid-cols-5 gap-2 pt-2">${imgs
            .map(
              (u) =>
                `<img src="${escapeHtml(u)}" alt="صورة مرفقة" class="report-thumb aspect-video w-full object-cover rounded-lg border border-slate-700 cursor-pointer hover:opacity-90" />`
            )
            .join('')}</div>`
        : '';

      const replyHtml = r.admin_reply
        ? `<div class="mt-3 p-3 rounded-xl bg-sky-500/10 border border-sky-400/30 text-xs sm:text-sm text-sky-200">
             <strong class="text-amber-300">رد المطور (wessam alghamdy63):</strong> ${escapeHtml(r.admin_reply)}
           </div>`
        : '';

      return `
        <article class="bg-card border border-slate-800 rounded-2xl p-5 space-y-2.5">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div class="flex items-center gap-2">
              <span dir="ltr" class="px-2.5 py-0.5 rounded-md bg-obsidian border border-slate-700 text-xs font-bold text-sky-300">${escapeHtml(r.game_title || r.game_id)}</span>
              <span class="text-xs text-slate-400">${escapeHtml(r.category || '')}</span>
            </div>
            <span class="px-2.5 py-0.5 rounded-full text-xs font-bold border ${statusBadgeClass(r.status)}">${escapeHtml(r.status)}</span>
          </div>
          <h4 class="text-base font-extrabold text-white">${escapeHtml(r.title)}</h4>
          <p class="text-sm text-slate-300 whitespace-pre-line">${escapeHtml(r.description)}</p>
          ${imgsHtml}
          ${replyHtml}
          <div class="text-[11px] text-slate-500 pt-1">تاريخ الإرسال: ${escapeHtml((r.created_at || '').slice(0, 10))}</div>
        </article>
      `;
    })
    .join('');

  myReportsList.querySelectorAll('.report-thumb').forEach((img) => {
    img.addEventListener('click', () => openLightbox(img.src));
  });
}

async function init() {
  await initAuthNav();
  const params = new URLSearchParams(window.location.search);
  const preselectedGame = params.get('game') || '';

  try {
    const res = await fetch(`${BASE}data/games.json?t=${Date.now()}`, { cache: 'no-store' });
    const json = await res.json();
    gamesList = Array.isArray(json.games) ? json.games : [];
  } catch {
    gamesList = [];
  }

  const { data } = await supabase.auth.getUser();
  const user = data?.user ?? null;
  if (!user) {
    renderNeedAuth(preselectedGame);
    return;
  }

  renderReportForm(user, preselectedGame);
  await loadMyReports(user);
}

init();
