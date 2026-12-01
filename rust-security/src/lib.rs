use std::alloc::{alloc as std_alloc, dealloc as std_dealloc, Layout};
use std::slice;
use std::sync::atomic::{AtomicUsize, Ordering};

static LAST_OUTPUT_LEN: AtomicUsize = AtomicUsize::new(0);
static mut LAST_SUBMIT_MS: f64 = 0.0;

#[no_mangle]
pub extern "C" fn alloc(len: usize) -> *mut u8 {
    if len == 0 {
        return std::ptr::NonNull::<u8>::dangling().as_ptr();
    }
    let layout = Layout::from_size_align(len, 1).expect("invalid layout");
    unsafe { std_alloc(layout) }
}

#[no_mangle]
pub extern "C" fn dealloc(ptr: *mut u8, len: usize) {
    if len == 0 || ptr.is_null() {
        return;
    }
    let layout = Layout::from_size_align(len, 1).expect("invalid layout");
    unsafe { std_dealloc(ptr, layout) };
}

#[no_mangle]
pub extern "C" fn last_output_len() -> usize {
    LAST_OUTPUT_LEN.load(Ordering::SeqCst)
}

fn read_str(ptr: *const u8, len: usize) -> String {
    if ptr.is_null() || len == 0 {
        return String::new();
    }
    let bytes = unsafe { slice::from_raw_parts(ptr, len) };
    String::from_utf8_lossy(bytes).into_owned()
}

fn return_string(s: String) -> *const u8 {
    let bytes = s.into_bytes();
    let len = bytes.len();
    LAST_OUTPUT_LEN.store(len, Ordering::SeqCst);
    if len == 0 {
        return std::ptr::NonNull::<u8>::dangling().as_ptr();
    }
    let ptr = alloc(len);
    unsafe {
        std::ptr::copy_nonoverlapping(bytes.as_ptr(), ptr, len);
    }
    ptr
}

fn strip_case_insensitive(input: &str, needle: &str) -> String {
    let lower = input.to_ascii_lowercase();
    let mut out = String::with_capacity(input.len());
    let mut idx = 0;
    while let Some(pos) = lower[idx..].find(needle) {
        let abs = idx + pos;
        out.push_str(&input[idx..abs]);
        idx = abs + needle.len();
    }
    out.push_str(&input[idx..]);
    out
}

/// Zero-XSS Sanitizer: removes dangerous URI schemes/tags and HTML-escapes special characters.
#[no_mangle]
pub extern "C" fn sanitize_text(ptr: *const u8, len: usize) -> *const u8 {
    let raw = read_str(ptr, len);
    let mut cleaned = raw.replace('\0', "");
    for danger in [
        "javascript:",
        "vbscript:",
        "data:text/html",
        "<script",
        "</script",
        "<iframe",
        "</iframe",
        "<object",
        "<embed",
    ] {
        cleaned = strip_case_insensitive(&cleaned, danger);
    }

    let mut escaped = String::with_capacity(cleaned.len());
    for ch in cleaned.chars() {
        match ch {
            '&' => escaped.push_str("&amp;"),
            '<' => escaped.push_str("&lt;"),
            '>' => escaped.push_str("&gt;"),
            '"' => escaped.push_str("&quot;"),
            '\'' => escaped.push_str("&#39;"),
            _ => escaped.push(ch),
        }
    }
    return_string(escaped)
}

/// Sanitizes uploaded file names against path traversal and control characters.
#[no_mangle]
pub extern "C" fn sanitize_filename(ptr: *const u8, len: usize) -> *const u8 {
    let raw = read_str(ptr, len);
    let mut out = String::with_capacity(raw.len());
    for ch in raw.chars() {
        if ch.is_ascii_alphanumeric() || ch == '.' || ch == '-' || ch == '_' {
            out.push(ch);
        } else if ch == ' ' {
            out.push('_');
        }
    }
    while out.contains("..") {
        out = out.replace("..", ".");
    }
    let trimmed = out.trim_matches('.').to_string();
    if trimmed.is_empty() {
        return_string("upload.png".to_string());
    }
    return_string(trimmed)
}

