#!/usr/bin/env python3
"""أداة سريعة لإضافة ألعاب جديدة أو رفع تحديثات التعريبات إلى GitHub Releases تلقائياً."""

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
    if not games_path.exists():
        print(f"خطأ: ملف {games_path} غير موجود.")
        sys.exit(1)
    with games_path.open("r", encoding="utf-8") as f:
        return json.load(f)


def save_games(games_path: Path, db: dict) -> None:
    with games_path.open("w", encoding="utf-8") as f:
        json.dump(db, f, ensure_ascii=False, indent=2)
        f.write("\n")


def slugify(text: str) -> str:
    slug = re.sub(r"[^a-z0-9]+", "-", text.lower()).strip("-")
    return slug or "game"


def download_cover_from_steam(appid: str, dest_base: Path) -> str | None:
    candidates = [
        f"https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/{appid}/header.jpg",
        f"https://cdn.akamai.steamstatic.com/steam/apps/{appid}/header.jpg",
    ]
    try:
        api = f"https://store.steampowered.com/api/appdetails?appids={appid}"
        req = urllib.request.Request(api, headers={"User-Agent": "Mozilla/5.0"})
        with urllib.request.urlopen(req, timeout=15) as resp:
            info = json.loads(resp.read().decode("utf-8"))
        hdr = info.get(appid, {}).get("data", {}).get("header_image")
        if hdr:
            candidates.insert(0, hdr)
    except Exception:
        pass

    for url in candidates:
        try:
            req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
            with urllib.request.urlopen(req, timeout=20) as resp:
                data = resp.read()
            dest = dest_base.with_suffix(".jpg")
            dest.write_bytes(data)
            print(f"تم تحميل غلاف Steam الرسمي بنجاح: {dest.name}")
            return f"assets/covers/{dest.name}"
        except Exception:
            continue
    return None


def download_cover_from_url(url: str, dest_base: Path) -> str | None:
    ext = ".png" if ".png" in url.lower() else ".jpg"
    dest = dest_base.with_suffix(ext)
    try:
        req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
        with urllib.request.urlopen(req, timeout=20) as resp:
            data = resp.read()
        dest.write_bytes(data)
        print(f"تم تحميل صورة الغلاف بنجاح: {dest.name}")
        return f"assets/covers/{dest.name}"
    except Exception as exc:
        print(f"تعذر تحميل الغلاف من الرابط: {exc}")
        return None


def add_new_game(root: Path, games_path: Path, db: dict, git_bin: str) -> dict | None:
    print("\n--- إضافة لعبة / مشروع جديد ---")
    title_en = input("اسم اللعبة بالإنجليزية: ").strip()
    title_ar = input("اسم اللعبة بالعربية: ").strip()
    if not title_en or not title_ar:
        print("الاسمان العربي والإنجليزي مطلوبان.")
        return None

    game_id = slugify(title_en)
    default_tag = f"{game_id}-ar"
    release_tag = input(f"وسم الإصدار (افتراضي: {default_tag}): ").strip() or default_tag
    engine = input("المحرك (مثال: Unreal Engine 5 / Unity): ").strip() or "PC"
    status_choice = input("الحالة ([1] مكتمل، [2] قيد التطوير): ").strip()
    is_wip = status_choice == "2"
    status = "قيد التطوير" if is_wip else "مكتمل"
    progress_raw = input(f"نسبة الإنجاز % (افتراضي {'40' if is_wip else '100'}): ").strip()
    progress = int(progress_raw) if progress_raw.isdigit() else (40 if is_wip else 100)

    cover_source = input(
        "أدخل Steam AppID أو رابط صورة الغلاف المباشر (اتركه فارغاً للتخطي): "
    ).strip()
    covers_dir = root / "assets" / "covers"
    covers_dir.mkdir(parents=True, exist_ok=True)
    cover_rel = "assets/covers/phantom-blade-zero.jpg"

    if cover_source:
        dest_base = covers_dir / game_id
        if cover_source.isdigit():
            downloaded = download_cover_from_steam(cover_source, dest_base)
            if downloaded:
                cover_rel = downloaded
        elif cover_source.startswith(("http://", "https://")):
            downloaded = download_cover_from_url(cover_source, dest_base)
            if downloaded:
                cover_rel = downloaded

    repo = db.get("repo", "")
    new_entry = {
        "id": game_id,
        "release_tag": release_tag,
        "title_ar": title_ar,
        "title_en": title_en,
        "type": "لعبة",
        "genre": "تعريب",
        "engine": engine,
        "status": status,
        "stage_note": "مكتمل 100%" if not is_wip else f"قيد التطوير ({progress}%)",
        "progress": progress,
        "version": "v1.0" if not is_wip else "v0.1-alpha",
        "file_size": "قريباً",
        "updated_at": str(date.today()),
        "cover": cover_rel,
        "download_url": f"https://github.com/{repo}/releases/tag/{release_tag}" if repo else "#",
        "description": f"تعريب عربي احترافي للعبة {title_en} بإشراف wessam alghamdy63.",
        "install_steps": [
            "حمّل ملف التعريب المضغوط (.zip أو .pak).",
            "انسخ ملفات التعريب إلى مجلد اللعبة الرئيسي حسب التعليمات المرفقة.",
            "شغّل اللعبة واستمتع باللغة العربية."
        ],
    }

    db.setdefault("games", []).append(new_entry)
    save_games(games_path, db)
    print(f"\nتمت إضافة {title_en} إلى games.json. جاري رفع التحديث للمستودع...")
    subprocess.run([git_bin, "-C", str(root), "add", "games.json", cover_rel], check=False)
    subprocess.run(
        [git_bin, "-C", str(root), "commit", "-m", f"feat: add {title_en} to games.json"],
        check=False,
    )
    subprocess.run([git_bin, "-C", str(root), "push", "origin", "main"], check=False)
    return new_entry


