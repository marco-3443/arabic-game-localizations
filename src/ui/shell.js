import { isAdminUser, supabase } from '../core/supabase.js';
import { initSiteTheme } from '../core/theme-engine.js';
import { renderBrandLogo } from './brand-logo.js';

const BASE = import.meta.env.BASE_URL;
export const PATREON_URL = 'https://www.patreon.com/cw/wessam_alghamdy63';

export function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

async function countOpenTickets(user, admin) {
  if (!user) return 0;
  try {
    let query = supabase.from('reports').select('id, status, admin_reply');
    if (!admin) {
      query = query.eq('user_id', user.id);
    }
    const { data: reports } = await query;
    if (!reports || reports.length === 0) return 0;

    const active = reports.filter((r) => r.status !== 'مغلق');
    if (admin) return active.length;

    const ids = active.map((r) => r.id);
    const { data: msgs } = await supabase
      .from('report_messages')
      .select('report_id, is_admin')
      .in('report_id', ids)
      .eq('is_admin', true);

    const repliedIds = new Set((msgs || []).map((m) => m.report_id));
    return active.filter((r) => Boolean(r.admin_reply) || repliedIds.has(r.id)).length;
  } catch {
    return 0;
  }
}

export function initFooter(footerId = 'siteFooter') {
  const footer = document.getElementById(footerId);
  if (!footer) return;

  const year = Math.max(2026, new Date().getFullYear());
  footer.className = 'border-t border-white/10 bg-[var(--bg-main)] py-6 text-sm sm:text-base text-white mt-auto';
  footer.innerHTML = `
    <div class="site-container flex flex-wrap items-center justify-between gap-5">
      <div class="flex flex-wrap items-center gap-4">
        ${renderBrandLogo({ href: BASE, compact: true })}
        <div class="hidden sm:block w-px h-9 bg-white/10" aria-hidden="true"></div>
        <div class="space-y-0.5">
          <div class="font-extrabold text-white">جميع الحقوق محفوظة © ${year} — منصة <span class="text-[var(--accent-primary)]">تعريب</span></div>
          <p class="text-xs sm:text-sm text-slate-300 font-semibold">
            تعريبات مجانية عالية الجودة للألعاب والبرامج بالذكاء الاصطناعي والهندسة العكسية.
          </p>
        </div>
      </div>
      <a
        href="${PATREON_URL}"
        target="_blank"
        rel="noopener noreferrer"
        class="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 text-rose-200 border border-rose-400/45 text-sm font-extrabold transition"
      >
        <span aria-hidden="true">❤️</span>
        <span>ادعمنا على Patreon</span>
      </a>
    </div>
  `;
}

