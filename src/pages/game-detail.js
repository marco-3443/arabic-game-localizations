import '../styles/theme.css';
import { escapeHtml, initFooter, initShell } from '../ui/shell.js';
import { refreshPageJuice } from '../ui/juice-engine.js';
import { supabase } from '../core/supabase.js';
import { getSiteSettings } from '../core/theme-engine.js';
import { getSiteLang, t, translateStatus } from '../lib/i18n.js';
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
    <div class="max-w-xl mx-auto surface-card rounded-2xl p-8 text-center space-y-4">
      <div class="text-4xl">🔍</div>
      <h1 class="text-2xl font-black text-white">${escapeHtml(t('game_not_found_title'))}</h1>
      <p class="text-base text-slate-200">${escapeHtml(message)}</p>
      <a href="${escapeHtml(BASE)}" class="btn-gold">${escapeHtml(t('game_back_home'))}</a>
    </div>
  `;
}

function renderUpcomingGamePage(u) {
  currentState = { type: 'upcoming', data: u };
  const isEn = getSiteLang() === 'en';
  document.title = `${u.title} — ${translateStatus('قريباً للتعريب')} — ${t('brand_default')} | wessam alghamdy63`;
  root.innerHTML = `
    <div class="space-y-5">
      <section class="relative rounded-2xl overflow-hidden border border-white/10 bg-[var(--bg-card)] min-h-[220px] py-5 flex flex-col justify-between">
        <img src="${escapeHtml(u.cover_url)}" alt="${escapeHtml(u.title)}" class="absolute inset-0 w-full h-full object-cover object-center opacity-50" />
        <div class="absolute inset-0 bg-gradient-to-t from-[var(--bg-main)] via-[var(--bg-main)]/75 to-[var(--bg-main)]/35"></div>

        <div class="relative z-10 px-5 flex items-center justify-between gap-3">
          <a href="${escapeHtml(BASE)}" class="btn-ghost py-1.5 px-3.5 text-sm">${escapeHtml(t('game_back_home'))}</a>
          <span class="px-3.5 py-1 rounded-lg text-sm font-black bg-[var(--bg-main)]/95 text-[var(--accent-primary)] border border-[var(--border-accent)]">
            ⏳ ${escapeHtml(translateStatus(u.status_badge || 'قريباً للتعريب'))}
          </span>
        </div>

        <div class="relative z-10 px-5 pt-4 space-y-2">
          <div class="flex flex-wrap items-center gap-2">
            <span class="px-3 py-0.5 rounded-lg text-sm font-extrabold bg-[var(--bg-main)]/90 text-white border border-white/10">
              ${escapeHtml(t('home_type_game'))}
            </span>
            <span dir="ltr" class="px-3 py-0.5 rounded-lg text-sm font-extrabold bg-[var(--bg-main)]/90 text-[var(--accent-secondary)] border border-white/10">
              Steam #${escapeHtml(u.steam_app_id)}
            </span>
          </div>
          <h1 dir="ltr" class="text-2xl sm:text-4xl font-black text-white text-start">
            ${escapeHtml(u.title)}
          </h1>
        </div>
      </section>

      <div class="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div class="lg:col-span-8 space-y-5">
          <section class="surface-card rounded-2xl p-5 space-y-3">
            <h2 class="text-xl font-black text-white">⏳ ${isEn ? 'Project Status & Developer Note' : 'حالة المشروع وملاحظة المطور'}</h2>
            <p class="text-base text-slate-200 leading-relaxed">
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
              <a href="${escapeHtml(u.steam_url)}" target="_blank" rel="noopener noreferrer" class="btn-sky text-sm">
                ${escapeHtml(t('game_upcoming_steam_link'))}
              </a>
            </div>
          </section>

          <section class="surface-card rounded-2xl p-6 text-center space-y-2">
            <div class="text-3xl">🔒</div>
            <h3 class="text-lg font-black text-white">${escapeHtml(t('game_comments_locked_title'))}</h3>
            <p class="text-sm sm:text-base font-bold text-slate-300">
              ${escapeHtml(t('game_upcoming_locked_desc'))}
            </p>
          </section>
        </div>

        <aside class="lg:col-span-4 space-y-4 lg:sticky lg:top-20">
          <div class="surface-card rounded-2xl p-5 space-y-4 border-[var(--border-accent)]">
            <button
              type="button"
              disabled
              class="w-full py-3.5 px-5 rounded-xl text-base font-extrabold bg-[var(--bg-elevated)] text-slate-300 border border-white/10 cursor-not-allowed"
            >
              🔒 ${escapeHtml(isEn ? 'In Preparation — Download Locked' : 'التعريب قيد التجهيز — التحميل مغلق حالياً')}
            </button>
            <p class="text-xs sm:text-sm font-bold text-slate-300 text-center">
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
  const contain = isApp || game.cover_mode === 'contain' || (game.cover && game.cover.endsWith('.png'));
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
    : `${escapeHtml(translateStatus(game.status))} • ${Number(game.progress)}%`;

  const featuresList = isEn && Array.isArray(game.features_en) ? game.features_en : game.features || [];
  const stepsList = isEn && Array.isArray(game.install_steps_en) ? game.install_steps_en : game.install_steps || [];
  const changelogList = isEn && Array.isArray(game.changelog_en) ? game.changelog_en : game.changelog || [];
  const descriptionText =
    isEn && game.description_en ? game.description_en : game.description || '';

  const featuresHtml = featuresList
    .map(
      (f) => `<li class="flex items-start gap-2.5 text-base text-slate-100">
        <span class="text-emerald-400 font-black mt-0.5">✓</span>
        <span>${escapeHtml(f)}</span>
      </li>`
    )
    .join('');

  const stepsHtml = stepsList
    .map(
      (s, i) => `<li class="flex items-start gap-3 text-base text-slate-100">
        <span class="w-7 h-7 rounded-lg bg-[var(--bg-elevated)] border border-white/10 text-[var(--accent-primary)] font-black grid place-items-center shrink-0 text-sm">${i + 1}</span>
        <span class="pt-0.5">${escapeHtml(s)}</span>
      </li>`
    )
    .join('');

  const changelogHtml = changelogList
    .map(
      (c) => `<li class="rounded-xl bg-[var(--bg-elevated)] border border-white/10 p-3.5 space-y-1">
        <div class="flex items-center justify-between gap-2">
          <strong class="text-sm font-black text-[var(--accent-secondary)]">${escapeHtml(c.version)}</strong>
          <span class="text-xs font-bold text-slate-400">${escapeHtml(c.date)}</span>
        </div>
        <p class="text-sm text-slate-200">${escapeHtml(c.notes)}</p>
      </li>`
    )
    .join('');

  const lockMessageText = isEn
    ? t('home_pbz_lock_reason')
    : game.lock_message || t('home_pbz_lock_reason');
  const hasDownload = !isLocked && Boolean(game.download_url && game.download_url.trim() !== '' && game.download_url !== '#');
  const integrityOk = !isLocked && shieldVerifyGameEntry(game.download_url, game.sha256);

  const shaBoxHtml = !isLocked && game.sha256
    ? `<p class="text-xs sm:text-sm font-bold ${integrityOk ? 'text-emerald-300' : 'text-red-300'} text-center">
        ${integrityOk ? (isEn ? '🛡️ Verified & Integrity Checked' : '🛡️ ملف موثّق ومفحوص تلقائياً') : (isEn ? '⚠ Link integrity check failed' : '⚠ تعذر التحقق من سلامة الرابط')}
      </p>`
    : '';

  const downloadCtaHtml = isLocked
    ? `<div class="rounded-2xl bg-[#141013] border border-[#be123c]/60 p-5 text-center space-y-2 shadow-lg">
         <div class="text-2xl">🔒</div>
         <p class="text-base sm:text-lg font-black text-[#fda4af] leading-relaxed">
           ${escapeHtml(lockMessageText)}
         </p>
       </div>`
    : hasDownload && integrityOk
      ? `<a
          href="${escapeHtml(game.download_url)}"
          target="_blank"
          rel="noopener noreferrer"
          class="btn-gold w-full py-3.5 px-5 flex-col gap-0.5 text-lg"
        >
          <span>${escapeHtml(t('game_download_btn'))}</span>
          <span class="text-sm font-bold opacity-85">${escapeHtml(t('game_meta_size'))}: ${escapeHtml(fileSizeText)}</span>
        </a>`
      : `<button
          type="button"
          disabled
          class="w-full py-3.5 px-5 rounded-xl text-base font-extrabold bg-[var(--bg-elevated)] text-slate-300 border border-white/10 cursor-not-allowed"
        >
          ${hasDownload ? (isEn ? '⚠ Blocked by security verification' : '⚠ تم حجب الرابط لعدم اجتياز التحقق الأمني') : (isEn ? 'Coming Soon — Pending Upload' : 'قريباً — بانتظار رفع الملف')}
        </button>`;

  const reportHref = `${BASE}reports.html?game=${encodeURIComponent(game.id)}`;
  const reportBtnHtml = isLocked
    ? ''
    : `<a href="${escapeHtml(reportHref)}" class="btn-sky w-full py-3 px-4 rounded-xl text-base">
         ${escapeHtml(t('game_report_issue'))}
       </a>`;

  root.innerHTML = `
    <div class="space-y-6">
      <section data-juice-stagger class="relative rounded-3xl overflow-hidden border border-white/[0.08] bg-[var(--bg-card)] min-h-[260px] sm:min-h-[300px] py-6 flex flex-col justify-between shadow-2xl">
        ${
          contain
            ? `<img src="${escapeHtml(coverUrl)}" alt="" aria-hidden="true" class="absolute inset-0 w-full h-full object-cover opacity-25 blur-2xl scale-125 pointer-events-none" />
               <div class="relative z-10 flex justify-center px-6 pt-2">
                 <img src="${escapeHtml(coverUrl)}" alt="${escapeHtml(game.title_en)}" class="max-h-[160px] w-auto object-contain rounded-2xl drop-shadow-2xl" />
               </div>`
            : `<img src="${escapeHtml(coverUrl)}" alt="" aria-hidden="true" class="absolute inset-0 w-full h-full object-cover opacity-30 blur-2xl scale-125 pointer-events-none" />
               <img src="${escapeHtml(coverUrl)}" alt="${escapeHtml(game.title_en)}" class="absolute inset-0 w-full h-full object-cover object-center opacity-55" />`
        }
        <div class="absolute inset-0 bg-gradient-to-t from-[var(--bg-main)] via-[var(--bg-main)]/75 to-[var(--bg-main)]/35 pointer-events-none"></div>

        <div class="relative z-10 px-6 flex items-center justify-between gap-3">
          <a href="${escapeHtml(BASE)}" class="btn-ghost py-1.5 px-4 text-sm backdrop-blur-md bg-black/40">${escapeHtml(t('game_back_home'))}</a>
          <span class="px-4 py-1.5 rounded-full text-xs sm:text-sm font-black shadow-lg ${statusBadgeCls}">
            ${heroStatusLabel}
          </span>
        </div>

        <div class="relative z-10 px-6 pt-5 space-y-2.5">
          <div class="flex flex-wrap items-center gap-2 text-xs sm:text-sm font-bold text-slate-300">
            <span class="px-3 py-1 rounded-full font-extrabold bg-[#08090d]/85 backdrop-blur-md text-white border border-white/10">
              ${escapeHtml(game.type === 'برنامج' || game.type === 'أداة تعديل' ? t('home_type_app') : t('home_type_game'))}
            </span>
            <span class="px-3 py-0.5 rounded-lg text-sm font-extrabold bg-[var(--bg-main)]/90 text-[var(--accent-secondary)] border border-white/10">
              ${escapeHtml(game.version)}
            </span>
            ${
              genreText
                ? `<span class="px-3 py-0.5 rounded-lg text-sm font-bold bg-[var(--bg-main)]/90 text-white border border-white/10">${escapeHtml(genreText)}</span>`
                : ''
            }
            ${
              workDurationLabel
                ? `<span class="px-3 py-0.5 rounded-lg text-sm font-extrabold bg-[var(--accent-primary)] text-[var(--accent-contrast)]">⏱️ ${escapeHtml(t('home_work_hours'))} ${escapeHtml(workDurationLabel)}</span>`
                : ''
            }
          </div>
          <h1 dir="ltr" class="text-2xl sm:text-4xl font-black text-white text-start">
            ${escapeHtml(game.title_en)}
          </h1>
        </div>
      </section>

      ${
        isLocked
          ? `<div class="max-w-2xl mx-auto space-y-5">
              <div class="surface-card rounded-2xl p-5 space-y-4 border-[#be123c]/40">
                <div class="flex flex-col gap-2.5">
                  ${downloadCtaHtml}
                  <a href="https://www.patreon.com/cw/wessam_alghamdy63" target="_blank" rel="noopener noreferrer" class="flex items-center justify-center gap-2 w-full py-3 px-4 rounded-xl text-base font-extrabold bg-rose-500/15 hover:bg-rose-500/25 text-rose-200 border border-rose-400/45 transition">
                    <span>${escapeHtml(t('game_support_patreon'))}</span>
                  </a>
                </div>

                <div class="space-y-3 pt-2 border-t border-white/10">
                  <div class="flex justify-between text-sm font-bold text-white gap-2">
                    <span class="text-slate-300">${isEn ? 'Project Status' : 'حالة المشروع'}</span>
                    <span class="font-black text-[#fda4af]">${escapeHtml(t('home_discontinued_badge'))}</span>
                  </div>
                  <dl class="grid grid-cols-2 gap-2.5">
                    <div class="bg-[var(--bg-elevated)] border border-white/10 rounded-xl p-2.5">
                      <dt class="text-xs font-bold text-slate-300">${escapeHtml(t('game_meta_engine'))}</dt>
                      <dd class="text-sm font-extrabold text-white mt-0.5">${escapeHtml(game.engine || '-')}</dd>
                    </div>
                    <div class="bg-[var(--bg-elevated)] border border-white/10 rounded-xl p-2.5">
                      <dt class="text-xs font-bold text-slate-300">${escapeHtml(t('game_meta_updated'))}</dt>
                      <dd class="text-sm font-extrabold text-white mt-0.5">${escapeHtml(game.updated_at || '-')}</dd>
                    </div>
                  </dl>
                </div>

                <p class="text-xs sm:text-sm text-slate-300 text-center">
                  ${isEn ? 'By:' : 'بإشراف:'} <strong class="text-white">wessam alghamdy63</strong> • <code class="text-[var(--accent-secondary)]">${escapeHtml(game.release_tag)}</code>
                </p>
              </div>

              <section id="gameCommentsSlot"></section>
            </div>`
          : `<div class="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              <div class="lg:col-span-8 space-y-5">
                <section data-juice-stagger class="surface-card rounded-2xl p-6 space-y-3">
                  <h2 class="text-xl font-black text-white">📖 ${escapeHtml(t('game_desc_title'))}</h2>
                  <p class="text-base text-white leading-relaxed">${escapeHtml(descriptionText)}</p>
                  <div class="rounded-xl bg-[var(--bg-elevated)] border border-white/[0.07] px-4 py-2.5 text-sm sm:text-base font-extrabold text-[var(--accent-secondary)]">
                    ✨ ${isEn ? 'Professionally localized with AI & full linguistic proofreading and RTL font engineering.' : 'مُعرَّب باحترافية باستخدام الذكاء الاصطناعي مع التدقيق الشامل وضبط الخطوط'}
                  </div>
                </section>

                <section data-juice-stagger class="surface-card rounded-2xl p-6 space-y-3">
                  <h3 class="text-xl font-black text-white">⚡ ${escapeHtml(t('game_features_title'))}</h3>
                  <ul class="space-y-2">${featuresHtml}</ul>
                </section>

                <section data-juice-stagger class="surface-card rounded-2xl p-6 space-y-3">
                  <h3 class="text-xl font-black text-white">🛠️ ${escapeHtml(t('game_install_title'))}</h3>
                  <ol class="space-y-2.5">${stepsHtml}</ol>
                </section>

                <section data-juice-stagger class="surface-card rounded-2xl p-6 space-y-3">
                  <h3 class="text-xl font-black text-white">📝 ${escapeHtml(t('game_changelog_title'))}</h3>
                  <ul class="space-y-2.5">${changelogHtml}</ul>
                  ${
                    game.sha256
                      ? `<details class="pt-2 border-t border-white/10">
                          <summary class="text-xs font-bold text-slate-400 hover:text-slate-200 cursor-pointer select-none">
                            ${isEn ? 'Verification Checksum (SHA-256)' : 'بيانات التحقق (SHA-256)'}
                          </summary>
                          <div class="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-lg bg-[var(--bg-elevated)] border border-white/10 p-2.5">
                            <code dir="ltr" class="text-xs font-bold text-slate-300 break-all select-all">${escapeHtml(game.sha256)}</code>
                            <button id="copyShaBtn" type="button" class="px-2.5 py-1 rounded bg-[var(--bg-card)] text-xs font-bold text-white border border-white/10 cursor-pointer shrink-0">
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
                <div class="surface-card rounded-2xl p-5 space-y-4 border-[var(--border-accent)]">
                  <div class="flex flex-col gap-2.5">
                    ${downloadCtaHtml}
                    ${shaBoxHtml}
                    ${reportBtnHtml}
                    <a href="https://www.patreon.com/cw/wessam_alghamdy63" target="_blank" rel="noopener noreferrer" class="flex items-center justify-center gap-2 w-full py-3 px-4 rounded-xl text-base font-extrabold bg-rose-500/15 hover:bg-rose-500/25 text-rose-200 border border-rose-400/45 transition">
                      <span>${escapeHtml(t('game_support_patreon'))}</span>
                    </a>
                  </div>

                  <div class="space-y-3 pt-2 border-t border-white/10">
                    <div>
                      <div class="flex justify-between text-sm font-bold text-white mb-1.5 gap-2">
                        <span class="truncate text-slate-200">${escapeHtml(stageNoteText)}</span>
                        <strong class="text-[var(--accent-primary)] font-black shrink-0">${Number(game.progress)}%</strong>
                      </div>
                      <div class="h-2.5 bg-[var(--bg-elevated)] border border-white/10 juice-liquid-bar">
                        <div class="h-full juice-liquid-fill" style="width: ${Number(game.progress)}%"></div>
                      </div>
                    </div>

                    <dl class="grid grid-cols-2 gap-2.5">
                      <div class="bg-[var(--bg-elevated)] border border-white/10 rounded-xl p-2.5">
                        <dt class="text-xs font-bold text-slate-300">${escapeHtml(t('game_meta_version'))}</dt>
                        <dd class="text-sm font-extrabold text-white mt-0.5">${escapeHtml(game.version)}</dd>
                      </div>
                      <div class="bg-[var(--bg-elevated)] border border-white/10 rounded-xl p-2.5">
                        <dt class="text-xs font-bold text-slate-300">${escapeHtml(t('game_meta_size'))}</dt>
                        <dd class="text-sm font-extrabold text-white mt-0.5">${escapeHtml(fileSizeText)}</dd>
                      </div>
                      <div class="bg-[var(--bg-elevated)] border border-white/10 rounded-xl p-2.5">
                        <dt class="text-xs font-bold text-slate-300">${escapeHtml(t('game_meta_engine'))}</dt>
                        <dd class="text-sm font-extrabold text-white mt-0.5">${escapeHtml(game.engine || '-')}</dd>
                      </div>
                      <div class="bg-[var(--bg-elevated)] border border-white/10 rounded-xl p-2.5">
                        <dt class="text-xs font-bold text-slate-300">${escapeHtml(t('game_meta_updated'))}</dt>
                        <dd class="text-sm font-extrabold text-white mt-0.5">${escapeHtml(game.updated_at || '-')}</dd>
                      </div>
                      ${
                        workDurationLabel
                          ? `<div class="col-span-2 bg-[var(--bg-elevated)] border border-[var(--border-accent)] rounded-xl p-2.5 flex items-center justify-between">
                              <dt class="text-sm font-extrabold text-[var(--accent-primary)]">⏱️ ${escapeHtml(t('game_meta_work_hours'))}</dt>
                              <dd class="text-base font-black text-[var(--accent-primary)]">${escapeHtml(workDurationLabel)}</dd>
                            </div>`
                          : ''
                      }
                    </dl>
                  </div>

                  <div class="rounded-xl bg-[var(--bg-elevated)] border border-white/10 p-3.5 space-y-2">
                    <div class="flex items-center justify-between gap-2">
                      <h4 class="text-sm font-black text-[var(--accent-secondary)]">${isEn ? '🔄 Updates & Support' : '🔄 تحديثات مستمرة ودعم فني'}</h4>
                      <button id="copyGameLinkBtn" type="button" class="px-2.5 py-1 rounded-lg bg-[var(--bg-card)] text-xs font-bold text-white border border-white/10 cursor-pointer shrink-0">
                        📋 ${isEn ? 'Copy Link' : 'نسخ الرابط'}
                      </button>
                    </div>
                    <p class="text-sm text-white">
                      ${
                        isEn
                          ? 'Always download from our official portal (<span dir="ltr" class="text-[var(--accent-primary)] font-extrabold">marco-3443.github.io/arabic-game-localizations</span>) for verified updates.'
                          : 'احرص دائماً على التحميل من موقعنا الرسمي (<span dir="ltr" class="text-[var(--accent-primary)] font-extrabold">marco-3443.github.io/arabic-game-localizations</span>) للحصول على أحدث الإصلاحات وأفضل جودة.'
                      }
                    </p>
                  </div>

                  <p class="text-xs sm:text-sm text-slate-300 text-center">
                    ${isEn ? 'By:' : 'بإشراف:'} <strong class="text-white">wessam alghamdy63</strong> • <code class="text-[var(--accent-secondary)]">${escapeHtml(game.release_tag)}</code>
                  </p>
                </div>
              </aside>
            </div>`
      }
    </div>
  `;

  const copyBtn = document.getElementById('copyGameLinkBtn');
  refreshPageJuice(root);
  copyBtn?.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      copyBtn.textContent = isEn ? '✓ Copied!' : '✓ تم النسخ!';
      setTimeout(() => {
        copyBtn.textContent = isEn ? '📋 Copy Link' : '📋 نسخ الرابط';
      }, 2000);
    } catch {
      // Ignore clipboard errors
    }
  });

  const copyShaBtn = document.getElementById('copyShaBtn');
  if (copyShaBtn && game.sha256) {
    copyShaBtn.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(game.sha256);
        copyShaBtn.textContent = isEn ? '✓ Copied' : '✓ تم النسخ';
        setTimeout(() => {
          copyShaBtn.textContent = isEn ? '📋 Copy' : '📋 نسخ';
        }, 2000);
      } catch {
        // Ignore clipboard errors
      }
    });
  }

  const commentsSlot = document.getElementById('gameCommentsSlot');
  if (commentsSlot) {
    const siteSettings = getSiteSettings();
    if (isLocked) {
      commentsSlot.innerHTML = `
        <div class="surface-card rounded-2xl p-6 text-center space-y-2">
          <div class="text-2xl">🔒</div>
          <h3 class="text-lg font-black text-white">${escapeHtml(t('game_comments_locked_title'))}</h3>
          <p class="text-sm sm:text-base font-bold text-slate-300">
            ${escapeHtml(t('game_comments_locked_desc'))}
          </p>
        </div>
      `;
    } else if (!siteSettings.comments_enabled) {
      commentsSlot.innerHTML = `
        <div class="surface-card rounded-2xl p-6 text-center space-y-2">
          <div class="text-2xl">💬</div>
          <h3 class="text-lg font-black text-white">${escapeHtml(t('game_comments_paused_title'))}</h3>
          <p class="text-sm sm:text-base font-bold text-slate-300">
            ${escapeHtml(t('game_comments_paused_desc'))}
          </p>
        </div>
      `;
    } else {
      void mountGameComments({ container: commentsSlot, gameId: game.id });
    }
  }
}

async function init() {
  void initShell();
  initFooter();
  await initShield();

  window.addEventListener('agl:lang-updated', () => {
    if (!currentState) return;
    if (currentState.type === 'upcoming') {
      renderUpcomingGamePage(currentState.data);
    } else if (currentState.type === 'game') {
      renderGamePage(currentState.data);
    }
  });

  const params = new URLSearchParams(window.location.search);
  const upcomingId = params.get('upcoming');
  if (upcomingId) {
    try {
      const { data, error } = await supabase
        .from('upcoming_games')
        .select('*')
        .eq('steam_app_id', upcomingId.trim())
        .maybeSingle();
      if (error) throw error;
      if (!data) {
        renderNotFound(t('game_no_upcoming_id', { id: upcomingId }));
        return;
      }
      renderUpcomingGamePage(data);
    } catch (err) {
      renderNotFound(`${t('game_upcoming_load_err')} ${err.message}`);
    }
    return;
  }

  const id = params.get('id');
  if (!id) {
    renderNotFound(t('game_missing_id'));
    return;
  }

  try {
    const res = await fetch(`${BASE}data/games.json?t=${Date.now()}`, { cache: 'no-store' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const rawText = await res.text();
    const data = await verifyGamesJsonOrBlock(rawText);
    const games = Array.isArray(data.games) ? data.games : [];
    const game = games.find((g) => g.id === id);
    if (!game) {
      renderNotFound(t('game_no_project_id', { id }));
      return;
    }
    renderGamePage(game);
  } catch (err) {
    renderNotFound(`${t('game_load_err')} ${err.message}`);
  }
}

init();
