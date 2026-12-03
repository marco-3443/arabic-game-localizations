mod csp_auditor;
mod integrity_signer;
mod secret_scanner;

use std::env;
use std::path::PathBuf;
use std::process::ExitCode;

fn resolve_project_root() -> PathBuf {
    let cwd = env::current_dir().unwrap_or_else(|_| PathBuf::from("."));
    if cwd.join("package.json").exists() {
        return cwd;
    }
    if let Some(parent) = cwd.parent().and_then(|p| p.parent()) {
        if parent.join("package.json").exists() {
            return parent.to_path_buf();
        }
    }
    cwd
}

fn main() -> ExitCode {
    let args: Vec<String> = env::args().collect();
    let verify_dist = args.iter().any(|a| a == "--verify-dist");
    let root = resolve_project_root();

    println!("============================================================");
    println!("[rust-guard] Arabic Game Localizations Security Suite v0.2");
    println!("[rust-guard] Workspace: {}", root.display());
    println!("============================================================");

    if verify_dist {
        let dist_dir = root.join("dist");
        println!("[1/3] Scanning built dist/ artifacts for exposed secrets...");
        match secret_scanner::run_secret_scan(&root, true) {
            Ok(_) => println!("  [OK] Zero secrets or forbidden links in dist/."),
            Err(errs) => {
                for e in errs {
                    eprintln!("  [FAIL] {}", e);
                }
                return ExitCode::FAILURE;
            }
        }

        println!("[2/3] Auditing CSP meta tags in dist/ HTML pages...");
        match csp_auditor::run_csp_audit(&dist_dir) {
            Ok(count) => println!("  [OK] Verified strict CSP across {} dist/ HTML files.", count),
            Err(errs) => {
                for e in errs {
                    eprintln!("  [FAIL] {}", e);
                }
                return ExitCode::FAILURE;
            }
        }

        println!("[3/3] Verifying dist/data/games.json SHA-256 parity...");
        match integrity_signer::verify_dist_integrity(&root) {
            Ok(sha) => println!("  [OK] dist/data/games.json verified (SHA-256: {}).", sha),
            Err(errs) => {
                for e in errs {
                    eprintln!("  [FAIL] {}", e);
                }
                return ExitCode::FAILURE;
            }
        }

        println!("============================================================");
        println!("[rust-guard] DIST VERIFICATION PASSED!");
        println!("============================================================");
        return ExitCode::SUCCESS;
    }

    println!("[1/3] Running Secret Scanner & Entropy Audit...");
    match secret_scanner::run_secret_scan(&root, false) {
        Ok(_) => println!("  [OK] Zero exposed secrets, unauthorized emails, or forbidden links."),
        Err(errs) => {
            for e in errs {
                eprintln!("  [FAIL] {}", e);
            }
            return ExitCode::FAILURE;
        }
    }

    println!("[2/3] Auditing Content-Security-Policy (CSP) across HTML pages...");
    match csp_auditor::run_csp_audit(&root) {
        Ok(count) => println!("  [OK] Strict CSP verified across {} HTML pages.", count),
        Err(errs) => {
            for e in errs {
                eprintln!("  [FAIL] {}", e);
            }
            return ExitCode::FAILURE;
        }
    }

    println!("[3/3] Signing games.json & generating src/security/generated_manifest.rs...");
    match integrity_signer::sign_and_generate_manifest(&root) {
        Ok(summary) => {
            println!("  [OK] Verified {} games in games.json.", summary.game_count);
            println!("  [OK] games.json SHA-256: {}", summary.games_json_sha256);
            println!("  [OK] Generated WASM manifest: {}", summary.manifest_path);
            println!("  [OK] Encrypted backup: {}", summary.backup_path);
        }
        Err(errs) => {
            for e in errs {
                eprintln!("  [FAIL] {}", e);
            }
            return ExitCode::FAILURE;
        }
    }

    println!("============================================================");
    println!("[rust-guard] ALL SECURITY CHECKS PASSED!");
    println!("============================================================");
    ExitCode::SUCCESS
}
