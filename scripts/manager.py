#!/usr/bin/env python3
"""أداة الأتمتة والنشر الرسمية لموقع تعريبات الألعاب العربية (wessam alghamdy63)."""

import json
import os
import re
import shutil
import subprocess
import sys
import urllib.request
import zipfile
from datetime import date
from pathlib import Path

OFFICIAL_SITE_URL = "https://marco-3443.github.io/arabic-game-localizations/"


def resolve_bin(name: str, fallback_win: str) -> str:
    found = shutil.which(name)
    if found:
        return found
    if os.path.exists(fallback_win):
        return fallback_win
    print(f"خطأ: لم يتم العثور على {name}.")
    sys.exit(1)


def load_games(games_path: Path) -> dict:
    with games_path.open("r", encoding="utf-8") as f:
        return json.load(f)


def save_games(games_path: Path, db: dict) -> None:
    with games_path.open("w", encoding="utf-8") as f:
        json.dump(db, f, ensure_ascii=False, indent=2)
        f.write("\n")


def slugify(text: str) -> str:
    return re.sub(r"[^a-z0-9]+", "-", text.lower()).strip("-") or "game"


def build_readme_text(game: dict) -> str:
    steps = "\n".join(f"{i}. {s}" for i, s in enumerate(game.get("install_steps", []), start=1))
    return (
        "====================================================================\n"
        "⚠️ تنبيه هام قبل التركيب أو الإبلاغ عن أي مشكلة:\n"
        f"يرجى زيارة موقعنا الرسمي باستمرار: {OFFICIAL_SITE_URL}\n"
        "للتحقق من وجود تحديثات أو إصلاحات جديدة لهذا التعريب.\n"
        "====================================================================\n\n"
        f"تعريب: {game['title_en']} ({game.get('version', 'v1.0')})\n"
        f"نسبة الإنجاز: {game.get('progress', 100)}%\n"
        "تطوير وإشراف: wessam alghamdy63\n\n"
        "خطوات التركيب:\n"
        f"{steps}\n\n"
        "====================================================================\n"
        f"احرص دائماً على تحميل أحدث نسخة من موقعنا الرسمي: {OFFICIAL_SITE_URL}\n"
        "وفي حال استمرار أي مشكلة، يمكنك إرسال بلاغ مرفق بالصور عبر الموقع.\n"
        "====================================================================\n"
    )


def package_zip(source_path: Path, out_zip: Path, game: dict) -> None:
    with zipfile.ZipFile(out_zip, "w", zipfile.ZIP_DEFLATED) as zf:
        if source_path.is_dir():
            for f in source_path.rglob("*"):
                if f.is_file() and f.name != "طريقة_التركيب.txt":
                    zf.write(f, f.relative_to(source_path))
        else:
            zf.write(source_path, source_path.name)
        zf.writestr("طريقة_التركيب.txt", build_readme_text(game).encode("utf-8"))


