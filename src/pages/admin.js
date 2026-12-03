import '../styles/main.css';
import { isAdminUser, supabase } from '../lib/supabase.js';
import { escapeHtml, initFooter, initNavbarAuth } from '../lib/layout.js';
import {
  fetchMessagesGrouped,
  mountTicketChat,
  subscribeReportMessages,
} from '../lib/report-chat.js';
import { guardAdminEnvironment } from '../security/shield.js';

const BASE = import.meta.env.BASE_URL;

const adminRoot = document.getElementById('adminRoot');
const adminFilterGame = document.getElementById('adminFilterGame');
const adminFilterStatus = document.getElementById('adminFilterStatus');
const adminReportsList = document.getElementById('adminReportsList');
const adminStatTotal = document.getElementById('adminStatTotal');
const adminStatPending = document.getElementById('adminStatPending');
const adminStatResolved = document.getElementById('adminStatResolved');

const lightboxModal = document.getElementById('lightboxModal');
const lightboxImg = document.getElementById('lightboxImg');
const lightboxClose = document.getElementById('lightboxClose');

let currentAdmin = null;
let allReports = [];
let messagesByReport = new Map();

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
  if (status === 'تم الحل') return 'bg-emerald-500 text-[#09090b]';
  if (status === 'مغلق') return 'bg-slate-600 text-white';
  return 'bg-[var(--accent-primary)] text-[var(--accent-contrast)]';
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
      '<div class="surface-card rounded-2xl p-8 text-center text-base font-bold text-white">لا توجد بلاغات مطابقة للفلترة الحالية.</div>';
    return;
  }

  adminReportsList.innerHTML = filtered
    .map((r) => {
      const imgs = Array.isArray(r.image_urls) ? r.image_urls : [];
      const imgsHtml = imgs.length
        ? `<div class="grid grid-cols-2 sm:grid-cols-5 gap-2.5 pt-2">
            ${imgs
              .map(
                (u) =>
                  `<img src="${escapeHtml(u)}" data-lightbox="${escapeHtml(u)}" class="rounded-xl border border-[var(--border-subtle)] aspect-video object-cover cursor-pointer hover:opacity-90" />`
              )
              .join('')}
          </div>`
        : '';

      return `
        <article class="surface-card rounded-2xl p-5 space-y-3" data-report-id="${escapeHtml(r.id)}">
          <div class="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div class="flex flex-wrap items-center gap-2 text-sm">
                <span class="font-extrabold text-[var(--accent-secondary)]" dir="ltr">${escapeHtml(r.game_title || r.game_id)}</span>
                <span class="text-slate-400">•</span>
                <span class="text-white font-bold" dir="ltr">${escapeHtml(r.user_email || r.user_id)}</span>
                <span class="text-slate-400">•</span>
                <span class="text-slate-300 font-semibold">${new Date(r.created_at).toLocaleString('ar-SA')}</span>
              </div>
              <h2 class="text-xl font-black text-white mt-1">${escapeHtml(r.title)}</h2>
            </div>

            <div class="flex items-center gap-2">
              <span class="px-3 py-1 rounded-lg text-xs font-black ${statusBadgeClass(r.status)}">
                ${escapeHtml(r.status)}
              </span>
              <select data-status-select="${escapeHtml(r.id)}" class="ui-select py-1 text-xs w-36">
                <option value="قيد المراجعة" ${r.status === 'قيد المراجعة' ? 'selected' : ''}>قيد المراجعة</option>
                <option value="تم الحل" ${r.status === 'تم الحل' ? 'selected' : ''}>تم الحل</option>
                <option value="مغلق" ${r.status === 'مغلق' ? 'selected' : ''}>مغلق</option>
              </select>
              <button type="button" data-del-report="${escapeHtml(r.id)}" class="px-3 py-1.5 rounded-xl bg-red-500/20 border border-red-400/50 text-red-200 text-xs font-extrabold cursor-pointer">
                حذف
              </button>
            </div>
          </div>

          <p class="text-sm sm:text-base text-slate-200 whitespace-pre-wrap">${escapeHtml(r.description)}</p>
          ${imgsHtml}

          <div data-admin-chat-slot="${escapeHtml(r.id)}"></div>
        </article>
      `;
    })
    .join('');

  adminReportsList.querySelectorAll('img[data-lightbox]').forEach((img) => {
    img.addEventListener('click', () => openLightbox(img.getAttribute('data-lightbox')));
  });

  adminReportsList.querySelectorAll('select[data-status-select]').forEach((sel) => {
    sel.addEventListener('change', async () => {
      const id = sel.getAttribute('data-status-select');
      const nextStatus = sel.value;
      const { error } = await supabase
        .from('reports')
        .update({ status: nextStatus, updated_at: new Date().toISOString() })
        .eq('id', id);
      if (error) {
        alert(`تعذر تحديث الحالة: ${error.message}`);
      } else {
        await fetchReports();
      }
    });
  });

  adminReportsList.querySelectorAll('button[data-del-report]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const id = btn.getAttribute('data-del-report');
      if (!confirm('هل تريد حذف هذا البلاغ نهائياً؟')) return;
      const { error } = await supabase.from('reports').delete().eq('id', id);
      if (!error) await fetchReports();
    });
  });

  for (const r of filtered) {
    const slot = adminReportsList.querySelector(`[data-admin-chat-slot="${CSS.escape(r.id)}"]`);
    if (slot) {
      mountTicketChat({
        container: slot,
        report: r,
        initialMessages: messagesByReport.get(r.id) || [],
        currentUser: currentAdmin,
        isAdmin: true,
        onOpenLightbox: openLightbox,
        onMessageSent: fetchReports,
      });
    }
  }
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
    adminReportsList.innerHTML = `<div class="surface-card border-red-400/50 rounded-2xl p-6 text-base text-red-200 font-bold">تعذر جلب البلاغات: ${escapeHtml(error.message)}</div>`;
    return;
  }
  allReports = data || [];
  if (adminStatTotal) adminStatTotal.textContent = String(allReports.length);
  if (adminStatPending) {
    adminStatPending.textContent = String(allReports.filter((r) => r.status === 'قيد المراجعة').length);
  }
  if (adminStatResolved) {
    adminStatResolved.textContent = String(allReports.filter((r) => r.status === 'تم الحل').length);
  }
  messagesByReport = await fetchMessagesGrouped(allReports.map((r) => r.id));
  renderReports();
}

adminFilterGame.addEventListener('change', renderReports);
adminFilterStatus.addEventListener('change', renderReports);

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
  adminRoot.classList.remove('hidden');
  void initNavbarAuth();
  await loadGamesFilter();
  await fetchReports();

  subscribeReportMessages(() => {
    void fetchReports();
  });
}

init();
