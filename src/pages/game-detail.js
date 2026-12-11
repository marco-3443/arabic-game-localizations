import '../styles/platform.css';
import { escapeHtml, initFooter, initShell, PATREON_URL } from '../ui/layout.js';
import { supabase } from '../core/supabase.js';
import { getSiteSettings } from '../core/theme-engine.js';
import { getSiteLang, t, translateStatus } from '../lib/i18n.js';
import { applyDynamicGameLocks, fetchGameLocksMap } from '../lib/game-locks.js';
import { mountGameComments } from '../ui/comments.js';
import {
  initShield,
  shieldVerifyGameEntry,
  verifyGamesJsonOrBlock,
} from '../security/shield.js';

const BASE = import.meta.env.BASE_URL;
const CACHE_BUSTER = Date.now();
const root = document.getElementById('gamePageRoot');

let currentState = null;

function resolveAsset(path) {
  if (!path) return '';
  if (/^https?:\/\//i.test(path)) return path;
  return `${BASE}${path.replace(/^\/+/, '')}?v=${CACHE_BUSTER}`;
}

function renderNotFound(message) {
  root.innerHTML = `
    <div class="max-w-xl mx-auto bento-card p-8 text-center space-y-4">
      <div class="text-4xl">🔍</div>
      <h1 class="text-2xl font-black text-white">${escapeHtml(t('game_not_found_title'))}</h1>
      <p class="text-sm text-zinc-300">${escapeHtml(message)}</p>
      <a href="${escapeHtml(BASE)}" class="btn-primary">${escapeHtml(t('game_back_home'))}</a>
    </div>
  `;
}

function renderUpcomingGamePage(u) {
  currentState = { type: 'upcoming', data: u };
  const isEn = getSiteLang() === 'en';
  document.title = `${u.title} — ${translateStatus('قريباً للتعريب')} — ${t('brand_default')} | wessam alghamdy63`;
  root.innerHTML = `
    <div class="space-y-5">
      <section class="bento-card overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch">
        <div class="lg:col-span-5 bg-[#09090b] border-b lg:border-b-0 lg:border-e border-white/[0.08] flex items-center justify-center p-4">
          <img src="${escapeHtml(u.cover_url)}" alt="${escapeHtml(u.title)}" class="w-full max-h-[240px] object-contain rounded-lg" />
        </div>
        <div class="lg:col-span-7 p-6 flex flex-col justify-between gap-4">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <a href="${escapeHtml(BASE)}" class="btn-ghost py-1.5 px-3 text-xs">${escapeHtml(t('game_back_home'))}</a>
            <span class="px-3 py-1 rounded-md text-xs font-black bg-[#18181b] text-[var(--accent-primary)] border border-[var(--border-accent)]">
              ⏳ ${escapeHtml(translateStatus(u.status_badge || 'قريباً للتعريب'))}
            </span>
          </div>
          <div class="space-y-2">
            <div class="flex flex-wrap items-center gap-2 text-xs font-bold text-zinc-400">
              <span>${escapeHtml(t('home_type_game'))}</span>
              <span>·</span>
              <span dir="ltr" class="text-[var(--accent-secondary)]">Steam #${escapeHtml(u.steam_app_id)}</span>
            </div>
            <h1 dir="ltr" class="text-2xl sm:text-3xl font-black text-white text-start">${escapeHtml(u.title)}</h1>
          </div>
        </div>
      </section>

      <div class="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div class="lg:col-span-8 space-y-5">
          <section class="bento-card p-6 space-y-3">
            <h2 class="text-lg font-black text-white">⏳ ${isEn ? 'Project Status & Developer Note' : 'حالة المشروع وملاحظة المطور'}</h2>
            <p class="text-sm sm:text-base text-zinc-200 leading-relaxed">
              ${escapeHtml(
                isEn
                  ? u.developer_note_en ||
                      (/[\u0600-\u06FF]/.test(String(u.developer_note || ''))
                        ? t('home_upcoming_default_note')
                        : u.developer_note) ||
                      t('home_upcoming_default_note')
                  : u.developer_note || t('home_upcoming_default_note')
              )}
            </p>
            <div class="pt-1">
              <a href="${escapeHtml(u.steam_url)}" target="_blank" rel="noopener noreferrer" class="btn-sky text-xs sm:text-sm">
                ${escapeHtml(t('game_upcoming_steam_link'))}
              </a>
            </div>
          </section>

          <section class="bento-card p-6 text-center space-y-2">
            <div class="text-2xl">🔒</div>
            <h3 class="text-base font-black text-white">${escapeHtml(t('game_comments_locked_title'))}</h3>
            <p class="text-xs sm:text-sm font-bold text-zinc-400">
              ${escapeHtml(t('game_upcoming_locked_desc'))}
            </p>
          </section>
        </div>

        <aside class="lg:col-span-4 space-y-4 lg:sticky lg:top-20">
          <div class="bento-card p-5 space-y-3 border-[var(--border-accent)]">
            <button
              type="button"
              disabled
              class="w-full py-3 px-4 rounded-lg text-sm font-extrabold bg-[var(--bg-elevated)] text-zinc-400 border border-white/10 cursor-not-allowed"
            >
              🔒 ${escapeHtml(isEn ? 'In Preparation — Download Locked' : 'التعريب قيد التجهيز — التحميل مغلق حالياً')}
            </button>
            <p class="text-xs font-bold text-zinc-400 text-center">
              ${escapeHtml(t('game_upcoming_locked_desc'))}
            </p>
          </div>
        </aside>
      </div>
    </div>
  `;
}

function renderGamePage(game) {
  currentState = { type: 'game', data: game };
  const isEn = getSiteLang() === 'en';
  document.title = `${game.title_en} — ${t('brand_default')} | wessam alghamdy63`;
  const isLocked = Boolean(game.is_locked) || game.id === 'pbz-ar' || game.id === 'phantom-blade-zero';
  const isDone = !isLocked && (game.status === 'مكتمل' || Number(game.progress) === 100);
  const workDurationLabel =
    !isLocked && Number(game.progress) === 100
      ? isEn
        ? game.work_hours_en || (Number(game.workHours) > 0 ? `${Number(game.workHours)} Hours` : '')
        : game.workDuration
          ? String(game.workDuration)
          : Number(game.workHours) > 0
            ? `${Number(game.workHours)} ساعة`
            : ''
      : '';
  const isApp = game.type === 'برنامج' || game.type === 'أداة تعديل';
  const contain =
    isApp ||
    game.cover_mode === 'contain' ||
    (game.cover && (game.cover.endsWith('.png') || game.cover.endsWith('.svg')));
  const coverUrl = resolveAsset(game.cover);
  const genreText = isEn ? game.genre_en || game.genre || '' : game.genre || '';
  const fileSizeText = isEn ? game.file_size_en || game.file_size || '—' : game.file_size || '—';
  const stageNoteText = isEn ? game.status_note_en || translateStatus(game.status) : game.stage_note || game.status;

  const statusBadgeCls = isLocked
    ? 'bg-[#1a1216] text-[#fda4af] border border-[#be123c]/50'
    : isDone
      ? 'bg-emerald-500 text-[#09090b]'
      : 'bg-[var(--accent-primary)] text-[var(--accent-contrast)]';
  const heroStatusLabel = isLocked
    ? t('game_locked_title')
    : `${escapeHtml(translateStatus(game.status))} · ${Number(game.progress)}%`;

  const featuresList = isEn && Array.isArray(game.features_en) ? game.features_en : game.features || [];
  const stepsList = isEn && Array.isArray(game.install_steps_en) ? game.install_steps_en : game.install_steps || [];
  const changelogList = isEn && Array.isArray(game.changelog_en) ? game.changelog_en : game.changelog || [];
  const descriptionText = isEn && game.description_en ? game.description_en : game.description || '';

  const featuresHtml = featuresList
    .map(
      (f) => `<li class="flex items-start gap-2.5 text-sm sm:text-base text-zinc-100">
        <span class="text-emerald-400 font-black mt-0.5">✓</span>
        <span>${escapeHtml(f)}</span>
      </li>`
    )
    .join('');

  const stepsHtml = stepsList
    .map(
      (s, i) => `<li class="flex items-start gap-3 text-sm sm:text-base text-zinc-100">
        <span class="w-6 h-6 rounded-md bg-[var(--bg-elevated)] border border-white/10 text-[var(--accent-primary)] font-black grid place-items-center shrink-0 text-xs">${i + 1}</span>
        <span class="pt-0.5">${escapeHtml(s)}</span>
      </li>`
    )
    .join('');

  const changelogHtml = changelogList
    .map(
      (c) => `<li class="rounded-lg bg-[var(--bg-elevated)] border border-white/[0.08] p-3.5 space-y-1">
        <div class="flex items-center justify-between gap-2">
          <strong class="text-xs sm:text-sm font-black text-[var(--accent-secondary)]">${escapeHtml(c.version)}</strong>
          <span class="text-xs font-bold text-zinc-500">${escapeHtml(c.date)}</span>
        </div>
        <p class="text-xs sm:text-sm text-zinc-200">${escapeHtml(c.notes)}</p>
      </li>`
    )
    .join('');

  const lockMessageText = isEn
    ? game.status_note_en || t('home_pbz_lock_reason')
    : game.lock_message || t('home_pbz_lock_reason');
  const hasDownload = !isLocked && Boolean(game.download_url && game.download_url.trim() !== '' && game.download_url !== '#');
  const integrityOk = !isLocked && shieldVerifyGameEntry(game.download_url, game.sha256);

  const shaBoxHtml =
    !isLocked && game.sha256
      ? `<p class="text-xs font-bold ${integrityOk ? 'text-emerald-300' : 'text-red-300'} text-center">
          ${integrityOk ? (isEn ? '🛡️ Verified & Integrity Checked' : '🛡️ ملف موثّق ومفحوص تلقائياً') : isEn ? '⚠ Link integrity check failed' : '⚠ تعذر التحقق من سلامة الرابط'}
        </p>`
      : '';

  const downloadCtaHtml = isLocked
    ? `<div class="rounded-lg bg-[#141013] border border-[#be123c]/60 p-4 text-center space-y-2">
         <div class="text-2xl">🔒</div>
         <p class="text-sm sm:text-base font-black text-[#fda4af] leading-relaxed">
           ${escapeHtml(lockMessageText)}
         </p>
       </div>`
    : hasDownload && integrityOk
      ? `<a
          href="${escapeHtml(game.download_url)}"
          target="_blank"
          rel="noopener noreferrer"
          class="btn-primary w-full py-3 px-4 flex-col gap-0.5 text-base"
        >
          <span>${escapeHtml(t('game_download_btn'))}</span>
          <span class="text-xs font-bold opacity-85">${escapeHtml(t('game_meta_size'))}: ${escapeHtml(fileSizeText)}</span>
        </a>`
      : `<button
          type="button"
          disabled
          class="w-full py-3 px-4 rounded-lg text-sm font-extrabold bg-[var(--bg-elevated)] text-zinc-400 border border-white/10 cursor-not-allowed"
        >
          ${hasDownload ? (isEn ? '⚠ Blocked by security verification' : '⚠ تم حجب الرابط لعدم اجتياز التحقق الأمني') : isEn ? 'Coming Soon — Pending Upload' : 'قريباً — بانتظار رفع الملف'}
        </button>`;

  const reportHref = `${BASE}reports.html?game=${encodeURIComponent(game.id)}`;
  const reportBtnHtml = isLocked
    ? ''
    : `<a href="${escapeHtml(reportHref)}" class="btn-sky w-full py-2.5 px-4 text-sm">
         ${escapeHtml(t('game_report_issue'))}
       </a>`;

  root.innerHTML = `
    <div class="space-y-6">
      <!-- Clean Architectural Header -->
      <section class="bento-card overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch">
        <div class="lg:col-span-5 bg-[#09090b] border-b lg:border-b-0 lg:border-e border-white/[0.08] flex items-center justify-center p-4 min-h-[210px] max-h-[280px]">
          <img
            src="${escapeHtml(coverUrl)}"
            alt="${escapeHtml(game.title_en)}"
            class="w-full h-full max-h-[240px] ${contain ? 'object-contain p-3' : 'object-contain'} rounded-lg"
          />
        </div>

        <div class="lg:col-span-7 p-5 sm:p-6 flex flex-col justify-between gap-4">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <a href="${escapeHtml(BASE)}" class="btn-ghost py-1.5 px-3 text-xs">${escapeHtml(t('game_back_home'))}</a>
            <span class="px-3 py-1 rounded-md text-xs font-black ${statusBadgeCls}">
              ${heroStatusLabel}
            </span>
          </div>

          <div class="space-y-2">
            <div class="flex flex-wrap items-center gap-2 text-xs font-bold text-zinc-400">
              <span>${escapeHtml(isApp ? t('home_type_app') : t('home_type_game'))}</span>
              <span>·</span>
              <span class="text-[var(--accent-secondary)]">${escapeHtml(game.version)}</span>
              ${genreText ? `<span>·</span><span>${escapeHtml(genreText)}</span>` : ''}
              ${workDurationLabel ? `<span>·</span><span class="text-white">⏱️ ${escapeHtml(workDurationLabel)}</span>` : ''}
              ${
                game.requires_vr
                  ? `<span>·</span><span class="px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/40 font-black">🥽 ${escapeHtml(isEn ? game.vr_badge_en || 'VR Headset Required' : game.vr_badge || 'تتطلب نظارة VR')}</span>`
                  : ''
              }
            </div>
            <h1 dir="ltr" class="text-2xl sm:text-4xl font-black text-white text-start">
              ${escapeHtml(game.title_en)}
            </h1>
          </div>
        </div>
      </section>

      ${
        isLocked
          ? `<div class="max-w-xl mx-auto">
              <div class="bento-card p-6 space-y-4 border-[#be123c]/40">
                ${downloadCtaHtml}
                <a href="${PATREON_URL}" target="_blank" rel="noopener noreferrer" class="flex items-center justify-center gap-2 w-full py-2.5 px-4 rounded-lg text-sm font-extrabold bg-rose-500/10 hover:bg-rose-500/20 text-rose-200 border border-rose-400/35 transition">
                  <span>${escapeHtml(t('game_support_patreon'))}</span>
                </a>
                <dl class="grid grid-cols-2 gap-2.5 pt-2 border-t border-white/[0.08]">
                  <div class="theme-elevated p-3">
                    <dt class="text-xs font-bold text-zinc-400">${escapeHtml(t('game_meta_engine'))}</dt>
                    <dd class="text-sm font-extrabold text-white mt-0.5">${escapeHtml(game.engine || '-')}</dd>
                  </div>
                  <div class="theme-elevated p-3">
                    <dt class="text-xs font-bold text-zinc-400">${escapeHtml(t('game_meta_updated'))}</dt>
                    <dd class="text-sm font-extrabold text-white mt-0.5">${escapeHtml(game.updated_at || '-')}</dd>
                  </div>
                </dl>
                <p class="text-xs text-zinc-400 text-center">
                  ${isEn ? 'By:' : 'بإشراف:'} <strong class="text-white">wessam alghamdy63</strong> · <code class="text-[var(--accent-secondary)]">${escapeHtml(game.release_tag)}</code>
                </p>
              </div>
            </div>`
          : `<div class="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              <div class="lg:col-span-8 space-y-5">
                ${
                  game.requires_vr
                    ? `<section class="bento-card p-4 sm:p-5 border-amber-500/45 bg-amber-500/10 flex items-center gap-3">
                         <span class="text-2xl shrink-0" aria-hidden="true">🥽</span>
                         <p class="text-sm sm:text-base font-black text-amber-200 leading-relaxed">
                           ${escapeHtml(isEn ? game.vr_notice_en || '⚠️ Notice: This game requires a VR headset and cannot be played on a standard flat screen.' : game.vr_notice || '⚠️ تنبيه: هذه اللعبة تتطلب نظارة واقع افتراضي (VR) ولا تعمل على الشاشة العادية.')}
                         </p>
                       </section>`
                    : ''
                }
                <section class="bento-card p-5 sm:p-6 space-y-3">
                  <h2 class="text-lg font-black text-white">📖 ${escapeHtml(t('game_desc_title'))}</h2>
                  <p class="text-sm sm:text-base text-zinc-200 leading-relaxed whitespace-pre-line">${escapeHtml(descriptionText)}</p>
                  <div class="rounded-lg bg-[var(--bg-elevated)] border border-white/[0.08] px-4 py-2.5 text-xs sm:text-sm font-extrabold text-[var(--accent-secondary)]">
                    ✨ ${isEn ? 'Professionally localized with AI & full linguistic proofreading and RTL font engineering.' : 'مُعرَّب باحترافية باستخدام الذكاء الاصطناعي مع التدقيق الشامل وضبط الخطوط'}
                  </div>
                </section>

                <section class="bento-card p-5 sm:p-6 space-y-3">
                  <h3 class="text-lg font-black text-white">⚡ ${escapeHtml(t('game_features_title'))}</h3>
                  <ul class="space-y-2">${featuresHtml}</ul>
                </section>

                <section class="bento-card p-5 sm:p-6 space-y-3">
                  <h3 class="text-lg font-black text-white">🛠️ ${escapeHtml(t('game_install_title'))}</h3>
                  <ol class="space-y-2.5">${stepsHtml}</ol>
                </section>

                <section class="bento-card p-5 sm:p-6 space-y-3">
                  <h3 class="text-lg font-black text-white">📝 ${escapeHtml(t('game_changelog_title'))}</h3>
                  <ul class="space-y-2.5">${changelogHtml}</ul>
                  ${
                    game.sha256
                      ? `<details class="pt-2 border-t border-white/[0.08]">
                          <summary class="text-xs font-bold text-zinc-400 hover:text-zinc-200 cursor-pointer select-none">
                            ${isEn ? 'Verification Checksum (SHA-256)' : 'بيانات التحقق (SHA-256)'}
                          </summary>
                          <div class="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-lg bg-[var(--bg-elevated)] border border-white/10 p-2.5">
                            <code dir="ltr" class="text-xs font-bold text-zinc-300 break-all select-all">${escapeHtml(game.sha256)}</code>
                            <button id="copyShaBtn" type="button" class="btn-ghost px-2.5 py-1 text-xs shrink-0">
                              📋 ${isEn ? 'Copy' : 'نسخ'}
                            </button>
                          </div>
                        </details>`
                      : ''
                  }
                </section>

                <section id="gameCommentsSlot"></section>
              </div>

              <aside class="lg:col-span-4 space-y-4 lg:sticky lg:top-20">
                <div class="bento-card p-5 space-y-4 border-[var(--border-accent)]">
                  <div class="flex flex-col gap-2.5">
                    ${downloadCtaHtml}
                    ${shaBoxHtml}
                    ${reportBtnHtml}
                    <a href="${PATREON_URL}" target="_blank" rel="noopener noreferrer" class="flex items-center justify-center gap-2 w-full py-2.5 px-4 rounded-lg text-sm font-extrabold bg-rose-500/10 hover:bg-rose-500/20 text-rose-200 border border-rose-400/35 transition">
                      <span>${escapeHtml(t('game_support_patreon'))}</span>
                    </a>
                  </div>

                  <div class="space-y-3 pt-3 border-t border-white/[0.08]">
                    <div>
                      <div class="flex justify-between text-xs font-bold text-white mb-1.5 gap-2">
                        <span class="truncate text-zinc-300">${escapeHtml(stageNoteText)}</span>
                        <strong class="text-[var(--accent-primary)] font-black shrink-0">${Number(game.progress)}%</strong>
                      </div>
                      <div class="h-2 rounded-full bg-[var(--bg-elevated)] overflow-hidden border border-white/10">
                        <div class="h-full rounded-full theme-progress-fill" style="width: ${Number(game.progress)}%"></div>
                      </div>
                    </div>

                    <dl class="grid grid-cols-2 gap-2.5">
                      <div class="theme-elevated p-2.5">
                        <dt class="text-[11px] font-bold text-zinc-400">${escapeHtml(t('game_meta_version'))}</dt>
                        <dd class="text-sm font-extrabold text-white mt-0.5">${escapeHtml(game.version)}</dd>
                      </div>
                      <div class="theme-elevated p-2.5">
                        <dt class="text-[11px] font-bold text-zinc-400">${escapeHtml(t('game_meta_size'))}</dt>
                        <dd class="text-sm font-extrabold text-white mt-0.5">${escapeHtml(fileSizeText)}</dd>
                      </div>
                      <div class="theme-elevated p-2.5">
                        <dt class="text-[11px] font-bold text-zinc-400">${escapeHtml(t('game_meta_engine'))}</dt>
                        <dd class="text-sm font-extrabold text-white mt-0.5">${escapeHtml(game.engine || '-')}</dd>
                      </div>
                      <div class="theme-elevated p-2.5">
                        <dt class="text-[11px] font-bold text-zinc-400">${escapeHtml(t('game_meta_updated'))}</dt>
                        <dd class="text-sm font-extrabold text-white mt-0.5">${escapeHtml(game.updated_at || '-')}</dd>
                      </div>
                      ${
                        workDurationLabel
                          ? `<div class="col-span-2 theme-elevated border-[var(--border-accent)] p-2.5 flex items-center justify-between">
                              <dt class="text-xs font-extrabold text-[var(--accent-primary)]">⏱️ ${escapeHtml(t('game_meta_work_hours'))}</dt>
                              <dd class="text-sm font-black text-[var(--accent-primary)]">${escapeHtml(workDurationLabel)}</dd>
                            </div>`
                          : ''
                      }
                    </dl>
                  </div>

                  <div class="theme-elevated p-3.5 space-y-2">
                    <div class="flex items-center justify-between gap-2">
                      <h4 class="text-xs font-black text-[var(--accent-secondary)]">${isEn ? '🔄 Updates & Support' : '🔄 تحديثات مستمرة ودعم فني'}</h4>
                      <button id="copyGameLinkBtn" type="button" class="btn-ghost px-2 py-1 text-[11px] shrink-0">
                        📋 ${isEn ? 'Copy Link' : 'نسخ الرابط'}
                      </button>
                    </div>
                    <p class="text-xs text-zinc-300 leading-relaxed">
                      ${
                        isEn
                          ? 'Always download from our official portal (<span dir="ltr" class="text-[var(--accent-primary)] font-extrabold">marco-3443.github.io/arabic-game-localizations</span>) for verified updates.'
                          : 'احرص دائماً على التحميل من موقعنا الرسمي (<span dir="ltr" class="text-[var(--accent-primary)] font-extrabold">marco-3443.github.io/arabic-game-localizations</span>) للحصول على أحدث الإصلاحات وأفضل جودة.'
                      }
                    </p>
                  </div>

                  <p class="text-xs text-zinc-400 text-center">
                    ${isEn ? 'By:' : 'بإشراف:'} <strong class="text-white">wessam alghamdy63</strong> · <code class="text-[var(--accent-secondary)]">${escapeHtml(game.release_tag)}</code>
                  </p>
                </div>
              </aside>
            </div>`
      }
    </div>
  `;

  const copyBtn = document.getElementById('copyGameLinkBtn');
  copyBtn?.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      copyBtn.textContent = isEn ? '✓ Copied' : '✓ تم النسخ';
      setTimeout(() => {
        copyBtn.textContent = isEn ? '📋 Copy Link' : '📋 نسخ الرابط';
      }, 2000);
    } catch {
      copyBtn.textContent = isEn ? 'Copy' : 'انسخ يدوياً';
    }
  });

  const copyShaBtn = document.getElementById('copyShaBtn');
  copyShaBtn?.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(game.sha256);
      copyShaBtn.textContent = isEn ? '✓ Copied' : '✓ تم النسخ';
      setTimeout(() => {
        copyShaBtn.textContent = isEn ? '📋 Copy' : '📋 نسخ';
      }, 2000);
    } catch {
      // Ignore clipboard failure
    }
  });

  if (!isLocked) {
    const commentsSlot = document.getElementById('gameCommentsSlot');
    const settings = getSiteSettings();
    if (commentsSlot && settings.comments_enabled) {
      void mountGameComments({ container: commentsSlot, gameId: game.id });
    } else if (commentsSlot) {
      commentsSlot.classList.add('hidden');
    }
  }
}

