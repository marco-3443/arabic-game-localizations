import { supabase } from './supabaseClient.js';
import { escapeHtml } from './authNav.js';

export async function fetchMessagesGrouped(reportIds) {
  const map = new Map();
  if (!reportIds || reportIds.length === 0) return map;

  const { data, error } = await supabase
    .from('report_messages')
    .select('*')
    .in('report_id', reportIds)
    .order('created_at', { ascending: true });

  if (error || !data) return map;

  for (const msg of data) {
    const list = map.get(msg.report_id) || [];
    list.push(msg);
    map.set(msg.report_id, list);
  }
  return map;
}

export function subscribeReportMessages(onInsert) {
  const channel = supabase
    .channel('report-messages-live')
    .on(
      'postgres_changes',
      { event: 'INSERT', schema: 'public', table: 'report_messages' },
      (payload) => {
        if (payload?.new) onInsert(payload.new);
      }
    )
    .subscribe();

  return () => {
    void supabase.removeChannel(channel);
  };
}

function renderBubble(msg) {
  const isAdm = Boolean(msg.is_admin);
  const imgs = Array.isArray(msg.image_urls) ? msg.image_urls : [];
  const imgsHtml = imgs.length
    ? `<div class="grid grid-cols-2 gap-1.5 mt-2">
        ${imgs
          .map(
            (u) =>
              `<img src="${escapeHtml(u)}" data-lightbox="${escapeHtml(u)}" class="rounded-lg border border-slate-700/70 max-h-36 w-full object-cover cursor-pointer hover:opacity-90" />`
          )
          .join('')}
      </div>`
    : '';

  const timeStr = msg.created_at
    ? new Date(msg.created_at).toLocaleTimeString('ar-SA', { hour: '2-digit', minute: '2-digit' })
    : '';

  if (isAdm) {
    return `
      <div class="self-start max-w-[85%] sm:max-w-[75%] rounded-2xl rounded-tr-sm bg-amber-500/15 border border-amber-400/40 px-3.5 py-2.5 space-y-1">
        <div class="flex items-center gap-2 text-[11px]">
          <span class="px-2 py-0.5 rounded-full bg-amber-400 text-obsidian font-extrabold">المطور</span>
          <span class="text-slate-400">${escapeHtml(timeStr)}</span>
        </div>
        ${msg.message ? `<p class="text-xs sm:text-sm text-slate-100 whitespace-pre-wrap leading-relaxed">${escapeHtml(msg.message)}</p>` : ''}
        ${imgsHtml}
      </div>
    `;
  }

  return `
    <div class="self-end max-w-[85%] sm:max-w-[75%] rounded-2xl rounded-tl-sm bg-obsidian/90 border border-slate-700 px-3.5 py-2.5 space-y-1">
      <div class="flex items-center justify-end gap-2 text-[11px]">
        <span class="text-slate-500">${escapeHtml(timeStr)}</span>
        <span class="text-sky-300 font-semibold" dir="ltr">${escapeHtml(msg.sender_email || msg.sender_id || msg.user_id || 'مستخدم')}</span>
      </div>
      ${msg.message ? `<p class="text-xs sm:text-sm text-slate-200 whitespace-pre-wrap leading-relaxed">${escapeHtml(msg.message)}</p>` : ''}
      ${imgsHtml}
    </div>
  `;
}

