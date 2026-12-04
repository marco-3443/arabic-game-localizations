import '../styles/theme.css';
import { supabase } from '../core/supabase.js';
import { getSiteLang, t, translateStatus } from '../lib/i18n.js';
import { escapeHtml, initFooter, initShell } from '../ui/shell.js';
import {
  fetchMessagesGrouped,
  mountTicketChat,
  subscribeReportMessages,
} from '../ui/ticket-chat.js';
import { initShield } from '../security/shield.js';

const ticketsLoadingBox = document.getElementById('ticketsLoadingBox');
const ticketsLoginBox = document.getElementById('ticketsLoginBox');
const ticketsSection = document.getElementById('ticketsSection');
const ticketsList = document.getElementById('ticketsList');
const ticketChatPanel = document.getElementById('ticketChatPanel');

const lightboxModal = document.getElementById('lightboxModal');
const lightboxImg = document.getElementById('lightboxImg');
const lightboxClose = document.getElementById('lightboxClose');

let currentUser = null;
let loadedReports = [];
let loadedMsgsMap = new Map();
let activeTicketId = null;

function openLightbox(src) {
  if (!lightboxModal || !lightboxImg) return;
  lightboxImg.src = src;
  lightboxModal.classList.remove('hidden');
  lightboxModal.classList.add('flex');
}

lightboxClose?.addEventListener('click', () => {
  lightboxModal?.classList.add('hidden');
  lightboxModal?.classList.remove('flex');
});

lightboxModal?.addEventListener('click', (e) => {
  if (e.target === lightboxModal) {
    lightboxModal.classList.add('hidden');
    lightboxModal.classList.remove('flex');
  }
});

function formatDateLabel(dateValue) {
  if (!dateValue) return '—';
  const parsed = new Date(dateValue);
  if (Number.isNaN(parsed.getTime())) return String(dateValue);
  return parsed.toLocaleDateString(getSiteLang() === 'en' ? 'en-US' : 'ar-SA', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

function getStatusBadgeClass(status) {
  if (status === 'مغلق' || status === 'تم الحل') {
    return 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30';
  }
  if (status === 'قيد المراجعة' || status === 'تم الرد') {
    return 'bg-[var(--accent-primary)]/15 text-[var(--accent-secondary)] border-[var(--border-accent)]';
  }
  return 'bg-[var(--bg-elevated)] text-slate-200 border-white/10';
}

function renderActiveTicketChat() {
  if (!ticketChatPanel) return;

  const report = loadedReports.find((r) => String(r.id) === String(activeTicketId));
  if (!report) {
    ticketChatPanel.innerHTML = `
      <div class="py-12 text-center space-y-2">
        <div class="text-3xl" aria-hidden="true">💬</div>
        <h2 class="text-lg font-black text-white">${escapeHtml(t('tkt_choose_title'))}</h2>
        <p class="text-sm text-slate-400 font-bold">
          ${escapeHtml(t('tkt_choose_desc'))}
        </p>
      </div>
    `;
    return;
  }

  const msgs = loadedMsgsMap.get(report.id) || [];
  const updatedLabel = formatDateLabel(report.updated_at || report.created_at);

  ticketChatPanel.innerHTML = `
    <div class="space-y-4">
      <div class="pb-4 border-b border-white/[0.07] space-y-2">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <span class="text-xs font-black text-[var(--accent-secondary)]" dir="ltr">
            ${escapeHtml(report.game_title || report.game_id || 'General')}
          </span>
          <span class="px-3 py-1 rounded-lg text-xs font-black border ${getStatusBadgeClass(report.status)}">
            ${escapeHtml(translateStatus(report.status || 'مفتوح'))}
          </span>
        </div>
        <h2 class="text-xl font-black text-white">${escapeHtml(report.title)}</h2>
        <div class="text-xs font-bold text-slate-400">${escapeHtml(t('tkt_last_update'))} ${escapeHtml(updatedLabel)}</div>
        <p class="text-sm text-slate-200 whitespace-pre-wrap rounded-xl bg-[#08090d] border border-white/[0.07] p-3.5">
          ${escapeHtml(report.description)}
        </p>
      </div>

      <div id="activeTicketChatMount"></div>
    </div>
  `;

  const mountEl = document.getElementById('activeTicketChatMount');
  if (mountEl) {
    mountTicketChat({
      container: mountEl,
      report,
      initialMessages: msgs,
      currentUser,
      isAdmin: false,
      onOpenLightbox: openLightbox,
      onMessageSent: loadTickets,
    });
  }
}

function renderTicketsList() {
  if (!ticketsList) return;

  if (loadedReports.length === 0) {
    ticketsList.innerHTML = `
      <div class="surface-card rounded-2xl p-8 text-center space-y-3">
        <div class="text-2xl" aria-hidden="true">📭</div>
        <div class="text-base font-extrabold text-white">${escapeHtml(t('tkt_empty'))}</div>
        <p class="text-xs sm:text-sm text-slate-400 font-bold">
          ${escapeHtml(t('tkt_empty_desc'))}
        </p>
        <div class="pt-1">
          <a href="./reports.html" class="btn-sky text-sm">${escapeHtml(t('tkt_new_report_btn'))}</a>
        </div>
      </div>
    `;
    renderActiveTicketChat();
    return;
  }

  ticketsList.innerHTML = loadedReports
    .map((r) => {
      const isSelected = String(r.id) === String(activeTicketId);
      const msgsCount = (loadedMsgsMap.get(r.id) || []).length;
      const dateStr = formatDateLabel(r.updated_at || r.created_at);

      return `
        <button
          type="button"
          data-select-ticket="${escapeHtml(r.id)}"
          class="w-full text-start surface-card rounded-2xl p-4 space-y-2.5 transition cursor-pointer ${
            isSelected
              ? 'border-[var(--accent-primary)] ring-1 ring-[var(--accent-primary)] bg-[var(--bg-elevated)]'
              : 'hover:border-[var(--border-accent)]'
          }"
        >
          <div class="flex items-start justify-between gap-2">
            <div class="min-w-0">
              <div class="text-xs font-black text-[var(--accent-secondary)] truncate" dir="ltr">
                ${escapeHtml(r.game_title || r.game_id || 'General')}
              </div>
              <h3 class="text-base font-black text-white truncate mt-0.5">${escapeHtml(r.title)}</h3>
            </div>
            <span class="px-2.5 py-1 rounded-lg text-[11px] font-black border shrink-0 ${getStatusBadgeClass(r.status)}">
              ${escapeHtml(translateStatus(r.status || 'مفتوح'))}
            </span>
          </div>

          <div class="flex items-center justify-between gap-2 pt-2 border-t border-white/[0.07] text-xs font-bold text-slate-400">
            <span>${escapeHtml(t('tkt_last_update'))} ${escapeHtml(dateStr)}</span>
            <span class="text-slate-300">💬 ${msgsCount} ${escapeHtml(t('tkt_messages_count'))}</span>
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
      ticketsList.innerHTML = `<div class="surface-card rounded-2xl p-6 text-red-300 font-bold">${escapeHtml(error.message)}</div>`;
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
    ticketsList.innerHTML = `<div class="surface-card rounded-2xl p-6 text-red-300 font-bold">${escapeHtml(err?.message || 'Unknown error')}</div>`;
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

  ticketsSection?.classList.remove('hidden');
  await loadTickets();
  subscribeReportMessages(() => {
    void loadTickets();
  });
}

init();
