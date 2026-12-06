import '../styles/platform.css';
import { isAdminUser, supabase } from '../core/supabase.js';
import { getSiteLang } from '../lib/i18n.js';
import { escapeHtml, initFooter, initShell } from '../ui/layout.js';
import { fetchMessagesGrouped, mountTicketChat, subscribeReportMessages } from '../ui/ticket-chat.js';
import { guardAdminEnvironment, initShield } from '../security/shield.js';

const BASE = import.meta.env.BASE_URL;

const adminDenied = document.getElementById('adminDenied');
const adminPanel = document.getElementById('adminPanel');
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

function openLightbox(url) {
  lightboxImg.src = url;
  lightboxModal.classList.remove('hidden');
  lightboxModal.classList.add('flex');
}

lightboxClose?.addEventListener('click', () => {
  lightboxModal.classList.add('hidden');
  lightboxModal.classList.remove('flex');
});

lightboxModal?.addEventListener('click', (e) => {
  if (e.target === lightboxModal) {
    lightboxModal.classList.add('hidden');
    lightboxModal.classList.remove('flex');
  }
});

function renderReports() {
  const isEn = getSiteLang() === 'en';
  const gameFilter = adminFilterGame.value;
  const statusFilter = adminFilterStatus.value;

  const filtered = allReports.filter((r) => {
    if (gameFilter !== 'all' && r.game_id !== gameFilter) return false;
    if (statusFilter !== 'all' && r.status !== statusFilter) return false;
    return true;
  });

  if (filtered.length === 0) {
    adminReportsList.innerHTML = `<div class="bento-card p-6 text-center text-zinc-400 font-bold">${escapeHtml(
      isEn ? 'No matching reports.' : 'لا توجد بلاغات مطابقة للفلتر.'
    )}</div>`;
    return;
  }

  adminReportsList.innerHTML = filtered
    .map((r) => {
      const imgs = Array.isArray(r.image_urls) ? r.image_urls : [];
      const imgsHtml = imgs.length
        ? `<div class="grid grid-cols-2 sm:grid-cols-5 gap-2">
            ${imgs.map((u) => `<img src="${escapeHtml(u)}" data-lightbox="${escapeHtml(u)}" class="rounded-lg border border-white/10 aspect-video object-cover cursor-pointer" />`).join('')}
          </div>`
        : '';

      return `
        <article class="bento-card p-5 space-y-4">
          <div class="flex flex-wrap items-start justify-between gap-3 border-b border-white/[0.08] pb-3">
            <div class="space-y-1">
              <div class="flex flex-wrap items-center gap-2 text-xs font-black">
                <span class="text-[var(--accent-secondary)]" dir="ltr">${escapeHtml(r.game_title || r.game_id)}</span>
                <span class="text-zinc-500">·</span>
                <span class="text-zinc-400" dir="ltr">${escapeHtml(r.user_email || '')}</span>
              </div>
              <h2 class="text-lg font-black text-white">${escapeHtml(r.title)}</h2>
            </div>

            <div class="flex items-center gap-2">
              <select data-status-select="${escapeHtml(r.id)}" class="ui-select text-xs py-1.5">
                <option value="قيد المراجعة" ${r.status === 'قيد المراجعة' ? 'selected' : ''}>قيد المراجعة</option>
                <option value="تم الحل" ${r.status === 'تم الحل' ? 'selected' : ''}>تم الحل</option>
                <option value="مغلق" ${r.status === 'مغلق' ? 'selected' : ''}>مغلق</option>
              </select>
              <button type="button" data-del-report="${escapeHtml(r.id)}" class="px-3 py-1.5 rounded-lg bg-red-500/10 hover:bg-red-500/20 border border-red-400/30 text-xs font-extrabold text-red-200 cursor-pointer">
                🗑️
              </button>
            </div>
          </div>

          <p class="text-sm text-zinc-200 whitespace-pre-wrap">${escapeHtml(r.description)}</p>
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
        alert(`${isEn ? 'Update failed:' : 'تعذر تحديث الحالة:'} ${error.message}`);
      } else {
        await fetchReports();
      }
    });
  });

  adminReportsList.querySelectorAll('button[data-del-report]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const id = btn.getAttribute('data-del-report');
      if (!confirm(isEn ? 'Delete this report permanently?' : 'هل تريد حذف هذا البلاغ نهائياً؟')) return;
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
    adminReportsList.innerHTML = `<div class="bento-card border-red-400/50 p-6 text-sm text-red-200 font-bold">${escapeHtml(error.message)}</div>`;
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
  await initShield();
  initFooter();
  const user = await initShell();

  if (!user || !isAdminUser(user)) {
    adminDenied.classList.remove('hidden');
    return;
  }

  const verified = await guardAdminEnvironment(user.email);
  if (!verified) return;

  currentAdmin = user;
  adminPanel.classList.remove('hidden');
  await loadGamesFilter();
  await fetchReports();
  subscribeReportMessages(() => {
    void fetchReports();
  });
}

init();
