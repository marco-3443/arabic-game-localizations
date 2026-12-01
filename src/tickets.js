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
  if (status === 'تم الحل') return 'bg-emerald-500 text-[#060911]';
  if (status === 'مغلق') return 'bg-slate-600 text-white';
  return 'bg-[#fbbf24] text-[#060911]';
}

function renderSidebar() {
  ticketsCountBadge.textContent = String(openTickets.length);

  if (openTickets.length === 0) {
    ticketsList.innerHTML = `
      <div class="p-4 rounded-xl bg-[#060911] border border-[#1e293b] text-center text-sm sm:text-base text-white space-y-1.5">
        <p class="font-extrabold">لا توجد تذاكر مفتوحة حالياً.</p>
        <p class="text-sm text-slate-300">تُفتح التذكرة تلقائياً بمجرد رد المطور على بلاغك.</p>
      </div>
    `;
    ticketDetailPane.innerHTML = `
      <div class="text-center py-12 space-y-4">
        <p class="text-base text-white font-bold">لا توجد تذاكر مفتوحة لعرضها حالياً.</p>
        <a href="${escapeHtml(`${BASE}reports.html`)}" class="btn-gold">الانتقال إلى صفحة البلاغات</a>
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
              ? 'bg-[#060911] border-[#fbbf24]'
              : 'bg-[#060911] border-[#1e293b] hover:border-[#38bdf8]'
          }"
        >
          <div class="flex items-center justify-between gap-2">
            <span class="text-xs sm:text-sm font-extrabold text-[#38bdf8] truncate" dir="ltr">${escapeHtml(t.game_title || t.game_id)}</span>
            <span class="px-2 py-0.5 rounded-lg text-xs font-black ${statusBadgeClass(t.status)} shrink-0">${escapeHtml(t.status || 'قيد المراجعة')}</span>
          </div>
          <div class="text-base font-black text-white truncate mt-1">${escapeHtml(t.title)}</div>
          <div class="flex items-center justify-between text-xs sm:text-sm text-slate-300 mt-1.5 font-semibold">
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
              `<img src="${escapeHtml(u)}" data-lightbox="${escapeHtml(u)}" class="rounded-lg border border-[#1e293b] aspect-video object-cover cursor-pointer hover:opacity-90" />`
          )
          .join('')}
      </div>`
    : '';

  ticketDetailPane.innerHTML = `
    <div class="p-4 sm:p-5 rounded-xl bg-[#060911] border border-[#fbbf24]/50 space-y-3">
      <div class="flex flex-wrap items-start justify-between gap-2">
        <div>
          <span class="inline-block px-2.5 py-0.5 rounded-lg text-xs font-black bg-[#fbbf24] text-[#060911] mb-1.5">
            البلاغ الأصلي المثبت
          </span>
          <div class="text-sm font-extrabold text-[#38bdf8]" dir="ltr">${escapeHtml(ticket.game_title || ticket.game_id)}</div>
          <h2 class="text-xl font-black text-white mt-0.5">${escapeHtml(ticket.title)}</h2>
        </div>
        <span class="px-3 py-1 rounded-lg text-xs sm:text-sm font-black ${statusBadgeClass(ticket.status)}">${escapeHtml(ticket.status || 'قيد المراجعة')}</span>
      </div>
      <p class="text-base text-white">${escapeHtml(ticket.description)}</p>
      ${imgsHtml}
      <div class="text-xs sm:text-sm text-slate-300 font-semibold">${new Date(ticket.created_at).toLocaleString('ar-SA')}</div>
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
    onMessageSent: refreshTickets,
  });
}

async function refreshTickets() {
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
    ticketDetailPane.innerHTML = `<div class="p-5 text-red-200 font-bold text-base">تعذر جلب التذاكر: ${escapeHtml(error.message)}</div>`;
    return;
  }

  const allReports = reports || [];
  messagesByReport = await fetchMessagesGrouped(allReports.map((r) => r.id));

  openTickets = allReports.filter((r) => {
    if (isAdmin) return r.status !== 'مغلق';
    const msgs = messagesByReport.get(r.id) || [];
    const hasDevReply = Boolean(r.admin_reply) || msgs.some((m) => Boolean(m.is_admin));
    return hasDevReply;
  });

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
  await refreshTickets();

  subscribeReportMessages(() => {
    void refreshTickets();
  });
}

init();
