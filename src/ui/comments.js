import { isAdminUser, supabase } from '../core/supabase.js';
import { getSiteSettings } from '../core/theme-engine.js';
import { autoTranslateToEn, hasArabicText, translateText } from '../lib/auto-translate.js';
import { getSiteLang, t } from '../lib/i18n.js';
import { escapeHtml } from './shell.js';
import { refreshPageJuice } from './juice-engine.js';
import {
  shieldCheckRateLimit,
  shieldSanitizeText,
} from '../security/shield.js';

const BASE = import.meta.env.BASE_URL;

function renderCircles(score, interactive = false) {
  const activeCount = Math.round(Number(score) || 0);
  return [1, 2, 3, 4, 5]
    .map((val) => {
      const filled = val <= activeCount;
      const cls = filled
        ? 'bg-[var(--accent-primary)] border-[var(--accent-primary)] shadow-sm'
        : 'bg-[var(--bg-elevated)] border-white/25 hover:border-[var(--accent-secondary)]';
      if (interactive) {
        return `<button type="button" data-circle-val="${val}" aria-label="${val}/5" class="juice-rating-circle w-7 h-7 rounded-full border-2 cursor-pointer ${cls}"></button>`;
      }
      return `<span class="inline-block w-4 h-4 rounded-full border ${cls}" aria-hidden="true"></span>`;
    })
    .join('');
}

