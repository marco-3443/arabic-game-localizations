import { supabase, isAdminUser } from './supabase.js';
import { initSiteTheme } from './theme-loader.js';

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

  const year = new Date().getFullYear();
  footer.className = 'border-t border-[var(--border-subtle)] bg-[var(--bg-main)] py-5 text-sm sm:text-base text-white mt-auto';
  footer.innerHTML = `
    <div class="site-container flex flex-wrap items-center justify-between gap-4">
      <div class="space-y-1">
        <div class="font-extrabold text-white">منصة <span class="text-[var(--accent-primary)]">تعريب</span> © ${year} — <span class="text-[var(--accent-secondary)]">wessam alghamdy63</span></div>
        <p class="text-sm text-slate-200 font-semibold">
          منصة تعريب لتعريب الألعاب والبرامج بالذكاء الاصطناعي والهندسة العكسية مجاناً — تابع موقعنا الرسمي دائماً للحصول على أحدث التحديثات.
        </p>
      </div>
      <a
        href="${PATREON_URL}"
        target="_blank"
        rel="noopener noreferrer"
        class="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 text-rose-200 border border-rose-400/50 text-sm sm:text-base font-extrabold transition"
      >
        <span aria-hidden="true">❤️</span>
        <span>ادعمنا على Patreon</span>
      </a>
    </div>
  `;
}

