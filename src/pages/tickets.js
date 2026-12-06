import '../styles/platform.css';
import { supabase } from '../core/supabase.js';
import { getSiteLang, translateStatus } from '../lib/i18n.js';
import { escapeHtml, initFooter, initShell } from '../ui/layout.js';
import { fetchMessagesGrouped, mountTicketChat, subscribeReportMessages } from '../ui/ticket-chat.js';
import { initShield } from '../security/shield.js';

const ticketsLoadingBox = document.getElementById('ticketsLoadingBox');
const ticketsLoginBox = document.getElementById('ticketsLoginBox');
const ticketsWorkspace = document.getElementById('ticketsWorkspace');
const ticketsList = document.getElementById('ticketsList');
const ticketChatPanel = document.getElementById('ticketChatPanel');
const lightboxModal = document.getElementById('lightboxModal');
const lightboxImg = document.getElementById('lightboxImg');
const lightboxClose = document.getElementById('lightboxClose');

let currentUser = null;
let loadedReports = [];
let loadedMsgsMap = new Map();
let activeTicketId = null;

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

function renderActiveTicketChat() {
  const isEn = getSiteLang() === 'en';
  const report = loadedReports.find((r) => String(r.id) === String(activeTicketId)) || loadedReports[0];
  if (!report || !ticketChatPanel) {
    if (ticketChatPanel) {
      ticketChatPanel.innerHTML = `<div class="text-sm font-bold text-zinc-400 text-center py-8">${escapeHtml(
        isEn ? 'Select a ticket to view the conversation.' : 'اختر تذكرة لعرض المحادثة.'
      )}</div>`;
    }
    return;
  }

  const msgs = loadedMsgsMap.get(report.id) || [];
  const imgs = Array.isArray(report.image_urls) ? report.image_urls : [];

  ticketChatPanel.innerHTML = `
    <div class="space-y-4">
      <div class="border-b border-white/[0.08] pb-3 space-y-1">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <span class="text-xs font-black text-[var(--accent-secondary)]" dir="ltr">${escapeHtml(report.game_title || report.game_id)}</span>
          <span class="px-2.5 py-0.5 rounded-md text-xs font-black bg-[var(--bg-elevated)] border border-white/10 text-[var(--accent-primary)]">
            ${escapeHtml(translateStatus(report.status))}
          </span>
        </div>
        <h2 class="text-lg font-black text-white">${escapeHtml(report.title)}</h2>
        <p class="text-sm text-zinc-300 whitespace-pre-wrap">${escapeHtml(report.description)}</p>
        ${
          imgs.length
            ? `<div class="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2">
                ${imgs.map((u) => `<img src="${escapeHtml(u)}" data-ticket-img="${escapeHtml(u)}" class="rounded-lg border border-white/10 aspect-video object-cover cursor-pointer" />`).join('')}
              </div>`
            : ''
        }
      </div>
      <div id="activeTicketChatSlot"></div>
    </div>
  `;

  ticketChatPanel.querySelectorAll('img[data-ticket-img]').forEach((img) => {
    img.addEventListener('click', () => openLightbox(img.getAttribute('data-ticket-img')));
  });

  const slot = document.getElementById('activeTicketChatSlot');
  mountTicketChat({
    container: slot,
    report,
    initialMessages: msgs,
    currentUser,
    isAdmin: false,
    onOpenLightbox: openLightbox,
    onMessageSent: loadTickets,
  });
}

function renderTicketsList() {
  const isEn = getSiteLang() === 'en';
  if (loadedReports.length === 0) {
    ticketsWorkspace.classList.add('hidden');
    ticketsList.innerHTML = '';
    ticketsLoginBox.classList.remove('hidden');
    ticketsLoginBox.innerHTML = `
      <p class="text-base font-extrabold text-zinc-200">${escapeHtml(isEn ? 'You have no open tickets yet.' : 'لا توجد لديك تذاكر مفتوحة حالياً.')}</p>
      <a href="./reports.html" class="btn-primary text-sm">${escapeHtml(isEn ? '➕ Submit a Report' : '➕ إرسال بلاغ جديد')}</a>
    `;
    return;
  }

  ticketsWorkspace.classList.remove('hidden');
  ticketsList.innerHTML = loadedReports
    .map((r) => {
      const selected = String(r.id) === String(activeTicketId);
      const count = (loadedMsgsMap.get(r.id) || []).length;
      return `
        <button
          type="button"
          data-select-ticket="${escapeHtml(r.id)}"
          class="w-full text-start bento-card p-4 space-y-1.5 cursor-pointer ${
            selected ? 'border-[var(--accent-primary)] bg-[var(--bg-elevated)]' : 'hover:border-white/20'
          }"
        >
          <div class="flex items-center justify-between gap-2">
            <span class="text-xs font-black text-[var(--accent-secondary)] truncate" dir="ltr">${escapeHtml(r.game_title || r.game_id)}</span>
            <span class="text-[11px] font-black text-zinc-300">${escapeHtml(translateStatus(r.status))}</span>
          </div>
          <h3 class="text-sm font-black text-white truncate">${escapeHtml(r.title)}</h3>
          <div class="flex items-center justify-between text-[11px] text-zinc-400">
            <span>${new Date(r.created_at).toLocaleDateString(isEn ? 'en-US' : 'ar-SA')}</span>
            <span>💬 ${count}</span>
          </div>
        </button>
      `;
    })
    .join('');

  ticketsList.querySelectorAll('[data-select-ticket]').forEach((btn) => {
    btn.addEventListener('click', () => {
      activeTicketId = btn.getAttribute('data-select-ticket');
      renderTicketsList();
      renderActiveTicketChat();
    });
  });

  renderActiveTicketChat();
}

async function loadTickets() {
  if (!currentUser || !ticketsList) return;

  try {
    const { data, error } = await supabase
      .from('reports')
      .select('*')
      .eq('user_id', currentUser.id)
      .order('created_at', { ascending: false });

    if (error) {
      ticketsList.innerHTML = `<div class="bento-card p-6 text-red-300 font-bold">${escapeHtml(error.message)}</div>`;
      return;
    }

    loadedReports = Array.isArray(data) ? data : [];
    loadedMsgsMap = await fetchMessagesGrouped(loadedReports.map((r) => r.id));

    if (loadedReports.length > 0 && !loadedReports.some((r) => String(r.id) === String(activeTicketId))) {
      activeTicketId = String(loadedReports[0].id);
    }
    if (loadedReports.length === 0) {
      activeTicketId = null;
    }

    renderTicketsList();
  } catch (err) {
    ticketsList.innerHTML = `<div class="bento-card p-6 text-red-300 font-bold">${escapeHtml(err?.message || 'Unknown error')}</div>`;
  }
}

async function init() {
  void initShield();
  initFooter();

  window.addEventListener('agl:lang-updated', () => {
    if (currentUser) renderTicketsList();
  });

  try {
    currentUser = await initShell();
  } finally {
    ticketsLoadingBox?.classList.add('hidden');
  }

  if (!currentUser) {
    ticketsLoginBox?.classList.remove('hidden');
    return;
  }

  await loadTickets();
  subscribeReportMessages(() => {
    void loadTickets();
  });
}

init();
