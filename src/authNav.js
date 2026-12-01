import { supabase, isAdminUser } from './supabaseClient';

const BASE = import.meta.env.BASE_URL;

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export async function initAuthNav(containerId = 'navActions') {
  const host = document.getElementById(containerId);
  if (!host) return null;

  const render = (user) => {
    const admin = isAdminUser(user);
    const reportsLink = `
      <a href="${BASE}reports.html" class="px-3 py-2 rounded-xl border border-slate-800 bg-card hover:bg-cardHover hover:border-sky-400/40 text-xs sm:text-sm font-bold text-slate-200 transition">
        الإبلاغ عن مشكلة
      </a>
    `;

    if (!user) {
      host.innerHTML = `
        ${reportsLink}
        <a href="${BASE}auth.html" class="px-3.5 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-amber-400 text-obsidian text-xs sm:text-sm font-extrabold hover:brightness-110 transition">
          تسجيل الدخول / حسابي
        </a>
      `;
      return;
    }

    const adminBtn = admin
      ? `<a href="${BASE}admin.html" class="px-3 py-2 rounded-xl bg-amber-500/15 border border-amber-400/40 text-amber-300 text-xs sm:text-sm font-bold hover:bg-amber-500/25 transition">
           إدارة البلاغات
         </a>`
      : '';

    const badge = admin
      ? `<span class="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-amber-500/20 text-amber-300 border border-amber-400/40">المدير</span>`
      : '';

    host.innerHTML = `
      ${reportsLink}
      ${adminBtn}
      <a href="${BASE}auth.html" class="hidden md:inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-800 bg-card text-xs text-slate-300 hover:border-sky-400/40 transition">
        ${badge}
        <span dir="ltr">${escapeHtml(user.email)}</span>
      </a>
      <button type="button" id="navSignOutBtn" class="px-3 py-2 rounded-xl border border-slate-800 bg-slate-900 hover:bg-slate-800 text-xs sm:text-sm font-bold text-rose-300 transition cursor-pointer">
        خروج
      </button>
    `;

    const signOutBtn = document.getElementById('navSignOutBtn');
    signOutBtn?.addEventListener('click', async () => {
      await supabase.auth.signOut();
      window.location.reload();
    });
  };

  const { data } = await supabase.auth.getUser();
  render(data?.user ?? null);

  supabase.auth.onAuthStateChange((_event, session) => {
    render(session?.user ?? null);
  });

  return data?.user ?? null;
}
