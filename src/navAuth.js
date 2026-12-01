import { supabase, isAdminUser } from './supabaseClient.js';

const BASE = import.meta.env.BASE_URL;

export function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export async function initNavbarAuth(containerId = 'navActions') {
  const host = document.getElementById(containerId);
  if (!host) return null;

  const render = (user) => {
    const admin = isAdminUser(user);
    const reportsHref = `${BASE}reports.html`;
    const authHref = `${BASE}auth.html`;
    const adminHref = `${BASE}admin.html`;

    host.innerHTML = `
      <a
        href="${reportsHref}"
        class="px-3 py-2 rounded-xl bg-card hover:bg-cardHover border border-slate-800 hover:border-amber-400/50 text-xs sm:text-sm font-bold text-slate-200 transition"
      >
        الإبلاغ عن مشكلة
      </a>
      ${
        admin
          ? `<a
              href="${adminHref}"
              class="px-3 py-2 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/50 text-xs sm:text-sm font-extrabold text-amber-300 transition flex items-center gap-1.5"
            >
              <span class="w-2 h-2 rounded-full bg-amber-400"></span>
              إدارة البلاغات
            </a>`
          : ''
      }
      ${
        user
          ? `<div class="flex items-center gap-2">
              <a
                href="${authHref}"
                class="px-3 py-2 rounded-xl bg-sky-400/10 border border-sky-400/30 text-xs font-bold text-sky-300 hover:bg-sky-400/20 transition max-w-[160px] truncate"
                title="${escapeHtml(user.email)}"
              >
                ${admin ? '👑 ' : ''}${escapeHtml(user.email)}
              </a>
              <button
                type="button"
                id="navSignOutBtn"
                class="px-3 py-2 rounded-xl bg-slate-800 hover:bg-red-500/20 border border-slate-700 hover:border-red-400/40 text-xs font-bold text-slate-300 hover:text-red-300 transition cursor-pointer"
              >
                خروج
              </button>
            </div>`
          : `<a
              href="${authHref}"
              class="px-3.5 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-amber-400 text-obsidian text-xs sm:text-sm font-extrabold hover:brightness-110 transition"
            >
              تسجيل الدخول / حسابي
            </a>`
      }
    `;

    const signOutBtn = document.getElementById('navSignOutBtn');
    if (signOutBtn) {
      signOutBtn.addEventListener('click', async () => {
        await supabase.auth.signOut();
        window.location.reload();
      });
    }
  };

  const { data } = await supabase.auth.getUser();
  render(data?.user ?? null);

  supabase.auth.onAuthStateChange((_event, session) => {
    render(session?.user ?? null);
  });

  return data?.user ?? null;
}