def main() -> None:
    root = Path(__file__).resolve().parent
    games_path = root / "games.json"
    gh = resolve_bin("gh", r"C:\Program Files\GitHub CLI\gh.exe")
    git_bin = resolve_bin("git", r"C:\Program Files\Git\cmd\git.exe")
    db = load_games(games_path)
    games = db.get("games", [])

    print("\n=== أداة النشر التلقائي للتعريبات (wessam alghamdy63) ===\n")
    print("  [0] + إضافة لعبة جديدة (مع جلب الغلاف تلقائياً من Steam أو رابط)")
    for idx, game in enumerate(games, start=1):
        print(
            f"  [{idx}] {game['title_en']} ({game['title_ar']})  |  tag: {game['release_tag']}  |  {game['version']}"
        )

    try:
        choice = int(input("\nاختر رقم اللعبة (أو 0 لإضافة لعبة جديدة): ").strip())
    except ValueError:
        print("اختيار غير صالح.")
        sys.exit(1)

    if choice == 0:
        selected = add_new_game(root, games_path, db, git_bin)
        if not selected:
            sys.exit(1)
        upload_now = input("\nهل تريد رفع ملف تعريب الآن لهذه اللعبة؟ (y/n): ").strip().lower()
        if upload_now not in ("y", "yes", "نعم"):
            print("تم حفظ اللعبة وتحديث الموقع بنجاح!")
            return
    elif 1 <= choice <= len(games):
        selected = games[choice - 1]
    else:
        print("اختيار خارج النطاق.")
        sys.exit(1)

    tag = selected["release_tag"]
    version = input("أدخل رقم الإصدار (مثال: v1.1): ").strip()
    if not version:
        print("رقم الإصدار مطلوب.")
        sys.exit(1)

    file_input = input("أدخل مسار ملف التعريب (.pak أو .zip): ").strip().strip('"').strip("'")
    file_path = Path(file_input)
    if not file_path.is_file():
        print(f"خطأ: الملف غير موجود: {file_path}")
        sys.exit(1)

    notes = (
        input("أدخل ملاحظات التحديث (اختياري): ").strip()
        or f"تحديث تعريب {selected['title_en']} إلى {version}"
    )

    repo = db.get("repo", "")
    repo_args = ["--repo", repo] if repo else []

    print(f"\nجاري التحقق من الإصدار {tag} على GitHub...")
    check = subprocess.run(
        [gh, "release", "view", tag, *repo_args],
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )

    if check.returncode == 0:
        print(f"تم العثور على الإصدار {tag} — جاري رفع الملف وتحديث بيانات الإصدار...")
        subprocess.run(
            [gh, "release", "upload", tag, str(file_path), "--clobber", *repo_args],
            check=True,
        )
        subprocess.run(
            [gh, "release", "edit", tag, "--title", version, "--notes", notes, *repo_args],
            check=True,
        )
    else:
        print(f"جاري إنشاء إصدار جديد {tag} ({version}) ورفع الملف...")
        subprocess.run(
            [
                gh,
                "release",
                "create",
                tag,
                str(file_path),
                "--title",
                version,
                "--notes",
                notes,
                *repo_args,
            ],
            check=True,
        )

    print("\nتم الرفع بنجاح! سيعمل GitHub Action الآن تلقائياً على تحديث games.json والموقع خلال ثوانٍ.")


if __name__ == "__main__":
    main()
