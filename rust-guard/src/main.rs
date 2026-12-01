use std::env;
use std::fs;
use std::path::{Path, PathBuf};
use std::process::Command;
use std::time::{SystemTime, UNIX_EPOCH};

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
            w[i] = u32::from_be_bytes([chunk[i * 4], chunk[i * 4 + 1], chunk[i * 4 + 2], chunk[i * 4 + 3]]);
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

fn sha256_hex(data: &[u8]) -> String {
    compute_sha256(data).iter().map(|b| format!("{:02x}", b)).collect()
}

fn scan_dir_secrets(dir: &Path, findings: &mut Vec<String>) {
    let Ok(entries) = fs::read_dir(dir) else { return };
    for entry in entries.flatten() {
        let path = entry.path();
        let name = path.file_name().and_then(|n| n.to_str()).unwrap_or("");
        if path.is_dir() {
            if matches!(name, "node_modules" | "dist" | "target" | ".git" | "backups" | "rust-guard") {
                continue;
            }
            scan_dir_secrets(&path, findings);
            continue;
        }
        let ext = path.extension().and_then(|e| e.to_str()).unwrap_or("");
        if !matches!(ext, "js" | "ts" | "html" | "css" | "json" | "py" | "rs" | "sql" | "yml" | "yaml") {
            continue;
        }
        let Ok(content) = fs::read_to_string(&path) else { continue };
        let lower = content.to_ascii_lowercase();
        let patterns = [
            ("service_role", "Supabase service_role key reference"),
            ("ghp_", "GitHub classic PAT"),
            ("github_pat_", "GitHub fine-grained PAT"),
            ("sk_live_", "Live API secret key"),
            ("-----begin private key-----", "Private key block"),
        ];
        for (pat, label) in patterns {
            if lower.contains(pat) && !path.ends_with("security_policies.sql") {
                findings.push(format!("{}: detected {}", path.display(), label));
            }
        }
    }
}

fn extract_download_urls(json_str: &str) -> Vec<String> {
    let mut urls = Vec::new();
    let needle = "\"download_url\"";
    let mut idx = 0;
    while let Some(pos) = json_str[idx..].find(needle) {
        let start = idx + pos + needle.len();
        if let Some(colon) = json_str[start..].find(':') {
            let after_colon = start + colon + 1;
            if let Some(q1) = json_str[after_colon..].find('"') {
                let val_start = after_colon + q1 + 1;
                if let Some(q2) = json_str[val_start..].find('"') {
                    let url = json_str[val_start..val_start + q2].to_string();
                    if url.starts_with("http") {
                        urls.push(url);
                    }
                    idx = val_start + q2 + 1;
                    continue;
                }
            }
        }
        break;
    }
    urls
}

fn download_and_hash(url: &str, tmp_path: &Path) -> Result<(String, u64), String> {
    let out = Command::new("curl")
        .args(["-sSL", "-w", "%{http_code}", "-o"])
        .arg(tmp_path)
        .arg(url)
        .output()
        .map_err(|e| format!("failed to run curl: {}", e))?;

    let status = String::from_utf8_lossy(&out.stdout).trim().to_string();
    if status != "200" {
        return Err(format!("HTTP {} for {}", status, url));
    }
    let bytes = fs::read(tmp_path).map_err(|e| format!("read tmp failed: {}", e))?;
    let hash = sha256_hex(&bytes);
    Ok((hash, bytes.len() as u64))
}