export async function initNavbarAuth(headerId = 'siteHeader') {
  void initSiteTheme();
  const header = document.getElementById(headerId);
  if (!header) return null;

  header.className = 'sticky top-0 z-30 border-b border-[var(--border-subtle)] bg-[var(--bg-main)]/95 backdrop-blur-md';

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
    const homeHref = `${BASE}`;
    const methodologyHref = `${BASE}methodology.html`;
    const suggestionsHref = `${BASE}suggestions.html`;
    const reportsHref = `${BASE}reports.html`;
    const ticketsHref = `${BASE}tickets.html`;
    const authHref = `${BASE}auth.html`;
    const adminHref = `${BASE}admin.html`;
    const siteSettingsHref = `${BASE}site-settings.html`;

    const ticketCount = user ? await countOpenTickets(user, admin) : 0;

    const navLinkCls = (active) =>
      active
        ? 'inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-extrabold bg-[var(--accent-primary)] text-[var(--accent-contrast)] whitespace-nowrap transition'
        : 'inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-bold text-white hover:bg-[var(--bg-card)] hover:text-[var(--accent-secondary)] border border-transparent hover:border-[var(--border-subtle)] whitespace-nowrap transition';

    const navTabsHtml = `
      <a href="${homeHref}" class="${navLinkCls(isHome)}">🏠 الرئيسية</a>
      <a href="${methodologyHref}" class="${navLinkCls(isMethodology)}">📖 منهجية التعريب</a>
      <a href="${suggestionsHref}" class="${navLinkCls(isSuggestions)}">💡 اقتراح مشروع</a>
      <a href="${reportsHref}" class="${navLinkCls(isReports)}">🛠️ الإبلاغ عن مشكلة</a>
      ${
        user
          ? `<a href="${ticketsHref}" class="${navLinkCls(isTickets)}">
              <span>💬 تذاكري</span>
              ${
                ticketCount > 0
                  ? `<span class="px-1.5 py-0.5 rounded-full text-xs font-black bg-[var(--accent-secondary)] text-[#09090b] leading-none">${ticketCount}</span>`
                  : ''
              }
            </a>`
          : ''
      }
      ${
        admin
          ? `<a href="${adminHref}" class="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-extrabold whitespace-nowrap transition ${
              isAdminPage
                ? 'bg-[var(--accent-secondary)] text-[#09090b]'
                : 'bg-[var(--bg-card)] text-[var(--accent-primary)] border border-[var(--border-accent)] hover:bg-[var(--accent-primary)] hover:text-[var(--accent-contrast)]'
            }">
              <span>🛠️ إدارة البلاغات</span>
            </a>
            <a href="${siteSettingsHref}" class="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-extrabold whitespace-nowrap transition ${
              isSiteSettingsPage
                ? 'bg-[var(--accent-primary)] text-[var(--accent-contrast)]'
                : 'bg-[var(--bg-card)] text-[var(--accent-secondary)] border border-[var(--border-subtle)] hover:border-[var(--accent-primary)] hover:text-white'
            }">
              <span>⚙️ إدارة الموقع</span>
            </a>`
          : ''
      }
    `;

    const patreonBtnHtml = `
      <a href="${PATREON_URL}" target="_blank" rel="noopener noreferrer" class="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-extrabold bg-rose-500/20 hover:bg-rose-500/30 text-rose-200 border border-rose-400/50 whitespace-nowrap transition">
        <span aria-hidden="true">❤️</span>
        <span>ادعمنا على Patreon</span>
      </a>
    `;

    const authActionsHtml = user
      ? `<div class="flex items-center gap-1.5 shrink-0">
          <a href="${authHref}" class="px-3 py-2 rounded-xl bg-[var(--bg-card)] border border-[var(--border-subtle)] text-sm font-bold text-white hover:border-[var(--accent-secondary)] whitespace-nowrap transition" title="${escapeHtml(user.email)}">
            ${admin ? '👑 ' : ''}${escapeHtml(user.email)}
          </a>
          <button type="button" data-signout class="px-3 py-2 rounded-xl bg-red-500/15 hover:bg-red-500/25 border border-red-400/40 text-sm font-extrabold text-red-200 whitespace-nowrap transition cursor-pointer">
            خروج
          </button>
        </div>`
      : `<a href="${authHref}" class="btn-sky text-sm py-2 px-3.5 whitespace-nowrap">
          تسجيل الدخول / حسابي
        </a>`;

    header.innerHTML = `
      <div class="site-container py-3 flex flex-wrap items-center justify-between gap-2">
        <a href="${homeHref}" class="order-1 flex items-center gap-2.5 group shrink-0">
          <span class="w-10 h-10 rounded-xl border border-[var(--border-accent)] bg-[var(--bg-card)] group-hover:border-[var(--accent-primary)] transition grid place-items-center shrink-0">
            <svg viewBox="0 0 40 40" width="24" height="24" fill="none" aria-hidden="true">
              <polygon points="20,2.5 35,11.2 35,28.8 20,37.5 5,28.8 5,11.2" stroke="var(--accent-primary)" stroke-width="2" />
              <path d="M12.5 23.5H25.5C27.4 23.5 28.5 22.3 28.5 20.6C28.5 18.8 27.1 17.5 25.1 17.5C22.9 17.5 20.6 19.2 19.2 23.5M14.5 23.5V26.2C14.5 27.7 13.4 28.8 11.8 28.8C10.5 28.8 9.6 28 9.6 26.8" stroke="var(--accent-secondary)" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" />
            </svg>
          </span>
          <div class="whitespace-nowrap">
            <div class="text-base sm:text-lg font-black tracking-tight text-white group-hover:text-[var(--accent-primary)] transition">تعريب</div>
            <div class="text-xs font-bold text-[var(--accent-secondary)]">wessam alghamdy63</div>
          </div>
        </a>

        <div class="order-2 flex min-[1440px]:hidden items-center gap-2">
          <button id="navMobileToggle" type="button" aria-label="القائمة" class="btn-ghost px-3 py-2 text-sm whitespace-nowrap">
            <span>☰</span>
            <span>القائمة</span>
          </button>
        </div>

        <nav class="order-2 hidden min-[1440px]:flex items-center gap-1 min-w-0">
          ${navTabsHtml}
        </nav>

        <div class="order-3 w-full sm:w-auto flex flex-wrap items-center justify-between sm:justify-end gap-2 shrink-0">
          ${patreonBtnHtml}
          ${authActionsHtml}
        </div>
      </div>

      <div id="mobileNavDrawer" class="hidden min-[1440px]:hidden border-t border-[var(--border-subtle)] bg-[var(--bg-main)] px-4 py-3">
        <div class="site-container flex flex-col gap-1.5">
          ${navTabsHtml}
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
