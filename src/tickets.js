import './style.css';
import { supabase, isAdminUser } from './supabaseClient.js';
import { escapeHtml, initNavbarAuth } from './authNav.js';
import { initFooter } from './footer.js';
import {
  fetchMessagesGrouped,
  mountTicketChat,
  subscribeReportMessages,
} from './reportChat.js';

const BASE = import.meta.env.BASE_URL;

const ticketsLoginBox = document.getElementById('ticketsLoginBox');
const ticketsWorkspace = document.getElementById('ticketsWorkspace');
const ticketsCountBadge = document.getElementById('ticketsCountBadge');
const ticketsList = document.getElementById('ticketsList');
const ticketDetailPane = document.getElementById('ticketDetailPane');

const lightboxModal = document.getElementById('lightboxModal');
const lightboxImg = document.getElementById('lightboxImg');
const lightboxClose = document.getElementById('lightboxClose');

let currentUser = null;
let isAdmin = false;
let openTickets = [];
let messagesByReport = new Map();
let selectedTicketId = new URLSearchParams(window.location.search).get('id');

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

function renderSidebar() {
  ticketsCountBadge.textContent = String(openTickets.length);

  if (openTickets.length === 0) {
    ticketsList.innerHTML = `
      <div class="p-5 rounded-xl bg-obsidian/70 border border-slate-700 text-center text-sm sm:text-base text-[#e2e8f0] space-y-2">
        <p class="font-bold">لا توجد تذاكر مفتوحة حالياً.</p>
        <p class="text-sm text-[#cbd5e1]">تُفتح التذكرة تلقائياً بمجرد رد المطور على بلاغك.</p>
      </div>
    `;
    ticketDetailPane.innerHTML = `
      <div class="text-center py-14 space-y-4">
        <p class="text-base text-[#e2e8f0]">لا توجد تذاكر مفتوحة لعرضها حالياً.</p>
        <a href="${escapeHtml(`${BASE}reports.html`)}" class="inline-block px-6 py-2.5 rounded-xl text-base font-extrabold bg-amber-500 text-obsidian hover:brightness-110 transition">
          الانتقال إلى صفحة البلاغات
        </a>
      </div>
    `;
    return;
  }

  if (!selectedTicketId || !openTickets.some((t) => String(t.id) === String(selectedTicketId))) {
    selectedTicketId = String(openTickets[0].id);
  }

  ticketsList.innerHTML = openTickets
    .map((t) => {
      const active = String(t.id) === String(selectedTicketId);
      const msgs = messagesByReport.get(t.id) || [];
      return `
        <button
          type="button"
          data-ticket-id="${escapeHtml(t.id)}"
          class="w-full text-start p-3.5 rounded-xl border transition cursor-pointer ${
            active
              ? 'bg-sky-400/20 border-sky-400/60'
              : 'bg-obsidian/70 border-slate-700 hover:border-slate-500'
          }"
        >
          <div class="flex items-center justify-between gap-2">
            <span class="text-sm font-bold text-sky-300 truncate" dir="ltr">${escapeHtml(t.game_title || t.game_id)}</span>
            <span class="px-2.5 py-0.5 rounded-full text-xs font-bold border ${statusBadgeClass(t.status)} shrink-0">${escapeHtml(t.status || 'قيد المراجعة')}</span>
          </div>
          <div class="text-base font-extrabold text-[#f8fafc] truncate mt-1">${escapeHtml(t.title)}</div>
          <div class="flex items-center justify-between text-sm text-[#cbd5e1] mt-1.5">
            <span>${msgs.length} رسالة</span>
            <span>${new Date(t.created_at).toLocaleDateString('ar-SA')}</span>
          </div>
        </button>
      `;
    })
    .join('');

  ticketsList.querySelectorAll('button[data-ticket-id]').forEach((btn) => {
    btn.addEventListener('click', () => {
      selectedTicketId = btn.getAttribute('data-ticket-id');
      const nextUrl = `${window.location.pathname}?id=${encodeURIComponent(selectedTicketId)}`;
      window.history.replaceState(null, '', nextUrl);
      renderSidebar();
      renderActiveTicket();
    });
  });
}