async function init() {
  void initShell();
  initFooter();
  await initShield();

  window.addEventListener('agl:lang-updated', () => {
    if (!currentState) return;
    if (currentState.type === 'upcoming') renderUpcomingGamePage(currentState.data);
    else if (currentState.type === 'game') renderGamePage(currentState.data);
  });

  const params = new URLSearchParams(window.location.search);
  const gameId = params.get('id');
  const upcomingAppId = params.get('upcoming');

  if (upcomingAppId) {
    try {
      const { data: upGame, error } = await supabase
        .from('upcoming_games')
        .select('*')
        .eq('steam_app_id', upcomingAppId)
        .single();
      if (error || !upGame) {
        renderNotFound(t('game_upcoming_not_found'));
        return;
      }
      renderUpcomingGamePage(upGame);
    } catch {
      renderNotFound(t('game_upcoming_load_err'));
    }
    return;
  }

  if (!gameId) {
    renderNotFound(t('game_no_id'));
    return;
  }

  try {
    const res = await fetch(`${BASE}data/games.json?t=${Date.now()}`, { cache: 'no-store' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const rawText = await res.text();
    const data = await verifyGamesJsonOrBlock(rawText);
    const locksMap = await fetchGameLocksMap();
    const games = applyDynamicGameLocks(Array.isArray(data.games) ? data.games : [], locksMap);
    const found = games.find((g) => g.id === gameId);
    if (!found) {
      renderNotFound(t('game_not_found_id', { id: gameId }));
      return;
    }
    renderGamePage(found);
  } catch (err) {
    renderNotFound(`${t('home_load_error')} ${err.message}`);
  }
}

init();
