import initWasm, {
  check_rate_limit,
  generate_request_shield,
  is_admin_email,
  sanitize_filename,
  sanitize_text,
  verify_admin_environment,
  verify_domain_lock,
  verify_game_entry,
  verify_games_integrity,
} from '../wasm-shield/rust_wasm_shield.js';
import { supabase } from '../core/supabase.js';

const BASE = import.meta.env.BASE_URL;
const ADMIN_EMAIL = 'fortnite136we@gmail.com';
let initialized = false;
let initPromise = null;

function escapeSafe(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function renderAdminIntegrityWarningBanner() {
  if (document.getElementById('aglAdminIntegrityBanner')) return;
  const banner = document.createElement('div');
  banner.id = 'aglAdminIntegrityBanner';
  banner.setAttribute('dir', 'rtl');
  banner.style.cssText = [
    'position:relative',
    'z-index:9998',
    'width:100%',
    'background:#1c1608',
    'border-bottom:1px solid rgba(217,119,6,0.45)',
    'color:#fcd34d',
    'font-family:"Cairo",sans-serif',
    'font-size:0.9rem',
    'font-weight:800',
    'padding:0.7rem 1.25rem',
    'text-align:center',
  ].join(';');
  banner.textContent =
    '⚠️ تنبيه للمدير: يوجد تعارض في بصمة games.json — يرجى تشغيل npm run build لتحديث نواة الحماية.';
  document.body.prepend(banner);
}

export function renderSecurityBlockScreen(reasonText) {
  if (document.getElementById('aglSecurityBlockOverlay')) return;

  const overlay = document.createElement('div');
  overlay.id = 'aglSecurityBlockOverlay';
  overlay.setAttribute('dir', 'rtl');
  overlay.style.cssText = [
    'position:fixed',
    'inset:0',
    'z-index:99999',
    'background:#07080b',
    'color:#f8fafc',
    'font-family:"Cairo",sans-serif',
    'display:flex',
    'align-items:center',
    'justify-content:center',
    'padding:1.5rem',
  ].join(';');

  overlay.innerHTML = `
    <div style="max-width:560px;width:100%;background:#111114;border:1px solid rgba(220,38,38,0.55);border-radius:1.25rem;padding:2rem;text-align:center;box-shadow:0 24px 60px rgba(0,0,0,0.85);">
      <div style="width:64px;height:64px;margin:0 auto 1rem;border-radius:1rem;background:rgba(220,38,38,0.14);border:1px solid rgba(220,38,38,0.45);display:grid;place-items:center;font-size:2rem;">🛡️</div>
      <h1 style="font-size:1.5rem;font-weight:900;color:#ffffff;margin:0 0 0.75rem;">تم إيقاف العرض لحماية المستخدم</h1>
      <p style="font-size:1rem;font-weight:700;color:#cbd5e1;line-height:1.8;margin:0 0 1.25rem;">
        رصدت نواة الحماية (Rust WebAssembly Shield) مخالفة أمنية تمنع عرض الروابط أو البيانات حفاظاً على سلامتك.
      </p>
      <div style="background:#09090b;border:1px solid #27272a;border-radius:0.85rem;padding:0.85rem 1rem;font-size:0.875rem;font-weight:700;color:#fca5a5;direction:ltr;word-break:break-word;">
        ${escapeSafe(reasonText)}
      </div>
      <p style="font-size:0.85rem;font-weight:700;color:#94a3b8;margin:1.25rem 0 0;">
        الموقع الرسمي المعتمد: <span style="color:#eab308;" dir="ltr">marco-3443.github.io/arabic-game-localizations</span>
      </p>
      <div style="margin-top:1.25rem;">
        <a href="${BASE}auth.html" style="display:inline-flex;align-items:center;justify-content:center;gap:0.45rem;padding:0.65rem 1.2rem;border-radius:0.75rem;background:#18181b;border:1px solid #3f3f46;color:#e4e4e7;font-family:'Cairo',sans-serif;font-size:0.875rem;font-weight:800;text-decoration:none;">
          🔑 دخول الإدارة (للمطور فقط)
        </a>
      </div>
    </div>
  `;
  document.body.innerHTML = '';
  document.body.appendChild(overlay);
}

export async function initShield() {
  if (initialized) return true;
  if (initPromise) return initPromise;

  initPromise = (async () => {
    try {
      await initWasm();
      verify_domain_lock();
      initialized = true;
      return true;
    } catch (err) {
      const msg = String(err?.message || err || 'SHIELD_INIT_FAILED');
      if (msg.includes('UNAUTHORIZED_DOMAIN')) {
        renderSecurityBlockScreen(msg);
      }
      initialized = false;
      return false;
    }
  })();

  return initPromise;
}

export function isShieldActive() {
  return initialized;
}

export async function verifyGamesJsonOrBlock(rawJsonText) {
  const ok = await initShield();
  if (!ok) {
    renderSecurityBlockScreen('WASM_SHIELD_UNAVAILABLE_OR_UNAUTHORIZED_DOMAIN');
    throw new Error('WASM_SHIELD_BLOCKED');
  }
  try {
    verify_games_integrity(rawJsonText);
    return JSON.parse(rawJsonText);
  } catch (err) {
    try {
      const { data } = await supabase.auth.getSession();
      const email = String(data?.session?.user?.email || '').trim().toLowerCase();
      if (email === ADMIN_EMAIL) {
        renderAdminIntegrityWarningBanner();
        return JSON.parse(rawJsonText);
      }
    } catch {
      // Fall through to standard block screen if session check fails
    }
    const msg = String(err?.message || err || 'GAMES_JSON_INTEGRITY_FAILED');
    renderSecurityBlockScreen(msg);
    throw new Error(msg);
  }
}

export async function getRequestShieldToken(action) {
  const ok = await initShield();
  if (!ok) {
    throw new Error('WASM_SHIELD_REQUIRED');
  }
  return generate_request_shield(String(action || 'submit'), Date.now());
}

export async function guardAdminEnvironment() {
  const ok = await initShield();
  if (!ok) {
    renderSecurityBlockScreen('ADMIN_SHIELD_INIT_FAILED');
    return false;
  }
  try {
    return verify_admin_environment();
  } catch (err) {
    const msg = String(err?.message || err || 'ADMIN_DOM_TAMPER_DETECTED');
    renderSecurityBlockScreen(msg);
    return false;
  }
}

export function shieldSanitizeText(input) {
  const raw = String(input ?? '');
  if (!initialized) {
    return raw
      .replace(/<script[\s\S]*?>/gi, '')
      .replace(/<\/script>/gi, '')
      .replace(/javascript:/gi, '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }
  return sanitize_text(raw);
}

export function shieldSanitizeFilename(name) {
  const raw = String(name ?? 'upload.png');
  if (!initialized) {
    return raw.replace(/[^a-zA-Z0-9._-]/g, '_').replace(/\.{2,}/g, '.');
  }
  return sanitize_filename(raw);
}

export function shieldIsAdminEmail(email) {
  const val = String(email ?? '').trim().toLowerCase();
  if (!initialized) {
    return val === 'fortnite136we@gmail.com';
  }
  return is_admin_email(val);
}

export function shieldVerifyGameEntry(downloadUrl, sha256) {
  const url = String(downloadUrl ?? '');
  const sha = String(sha256 ?? '');
  if (!initialized) {
    if (!url.trim() || url.trim() === '#') return true;
    return (
      url.startsWith('https://github.com/marco-3443/arabic-game-localizations/releases/download/') &&
      /^[0-9a-fA-F]{64}$/.test(sha.trim())
    );
  }
  return verify_game_entry(url, sha);
}

export function shieldCheckRateLimit(actionOrCooldown = 'default') {
  if (typeof actionOrCooldown === 'number') {
    if (!initialized) return 0;
    const allowed = check_rate_limit(`cooldown_${actionOrCooldown}`, Date.now());
    return allowed ? 0 : Math.min(actionOrCooldown, 2500);
  }
  if (!initialized) return true;
  return check_rate_limit(String(actionOrCooldown || 'default'), Date.now());
}