/// Pure Rust FIPS 180-4 SHA-256 implementation.
fn compute_sha256(data: &[u8]) -> [u8; 32] {
    const K: [u32; 64] = [
        0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
        0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
        0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
        0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
        0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
        0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
        0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
        0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
    ];

    let mut h: [u32; 8] = [
        0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a,
        0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19,
    ];

    let bit_len = (data.len() as u64).wrapping_mul(8);
    let mut padded = data.to_vec();
    padded.push(0x80);
    while (padded.len() % 64) != 56 {
        padded.push(0);
    }
    padded.extend_from_slice(&bit_len.to_be_bytes());

    for chunk in padded.chunks_exact(64) {
        let mut w = [0u32; 64];
        for i in 0..16 {
            w[i] = u32::from_be_bytes([
                chunk[i * 4],
                chunk[i * 4 + 1],
                chunk[i * 4 + 2],
                chunk[i * 4 + 3],
            ]);
        }
        for i in 16..64 {
            let s0 = w[i - 15].rotate_right(7) ^ w[i - 15].rotate_right(18) ^ (w[i - 15] >> 3);
            let s1 = w[i - 2].rotate_right(17) ^ w[i - 2].rotate_right(19) ^ (w[i - 2] >> 10);
            w[i] = w[i - 16].wrapping_add(s0).wrapping_add(w[i - 7]).wrapping_add(s1);
        }

        let [mut a, mut b, mut c, mut d, mut e, mut f, mut g, mut hh] = h;
        for i in 0..64 {
            let s1 = e.rotate_right(6) ^ e.rotate_right(11) ^ e.rotate_right(25);
            let ch = (e & f) ^ ((!e) & g);
            let temp1 = hh.wrapping_add(s1).wrapping_add(ch).wrapping_add(K[i]).wrapping_add(w[i]);
            let s0 = a.rotate_right(2) ^ a.rotate_right(13) ^ a.rotate_right(22);
            let maj = (a & b) ^ (a & c) ^ (b & c);
            let temp2 = s0.wrapping_add(maj);

            hh = g;
            g = f;
            f = e;
            e = d.wrapping_add(temp1);
            d = c;
            c = b;
            b = a;
            a = temp1.wrapping_add(temp2);
        }

        h[0] = h[0].wrapping_add(a);
        h[1] = h[1].wrapping_add(b);
        h[2] = h[2].wrapping_add(c);
        h[3] = h[3].wrapping_add(d);
        h[4] = h[4].wrapping_add(e);
        h[5] = h[5].wrapping_add(f);
        h[6] = h[6].wrapping_add(g);
        h[7] = h[7].wrapping_add(hh);
    }

    let mut out = [0u8; 32];
    for (i, word) in h.iter().enumerate() {
        out[i * 4..i * 4 + 4].copy_from_slice(&word.to_be_bytes());
    }
    out
}

#[no_mangle]
pub extern "C" fn sha256_hex(ptr: *const u8, len: usize) -> *const u8 {
    let bytes = if ptr.is_null() || len == 0 {
        &[]
    } else {
        unsafe { slice::from_raw_parts(ptr, len) }
    };
    let digest = compute_sha256(bytes);
    let mut hex = String::with_capacity(64);
    for b in digest {
        hex.push_str(&format!("{:02x}", b));
    }
    return_string(hex)
}

/// Validates official GitHub Releases download URL and 64-hex SHA-256 checksum.
/// Returns 1 if valid, 0 if invalid.
#[no_mangle]
pub extern "C" fn verify_game_entry(
    url_ptr: *const u8,
    url_len: usize,
    sha_ptr: *const u8,
    sha_len: usize,
) -> i32 {
    let url = read_str(url_ptr, url_len);
    let url_trimmed = url.trim();
    if url_trimmed.is_empty() || url_trimmed == "#" {
        return 1;
    }
    let allowed_prefix = "https://github.com/marco-3443/arabic-game-localizations/releases/download/";
    if !url_trimmed.starts_with(allowed_prefix) {
        return 0;
    }
    let sha = read_str(sha_ptr, sha_len);
    let sha_trimmed = sha.trim();
    if sha_trimmed.len() == 64 && sha_trimmed.chars().all(|c| c.is_ascii_hexdigit()) {
        1
    } else {
        0
    }
}

/// Stateful rate limiter in Wasm memory.
/// Returns 0.0 if allowed (and updates LAST_SUBMIT_MS), or remaining ms (> 0.0) if blocked.
#[no_mangle]
pub extern "C" fn check_rate_limit(now_ms: f64, cooldown_ms: f64) -> f64 {
    unsafe {
        if LAST_SUBMIT_MS > 0.0 {
            let elapsed = now_ms - LAST_SUBMIT_MS;
            if elapsed >= 0.0 && elapsed < cooldown_ms {
                return cooldown_ms - elapsed;
            }
        }
        LAST_SUBMIT_MS = now_ms;
        0.0
    }
}

/// Strict admin guard: returns 1 iff email matches fortnite136we@gmail.com.
#[no_mangle]
pub extern "C" fn is_admin_email(ptr: *const u8, len: usize) -> i32 {
    let email = read_str(ptr, len).trim().to_ascii_lowercase();
    if email == "fortnite136we@gmail.com" {
        1
    } else {
        0
    }
}