export async function mountGameComments({ container, gameId }) {
  if (!container || !gameId) return;

  const isEn = getSiteLang() === 'en';
  const targetLang = isEn ? 'en' : 'ar';
  const translateBtnLabel = isEn ? t('tr_translate_to_en') : t('tr_translate_to_ar');

  const { data: sessionData } = await supabase.auth.getSession();
  const currentUser = sessionData?.session?.user ?? null;
  const isAdmin = isAdminUser(currentUser);

  let selectedRating = 5;

  container.innerHTML = `
    <section class="surface-card rounded-2xl p-5 space-y-5">
      <div class="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3">
        <div class="space-y-0.5">
          <h3 class="text-xl font-black text-white">💬 ${escapeHtml(t('comments_title'))}</h3>
          <p class="text-xs sm:text-sm text-slate-300 font-semibold">${isEn ? '5-circle rating and community reviews' : 'نظام تقييم الدوائر الخمس ومراجعات المستخدمين'}</p>
        </div>
        <div class="flex flex-wrap items-center gap-2.5">
          <button id="translateAllCommentsBtn" type="button" class="btn-sky text-xs py-1.5 px-3">
            ${escapeHtml(t('tr_translate_all_comments'))}
          </button>
          <div id="ratingSummaryBox" class="flex items-center gap-2.5 px-3.5 py-2 rounded-xl theme-elevated">
            <div id="ratingSummaryCircles" class="flex items-center gap-1.5" dir="ltr"></div>
            <span id="ratingSummaryText" class="text-sm font-black text-[var(--accent-secondary)]">${escapeHtml(t('comments_no_ratings'))}</span>
          </div>
        </div>
      </div>

      <div id="commentComposerSlot"></div>
      <div id="commentsListSlot" class="space-y-3">
        <div class="text-sm font-bold text-slate-300">${isEn ? 'Loading comments...' : 'جاري تحميل التعليقات...'}</div>
      </div>
    </section>
  `;

  const ratingSummaryCircles = container.querySelector('#ratingSummaryCircles');
  const ratingSummaryText = container.querySelector('#ratingSummaryText');
  const composerSlot = container.querySelector('#commentComposerSlot');
  const listSlot = container.querySelector('#commentsListSlot');
  const translateAllBtn = container.querySelector('#translateAllCommentsBtn');

  if (!currentUser) {
    const redirectUrl = `game.html?id=${encodeURIComponent(gameId)}`;
    composerSlot.innerHTML = `
      <div class="theme-elevated rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
        <p class="text-sm sm:text-base font-bold text-white">${escapeHtml(t('comments_login_prompt'))}</p>
        <a href="${BASE}auth.html?redirect=${encodeURIComponent(redirectUrl)}" class="btn-gold text-sm py-2 px-4">
          ${escapeHtml(t('sign_in_btn'))}
        </a>
      </div>
    `;
  } else {
    composerSlot.innerHTML = `
      <form id="newCommentForm" class="theme-elevated rounded-xl p-4 space-y-3">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <span class="text-sm font-extrabold text-white">${escapeHtml(t('comments_your_rating'))}</span>
          <div id="interactiveCircles" class="flex items-center gap-2" dir="ltr">
            ${renderCircles(selectedRating, true)}
          </div>
        </div>
        <textarea
          id="commentTextInput"
          rows="3"
          required
          placeholder="${escapeHtml(t('comments_placeholder'))}"
          class="ui-input text-sm resize-y"
        ></textarea>
        <div class="flex flex-wrap items-center justify-between gap-2">
          <span id="commentFeedback" class="text-xs font-extrabold"></span>
          <button id="submitCommentBtn" type="submit" class="btn-gold text-sm py-2 px-5">
            ${escapeHtml(t('comments_submit'))}
          </button>
        </div>
      </form>
    `;

    const circlesWrap = composerSlot.querySelector('#interactiveCircles');
    const clearCircleHover = () => {
      circlesWrap.querySelectorAll('button[data-circle-val]').forEach((b) => {
        b.classList.remove('is-hover-lit', 'is-hover-lead');
      });
    };
    circlesWrap.addEventListener('pointerover', (e) => {
      const btn = e.target.closest('button[data-circle-val]');
      if (!btn) return;
      const hoverVal = Number(btn.getAttribute('data-circle-val')) || 0;
      circlesWrap.querySelectorAll('button[data-circle-val]').forEach((b) => {
        const v = Number(b.getAttribute('data-circle-val')) || 0;
        b.classList.toggle('is-hover-lit', v <= hoverVal);
        b.classList.toggle('is-hover-lead', v === hoverVal);
      });
    });
    circlesWrap.addEventListener('pointerleave', clearCircleHover);
    circlesWrap.addEventListener('click', (e) => {
      const btn = e.target.closest('button[data-circle-val]');
      if (!btn) return;
      selectedRating = Number(btn.getAttribute('data-circle-val')) || 5;
      circlesWrap.innerHTML = renderCircles(selectedRating, true);
    });

    const form = composerSlot.querySelector('#newCommentForm');
    const textInput = composerSlot.querySelector('#commentTextInput');
    const feedback = composerSlot.querySelector('#commentFeedback');
    const submitBtn = composerSlot.querySelector('#submitCommentBtn');

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!shieldCheckRateLimit('post_comment')) {
        feedback.textContent = t('comments_rate_limit');
        feedback.className = 'text-xs font-extrabold text-red-300';
        return;
      }
      const cleanBody = shieldSanitizeText(textInput.value.trim());
      if (!cleanBody) return;

      const { comments_min_length: minLen, comments_max_length: maxLen } = getSiteSettings();
      if (cleanBody.length < minLen) {
        feedback.textContent = t('comments_min_len', { n: minLen });
        feedback.className = 'text-xs font-extrabold text-red-300';
        return;
      }
      if (cleanBody.length > maxLen) {
        feedback.textContent = t('comments_max_len', { n: maxLen });
        feedback.className = 'text-xs font-extrabold text-red-300';
        return;
      }

      submitBtn.disabled = true;
      submitBtn.textContent = t('comments_submitting');
      try {
        const displayName = currentUser.email ? currentUser.email.split('@')[0] : 'User';
        const commentEn = await autoTranslateToEn(cleanBody, '');
        const { error } = await supabase.from('game_comments').insert({
          game_id: gameId,
          user_id: currentUser.id,
          user_email: currentUser.email,
          user_name: displayName,
          rating: selectedRating,
          content: cleanBody,
          comment_en: commentEn || '',
        });
        if (error) throw error;
        textInput.value = '';
        feedback.textContent = t('comments_posted');
        feedback.className = 'text-xs font-extrabold text-emerald-300';
        await loadComments();
      } catch (err) {
        feedback.textContent = `${err.message}`;
        feedback.className = 'text-xs font-extrabold text-red-300';
      } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = t('comments_submit');
      }
    });
  }

  async function toggleTranslateBox(btn) {
    const targetId = btn.getAttribute('data-tr-target');
    if (!targetId) return;
    const textEl = listSlot.querySelector(`[data-tr-source="${CSS.escape(targetId)}"]`);
    const outEl = listSlot.querySelector(`[data-tr-output="${CSS.escape(targetId)}"]`);
    if (!textEl || !outEl) return;

    const isShowing = !outEl.classList.contains('hidden');
    if (isShowing) {
      outEl.classList.add('hidden');
      btn.textContent = translateBtnLabel;
      return;
    }

    const originalText = textEl.textContent?.trim() || '';
    if (!originalText) return;

    btn.disabled = true;
    btn.textContent = t('tr_translating');
    try {
      const translated = await translateText(originalText, targetLang);
      outEl.innerHTML = `<span class="text-[var(--accent-secondary)] font-black">${escapeHtml(t('tr_translated_label'))}</span> ${escapeHtml(translated)}`;
      outEl.classList.remove('hidden');
      btn.textContent = t('tr_show_original');
    } catch {
      outEl.textContent = t('tr_error');
      outEl.classList.remove('hidden');
      btn.textContent = translateBtnLabel;
    } finally {
      btn.disabled = false;
    }
  }

  translateAllBtn?.addEventListener('click', async () => {
    const btns = Array.from(listSlot.querySelectorAll('button[data-tr-target]'));
    if (btns.length === 0) return;
    translateAllBtn.disabled = true;
    translateAllBtn.textContent = t('tr_translating');
    try {
      await Promise.all(
        btns.map(async (btn) => {
          const targetId = btn.getAttribute('data-tr-target');
          const outEl = listSlot.querySelector(`[data-tr-output="${CSS.escape(targetId)}"]`);
          if (outEl && outEl.classList.contains('hidden')) {
            await toggleTranslateBox(btn);
          }
        })
      );
    } finally {
      translateAllBtn.disabled = false;
      translateAllBtn.textContent = t('tr_translate_all_comments');
    }
  });

  async function loadComments() {
    const { data: comments, error } = await supabase
      .from('game_comments')
      .select('*')
      .eq('game_id', gameId)
      .order('created_at', { ascending: false });

    if (error) {
      listSlot.innerHTML = `<div class="text-sm font-bold text-red-300">${escapeHtml(error.message)}</div>`;
      return;
    }

    const rows = comments || [];
    if (rows.length > 0) {
      const avg = rows.reduce((sum, c) => sum + (Number(c.rating) || 0), 0) / rows.length;
      ratingSummaryCircles.innerHTML = renderCircles(avg, false);
      ratingSummaryText.textContent = `${avg.toFixed(1)} / 5 (${rows.length})`;
    } else {
      ratingSummaryCircles.innerHTML = renderCircles(0, false);
      ratingSummaryText.textContent = t('comments_no_ratings');
    }

    if (rows.length === 0) {
      listSlot.innerHTML = `<div class="theme-elevated rounded-xl p-4 text-sm font-bold text-slate-300 text-center">${escapeHtml(t('comments_empty'))}</div>`;
      return;
    }

    const commentIds = rows.map((r) => r.id);
    let repliesMap = new Map();
    if (commentIds.length > 0) {
      const { data: replies } = await supabase
        .from('game_comment_replies')
        .select('*')
        .in('comment_id', commentIds)
        .order('created_at', { ascending: true });
      for (const rep of replies || []) {
        if (!repliesMap.has(rep.comment_id)) repliesMap.set(rep.comment_id, []);
        repliesMap.get(rep.comment_id).push(rep);
      }
    }

    const locale = isEn ? 'en-US' : 'ar-SA';
    listSlot.innerHTML = rows
      .map((c) => {
        const isOwner = Boolean(currentUser && currentUser.id === c.user_id);
        const canDelete = isOwner || isAdmin;
        const replies = repliesMap.get(c.id) || [];
        const repliesHtml = replies
          .map(
            (rep) => `
              <div class="mt-2 ms-4 rounded-xl bg-[var(--bg-card)] border border-[var(--border-accent)] p-3 space-y-1.5">
                <div class="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span class="font-black text-[var(--accent-primary)]">${escapeHtml(t('comments_dev_reply'))}</span>
                  <div class="flex items-center gap-2">
                    <button type="button" data-tr-target="rep-${escapeHtml(rep.id)}" class="px-2 py-0.5 rounded bg-[var(--bg-elevated)] border border-white/10 text-[11px] font-bold text-[var(--accent-secondary)] hover:border-[var(--accent-primary)] cursor-pointer">
                      ${escapeHtml(translateBtnLabel)}
                    </button>
                    <span class="text-slate-400 font-semibold">${new Date(rep.created_at).toLocaleString(locale)}</span>
                  </div>
                </div>
                <p data-tr-source="rep-${escapeHtml(rep.id)}" data-auto-en="${isEn && hasArabicText(rep.content) ? '1' : '0'}" class="text-sm text-white whitespace-pre-wrap">${escapeHtml(rep.content)}</p>
                <div data-tr-output="rep-${escapeHtml(rep.id)}" class="hidden rounded-lg bg-[#08090d] border border-white/10 p-2.5 text-xs sm:text-sm text-slate-200 whitespace-pre-wrap"></div>
              </div>
            `
          )
          .join('');

        const adminReplyHtml = isAdmin
          ? `<div class="mt-2 flex items-center gap-2">
               <input type="text" data-reply-input="${escapeHtml(c.id)}" placeholder="${escapeHtml(t('comments_reply_placeholder'))}" class="ui-input py-1.5 text-xs flex-1" />
               <button type="button" data-reply-btn="${escapeHtml(c.id)}" class="btn-sky py-1.5 px-3 text-xs shrink-0">${escapeHtml(t('comments_reply_btn'))}</button>
             </div>`
          : '';

        return `
          <article class="theme-elevated rounded-xl p-4 space-y-2">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <div class="flex items-center gap-2.5">
                <span class="font-black text-white text-sm">${escapeHtml(c.user_name || 'User')}</span>
                <div class="flex items-center gap-1" dir="ltr">${renderCircles(c.rating, false)}</div>
              </div>
              <div class="flex items-center gap-2">
                <button type="button" data-tr-target="cmt-${escapeHtml(c.id)}" class="px-2.5 py-1 rounded-lg bg-[var(--bg-card)] border border-white/10 text-[11px] font-bold text-[var(--accent-secondary)] hover:border-[var(--accent-primary)] cursor-pointer">
                  ${escapeHtml(translateBtnLabel)}
                </button>
                <span class="text-xs text-slate-400 font-semibold">${new Date(c.created_at).toLocaleDateString(locale)}</span>
                ${
                  canDelete
                    ? `<button type="button" data-del-comment="${escapeHtml(c.id)}" class="px-2.5 py-1 rounded-lg bg-red-500/20 border border-red-400/40 text-red-200 text-xs font-extrabold hover:bg-red-500/30 cursor-pointer">${escapeHtml(t('comments_delete_btn'))}</button>`
                    : ''
                }
              </div>
            </div>
            <p data-tr-source="cmt-${escapeHtml(c.id)}" data-auto-en="${isEn && !c.comment_en && hasArabicText(c.content) ? '1' : '0'}" class="text-sm sm:text-base text-slate-100 whitespace-pre-wrap">${escapeHtml(isEn ? c.comment_en || c.content : c.content)}</p>
            <div data-tr-output="cmt-${escapeHtml(c.id)}" class="hidden rounded-lg bg-[#08090d] border border-white/10 p-3 text-xs sm:text-sm text-slate-200 whitespace-pre-wrap"></div>
            ${repliesHtml}
            ${adminReplyHtml}
          </article>
        `;
      })
      .join('');

    listSlot.querySelectorAll('[data-auto-en="1"]').forEach((el) => {
      const orig = el.textContent?.trim() || '';
      if (!orig) return;
      void autoTranslateToEn(orig, '').then((tr) => {
        if (tr) el.textContent = tr;
      });
    });

    listSlot.querySelectorAll('button[data-tr-target]').forEach((btn) => {
      btn.addEventListener('click', () => {
        void toggleTranslateBox(btn);
      });
    });

    listSlot.querySelectorAll('button[data-del-comment]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const id = btn.getAttribute('data-del-comment');
        if (!id) return;
        const { error: delErr } = await supabase.from('game_comments').delete().eq('id', id);
        if (!delErr) await loadComments();
      });
    });

    if (isAdmin) {
      listSlot.querySelectorAll('button[data-reply-btn]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const commentId = btn.getAttribute('data-reply-btn');
          const input = listSlot.querySelector(`input[data-reply-input="${CSS.escape(commentId)}"]`);
          const content = shieldSanitizeText(input?.value?.trim() || '');
          if (!content) return;
          btn.disabled = true;
          const { error: repErr } = await supabase.from('game_comment_replies').insert({
            comment_id: commentId,
            admin_email: currentUser.email,
            content,
          });
          if (!repErr) await loadComments();
        });
      });
    }
  }

  await loadComments();
}
