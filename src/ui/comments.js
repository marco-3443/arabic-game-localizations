import { isAdminUser, supabase } from '../core/supabase.js';
import { getSiteSettings } from '../core/theme-engine.js';
import { escapeHtml } from './shell.js';
import {
  shieldCheckRateLimit,
  shieldSanitizeText,
} from '../security/shield.js';

const BASE = import.meta.env.BASE_URL;

function renderCircles(score, interactive = false) {
  const rounded = Math.round(Number(score) || 0);
  let html = '';
  for (let i = 1; i <= 5; i++) {
    const filled = i <= rounded;
    if (interactive) {
      html += `
        <button
          type="button"
          data-circle-val="${i}"
          aria-label="تقييم ${i} من 5"
          class="w-7 h-7 rounded-full border-2 transition cursor-pointer ${
            filled
              ? 'bg-[var(--accent-primary)] border-[var(--accent-primary)] scale-105'
              : 'bg-[var(--bg-elevated)] border-white/15 hover:border-[var(--accent-primary)]'
          }"
        ></button>
      `;
    } else {
      html += `<span class="inline-block w-4 h-4 rounded-full border ${
        filled
          ? 'bg-[var(--accent-primary)] border-[var(--accent-primary)]'
          : 'bg-[var(--bg-elevated)] border-white/15'
      }"></span>`;
    }
  }
  return html;
}

