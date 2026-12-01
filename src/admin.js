import './style.css';
import { supabase, isAdminUser } from './supabaseClient';
import { initAuthNav } from './authNav';

const BASE = import.meta.env.BASE_URL;
const adminRoot = document.getElementById('adminRoot');
const listEl = document.getElementById('adminReportsList');
const filterGame = document.getElementById('filterGame');
const filterStatus = document.getElementById('filterStatus');

const lightboxModal = document.getElementById('lightboxModal');
const lightboxImg = document.getElementById('lightboxImg');
const lightboxClose = document.getElementById('lightboxClose');

let allReports = [];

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

function renderReports() {
  const gVal = filterGame.value;
  const sVal = filterStatus.value;

  const filtered = allReports.filter((r) => {
    if (gVal !== 'all' && r.game_id !== gVal) return false;
    if (sVal !== 'all' && r.status !== sVal) return false;
    return true;
  });

  if (filtered.length === 0) {
    listEl.innerHTML = `<div class="text-center py-12 bg-card border border-dashed border-slate-800 rounded-2xl text-slate-400">لا توجد بلاغات مطابقة.</div>`;
    return;
  }

  listEl.innerHTML = filtered
    .map((r) => {
      const imgs = Array.isArray(r.image_urls) ? r.image_urls : [];
      const imgsHtml = imgs.length
        ? `<div class="grid grid-cols-2 sm:grid-cols-5 gap-2.5 pt-2">${imgs
            .map(
              (u) =>
                `<img src="${escapeHtml(u)}" alt="صورة البلاغ" class="admin-thumb aspect-video w-full object-cover rounded-xl border border-slate-700 cursor-pointer hover:opacity-90" />`
            )
            .join('')}</div>`
        : '';

      return `
        <article class="bg-card border border-slate-800 rounded-2xl p-5 sm:p-6 space-y-4" data-report-id="${escapeHtml(r.id)}">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div class="flex flex-wrap items-center gap-2">
              <span dir="ltr" class="px-2.5 py-0.5 rounded-md bg-obsidian border border-slate-700 text-xs font-bold text-sky-300">${escapeHtml(r.game_title || r.game_id)}</span>
              <span class="text-xs text-slate-400">${escapeHtml(r.category || '')}</span>
              <span dir="ltr" class="text-xs text-slate-500">• ${escapeHtml(r.user_email || '')}</span>
              <span class="text-xs text-slate-500">• ${escapeHtml((r.created_at || '').slice(0, 10))}</span>
            </div>
            <span class="px-3 py-0.5 rounded-full text-xs font-bold border ${statusBadgeClass(r.status)}">${escapeHtml(r.status)}</span>
          </div>

          <div>
            <h3 class="text-lg font-extrabold text-white">${escapeHtml(r.title)}</h3>
            <p class="text-sm text-slate-300 whitespace-pre-line mt-1">${escapeHtml(r.description)}</p>
          </div>

          ${imgsHtml}

          <div class="pt-3 border-t border-slate-800 grid grid-cols-1 lg:grid-cols-12 gap-3 items-start">
            <div class="lg:col-span-3">
              <label class="block text-[11px] text-slate-400 mb-1">تغيير الحالة</label>
              <select class="status-select w-full px-3 py-2 rounded-xl bg-obsidian/80 border border-slate-800 text-xs sm:text-sm text-white">
                <option value="قيد المراجعة" ${r.status === 'قيد المراجعة' ? 'selected' : ''}>قيد المراجعة</option>
                <option value="تم الحل" ${r.status === 'تم الحل' ? 'selected' : ''}>تم الحل</option>
                <option value="مغلق" ${r.status === 'مغلق' ? 'selected' : ''}>مغلق</option>
              </select>
            </div>
            <div class="lg:col-span-6">
              <label class="block text-[11px] text-slate-400 mb-1">رد المطور (يظهر للمستخدم)</label>
              <textarea rows="2" class="reply-input w-full px-3 py-2 rounded-xl bg-obsidian/80 border border-slate-800 text-xs sm:text-sm text-white" placeholder="اكتب ردك هنا...">${escapeHtml(r.admin_reply || '')}</textarea>
            </div>
            <div class="lg:col-span-3 flex gap-2 lg:pt-5">
              <button type="button" class="save-btn flex-1 py-2 px-3 rounded-xl text-xs font-extrabold bg-gradient-to-r from-amber-500 to-amber-400 text-obsidian hover:brightness-110 transition cursor-pointer">
                حفظ التحديث
              </button>
              <button type="button" class="delete-btn py-2 px-3 rounded-xl text-xs font-bold bg-rose-500/15 text-rose-300 border border-rose-500/30 hover:bg-rose-500/25 transition cursor-pointer">
                حذف
              </button>
            </div>
          </div>
        </article>
      `;
    })
    .join('');

  listEl.querySelectorAll('.admin-thumb').forEach((img) => {
    img.addEventListener('click', () => openLightbox(img.src));
  });

  listEl.querySelectorAll('[data-report-id]').forEach((card) => {
    const id = card.getAttribute('data-report-id');
    const saveBtn = card.querySelector('.save-btn');
    const delBtn = card.querySelector('.delete-btn');

    saveBtn.addEventListener('click', async () => {
      const nextStatus = card.querySelector('.status-select').value;
      const nextReply = card.querySelector('.reply-input').value.trim();
      saveBtn.disabled = true;
      saveBtn.textContent = 'جاري الحفظ...';
      const { error } = await supabase
        .from('reports')
        .update({ status: nextStatus, admin_reply: nextReply })
        .eq('id', id);
      if (error) {
        alert(`خطأ: ${error.message}`);
        saveBtn.disabled = false;
        saveBtn.textContent = 'حفظ التحديث';
        return;
      }
      await fetchReports();
    });

    delBtn.addEventListener('click', async () => {
      if (!confirm('هل أنت متأكد من حذف هذا البلاغ نهائياً؟')) return;
      const { error } = await supabase.from('reports').delete().eq('id', id);
      if (error) {
        alert(`خطأ: ${error.message}`);
        return;
      }
      await fetchReports();
    });
  });
}

async function fetchReports() {
  const { data, error } = await supabase
    .from('reports')
    .select('*')
    .order('created_at', { ascending: false });
  if (error) {
    listEl.innerHTML = `<div class="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-sm">${escapeHtml(error.message)}</div>`;
    return;
  }
  allReports = data || [];
  renderReports();
}

async function init() {
  const { data } = await supabase.auth.getUser();
  const user = data?.user ?? null;
  if (!isAdminUser(user)) {
    window.location.replace(BASE);
    return;
  }

  adminRoot.classList.remove('hidden');
  await initAuthNav();

  try {
    const res = await fetch(`${BASE}data/games.json?t=${Date.now()}`, { cache: 'no-store' });
    const json = await res.json();
    (json.games || []).forEach((g) => {
      const opt = document.createElement('option');
      opt.value = g.id;
      opt.textContent = g.title_en;
      filterGame.appendChild(opt);
    });
  } catch {
    // Ignore games.json load errors in filter
  }

  filterGame.addEventListener('change', renderReports);
  filterStatus.addEventListener('change', renderReports);
  await fetchReports();
}

init();