export async function initShell(headerId = 'siteHeader') {
  void initSiteTheme();
  const header = document.getElementById(headerId);
  if (!header) return null;

  header.className = 'sticky top-0 z-30 border-b border-white/10 bg-[var(--bg-main)]/95 backdrop-blur-md';

  const currentPath = window.location.pathname;
  const isHome = currentPath === BASE || currentPath.endsWith('/index.html');
  const isMethodology = currentPath.endsWith('/methodology.html');
  const isSuggestions = currentPath.endsWith('/suggestions.html');
  const isReports = currentPath.endsWith('/reports.html');
  const isTickets = currentPath.endsWith('/tickets.html');
  const isAdminPage = currentPath.endsWith('/admin.html');
  const isSiteSettingsPage = currentPath.endsWith('/site-settings.html');

  const render = async (user) => {
    const admin = isAdminUser(user);
    const ticketCount = user ? await countOpenTickets(user, admin) : 0;

    const navLinkCls = (active) =>
      active
        ? 'inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-black bg-[var(--accent-primary)] text-[var(--accent-contrast)] whitespace-nowrap transition'
        : 'inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-bold text-slate-200 hover:bg-white/5 hover:text-white border border-transparent hover:border-white/10 whitespace-nowrap transition';

    const publicNavHtml = `
      <a href="${BASE}" class="${navLinkCls(isHome)}">🏠 المكتبة</a>
      <a href="${BASE}methodology.html" class="${navLinkCls(isMethodology)}">📖 منهجية التعريب</a>
      <a href="${BASE}suggestions.html" class="${navLinkCls(isSuggestions)}">💡 اقتراح لعبة</a>
      <a href="${BASE}reports.html" class="${navLinkCls(isReports)}">🛠️ الإبلاغ عن مشكلة</a>
    `;

    const userTicketsLink = user
      ? `<a href="${BASE}tickets.html" class="${navLinkCls(isTickets)}">
          <span>💬 تذاكري</span>
          ${
            ticketCount > 0
              ? `<span class="px-1.5 py-0.5 rounded-full text-xs font-black bg-[var(--accent-secondary)] text-[#09090b] leading-none">${ticketCount}</span>`
              : ''
          }
        </a>`
      : '';

    const adminSubBarHtml = admin
      ? `<div class="border-t border-white/10 bg-[var(--bg-card)]/90">
          <div class="site-container py-2 flex flex-wrap items-center justify-between gap-3">
            <div class="flex items-center gap-2 text-xs sm:text-sm font-black text-[var(--accent-primary)]">
              <span class="px-2.5 py-1 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-accent)]">👑 وضع الإدارة</span>
              <span class="text-slate-300 font-bold hidden sm:inline">أدوات التحكم الحصرية</span>
            </div>
            <div class="flex flex-wrap items-center gap-2">
              ${userTicketsLink}
              <a href="${BASE}admin.html" class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs sm:text-sm font-extrabold transition ${
                isAdminPage
                  ? 'bg-[var(--accent-secondary)] text-[#09090b]'
                  : 'bg-[var(--bg-elevated)] text-[var(--accent-primary)] border border-[var(--border-accent)] hover:bg-[var(--accent-primary)] hover:text-[var(--accent-contrast)]'
              }">
                <span>🛠️ إدارة البلاغات</span>
              </a>
              <a href="${BASE}site-settings.html" class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs sm:text-sm font-extrabold transition ${
                isSiteSettingsPage
                  ? 'bg-[var(--accent-primary)] text-[var(--accent-contrast)]'
                  : 'bg-[var(--bg-elevated)] text-[var(--accent-secondary)] border border-white/10 hover:border-[var(--accent-primary)] hover:text-white'
              }">
                <span>⚙️ إدارة الموقع</span>
              </a>
            </div>
          </div>
        </div>`
      : '';

    const patreonBtnHtml = `
      <a href="${PATREON_URL}" target="_blank" rel="noopener noreferrer" class="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-extrabold bg-rose-500/15 hover:bg-rose-500/25 text-rose-200 border border-rose-400/45 whitespace-nowrap transition">
        <span aria-hidden="true">❤️</span>
        <span>ادعمنا على Patreon</span>
      </a>
    `;

    const authActionsHtml = user
      ? `<div class="flex items-center gap-2 shrink-0">
          ${!admin ? userTicketsLink : ''}
          <a href="${BASE}auth.html" class="px-3 py-2 rounded-xl bg-[var(--bg-card)] border border-white/10 text-sm font-bold text-white hover:border-[var(--accent-secondary)] whitespace-nowrap transition" title="${escapeHtml(user.email)}">
            ${admin ? '👑 ' : ''}${escapeHtml(user.email)}
          </a>
          <button type="button" data-signout class="px-3 py-2 rounded-xl bg-red-500/15 hover:bg-red-500/25 border border-red-400/40 text-sm font-extrabold text-red-200 whitespace-nowrap transition cursor-pointer">
            خروج
          </button>
        </div>`
      : `<a href="${BASE}auth.html" class="btn-sky text-sm py-2 px-3.5 whitespace-nowrap">
          تسجيل الدخول / حسابي
        </a>`;

    header.innerHTML = `
      <div class="site-container py-3 flex flex-wrap items-center justify-between gap-3">
        <div class="order-1 shrink-0">
          ${renderBrandLogo({ href: BASE, compact: true })}
        </div>

        <div class="order-2 flex xl:hidden items-center gap-2">
          <button id="navMobileToggle" type="button" aria-label="القائمة" class="btn-ghost px-3 py-2 text-sm whitespace-nowrap">
            <span>☰</span>
            <span>القائمة</span>
          </button>
        </div>

        <nav class="order-2 hidden xl:flex items-center gap-1.5 min-w-0">
          ${publicNavHtml}
        </nav>

        <div class="order-3 w-full sm:w-auto flex flex-wrap items-center justify-between sm:justify-end gap-2 shrink-0">
          ${patreonBtnHtml}
          ${authActionsHtml}
        </div>
      </div>

      ${adminSubBarHtml}

      <div id="mobileNavDrawer" class="hidden xl:hidden border-t border-white/10 bg-[var(--bg-main)] px-4 py-3">
        <div class="site-container flex flex-col gap-1.5">
          ${publicNavHtml}
          ${!admin && user ? userTicketsLink : ''}
        </div>
      </div>
    `;

    const toggleBtn = document.getElementById('navMobileToggle');
    const drawer = document.getElementById('mobileNavDrawer');
    if (toggleBtn && drawer) {
      toggleBtn.addEventListener('click', () => {
        drawer.classList.toggle('hidden');
      });
    }

    header.querySelectorAll('[data-signout]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        await supabase.auth.signOut();
        window.location.reload();
      });
    });
  };

  const { data } = await supabase.auth.getSession();
  const initialUser = data?.session?.user ?? null;
  await render(initialUser);

  supabase.auth.onAuthStateChange((_event, session) => {
    void render(session?.user ?? null);
  });

  return initialUser;
}
