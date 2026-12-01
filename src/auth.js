import './style.css';
import { supabase, isAdminUser } from './supabaseClient';

const BASE = import.meta.env.BASE_URL;
const container = document.getElementById('authContainer');

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function getRedirectTarget() {
  const params = new URLSearchParams(window.location.search);
  const redir = params.get('redirect');
  if (!redir) return BASE;
  return `${BASE}${redir.replace(/^\/+/, '')}`;
}

function renderSignedIn(user) {
  const admin = isAdminUser(user);
  container.innerHTML = `
    <div class="text-center space-y-3">
      <div class="w-14 h-14 mx-auto rounded-2xl bg-sky-400/15 border border-sky-400/30 grid place-items-center text-sky-300 font-extrabold text-xl">
        ✓
      </div>
      <h2 class="text-xl font-extrabold text-white">أنت مسجل الدخول</h2>
      <p dir="ltr" class="text-sm text-slate-300 font-semibold">${escapeHtml(user.email)}</p>
      ${
        admin
          ? `<span class="inline-block px-3 py-1 rounded-full text-xs font-extrabold bg-amber-500/20 text-amber-300 border border-amber-400/40">حساب المدير (Admin)</span>`
          : ''
      }
    </div>

    <div class="space-y-3 pt-2">
      ${
        admin
          ? `<a href="${BASE}admin.html" class="block w-full text-center py-3 rounded-xl text-sm font-extrabold bg-gradient-to-r from-amber-500 to-amber-400 text-obsidian hover:brightness-110 transition">
               فتح لوحة إدارة البلاغات
             </a>`
          : ''
      }
      <a href="${BASE}reports.html" class="block w-full text-center py-3 rounded-xl text-sm font-bold bg-sky-500/15 text-sky-300 border border-sky-400/30 hover:bg-sky-500/25 transition">
        الإبلاغ عن مشكلة في التعريب
      </a>
      <button id="logoutBtn" type="button" class="w-full py-3 rounded-xl text-sm font-bold bg-slate-800 hover:bg-slate-700 text-rose-300 transition cursor-pointer">
        تسجيل الخروج
      </button>
    </div>
  `;

  document.getElementById('logoutBtn')?.addEventListener('click', async () => {
    await supabase.auth.signOut();
    renderAuthForm('login');
  });
}

function renderAuthForm(mode = 'login', message = '', isError = false) {
  const isLogin = mode === 'login';
  container.innerHTML = `
    <div class="space-y-2 text-center">
      <h2 class="text-2xl font-extrabold text-white">${isLogin ? 'تسجيل الدخول' : 'إنشاء حساب جديد'}</h2>
      <p class="text-xs sm:text-sm text-slate-400">
        سجّل دخولك للإبلاغ عن مشاكل التعريب ومتابعة ردود المطور
      </p>
    </div>

    <div class="grid grid-cols-2 gap-2 p-1 rounded-xl bg-obsidian/70 border border-slate-800">
      <button type="button" id="tabLogin" class="py-2 rounded-lg text-xs sm:text-sm font-bold transition cursor-pointer ${
        isLogin ? 'bg-amber-400 text-obsidian' : 'text-slate-400 hover:text-white'
      }">تسجيل الدخول</button>
      <button type="button" id="tabSignup" class="py-2 rounded-lg text-xs sm:text-sm font-bold transition cursor-pointer ${
        !isLogin ? 'bg-amber-400 text-obsidian' : 'text-slate-400 hover:text-white'
      }">إنشاء حساب</button>
    </div>

    ${
      message
        ? `<div class="p-3 rounded-xl text-xs sm:text-sm font-semibold border ${
            isError
              ? 'bg-rose-500/10 border-rose-500/30 text-rose-300'
              : 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
          }">${escapeHtml(message)}</div>`
        : ''
    }

    <form id="authForm" class="space-y-4">
      <div>
        <label class="block text-xs font-bold text-slate-300 mb-1.5">البريد الإلكتروني</label>
        <input
          id="emailInput"
          type="email"
          dir="ltr"
          required
          placeholder="example@gmail.com"
          class="w-full px-3.5 py-2.5 rounded-xl bg-obsidian/80 border border-slate-800 focus:border-sky-400 text-sm text-white focus:outline-none"
        />
      </div>

      <div>
        <label class="block text-xs font-bold text-slate-300 mb-1.5">كلمة المرور</label>
        <input
          id="passwordInput"
          type="password"
          dir="ltr"
          required
          minlength="6"
          placeholder="••••••••"
          class="w-full px-3.5 py-2.5 rounded-xl bg-obsidian/80 border border-slate-800 focus:border-sky-400 text-sm text-white focus:outline-none"
        />
      </div>

      <button
        id="submitBtn"
        type="submit"
        class="w-full py-3 rounded-xl text-sm font-extrabold bg-gradient-to-r from-amber-500 to-amber-400 text-obsidian hover:brightness-110 transition cursor-pointer"
      >
        ${isLogin ? 'دخول' : 'إنشاء الحساب'}
      </button>
    </form>
  `;

  document.getElementById('tabLogin')?.addEventListener('click', () => renderAuthForm('login'));
  document.getElementById('tabSignup')?.addEventListener('click', () => renderAuthForm('signup'));

  document.getElementById('authForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = document.getElementById('emailInput').value.trim();
    const password = document.getElementById('passwordInput').value;
    const btn = document.getElementById('submitBtn');
    btn.disabled = true;
    btn.textContent = 'جاري المعالجة...';

    if (isLogin) {
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) {
        renderAuthForm('login', `فشل تسجيل الدخول: ${error.message}`, true);
        return;
      }
      if (data?.user) {
        const target = getRedirectTarget();
        if (target !== BASE) {
          window.location.href = target;
          return;
        }
        renderSignedIn(data.user);
      }
    } else {
      const { data, error } = await supabase.auth.signUp({ email, password });
      if (error) {
        renderAuthForm('signup', `فشل إنشاء الحساب: ${error.message}`, true);
        return;
      }
      if (data?.session?.user) {
        renderSignedIn(data.session.user);
      } else {
        renderAuthForm(
          'login',
          'تم إنشاء الحساب! تحقق من بريدك الإلكتروني لتأكيد الحساب إذا طُلب منك، ثم سجّل الدخول.',
          false
        );
      }
    }
  });
}

async function init() {
  const { data } = await supabase.auth.getUser();
  if (data?.user) {
    renderSignedIn(data.user);
  } else {
    renderAuthForm('login');
  }
}

init();
