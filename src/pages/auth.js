import '../styles/platform.css';
import { isAdminUser, supabase } from '../core/supabase.js';
import { getSiteLang } from '../lib/i18n.js';
import { initFooter, initShell, renderBrandLogo } from '../ui/layout.js';
import { initShield } from '../security/shield.js';

const BASE = import.meta.env.BASE_URL;

const authBrandSlot = document.getElementById('authBrandSlot');
const authUserBox = document.getElementById('authUserBox');
const authUserEmail = document.getElementById('authUserEmail');
const authAdminLink = document.getElementById('authAdminLink');
const authSettingsLink = document.getElementById('authSettingsLink');
const authSignOutBtn = document.getElementById('authSignOutBtn');
const authForm = document.getElementById('authForm');
const tabSignIn = document.getElementById('tabSignIn');
const tabSignUp = document.getElementById('tabSignUp');
const emailInput = document.getElementById('emailInput');
const passwordInput = document.getElementById('passwordInput');
const authFeedback = document.getElementById('authFeedback');
const authSubmitBtn = document.getElementById('authSubmitBtn');

let mode = 'signin';

function showFeedback(msg, isError = false) {
  authFeedback.textContent = msg;
  authFeedback.className = `text-xs font-extrabold ${isError ? 'text-red-300' : 'text-emerald-300'}`;
  authFeedback.classList.remove('hidden');
}

function setMode(next) {
  mode = next;
  const isEn = getSiteLang() === 'en';
  if (mode === 'signin') {
    tabSignIn.classList.add('active');
    tabSignUp.classList.remove('active');
    authSubmitBtn.textContent = isEn ? 'Sign In' : 'تسجيل الدخول';
  } else {
    tabSignUp.classList.add('active');
    tabSignIn.classList.remove('active');
    authSubmitBtn.textContent = isEn ? 'Create Account' : 'إنشاء حساب جديد';
  }
}

tabSignIn.addEventListener('click', () => setMode('signin'));
tabSignUp.addEventListener('click', () => setMode('signup'));

authSignOutBtn.addEventListener('click', async () => {
  await supabase.auth.signOut();
  window.location.reload();
});

authForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const email = emailInput.value.trim();
  const password = passwordInput.value;
  const isEn = getSiteLang() === 'en';
  authSubmitBtn.disabled = true;

  try {
    if (mode === 'signin') {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw error;
      const params = new URLSearchParams(window.location.search);
      const redir = params.get('redirect');
      window.location.href = redir ? `${BASE}${redir.replace(/^\/+/, '')}` : BASE;
    } else {
      const { error } = await supabase.auth.signUp({ email, password });
      if (error) throw error;
      showFeedback(isEn ? 'Account created! You can sign in now.' : 'تم إنشاء الحساب بنجاح! يمكنك تسجيل الدخول الآن.');
      setMode('signin');
    }
  } catch (err) {
    showFeedback(err.message || (isEn ? 'Operation failed.' : 'تعذر إتمام العملية.'), true);
  } finally {
    authSubmitBtn.disabled = false;
  }
});

async function init() {
  if (authBrandSlot) {
    authBrandSlot.innerHTML = renderBrandLogo({ href: BASE, compact: false });
  }
  await initShield();
  initFooter();
  const user = await initShell();
  if (user) {
    authForm.classList.add('hidden');
    authUserBox.classList.remove('hidden');
    authUserEmail.textContent = user.email;
    if (isAdminUser(user)) {
      authAdminLink.classList.remove('hidden');
      authSettingsLink.classList.remove('hidden');
    }
  }
}

init();
