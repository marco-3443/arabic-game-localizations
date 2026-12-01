import { supabase, isAdminUser } from './supabaseClient.js';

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

export async function initNavbarAuth(headerId = 'siteHeader') {
  const header = document.getElementById(headerId);
  if (!header) return null;

  header.className = 'sticky top-0 z-30 border-b border-white/10 bg-[#080a0f]/85 backdrop-blur-md';

  const currentPath = window.location.pathname;
  const isHome = currentPath === BASE || currentPath.endsWith('/index.html');
  const isReports = currentPath.endsWith('/reports.html');
  const isTickets = currentPath.endsWith('/tickets.html');
  const isAdminPage = currentPath.endsWith('/admin.html');

  const render = async (user) => {
    const admin = isAdminUser(user);
    const homeHref = `${BASE}`;
    const reportsHref = `${BASE}reports.html`;
    const ticketsHref = `${BASE}tickets.html`;
    const authHref = `${BASE}auth.html`;
    const adminHref = `${BASE}admin.html`;

    const ticketCount = user ? await countOpenTickets(user, admin) : 0;

    const navLinksHtml = `
      <a href="${homeHref}" class="px-3 py-2 rounded-xl text-xs sm:text-sm font-bold transition ${
        isHome ? 'bg-white/10 text-white border border-white/15' : 'text-slate-300 hover:text-white hover:bg-white/5'
      }">
        🏠 الرئيسية
      </a>
      <a href="${reportsHref}" class="px-3 py-2 rounded-xl text-xs sm:text-sm font-bold transition ${
        isReports ? 'bg-sky-400/15 text-sky-300 border border-sky-400/35' : 'text-slate-300 hover:text-sky-300 hover:bg-white/5'
      }">
        🛠️ الإبلاغ عن مشكلة
      </a>
      ${
        user
          ? `<a href="${ticketsHref}" class="px-3 py-2 rounded-xl text-xs sm:text-sm font-bold transition flex items-center gap-1.5 ${
              isTickets ? 'bg-sky-400/15 text-sky-300 border border-sky-400/35' : 'text-slate-300 hover:text-sky-300 hover:bg-white/5'
            }">
              <span>💬 تذاكري</span>
              ${
                ticketCount > 0
                  ? `<span class="px-1.5 py-0.5 rounded-full text-[10px] font-extrabold bg-sky-400 text-[#080a0f] leading-none">${ticketCount}</span>`
                  : ''
              }
            </a>`
          : ''
      }
      ${
        admin
          ? `<a href="${adminHref}" class="px-3 py-2 rounded-xl text-xs sm:text-sm font-extrabold transition flex items-center gap-1.5 ${
              isAdminPage
                ? 'bg-amber-500/25 text-amber-200 border border-amber-400/60'
                : 'bg-amber-500/15 text-amber-300 border border-amber-400/40 hover:bg-amber-500/25'
            }">
              <span class="w-2 h-2 rounded-full bg-amber-400"></span>
              إدارة البلاغات
            </a>`
          : ''
      }
      <a href="${PATREON_URL}" target="_blank" rel="noopener noreferrer" class="px-3 py-2 rounded-xl text-xs sm:text-sm font-bold bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 border border-rose-400/35 transition flex items-center gap-1.5">
        <span aria-hidden="true">❤️</span>
        <span>ادعمنا على Patreon</span>
      </a>
    `;

    const authActionsHtml = user
      ? `<div class="flex items-center gap-2">
          <a href="${authHref}" class="px-3 py-2 rounded-xl bg-white/5 border border-white/10 text-xs font-bold text-slate-200 hover:border-sky-400/40 transition max-w-[160px] truncate" title="${escapeHtml(user.email)}">
            ${admin ? '👑 ' : ''}${escapeHtml(user.email)}
          </a>
          <button type="button" data-signout class="px-3 py-2 rounded-xl bg-red-500/10 hover:bg-red-500/20 border border-red-400/25 text-xs font-bold text-red-300 transition cursor-pointer">
            خروج
          </button>
        </div>`
      : `<a href="${authHref}" class="btn-gold text-xs sm:text-sm py-2 px-4">
          تسجيل الدخول / حسابي
        </a>`;

    header.innerHTML = `
      <div class="max-w-[1700px] w-[94%] mx-auto py-3.5 flex items-center justify-between gap-4">
        <a href="${homeHref}" class="flex items-center gap-3.5 group">
          <span class="w-11 h-11 rounded-xl border border-white/10 bg-white/[0.03] group-hover:border-amber-400/60 transition grid place-items-center shrink-0">
            <svg viewBox="0 0 40 40" width="28" height="28" fill="none" aria-hidden="true">
              <polygon points="20,2.5 35,11.2 35,28.8 20,37.5 5,28.8 5,11.2" stroke="#38bdf8" stroke-opacity="0.7" stroke-width="1.6" />
              <path d="M12.5 23.5H25.5C27.4 23.5 28.5 22.3 28.5 20.6C28.5 18.8 27.1 17.5 25.1 17.5C22.9 17.5 20.6 19.2 19.2 23.5M14.5 23.5V26.2C14.5 27.7 13.4 28.8 11.8 28.8C10.5 28.8 9.6 28 9.6 26.8" stroke="#f59e0b" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" />
              <circle cx="24.5" cy="12.5" r="1.5" fill="#f59e0b" />
            </svg>
          </span>
          <div>
            <h1 class="text-base sm:text-lg font-extrabold tracking-tight text-white group-hover:text-amber-300 transition">تعريبات الألعاب العربية</h1>
            <p class="text-xs text-slate-400">بإشراف <span class="text-slate-300 font-semibold">wessam alghamdy63</span></p>
          </div>
        </a>

        <nav class="hidden xl:flex items-center gap-2">
          ${navLinksHtml}
          <div class="h-5 w-px bg-white/10 mx-1"></div>
          ${authActionsHtml}
        </nav>

        <div class="flex xl:hidden items-center gap-2">
          <button id="navMobileToggle" type="button" aria-label="القائمة" class="btn-ghost px-3 py-2">
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M4 6h16M4 12h16M4 18h16"/>
            </svg>
          </button>
        </div>
      </div>

      <div id="mobileNavDrawer" class="hidden xl:hidden border-t border-white/10 bg-[#080a0f]/95 backdrop-blur-xl px-4 py-4 space-y-3">
        <div class="flex flex-col gap-1.5">
          ${navLinksHtml}
        </div>
        <div class="pt-3 border-t border-white/10 flex flex-wrap items-center justify-between gap-2">
          ${authActionsHtml}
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

  const { data } = await supabase.auth.getUser();
  await render(data?.user ?? null);

  supabase.auth.onAuthStateChange((_event, session) => {
    void render(session?.user ?? null);
  });

  return data?.user ?? null;
}