function renderActiveTicket() {
  const ticket = openTickets.find((t) => String(t.id) === String(selectedTicketId));
  if (!ticket) return;

  const imgs = Array.isArray(ticket.image_urls) ? ticket.image_urls : [];
  const imgsHtml = imgs.length
    ? `<div class="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2">
        ${imgs
          .map(
            (u) =>
              `<img src="${escapeHtml(u)}" data-lightbox="${escapeHtml(u)}" class="rounded-lg border border-slate-700 aspect-video object-cover cursor-pointer hover:opacity-90" />`
          )
          .join('')}
      </div>`
    : '';

  ticketDetailPane.innerHTML = `
    <!-- Pinned Original Report (Preserved Intact) -->
    <div class="p-5 sm:p-6 rounded-2xl bg-obsidian/75 border border-amber-400/35 space-y-3">
      <div class="flex flex-wrap items-start justify-between gap-2">
        <div>
          <span class="inline-block px-2.5 py-1 rounded-md text-xs font-bold bg-amber-500/20 text-amber-200 border border-amber-400/40 mb-2">
            البلاغ الأصلي المثبت
          </span>
          <div class="text-sm font-bold text-sky-300" dir="ltr">${escapeHtml(ticket.game_title || ticket.game_id)}</div>
          <h3 class="text-xl font-extrabold text-[#f8fafc] mt-0.5">${escapeHtml(ticket.title)}</h3>
        </div>
        <span class="px-3.5 py-1 rounded-full text-sm font-bold border ${statusBadgeClass(ticket.status)}">${escapeHtml(ticket.status || 'قيد المراجعة')}</span>
      </div>
      <p class="text-base text-[#e2e8f0] leading-relaxed">${escapeHtml(ticket.description)}</p>
      ${imgsHtml}
      <div class="text-sm text-[#cbd5e1]">${new Date(ticket.created_at).toLocaleString('ar-SA')}</div>
    </div>

    <div id="activeTicketChatSlot"></div>
  `;

  ticketDetailPane.querySelectorAll('[data-lightbox]').forEach((img) => {
    img.addEventListener('click', () => openLightbox(img.getAttribute('data-lightbox')));
  });

  const chatSlot = document.getElementById('activeTicketChatSlot');
  mountTicketChat({
    container: chatSlot,
    report: ticket,
    messages: messagesByReport.get(ticket.id) || [],
    currentUser,
    isAdminView: isAdmin,
    onOpenLightbox: openLightbox,
    onMessageSent: loadTickets,
  });
}

async function loadTickets() {
  if (!currentUser) return;

  let query = supabase
    .from('reports')
    .select('*')
    .order('created_at', { ascending: false });

  if (!isAdmin) {
    query = query.eq('user_id', currentUser.id);
  }

  const { data: reports, error } = await query;
  if (error) {
    ticketDetailPane.innerHTML = `<div class="p-4 text-sm text-red-300">تعذر تحميل التذاكر: ${escapeHtml(error.message)}</div>`;
    return;
  }

  const all = reports || [];
  messagesByReport = await fetchMessagesGrouped(all.map((r) => r.id));

  if (isAdmin) {
    openTickets = all;
  } else {
    openTickets = all.filter((r) => {
      const msgs = messagesByReport.get(r.id) || [];
      return Boolean(r.admin_reply) || msgs.some((m) => Boolean(m.is_admin));
    });
  }

  renderSidebar();
  if (openTickets.length > 0) {
    renderActiveTicket();
  }
}

async function init() {
  initFooter();
  currentUser = await initNavbarAuth();
  if (!currentUser) {
    ticketsLoginBox.classList.remove('hidden');
    return;
  }

  isAdmin = isAdminUser(currentUser);
  ticketsWorkspace.classList.remove('hidden');
  await loadTickets();

  subscribeReportMessages(() => {
    void loadTickets();
  });
}

init();