fn inject_sha256_into_games_json(json_str: &str, url: &str, hash: &str) -> String {
    let Some(url_pos) = json_str.find(url) else {
        return json_str.to_string();
    };
    let line_end = json_str[url_pos..].find('\n').map(|p| url_pos + p).unwrap_or(json_str.len());
    let next_block_end = json_str[line_end..].find("\"description\"").map(|p| line_end + p).unwrap_or(json_str.len());
    let segment = &json_str[line_end..next_block_end];

    if let Some(sha_rel) = segment.find("\"sha256\"") {
        let abs_sha = line_end + sha_rel;
        if let Some(colon) = json_str[abs_sha..].find(':') {
            let after = abs_sha + colon + 1;
            if let Some(q1) = json_str[after..].find('"') {
                let s1 = after + q1 + 1;
                if let Some(q2) = json_str[s1..].find('"') {
                    let mut updated = String::with_capacity(json_str.len());
                    updated.push_str(&json_str[..s1]);
                    updated.push_str(hash);
                    updated.push_str(&json_str[s1 + q2..]);
                    return updated;
                }
            }
        }
    }

    let indent = "      ";
    let insertion = format!("\n{}\"sha256\": \"{}\",", indent, hash);
    let mut updated = String::with_capacity(json_str.len() + insertion.len());
    updated.push_str(&json_str[..line_end]);
    updated.push_str(&insertion);
    updated.push_str(&json_str[line_end..]);
    updated
}

fn xor_encrypt_backup(data: &[u8], key: &[u8]) -> Vec<u8> {
    data.iter().enumerate().map(|(i, b)| b ^ key[i % key.len()]).collect()
}

fn main() {
    let args: Vec<String> = env::args().collect();
    let check_only = args.iter().any(|a| a == "--check-only");
    let root = env::current_dir().expect("cwd");

    println!("[rust-guard] 1/3 Running Secret Scanner...");
    let mut findings = Vec::new();
    scan_dir_secrets(&root, &mut findings);
    if !findings.is_empty() {
        for f in &findings {
            eprintln!("  [SECRET ALERT] {}", f);
        }
        std::process::exit(1);
    }
    println!("  [OK] Zero exposed secrets detected.");

    let games_path = root.join("public").join("data").join("games.json");
    let mut games_json = fs::read_to_string(&games_path).expect("failed to read public/data/games.json");

    println!("[rust-guard] 2/3 Creating encrypted backup & verifying games.json...");
    let backups_dir = root.join("backups");
    let _ = fs::create_dir_all(&backups_dir);
    let ts = SystemTime::now().duration_since(UNIX_EPOCH).unwrap_or_default().as_secs();
    let enc_bytes = xor_encrypt_backup(games_json.as_bytes(), b"arabic-game-localizations-guard-2026");
    let enc_path = backups_dir.join(format!("games.{}.json.enc", ts));
    fs::write(&enc_path, &enc_bytes).expect("failed to write encrypted backup");
    let json_sig = sha256_hex(games_json.as_bytes());
    fs::write(backups_dir.join("games.latest.sha256"), format!("{}\n", json_sig)).ok();
    println!("  [OK] Encrypted backup written: {} (SHA-256: {})", enc_path.display(), json_sig);

    println!("[rust-guard] 3/3 Verifying download URLs (HTTP 200) & computing SHA-256 checksums...");
    let urls = extract_download_urls(&games_json);
    let tmp_dir = env::temp_dir();
    let mut all_ok = true;

    for (idx, url) in urls.iter().enumerate() {
        let tmp_file: PathBuf = tmp_dir.join(format!("rust_guard_dl_{}.zip", idx));
        match download_and_hash(url, &tmp_file) {
            Ok((hash, size)) => {
                println!("  [HTTP 200] {} ({} bytes) -> sha256: {}", url, size, hash);
                if !check_only {
                    games_json = inject_sha256_into_games_json(&games_json, url, &hash);
                }
            }
            Err(err) => {
                eprintln!("  [ERROR] {}", err);
                all_ok = false;
            }
        }
        let _ = fs::remove_file(&tmp_file);
    }

    if !all_ok {
        std::process::exit(1);
    }

    if !check_only {
        fs::write(&games_path, &games_json).expect("failed to write updated games.json");
        println!("[rust-guard] Updated public/data/games.json with verified SHA-256 checksums.");
    }
}
