const BASE = import.meta.env.BASE_URL;
const encoder = new TextEncoder();
const decoder = new TextDecoder();

let wasmExports = null;
let initPromise = null;

export async function initSecurityWasm() {
  if (wasmExports) return true;
  if (initPromise) return initPromise;

  initPromise = (async () => {
    try {
      const wasmUrl = `${BASE}wasm/rust_security.wasm`;
      let instance;
      if (typeof WebAssembly.instantiateStreaming === 'function') {
        try {
          const res = await fetch(wasmUrl, { cache: 'no-cache' });
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          const result = await WebAssembly.instantiateStreaming(res, {});
          instance = result.instance;
        } catch {
          const res = await fetch(wasmUrl, { cache: 'no-cache' });
          const bytes = await res.arrayBuffer();
          const result = await WebAssembly.instantiate(bytes, {});
          instance = result.instance;
        }
      } else {
        const res = await fetch(wasmUrl, { cache: 'no-cache' });
        const bytes = await res.arrayBuffer();
        const result = await WebAssembly.instantiate(bytes, {});
        instance = result.instance;
      }
      wasmExports = instance.exports;
      return true;
    } catch {
      wasmExports = null;
      return false;
    }
  })();

  return initPromise;
}

export function isWasmActive() {
  return Boolean(wasmExports);
}

function writeWasmStr(str) {
  const bytes = encoder.encode(String(str ?? ''));
  const ptr = wasmExports.alloc(bytes.length);
  const mem = new Uint8Array(wasmExports.memory.buffer, ptr, bytes.length);
  mem.set(bytes);
  return { ptr, len: bytes.length };
}

function readAndFreeWasmStr(outPtr) {
  const outLen = wasmExports.last_output_len();
  if (!outPtr || outLen === 0) return '';
  const mem = new Uint8Array(wasmExports.memory.buffer, outPtr, outLen);
  const str = decoder.decode(mem);
  wasmExports.dealloc(outPtr, outLen);
  return str;
}

export function wasmSanitizeText(input) {
  const raw = String(input ?? '');
  if (!wasmExports) {
    return raw
      .replace(/<script[\s\S]*?>/gi, '')
      .replace(/<\/script>/gi, '')
      .replace(/javascript:/gi, '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }
  const { ptr, len } = writeWasmStr(raw);
  const outPtr = wasmExports.sanitize_text(ptr, len);
  wasmExports.dealloc(ptr, len);
  return readAndFreeWasmStr(outPtr);
}

export function wasmSanitizeFilename(name) {
  const raw = String(name ?? 'upload.png');
  if (!wasmExports) {
    return raw.replace(/[^a-zA-Z0-9._-]/g, '_').replace(/\.{2,}/g, '.');
  }
  const { ptr, len } = writeWasmStr(raw);
  const outPtr = wasmExports.sanitize_filename(ptr, len);
  wasmExports.dealloc(ptr, len);
  return readAndFreeWasmStr(outPtr);
}

export function wasmVerifyGameEntry(downloadUrl, sha256) {
  const url = String(downloadUrl ?? '');
  const sha = String(sha256 ?? '');
  if (!wasmExports) {
    if (!url.trim() || url.trim() === '#') return true;
    return (
      url.startsWith('https://github.com/marco-3443/arabic-game-localizations/releases/download/') &&
      /^[a-fA-F0-9]{64}$/.test(sha.trim())
    );
  }
  const u = writeWasmStr(url);
  const s = writeWasmStr(sha);
  const ok = wasmExports.verify_game_entry(u.ptr, u.len, s.ptr, s.len);
  wasmExports.dealloc(u.ptr, u.len);
  wasmExports.dealloc(s.ptr, s.len);
  return ok === 1;
}

let fallbackLastSubmit = 0;
export function wasmCheckRateLimit(cooldownMs = 30000) {
  const now = Date.now();
  if (!wasmExports) {
    if (fallbackLastSubmit > 0 && now - fallbackLastSubmit < cooldownMs) {
      return cooldownMs - (now - fallbackLastSubmit);
    }
    fallbackLastSubmit = now;
    return 0;
  }
  return wasmExports.check_rate_limit(now, cooldownMs);
}

export function wasmIsAdminEmail(email) {
  const raw = String(email ?? '');
  if (!wasmExports) {
    return raw.trim().toLowerCase() === 'fortnite136we@gmail.com';
  }
  const { ptr, len } = writeWasmStr(raw);
  const res = wasmExports.is_admin_email(ptr, len);
  wasmExports.dealloc(ptr, len);
  return res === 1;
}