export async function mountGameComments({ container, gameId }) {
  if (!container || !gameId) return;

  const { data: sessionData } = await supabase.auth.getSession();
  const currentUser = sessionData?.session?.user ?? null;
  const isAdmin = isAdminUser(currentUser);

  container.innerHTML = `
    <div class="surface-card rounded-2xl p-5 space-y-5">
      <div class="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3">
        <div>
          <h3 class="text-xl font-black text-white">💬 التقييمات والتعليقات</h3>
          <p class="text-sm text-slate-300 mt-0.5">شارك رأيك حول جودة التعريب (التقييم من 5 دوائر).</p>
        </div>
        <div id="ratingSummaryBox" class="flex items-center gap-2.5 px-3.5 py-2 rounded-xl theme-elevated">
          <div id="ratingSummaryCircles" class="flex items-center gap-1" dir="ltr"></div>
          <span id="ratingSummaryText" class="text-sm font-black text-[var(--accent-primary)]">—</span>
        </div>
      </div>

      <div id="commentComposerSlot"></div>
      <div id="commentsListSlot" class="space-y-3">
        <div class="text-sm font-bold text-slate-300">جاري تحميل التعليقات...</div>
      </div>
    </div>
  `;

  const ratingSummaryCircles = container.querySelector('#ratingSummaryCircles');
  const ratingSummaryText = container.querySelector('#ratingSummaryText');
  const composerSlot = container.querySelector('#commentComposerSlot');
  const listSlot = container.querySelector('#commentsListSlot');

  let selectedRating = 5;

  function renderComposer() {
    if (!currentUser) {
      composerSlot.innerHTML = `
        <div class="theme-elevated rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
          <span class="text-sm font-bold text-slate-200">سجّل دخولك لإضافة تقييم أو تعليق على هذا التعريب.</span>
          <a href="${BASE}auth.html?redirect=${encodeURIComponent(`game.html?id=${gameId}`)}" class="btn-gold text-sm py-2 px-4">
            تسجيل الدخول
          </a>
        </div>
      `;
      return;
    }

    composerSlot.innerHTML = `
      <form id="newCommentForm" class="theme-elevated rounded-xl p-4 space-y-3">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <span class="text-sm font-extrabold text-white">تقييمك للتعريب:</span>
          <div id="interactiveCircles" class="flex items-center gap-2" dir="ltr">
            ${renderCircles(selectedRating, true)}
          </div>
        </div>
        <textarea
          id="commentTextInput"
          rows="2"
          required
          placeholder="اكتب تعليقك أو تجربتك مع التعريب..."
          class="ui-input text-sm"
        ></textarea>
        <div class="flex flex-wrap items-center justify-between gap-3">
          <span id="commentFeedback" class="text-xs font-extrabold text-emerald-300"></span>
          <button id="submitCommentBtn" type="submit" class="btn-gold text-sm py-2 px-5">
            نشر التعليق
          </button>
        </div>
      </form>
    `;

    const circlesWrap = composerSlot.querySelector('#interactiveCircles');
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
        feedback.textContent = 'يرجى الانتظار قليلاً قبل إرسال تعليق آخر.';
        feedback.className = 'text-xs font-extrabold text-red-300';
        return;
      }
      const cleanBody = shieldSanitizeText(textInput.value.trim());
      if (!cleanBody) return;

      const { comments_min_length: minLen, comments_max_length: maxLen } = getSiteSettings();
      if (cleanBody.length < minLen) {
        feedback.textContent = `يجب أن لا يقل التعليق عن ${minLen} أحرف.`;
        feedback.className = 'text-xs font-extrabold text-red-300';
        return;
      }
      if (cleanBody.length > maxLen) {
        feedback.textContent = `يجب أن لا يتجاوز التعليق ${maxLen} حرفاً.`;
        feedback.className = 'text-xs font-extrabold text-red-300';
        return;
      }

      submitBtn.disabled = true;
      submitBtn.textContent = 'جاري النشر...';
      try {
        const displayName = currentUser.email ? currentUser.email.split('@')[0] : 'مستخدم';
        const { error } = await supabase.from('game_comments').insert({
          game_id: gameId,
          user_id: currentUser.id,
          user_email: currentUser.email,
          user_name: displayName,
          rating: selectedRating,
          content: cleanBody,
        });
        if (error) throw error;
        textInput.value = '';
        feedback.textContent = '✓ تم نشر تعليقك بنجاح!';
        feedback.className = 'text-xs font-extrabold text-emerald-300';
        await loadComments();
      } catch (err) {
        feedback.textContent = `تعذر النشر: ${err.message}`;
        feedback.className = 'text-xs font-extrabold text-red-300';
      } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = 'نشر التعليق';
      }
    });
  }

  async function loadComments() {
    const { data: comments, error } = await supabase
      .from('game_comments')
      .select('*')
      .eq('game_id', gameId)
      .order('created_at', { ascending: false });

    if (error) {
      listSlot.innerHTML = `<div class="text-sm font-bold text-red-300">تعذر تحميل التعليقات: ${escapeHtml(error.message)}</div>`;
      return;
    }

    const rows = comments || [];
    if (rows.length > 0) {
      const avg = rows.reduce((sum, c) => sum + (Number(c.rating) || 0), 0) / rows.length;
      ratingSummaryCircles.innerHTML = renderCircles(avg, false);
      ratingSummaryText.textContent = `${avg.toFixed(1)} / 5 (${rows.length})`;
    } else {
      ratingSummaryCircles.innerHTML = renderCircles(0, false);
      ratingSummaryText.textContent = 'لا تقييمات بعد';
    }

    if (rows.length === 0) {
      listSlot.innerHTML = '<div class="theme-elevated rounded-xl p-4 text-sm font-bold text-slate-300 text-center">لا توجد تعليقات بعد. كن أول من يشارك رأيه!</div>';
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

    listSlot.innerHTML = rows
      .map((c) => {
        const isOwner = Boolean(currentUser && currentUser.id === c.user_id);
        const canDelete = isOwner || isAdmin;
        const replies = repliesMap.get(c.id) || [];
        const repliesHtml = replies
          .map(
            (rep) => `
              <div class="mt-2 mr-4 rounded-xl bg-[var(--bg-card)] border border-[var(--border-accent)] p-3 space-y-1">
                <div class="flex items-center justify-between gap-2 text-xs">
                  <span class="font-black text-[var(--accent-primary)]">👑 رد المطور (wessam alghamdy63)</span>
                  <span class="text-slate-400 font-semibold">${new Date(rep.created_at).toLocaleString('ar-SA')}</span>
                </div>
                <p class="text-sm text-white whitespace-pre-wrap">${escapeHtml(rep.content)}</p>
              </div>
            `
          )
          .join('');

        const adminReplyHtml = isAdmin
          ? `<div class="mt-2 flex items-center gap-2">
               <input type="text" data-reply-input="${escapeHtml(c.id)}" placeholder="اكتب رداً خاصاً/إدارياً..." class="ui-input py-1.5 text-xs flex-1" />
               <button type="button" data-reply-btn="${escapeHtml(c.id)}" class="btn-sky py-1.5 px-3 text-xs shrink-0">رد</button>
             </div>`
          : '';

        return `
          <article class="theme-elevated rounded-xl p-4 space-y-2 border border-white/10">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <div class="flex items-center gap-2.5">
                <strong class="text-sm font-black text-white">${escapeHtml(c.user_name || 'لاعب')}</strong>
                <div class="flex items-center gap-1" dir="ltr">${renderCircles(c.rating, false)}</div>
              </div>
              <div class="flex items-center gap-2">
                <span class="text-xs text-slate-400 font-semibold">${new Date(c.created_at).toLocaleString('ar-SA')}</span>
                ${
                  canDelete
                    ? `<button type="button" data-del-comment="${escapeHtml(c.id)}" class="text-xs font-bold text-red-300 hover:text-red-200 cursor-pointer">حذف</button>`
                    : ''
                }
              </div>
            </div>
            <p class="text-sm sm:text-base text-slate-100 whitespace-pre-wrap">${escapeHtml(c.content)}</p>
            ${repliesHtml}
            ${adminReplyHtml}
          </article>
        `;
      })
      .join('');

    listSlot.querySelectorAll('button[data-del-comment]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const id = btn.getAttribute('data-del-comment');
        const { error: delErr } = await supabase.from('game_comments').delete().eq('id', id);
        if (!delErr) await loadComments();
      });
    });

    listSlot.querySelectorAll('button[data-reply-btn]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (!isAdmin || !currentUser) return;
        const cid = btn.getAttribute('data-reply-btn');
        const input = listSlot.querySelector(`input[data-reply-input="${CSS.escape(cid)}"]`);
        const content = shieldSanitizeText(input?.value?.trim() || '');
        if (!content) return;
        const { error: repErr } = await supabase.from('game_comment_replies').insert({
          comment_id: cid,
          user_id: currentUser.id,
          user_email: currentUser.email,
          content,
        });
        if (!repErr) await loadComments();
      });
    });
  }

  renderComposer();
  await loadComments();
}
