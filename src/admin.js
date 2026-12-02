import './style.css';
import { supabase, isAdminUser } from './supabaseClient.js';
import { escapeHtml, initNavbarAuth } from './authNav.js';
import { initFooter } from './footer.js';
import {
  fetchMessagesGrouped,
  mountTicketChat,
  subscribeReportMessages,
} from './reportChat.js';
import {
  DARK_THEMES,
  getActiveThemeId,
  initSiteTheme,
  saveSiteTheme,
} from './themeManager.js';

const BASE = import.meta.env.BASE_URL;

const adminRoot = document.getElementById('adminRoot');
const adminFilterGame = document.getElementById('adminFilterGame');
const adminFilterStatus = document.getElementById('adminFilterStatus');
const adminReportsList = document.getElementById('adminReportsList');
const adminStatTotal = document.getElementById('adminStatTotal');
const adminStatPending = document.getElementById('adminStatPending');
const adminStatResolved = document.getElementById('adminStatResolved');
const adminThemesGrid = document.getElementById('adminThemesGrid');
const themeSaveStatus = document.getElementById('themeSaveStatus');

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
  if (status === 'تم الحل') return 'bg-emerald-500 text-[#060911]';
  if (status === 'مغلق') return 'bg-slate-600 text-white';
  return 'bg-[#fbbf24] text-[#060911]';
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
                (u) => `<img src="${escapeHtml(u)}" data-lightbox="${escapeHtml(u)}" class="rounded-xl border border-[#1e293b] aspect-video object-cover cursor-pointer hover:opacity-90" />`
              )
              .join('')}
          </div>`
        : '';

      return `
        <article class="surface-card rounded-2xl p-5 space-y-3" data-report-id="${escapeHtml(r.id)}">
          <div class="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div class="flex flex-wrap items-center gap-2 text-sm">
                <span class="font-extrabold text-[#38bdf8]" dir="ltr">${escapeHtml(r.game_title || r.game_id)}</span>
                <span class="text-slate-400">•</span>
                <span class="text-white font-bold" dir="ltr">${escapeHtml(r.user_email || r.user_id)}</span>
                <span class="text-slate-400">•</span>
                <span class="text-slate-300 font-semibold">${new Date(r.created_at).toLocaleString('ar-SA')}</span>
              </div>
              <h2 class="text-xl font-black text-white mt-1">${escapeHtml(r.title)}</h2>
            </div>

            <div class="flex flex-wrap items-center gap-2">
              <span class="px-3 py-1 rounded-lg text-xs sm:text-sm font-black ${statusBadgeClass(r.status)}">${escapeHtml(r.status || 'قيد المراجعة')}</span>
              <select class="admin-status-select ui-select w-auto py-1.5 text-sm">
                <option value="قيد المراجعة" ${r.status === 'قيد المراجعة' ? 'selected' : ''}>قيد المراجعة</option>
                <option value="تم الحل" ${r.status === 'تم الحل' ? 'selected' : ''}>تم الحل</option>
                <option value="مغلق" ${r.status === 'مغلق' ? 'selected' : ''}>مغلق</option>
              </select>
              <button type="button" class="admin-del-btn py-2 px-3.5 rounded-xl text-sm font-extrabold bg-red-500/20 text-red-200 border border-red-400/50 hover:bg-red-500/30 transition cursor-pointer">
                حذف
              </button>
            </div>
          </div>

          <p class="text-base text-white">${escapeHtml(r.description)}</p>
          ${imgsHtml}
          <div class="ticket-chat-slot"></div>
        </article>
      `;
    })
    .join('');

  adminReportsList.querySelectorAll('[data-lightbox]').forEach((img) => {
    img.addEventListener('click', () => openLightbox(img.getAttribute('data-lightbox')));
  });

  filtered.forEach((r) => {
    const card = adminReportsList.querySelector(`article[data-report-id="${r.id}"]`);
    if (!card) return;
    const statusSelect = card.querySelector('.admin-status-select');
    const delBtn = card.querySelector('.admin-del-btn');
    const slot = card.querySelector('.ticket-chat-slot');

    statusSelect.addEventListener('change', async () => {
      const { error } = await supabase
        .from('reports')
        .update({ status: statusSelect.value })
        .eq('id', r.id);
      if (error) {
        alert(`خطأ: ${error.message}`);
      } else {
        await fetchReports();
      }
    });

    delBtn.addEventListener('click', async () => {
      if (!confirm('هل تريد حذف هذا البلاغ نهائياً؟')) return;
      const { error } = await supabase.from('reports').delete().eq('id', r.id);
      if (error) {
        alert(`خطأ: ${error.message}`);
      } else {
        await fetchReports();
      }
    });

    if (slot) {
      mountTicketChat({
        container: slot,
        report: r,
        messages: messagesByReport.get(r.id) || [],
        currentUser: currentAdmin,
        isAdminView: true,
        onOpenLightbox: openLightbox,
        onMessageSent: fetchReports,
      });
    }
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

function renderThemeStudio() {
  if (!adminThemesGrid || !isAdminUser(currentAdmin)) return;
  const activeId = getActiveThemeId();

  adminThemesGrid.innerHTML = DARK_THEMES.map((t) => {
    const active = t.id === activeId;
    return `
      <button
        type="button"
        data-theme-pick="${escapeHtml(t.id)}"
        class="text-start p-3 rounded-xl border transition cursor-pointer flex flex-col gap-2 ${
          active
            ? 'border-[var(--accent-primary)] ring-2 ring-[var(--accent-primary)]/40'
            : 'border-[var(--border-subtle)] hover:border-[var(--accent-secondary)]'
        }"
        style="background-color: ${t.bgCard};"
      >
        <div class="flex items-center justify-between gap-2">
          <span class="text-sm font-black text-white truncate">${escapeHtml(t.name_ar)}</span>
          ${
            active
              ? '<span class="px-2 py-0.5 rounded text-[11px] font-black bg-emerald-500 text-[#060911] shrink-0">✅ الثيم النشط حالياً</span>'
              : ''
          }
        </div>
        <div class="flex items-center gap-1.5" dir="ltr">
          <span class="w-5 h-5 rounded-full border border-white/25" style="background-color: ${t.bgMain};" title="الخلفية"></span>
          <span class="w-5 h-5 rounded-full border border-white/25" style="background-color: ${t.bgCard};" title="البطاقة"></span>
          <span class="w-5 h-5 rounded-full border border-white/25" style="background-color: ${t.accentPrimary};" title="التمييز الأساسي"></span>
          <span class="w-5 h-5 rounded-full border border-white/25" style="background-color: ${t.accentSecondary};" title="التمييز الثانوي"></span>
        </div>
      </button>
    `;
  }).join('');

  adminThemesGrid.querySelectorAll('button[data-theme-pick]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const nextId = btn.getAttribute('data-theme-pick');
      if (!nextId) return;
      if (themeSaveStatus) {
        themeSaveStatus.textContent = 'جاري حفظ الثيم لجميع الزوار...';
        themeSaveStatus.className = 'text-sm font-extrabold text-[var(--accent-secondary)]';
      }
      try {
        const saved = await saveSiteTheme(nextId);
        renderThemeStudio();
        if (themeSaveStatus) {
          themeSaveStatus.textContent = `✓ تم تفعيل ثيم "${saved.name_ar}" للجميع!`;
          themeSaveStatus.className = 'text-sm font-extrabold text-emerald-300';
        }
      } catch (err) {
        if (themeSaveStatus) {
          themeSaveStatus.textContent = `خطأ في الحفظ: ${err.message}`;
          themeSaveStatus.className = 'text-sm font-extrabold text-red-300';
        }
      }
    });
  });
}

async function init() {
  initFooter();
  const { data } = await supabase.auth.getUser();
  const user = data?.user ?? null;
  if (!isAdminUser(user)) {
    window.location.replace(BASE);
    return;
  }

  currentAdmin = user;
  adminRoot.classList.remove('hidden');
  void initNavbarAuth();
  await initSiteTheme(() => renderThemeStudio());
  renderThemeStudio();
  await loadGamesFilter();
  await fetchReports();

  subscribeReportMessages(() => {
    void fetchReports();
  });
}

init();
