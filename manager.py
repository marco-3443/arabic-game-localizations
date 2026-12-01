#!/usr/bin/env python3
"""أداة الإدارة والنشر الشاملة لموقع تعريبات الألعاب العربية (wessam alghamdy63)."""

import json
import os
import re
import shutil
import subprocess
import sys
import urllib.request
from datetime import date
from pathlib import Path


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


def download_cover(source: str, covers_dir: Path, slug: str) -> tuple[str, str]:
    covers_dir.mkdir(parents=True, exist_ok=True)
    if not source:
        return "covers/phantom-blade-zero.jpg", "cover"

    if source.isdigit():
        urls = [
            f"https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/{source}/header.jpg",
            f"https://cdn.akamai.steamstatic.com/steam/apps/{source}/header.jpg",
        ]
        try:
            api = f"https://store.steampowered.com/api/appdetails?appids={source}"
            req = urllib.request.Request(api, headers={"User-Agent": "Mozilla/5.0"})
            with urllib.request.urlopen(req, timeout=15) as r:
                info = json.loads(r.read().decode("utf-8"))
            hdr = info.get(source, {}).get("data", {}).get("header_image")
            if hdr:
                urls.insert(0, hdr)
        except Exception:
            pass

        for u in urls:
            try:
                req = urllib.request.Request(u, headers={"User-Agent": "Mozilla/5.0"})
                with urllib.request.urlopen(req, timeout=20) as r:
                    data = r.read()
                dest = covers_dir / f"{slug}.jpg"
                dest.write_bytes(data)
                print(f"تم تحميل غلاف Steam الرسمي: public/covers/{dest.name}")
                return f"covers/{dest.name}", "cover"
            except Exception:
                continue

    if source.startswith(("http://", "https://")):
        ext = ".png" if ".png" in source.lower() else ".jpg"
        dest = covers_dir / f"{slug}{ext}"
        try:
            req = urllib.request.Request(source, headers={"User-Agent": "Mozilla/5.0"})
            with urllib.request.urlopen(req, timeout=20) as r:
                dest.write_bytes(r.read())
            mode = "contain" if ext == ".png" else "cover"
            print(f"تم تحميل الغلاف من الرابط: public/covers/{dest.name}")
            return f"covers/{dest.name}", mode
        except Exception as exc:
            print(f"تعذر تحميل الصورة: {exc}")

    return "covers/phantom-blade-zero.jpg", "cover"


def upload_release_asset(gh: str, repo: str, tag: str, version: str, file_path: Path, notes: str) -> tuple[str, str]:
    repo_args = ["--repo", repo] if repo else []
    check = subprocess.run(
        [gh, "release", "view", tag, *repo_args],
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )
    if check.returncode == 0:
        subprocess.run(
            [gh, "release", "upload", tag, str(file_path), "--clobber", *repo_args],
            check=True,
        )
        subprocess.run(
            [gh, "release", "edit", tag, "--title", version, "--notes", notes, *repo_args],
            check=True,
        )
    else:
        subprocess.run(
            [gh, "release", "create", tag, str(file_path), "--title", version, "--notes", notes, *repo_args],
            check=True,
        )

    view = subprocess.run(
        [gh, "release", "view", tag, "--json", "url,assets", *repo_args],
        capture_output=True,
        text=True,
        check=True,
    )
    info = json.loads(view.stdout)
    assets = info.get("assets") or []
    download_url = info.get("url", "#")
    size_mb = f"{file_path.stat().st_size / (1024 * 1024):.1f} MB"
    for asset in assets:
        if asset.get("name") == file_path.name:
            download_url = asset.get("url") or download_url
            break
    if assets and download_url == info.get("url", "#"):
        download_url = assets[0].get("url") or download_url
    return download_url, size_mb


