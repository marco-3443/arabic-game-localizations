import './style.css';
import { supabase, isAdminUser } from './supabaseClient.js';
import { initNavbarAuth } from './authNav.js';
import { initFooter } from './footer.js';

const BASE = import.meta.env.BASE_URL;

const authCard = document.getElementById('authCard');
const profileCard = document.getElementById('profileCard');
const tabSignIn = document.getElementById('tabSignIn');
const tabSignUp = document.getElementById('tabSignUp');
const authForm = document.getElementById('authForm');
const emailInput = document.getElementById('emailInput');
const passwordInput = document.getElementById('passwordInput');
const authFeedback = document.getElementById('authFeedback');
const authSubmitBtn = document.getElementById('authSubmitBtn');
const profileEmail = document.getElementById('profileEmail');
const profileRoleBadge = document.getElementById('profileRoleBadge');
const profileAdminLink = document.getElementById('profileAdminLink');
const profileSignOutBtn = document.getElementById('profileSignOutBtn');

let mode = 'signin';

function setFeedback(msg, isError = false) {
  authFeedback.textContent = msg;
  authFeedback.className = `text-sm sm:text-base font-bold rounded-xl p-3.5 border ${
    isError
      ? 'bg-red-500/15 border-red-400/50 text-red-200'
      : 'bg-emerald-500/15 border-emerald-400/50 text-emerald-200'
  }`;
  authFeedback.classList.remove('hidden');
}

function updateMode(next) {
  mode = next;
  authFeedback.classList.add('hidden');
  if (mode === 'signin') {
    tabSignIn.className = 'flex-1 py-2.5 rounded-lg text-base font-extrabold bg-[#fbbf24] text-[#060911] cursor-pointer';
    tabSignUp.className = 'flex-1 py-2.5 rounded-lg text-base font-bold text-slate-300 hover:text-white cursor-pointer';
    authSubmitBtn.textContent = 'تسجيل الدخول';
  } else {
    tabSignUp.className = 'flex-1 py-2.5 rounded-lg text-base font-extrabold bg-[#38bdf8] text-[#060911] cursor-pointer';
    tabSignIn.className = 'flex-1 py-2.5 rounded-lg text-base font-bold text-slate-300 hover:text-white cursor-pointer';
    authSubmitBtn.textContent = 'إنشاء حساب جديد';
  }
}

function showUser(user) {
  if (!user) {
    authCard.classList.remove('hidden');
    profileCard.classList.add('hidden');
    return;
  }
  authCard.classList.add('hidden');
  profileCard.classList.remove('hidden');
  profileEmail.textContent = user.email;
  const admin = isAdminUser(user);
  profileRoleBadge.textContent = admin ? 'مدير المنصة (Admin)' : 'مستخدم مسجّل';
  profileRoleBadge.className = `px-3.5 py-1 rounded-lg text-sm font-extrabold border ${
    admin
      ? 'bg-[#fbbf24] text-[#060911] border-[#fbbf24]'
      : 'bg-[#38bdf8]/20 text-[#38bdf8] border-[#38bdf8]/40'
  }`;
  if (admin) {
    profileAdminLink.classList.remove('hidden');
  } else {
    profileAdminLink.classList.add('hidden');
  }
}

tabSignIn.addEventListener('click', () => updateMode('signin'));
tabSignUp.addEventListener('click', () => updateMode('signup'));

authForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const email = emailInput.value.trim();
  const password = passwordInput.value;
  authSubmitBtn.disabled = true;

  try {
    if (mode === 'signin') {
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw error;
      setFeedback('تم تسجيل الدخول بنجاح!');
      showUser(data.user);
      const params = new URLSearchParams(window.location.search);
      const redirect = params.get('redirect');
      if (redirect) {
        window.location.href = `${BASE}${redirect.replace(/^\/+/, '')}`;
      }
    } else {
      const { data, error } = await supabase.auth.signUp({ email, password });
      if (error) throw error;
      if (data.session) {
        setFeedback('تم إنشاء الحساب وتسجيل الدخول بنجاح!');
        showUser(data.user);
      } else {
        setFeedback('تم إنشاء الحساب! تحقق من بريدك الإلكتروني لتأكيد الحساب إذا كان التفعيل مفعّلاً.');
      }
    }
  } catch (err) {
    setFeedback(err.message || 'حدث خطأ أثناء المصادقة.', true);
  } finally {
    authSubmitBtn.disabled = false;
  }
});

profileSignOutBtn.addEventListener('click', async () => {
  await supabase.auth.signOut();
  showUser(null);
});

async function init() {
  initFooter();
  const user = await initNavbarAuth();
  showUser(user);
}

init();
