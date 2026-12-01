import './style.css';
import { supabase, isAdminUser } from './supabaseClient.js';
import { escapeHtml, initNavbarAuth } from './navAuth.js';

const BASE = import.meta.env.BASE_URL;

const adminRoot = document.getElementById('adminRoot');
const adminFilterGame = document.getElementById('adminFilterGame');
const adminFilterStatus = document.getElementById('adminFilterStatus');
const adminReportsList = document.getElementById('adminReportsList');

const lightboxModal = document.getElementById('lightboxModal');
const lightboxImg = document.getElementById('lightboxImg');
const lightboxClose = document.getElementById('lightboxClose');

let allReports = [];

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

function statusBadgeClass(status) {
  if (status === 'تم الحل') return 'bg-emerald-500/20 text-emerald-300 border-emerald-400/40';
  if (status === 'مغلق') return 'bg-slate-700/40 text-slate-300 border-slate-600';
  return 'bg-amber-500/20 text-amber-300 border-amber-400/40';
}

function renderReports() {
  const gameFilter = adminFilterGame.value;
  const statusFilter = adminFilterStatus.value;

  const filtered = allReports.filter((r) => {
    if (gameFilter !== 'all' && r.game_id !== gameFilter) return false;
    if (statusFilter !== 'all' && r.status !== statusFilter) return false;
    return true;
  });

  if (filtered.length === 0) {
    adminReportsList.innerHTML =
      '<div class="bg-card border border-slate-800 rounded-2xl p-8 text-center text-slate-400">لا توجد بلاغات مطابقة للفلترة الحالية.</div>';
    return;
  }

  adminReportsList.innerHTML = filtered
    .map((r) => {
      const imgs = Array.isArray(r.image_urls) ? r.image_urls : [];
      const imgsHtml = imgs.length
        ? `<div class="grid grid-cols-2 sm:grid-cols-5 gap-2.5 pt-2">
            ${imgs
              .map(
                (u) => `<img src="${escapeHtml(u)}" data-lightbox="${escapeHtml(u)}" class="rounded-xl border border-slate-800 aspect-video object-cover cursor-pointer hover:opacity-90" />`
              )
              .join('')}
          </div>`
        : '';

      return `
        <article class="bg-card border border-slate-800 rounded-2xl p-5 sm:p-6 space-y-4" data-report-id="${escapeHtml(r.id)}">
          <div class="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div class="flex flex-wrap items-center gap-2 text-xs">
                <span class="font-bold text-sky-300" dir="ltr">${escapeHtml(r.game_title || r.game_id)}</span>
                <span class="text-slate-600">•</span>
                <span class="text-slate-400" dir="ltr">${escapeHtml(r.user_email || r.user_id)}</span>
                <span class="text-slate-600">•</span>
                <span class="text-slate-500">${new Date(r.created_at).toLocaleString('ar-SA')}</span>
              </div>
              <h3 class="text-lg font-extrabold text-white mt-1">${escapeHtml(r.title)}</h3>
            </div>
            <span class="px-3 py-1 rounded-full text-xs font-bold border ${statusBadgeClass(r.status)}">${escapeHtml(r.status || 'قيد المراجعة')}</span>
          </div>

          <p class="text-sm text-slate-300 leading-relaxed">${escapeHtml(r.description)}</p>
          ${imgsHtml}

          <div class="pt-3 border-t border-slate-800 grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
            <div class="md:col-span-3">
              <label class="block text-[11px] text-slate-400 mb-1">حالة البلاغ</label>
              <select class="admin-status-select w-full px-3 py-2 rounded-xl bg-obsidian border border-slate-800 text-xs sm:text-sm text-white">
                <option value="قيد المراجعة" ${r.status === 'قيد المراجعة' ? 'selected' : ''}>قيد المراجعة</option>
                <option value="تم الحل" ${r.status === 'تم الحل' ? 'selected' : ''}>تم الحل</option>
                <option value="مغلق" ${r.status === 'مغلق' ? 'selected' : ''}>مغلق</option>
              </select>
            </div>
            <div class="md:col-span-6">
              <label class="block text-[11px] text-slate-400 mb-1">رد المطور (يظهر للمستخدم)</label>
              <input
                type="text"
                class="admin-reply-input w-full px-3 py-2 rounded-xl bg-obsidian border border-slate-800 text-xs sm:text-sm text-white"
                placeholder="اكتب ردك هنا..."
                value="${escapeHtml(r.admin_reply || '')}"
              />
            </div>
            <div class="md:col-span-3 flex gap-2">
              <button type="button" class="admin-save-btn flex-1 py-2 px-3 rounded-xl text-xs font-extrabold bg-amber-500 text-obsidian hover:brightness-110 transition cursor-pointer">
                حفظ
              </button>
              <button type="button" class="admin-del-btn py-2 px-3 rounded-xl text-xs font-bold bg-red-500/15 text-red-300 border border-red-400/30 hover:bg-red-500/25 transition cursor-pointer">
                حذف
              </button>
            </div>
          </div>
        </article>
      `;
    })
    .join('');

  adminReportsList.querySelectorAll('[data-lightbox]').forEach((img) => {
    img.addEventListener('click', () => openLightbox(img.getAttribute('data-lightbox')));
  });

  adminReportsList.querySelectorAll('article[data-report-id]').forEach((card) => {
    const id = card.getAttribute('data-report-id');
    const statusSelect = card.querySelector('.admin-status-select');
    const replyInput = card.querySelector('.admin-reply-input');
    const saveBtn = card.querySelector('.admin-save-btn');
    const delBtn = card.querySelector('.admin-del-btn');

    saveBtn.addEventListener('click', async () => {
      saveBtn.disabled = true;
      saveBtn.textContent = '...';
      const { error } = await supabase
        .from('reports')
        .update({
          status: statusSelect.value,
          admin_reply: replyInput.value.trim(),
        })
        .eq('id', id);

      if (error) {
        alert(`خطأ: ${error.message}`);
      } else {
        await fetchReports();
      }
      saveBtn.disabled = false;
      saveBtn.textContent = 'حفظ';
    });

    delBtn.addEventListener('click', async () => {
      if (!confirm('هل تريد حذف هذا البلاغ نهائياً؟')) return;
      const { error } = await supabase.from('reports').delete().eq('id', id);
      if (error) {
        alert(`خطأ: ${error.message}`);
      } else {
        await fetchReports();
      }
    });
  });
}

async function loadGamesFilter() {
  try {
    const res = await fetch(`${BASE}data/games.json?t=${Date.now()}`, { cache: 'no-store' });
    const data = await res.json();
    const games = Array.isArray(data.games) ? data.games : [];
    for (const g of games) {
      const opt = document.createElement('option');
      opt.value = g.id;
      opt.textContent = g.title_en;
      adminFilterGame.appendChild(opt);
    }
  } catch {
    // Ignore if games.json unavailable
  }
}

async function fetchReports() {
  const { data, error } = await supabase
    .from('reports')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    adminReportsList.innerHTML = `<div class="bg-card border border-red-400/30 rounded-2xl p-6 text-sm text-red-300">تعذر جلب البلاغات: ${escapeHtml(error.message)}</div>`;
    return;
  }
  allReports = data || [];
  renderReports();
}

adminFilterGame.addEventListener('change', renderReports);
adminFilterStatus.addEventListener('change', renderReports);

async function init() {
  const { data } = await supabase.auth.getUser();
  const user = data?.user ?? null;
  if (!isAdminUser(user)) {
    window.location.replace(BASE);
    return;
  }

  adminRoot.classList.remove('hidden');
  void initNavbarAuth();
  await loadGamesFilter();
  await fetchReports();
}

init();