def main() -> None:
    root = Path(__file__).resolve().parent
    games_path = root / "public" / "data" / "games.json"
    covers_dir = root / "public" / "covers"

    gh = resolve_bin("gh", r"C:\Program Files\GitHub CLI\gh.exe")
    git_bin = resolve_bin("git", r"C:\Program Files\Git\cmd\git.exe")
    npm_bin = shutil.which("npm.cmd") or shutil.which("npm") or "npm"

    db = load_games(games_path)
    games = db.setdefault("games", [])
    repo = db.get("repo", "")

    print("\n=== مدير تعريبات الألعاب العربية (wessam alghamdy63) ===\n")
    print("  [0] + إضافة لعبة / مشروع جديد")
    for idx, g in enumerate(games, start=1):
        print(f"  [{idx}] {g['title_en']}  |  {g['status']} ({g['progress']}%)  |  {g['version']}")

    try:
        choice = int(input("\nاختر رقم اللعبة (أو 0 لإضافة لعبة جديدة): ").strip())
    except ValueError:
        print("اختيار غير صالح.")
        sys.exit(1)

    if choice == 0:
        title_en = input("اسم اللعبة الرسمي بالإنجليزية: ").strip()
        if not title_en:
            print("الاسم مطلوب.")
            sys.exit(1)
        default_slug = slugify(title_en)
        slug = input(f"معرّف اللعبة في الرابط id (افتراضي: {default_slug}): ").strip() or default_slug
        tag = input(f"وسم الإصدار (افتراضي: {slug}-ar): ").strip() or f"{slug}-ar"
        engine = input("المحرك (مثال: Unreal Engine 5): ").strip() or "PC"
        status_in = input("الحالة ([1] مكتمل، [2] قيد التطوير): ").strip()
        is_wip = status_in == "2"
        status = "قيد التطوير" if is_wip else "مكتمل"
        prog_in = input(f"نسبة الإنجاز % (افتراضي {'40' if is_wip else '100'}): ").strip()
        progress = int(prog_in) if prog_in.isdigit() else (40 if is_wip else 100)
        version = input("رقم الإصدار (مثال: v1.0): ").strip() or ("v0.1-alpha" if is_wip else "v1.0")
        cover_in = input("أدخل Steam AppID أو رابط صورة الغلاف (اختياري): ").strip()
        cover_rel, cover_mode = download_cover(cover_in, covers_dir, slug)

        selected = {
            "id": slug,
            "release_tag": tag,
            "title_en": title_en,
            "type": "لعبة",
            "genre": "تعريب",
            "engine": engine,
            "status": status,
            "stage_note": "مكتمل 100%" if not is_wip else f"قيد التطوير ({progress}%)",
            "progress": progress,
            "version": version,
            "file_size": "قريباً",
            "updated_at": str(date.today()),
            "cover": cover_rel,
            "cover_mode": cover_mode,
            "download_url": f"https://github.com/{repo}/releases/tag/{tag}" if repo else "#",
            "description": f"تعريب احترافي للعبة {title_en} بإشراف wessam alghamdy63.",
            "features": [
                "تعريب احترافي متكامل للنصوص والقوائم.",
                "ضبط الهوامش والاتجاه من اليمين إلى اليسار (RTL)."
            ],
            "changelog": [],
            "install_steps": [
                "حمّل ملف التعريب المضغوط (.zip أو .pak).",
                "انسخ ملفات التعريب إلى مجلد اللعبة الرئيسي.",
                "شغّل اللعبة واستمتع بالتعريب."
            ],
        }
        games.append(selected)
    elif 1 <= choice <= len(games):
        selected = games[choice - 1]
        ver_in = input(f"رقم الإصدار الجديد (الحالي {selected['version']}): ").strip()
        if ver_in:
            selected["version"] = ver_in
        status_in = input(f"الحالة الجديدة (الحالية: {selected['status']} — اتركه فارغاً للإبقاء، أو 1=مكتمل / 2=قيد التطوير): ").strip()
        if status_in == "1":
            selected["status"] = "مكتمل"
            selected["progress"] = 100
        elif status_in == "2":
            selected["status"] = "قيد التطوير"
            prog_in = input(f"نسبة الإنجاز % (الحالية {selected['progress']}): ").strip()
            if prog_in.isdigit():
                selected["progress"] = int(prog_in)
        selected["updated_at"] = str(date.today())
    else:
        print("اختيار خارج النطاق.")
        sys.exit(1)

    file_in = input("مسار ملف التعريب (.pak أو .zip) للرفع إلى GitHub Releases (اتركه فارغاً للتخطي): ").strip().strip('"').strip("'")
    notes = input("ملاحظات التحديث (Changelog): ").strip() or f"تحديث {selected['title_en']} إلى {selected['version']}"

    if file_in:
        file_path = Path(file_in)
        if not file_path.is_file():
            print(f"خطأ: الملف غير موجود: {file_path}")
            sys.exit(1)
        print(f"\nجاري رفع {file_path.name} إلى GitHub Releases...")
        dl_url, size_mb = upload_release_asset(
            gh, repo, selected["release_tag"], selected["version"], file_path, notes
        )
        selected["download_url"] = dl_url
        selected["file_size"] = size_mb

    selected.setdefault("changelog", []).insert(
        0, {"version": selected["version"], "date": str(date.today()), "notes": notes}
    )

    save_games(games_path, db)
    print("\nتم تحديث public/data/games.json. جاري التحقق من البناء (npm run build)...")
    subprocess.run([npm_bin, "run", "build"], cwd=str(root), check=True)

    print("\nجاري رفع التعديلات إلى GitHub لتفعيل النشر التلقائي...")
    subprocess.run([git_bin, "-C", str(root), "add", "-A"], check=True)
    subprocess.run(
        [git_bin, "-C", str(root), "commit", "-m", f"chore: update {selected['title_en']} ({selected['version']})"],
        check=True,
    )
    subprocess.run([git_bin, "-C", str(root), "push", "origin", "main"], check=True)
    print("\nتم النشر بنجاح! سيتحدث الموقع على GitHub Pages خلال لحظات.")


if __name__ == "__main__":
    main()