def upload_and_verify(gh: str, repo: str, tag: str, version: str, zip_path: Path, notes: str) -> tuple[str, str]:
    repo_args = ["--repo", repo] if repo else []
    chk = subprocess.run([gh, "release", "view", tag, *repo_args], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    if chk.returncode == 0:
        subprocess.run([gh, "release", "upload", tag, str(zip_path), "--clobber", *repo_args], check=True)
        subprocess.run([gh, "release", "edit", tag, "--title", version, "--notes", notes, *repo_args], check=True)
    else:
        subprocess.run([gh, "release", "create", tag, str(zip_path), "--title", version, "--notes", notes, *repo_args], check=True)

    view = subprocess.run([gh, "release", "view", tag, "--json", "assets", *repo_args], capture_output=True, text=True, check=True)
    assets = json.loads(view.stdout).get("assets", [])
    dl_url = next((a["url"] for a in assets if a["name"] == zip_path.name), assets[0]["url"])
    status = urllib.request.urlopen(urllib.request.Request(dl_url, method="HEAD")).status
    if status != 200:
        raise RuntimeError(f"Unexpected HTTP {status} for {dl_url}")
    size_mb = f"{zip_path.stat().st_size / (1024 * 1024):.2f} MB"
    return dl_url, size_mb


def main() -> None:
    root = Path(__file__).resolve().parent.parent
    games_path = root / "public" / "data" / "games.json"
    gh = resolve_bin("gh", r"C:\Program Files\GitHub CLI\gh.exe")
    git_bin = resolve_bin("git", r"C:\Program Files\Git\cmd\git.exe")
    npm_bin = shutil.which("npm.cmd") or shutil.which("npm") or "npm"

    db = load_games(games_path)
    games = db.setdefault("games", [])
    repo = db.get("repo", "marco-3443/arabic-game-localizations")

    print("\n=== أداة إدارة ونشر التعريبات (scripts/manager.py) ===\n")
    for idx, g in enumerate(games, start=1):
        print(f"  [{idx}] {g['title_en']} | {g['status']} ({g['progress']}%) | {g['version']}")

    try:
        choice = int(input("\nاختر رقم اللعبة للتحديث: ").strip())
        if not (1 <= choice <= len(games)):
            raise ValueError
    except ValueError:
        print("اختيار غير صالح.")
        sys.exit(1)

    selected = games[choice - 1]
    ver_in = input(f"الإصدار الجديد (الحالي {selected['version']}): ").strip()
    if ver_in:
        selected["version"] = ver_in

    prog_in = input(f"نسبة الإنجاز % (الحالية {selected['progress']}): ").strip()
    if prog_in.isdigit():
        selected["progress"] = min(100, max(0, int(prog_in)))

    if selected["progress"] == 100:
        selected["status"] = "مكتمل"
        wh_in = input(f"عدد ساعات العمل (الحالي {selected.get('workHours', '')}): ").strip()
        if wh_in.isdigit():
            selected["workHours"] = int(wh_in)
    else:
        selected["status"] = "قيد التطوير"
        selected.pop("workHours", None)

    selected["updated_at"] = str(date.today())
    notes = input("ملاحظات التحديث (Changelog): ").strip() or f"تحديث {selected['title_en']} ({selected['version']})"

    src_in = input("مسار ملف أو مجلد التعريب لضغطه ورفعه (اتركه فارغاً للتخطي): ").strip().strip('"').strip("'")
    if src_in:
        src_path = Path(src_in)
        if not src_path.exists():
            print(f"خطأ: المسار غير موجود: {src_path}")
            sys.exit(1)
        temp_dir = root / "releases_temp"
        temp_dir.mkdir(parents=True, exist_ok=True)
        safe_name = re.sub(r"[^A-Za-z0-9]+", "", selected["title_en"])
        zip_path = temp_dir / f"{safe_name}-Arabic-{selected['version']}.zip"
        package_zip(src_path, zip_path, selected)
        dl_url, size_mb = upload_and_verify(gh, repo, selected["release_tag"], selected["version"], zip_path, notes)
        selected["download_url"] = dl_url
        selected["file_size"] = size_mb
        shutil.rmtree(temp_dir, ignore_errors=True)
        print(f"تم الرفع والتحقق HTTP 200: {dl_url}")

    selected.setdefault("changelog", []).insert(0, {"version": selected["version"], "date": str(date.today()), "notes": notes})
    save_games(games_path, db)

    subprocess.run([npm_bin, "run", "build"], cwd=str(root), check=True)
    subprocess.run([git_bin, "-C", str(root), "add", "public/data/games.json"], check=True)
    subprocess.run(
        [git_bin, "-C", str(root), "commit", "-m", f"Update {selected['title_en']} localization ({selected['progress']}% - {selected['version']})"],
        check=True,
    )
    subprocess.run([git_bin, "-C", str(root), "push", "origin", "main"], check=True)
    print("\nتم النشر على GitHub Pages بنجاح!")


if __name__ == "__main__":
    main()
