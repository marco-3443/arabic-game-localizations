use std::fs;
use std::path::Path;

const REQUIRED_HTML_FILES: &[&str] = &[
    "index.html",
    "game.html",
    "admin.html",
    "site-settings.html",
    "auth.html",
    "methodology.html",
    "reports.html",
    "suggestions.html",
    "tickets.html",
];

fn extract_csp_content(html: &str) -> Option<String> {
    let lower = html.to_ascii_lowercase();
    let meta_pos = lower.find("http-equiv=\"content-security-policy\"")
        .or_else(|| lower.find("http-equiv='content-security-policy'"))?;

    let tag_start = lower[..meta_pos].rfind('<')?;
    let tag_end = lower[meta_pos..].find('>')? + meta_pos;
    let tag = &html[tag_start..=tag_end];
    let tag_lower = tag.to_ascii_lowercase();

    let content_idx = tag_lower.find("content=")?;
    let after_eq = &tag[content_idx + "content=".len()..];
    let quote = after_eq.chars().next()?;
    if quote != '"' && quote != '\'' {
        return None;
    }
    let inner = &after_eq[1..];
    let end_quote = inner.find(quote)?;
    Some(inner[..end_quote].to_string())
}

fn validate_csp(file_label: &str, html: &str, errors: &mut Vec<String>) {
    let Some(csp) = extract_csp_content(html) else {
        errors.push(format!(
            "{}: missing <meta http-equiv=\"Content-Security-Policy\" ...>",
            file_label
        ));
        return;
    };

    let csp_lower = csp.to_ascii_lowercase();

    // Must never allow 'unsafe-eval'
    if csp_lower.contains("'unsafe-eval'") {
        errors.push(format!(
            "{}: CSP must NOT allow 'unsafe-eval'",
            file_label
        ));
    }

    // Must define connect-src with required trusted endpoints and no wildcard '*'
    let Some(connect_pos) = csp_lower.find("connect-src") else {
        errors.push(format!(
            "{}: CSP missing connect-src directive",
            file_label
        ));
        return;
    };
    let connect_slice = &csp_lower[connect_pos..];
    let connect_end = connect_slice.find(';').unwrap_or(connect_slice.len());
    let connect_directive = &connect_slice[..connect_end];

    if connect_directive.split_whitespace().any(|tok| tok == "*") {
        errors.push(format!(
            "{}: CSP connect-src must not contain wildcard '*'",
            file_label
        ));
    }

    let required_hosts = [
        "zggsutzcdmaixthxgpih.supabase.co",
        "store.steampowered.com",
        "github.com",
    ];
    for host in required_hosts {
        if !connect_directive.contains(host) {
            errors.push(format!(
                "{}: CSP connect-src missing required host '{}'",
                file_label, host
            ));
        }
    }

    // Verify img-src allows Steam cover CDNs (shared.akamai.steamstatic.com / cdn.akamai.steamstatic.com or https:)
    if let Some(img_pos) = csp_lower.find("img-src") {
        let img_slice = &csp_lower[img_pos..];
        let img_end = img_slice.find(';').unwrap_or(img_slice.len());
        let img_directive = &img_slice[..img_end];
        let allows_steam_imgs = img_directive.contains("https:")
            || (img_directive.contains("shared.akamai.steamstatic.com")
                && img_directive.contains("cdn.akamai.steamstatic.com"));
        if !allows_steam_imgs {
            errors.push(format!(
                "{}: CSP img-src must allow Steam cover CDNs (shared.akamai.steamstatic.com / cdn.akamai.steamstatic.com or https:)",
                file_label
            ));
        }
    }
}

pub fn run_csp_audit(base_dir: &Path) -> Result<usize, Vec<String>> {
    let mut errors = Vec::new();
    let mut checked = 0usize;

    for rel in REQUIRED_HTML_FILES {
        let path = base_dir.join(rel);
        if !path.exists() {
            errors.push(format!("Required HTML file missing: {}", path.display()));
            continue;
        }
        match fs::read_to_string(&path) {
            Ok(html) => {
                validate_csp(rel, &html, &mut errors);
                checked += 1;
            }
            Err(err) => {
                errors.push(format!("Failed to read {}: {}", path.display(), err));
            }
        }
    }

    if errors.is_empty() {
        Ok(checked)
    } else {
        Err(errors)
    }
}
