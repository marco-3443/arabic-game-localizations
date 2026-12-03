import '../styles/theme.css';
import { supabase } from '../core/supabase.js';
import { escapeHtml, initFooter, initShell } from '../ui/shell.js';
import {
  fetchMessagesGrouped,
  mountTicketChat,
  subscribeReportMessages,
} from '../ui/ticket-chat.js';
import { initShield } from '../security/shield.js';

const ticketsLoginBox = document.getElementById('ticketsLoginBox');
const ticketsSection = document.getElementById('ticketsSection');
const ticketsList = document.getElementById('ticketsList');

const lightboxModal = document.getElementById('lightboxModal');
const lightboxImg = document.getElementById('lightboxImg');
const lightboxClose = document.getElementById('lightboxClose');

let currentUser = null;

function openLightbox(src) {
  lightboxImg.src = src;
  lightboxModal.classList.remove('hidden');
  lightboxModal.classList.add('flex');
}

lightboxClose.addEventListener('click', () => {
  lightboxModal.classList.add('hidden');
  lightboxModal.classList.remove('flex');
});
lightboxModal.addEventListener('click', (e) => {
  if (e.target === lightboxModal) {
    lightboxModal.classList.add('hidden');
    lightboxModal.classList.remove('flex');
  }
});

async function loadTickets() {
  if (!currentUser) return;
  const { data, error } = await supabase
    .from('reports')
    .select('*')
    .eq('user_id', currentUser.id)
    .order('created_at', { ascending: false });

  if (error) {
    ticketsList.innerHTML = `<div class="surface-card rounded-2xl p-6 text-red-300 font-bold">تعذر جلب التذاكر: ${escapeHtml(error.message)}</div>`;
    return;
  }

  const reports = data || [];
  if (reports.length === 0) {
    ticketsList.innerHTML = '<div class="surface-card rounded-2xl p-8 text-center text-slate-300 font-bold">لا توجد تذاكر مفتوحة حالياً.</div>';
    return;
  }

  const msgsMap = await fetchMessagesGrouped(reports.map((r) => r.id));

  ticketsList.innerHTML = reports
    .map(
      (r) => `
      <article class="surface-card rounded-2xl p-5 space-y-3" data-ticket-id="${escapeHtml(r.id)}">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div>
            <span class="text-xs font-black text-[var(--accent-secondary)]" dir="ltr">${escapeHtml(r.game_title || r.game_id)}</span>
            <h2 class="text-xl font-black text-white">${escapeHtml(r.title)}</h2>
          </div>
          <span class="px-3 py-1 rounded-lg text-xs font-black bg-[var(--bg-elevated)] border border-white/10 text-[var(--accent-primary)]">
            ${escapeHtml(r.status)}
          </span>
        </div>
        <p class="text-sm text-slate-200 whitespace-pre-wrap">${escapeHtml(r.description)}</p>
        <div data-chat-slot="${escapeHtml(r.id)}"></div>
      </article>
    `
    )
    .join('');

  for (const r of reports) {
    const slot = ticketsList.querySelector(`[data-chat-slot="${CSS.escape(r.id)}"]`);
    if (slot) {
      mountTicketChat({
        container: slot,
        report: r,
        initialMessages: msgsMap.get(r.id) || [],
        currentUser,
        isAdmin: false,
        onOpenLightbox: openLightbox,
        onMessageSent: loadTickets,
      });
    }
  }
}

async function init() {
  initFooter();
  await initShield();
  currentUser = await initShell();
  if (!currentUser) {
    ticketsLoginBox.classList.remove('hidden');
    return;
  }
  ticketsSection.classList.remove('hidden');
  await loadTickets();
  subscribeReportMessages(() => {
    void loadTickets();
  });
}

init();