export function mountTicketChat({
  container,
  report,
  messages,
  currentUser,
  isAdminView,
  onOpenLightbox,
  onMessageSent,
}) {
  const locked = !isAdminView && report.status === 'مغلق';
  const list = [...(messages || [])];

  if (list.length === 0 && report.admin_reply) {
    list.push({
      id: `legacy-${report.id}`,
      report_id: report.id,
      is_admin: true,
      message: report.admin_reply,
      image_urls: [],
      created_at: report.created_at,
    });
  }

  container.innerHTML = `
    <div class="mt-4 pt-4 border-t border-slate-800 space-y-3">
      <div class="flex items-center justify-between text-xs text-slate-400">
        <span class="font-bold text-slate-300">محادثة التذكرة</span>
        <span>${list.length} رسالة</span>
      </div>

      <div class="chat-messages-box flex flex-col gap-2.5 max-h-72 overflow-y-auto p-3 rounded-xl bg-obsidian/60 border border-slate-800/90">
        ${
          list.length
            ? list.map(renderBubble).join('')
            : '<p class="text-xs text-slate-500 text-center py-3">لا توجد ردود بعد — ابدأ المحادثة أدناه.</p>'
        }
      </div>

      ${
        locked
          ? `<div class="p-3 rounded-xl bg-slate-800/70 border border-slate-700 text-center text-xs sm:text-sm font-bold text-slate-400">
              تم إغلاق هذه التذكرة من قِبل المطور
            </div>`
          : `<div class="space-y-2">
              <div class="chat-pending-previews hidden flex-wrap gap-2"></div>
              <form class="chat-send-form flex items-center gap-2">
                <input type="file" accept="image/*" multiple class="chat-file-input hidden" />
                <button
                  type="button"
                  title="إرفاق صورة"
                  class="chat-attach-btn px-3 py-2.5 rounded-xl bg-obsidian border border-slate-700 hover:border-sky-400 text-slate-300 hover:text-sky-300 text-sm transition cursor-pointer shrink-0"
                >
                  📎
                </button>
                <input
                  type="text"
                  class="chat-text-input flex-1 min-w-0 px-3.5 py-2.5 rounded-xl bg-obsidian border border-slate-700 focus:border-sky-400 text-xs sm:text-sm text-white focus:outline-none"
                  placeholder="اكتب رسالتك هنا أو الصق صورة بـ Ctrl + V..."
                />
                <button
                  type="submit"
                  class="chat-submit-btn px-4 py-2.5 rounded-xl text-xs sm:text-sm font-extrabold bg-gradient-to-r from-amber-500 to-amber-400 text-obsidian hover:brightness-110 transition cursor-pointer shrink-0"
                >
                  إرسال
                </button>
              </form>
            </div>`
      }
    </div>
  `;

  const box = container.querySelector('.chat-messages-box');
  if (box) {
    box.scrollTop = box.scrollHeight;
    box.querySelectorAll('[data-lightbox]').forEach((img) => {
      img.addEventListener('click', () => onOpenLightbox(img.getAttribute('data-lightbox')));
    });
  }

  if (locked) return;

  const form = container.querySelector('.chat-send-form');
  const fileInput = container.querySelector('.chat-file-input');
  const attachBtn = container.querySelector('.chat-attach-btn');
  const textInput = container.querySelector('.chat-text-input');
  const submitBtn = container.querySelector('.chat-submit-btn');
  const previewsHost = container.querySelector('.chat-pending-previews');

  let pendingFiles = [];

  const renderPending = () => {
    if (pendingFiles.length === 0) {
      previewsHost.classList.add('hidden');
      previewsHost.classList.remove('flex');
      previewsHost.innerHTML = '';
      return;
    }
    previewsHost.classList.remove('hidden');
    previewsHost.classList.add('flex');
    previewsHost.innerHTML = '';
    pendingFiles.forEach((f, idx) => {
      const url = URL.createObjectURL(f);
      const item = document.createElement('div');
      item.className = 'relative w-16 h-12 rounded-lg overflow-hidden border border-slate-700';
      item.innerHTML = `
        <img src="${url}" class="w-full h-full object-cover" />
        <button type="button" class="absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-black/80 text-white text-[10px] leading-none cursor-pointer">✕</button>
      `;
      item.querySelector('button').addEventListener('click', () => {
        pendingFiles.splice(idx, 1);
        renderPending();
      });
      previewsHost.appendChild(item);
    });
  };

  attachBtn.addEventListener('click', () => fileInput.click());
  fileInput.addEventListener('change', () => {
    for (const f of fileInput.files || []) {
      if (f.type.startsWith('image/')) pendingFiles.push(f);
    }
    fileInput.value = '';
    renderPending();
  });

  textInput.addEventListener('paste', (e) => {
    const items = e.clipboardData?.items;
    if (!items) return;
    let added = false;
    for (const item of items) {
      if (item.type.startsWith('image/')) {
        const file = item.getAsFile();
        if (file) {
          pendingFiles.push(file);
          added = true;
        }
      }
    }
    if (added) renderPending();
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const message = textInput.value.trim();
    if (!message && pendingFiles.length === 0) return;

    submitBtn.disabled = true;
    submitBtn.textContent = '...';

    try {
      const uploadedUrls = [];
      for (let i = 0; i < pendingFiles.length; i++) {
        const f = pendingFiles[i];
        const ext = f.name.includes('.') ? f.name.split('.').pop() : 'png';
        const path = `${currentUser.id}/chat-${report.id}-${Date.now()}-${i}.${ext}`;
        const { error: upErr } = await supabase.storage
          .from('report-images')
          .upload(path, f, { contentType: f.type, upsert: false });
        if (upErr) throw upErr;
        const { data: pub } = supabase.storage.from('report-images').getPublicUrl(path);
        uploadedUrls.push(pub.publicUrl);
      }

      const { error: insErr } = await supabase.from('report_messages').insert({
        report_id: report.id,
        user_id: currentUser.id,
        sender_email: currentUser.email,
        is_admin: isAdminView,
        message,
        image_urls: uploadedUrls,
      });
      if (insErr) throw insErr;

      textInput.value = '';
      pendingFiles = [];
      renderPending();
      await onMessageSent();
    } catch (err) {
      alert(`تعذر إرسال الرسالة: ${err.message}`);
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = 'إرسال';
    }
  });
}
