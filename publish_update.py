#!/usr/bin/env python3
"""أداة سريعة لرفع تحديثات التعريبات إلى GitHub Releases وتحديث الموقع تلقائياً."""

import json
import os
import shutil
import subprocess
import sys
from pathlib import Path


def resolve_gh() -> str:
    gh = shutil.which("gh")
    if gh:
        return gh
    default_win = r"C:\Program Files\GitHub CLI\gh.exe"
    if os.path.exists(default_win):
        return default_win
    print("خطأ: لم يتم العثور على GitHub CLI (gh). تأكد من تثبيته وتسجيل الدخول عبر gh auth login.")
    sys.exit(1)


def load_games(games_path: Path) -> dict:
    if not games_path.exists():
        print(f"خطأ: ملف {games_path} غير موجود.")
        sys.exit(1)
    with games_path.open("r", encoding="utf-8") as f:
        return json.load(f)


def main() -> None:
    root = Path(__file__).resolve().parent
    games_path = root / "games.json"
    gh = resolve_gh()
    db = load_games(games_path)
    games = db.get("games", [])

    if not games:
        print("لا توجد ألعاب مسجلة في games.json.")
        sys.exit(1)

    print("\n=== أداة النشر التلقائي للتعريبات (wessam alghamdy63) ===\n")
    for idx, game in enumerate(games, start=1):
        print(f"  [{idx}] {game['title_en']} ({game['title_ar']})  |  tag: {game['release_tag']}  |  {game['version']}")

    try:
        choice = int(input("\nاختر رقم اللعبة: ").strip())
        if choice < 1 or choice > len(games):
            raise ValueError
    except ValueError:
        print("اختيار غير صالح.")
        sys.exit(1)

    selected = games[choice - 1]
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

    notes = input("أدخل ملاحظات التحديث (اختياري): ").strip() or f"تحديث تعريب {selected['title_en']} إلى {version}"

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
