"""Tạo / cập nhật data/xsmb.json cho app XSMB iPhone.

Cách dùng:
  python tools/update_data.py --from-dir ../dist/data   # lấy dữ liệu từ app máy tính (2022+)
  python tools/update_data.py                           # chỉ cập nhật kỳ mới từ Internet

Định dạng gọn: {"v":1,"updated":..., "latest":..., "draws":[[date, station, "27 số cách nhau bởi dấu cách"], ...]}
Dùng thư viện chuẩn Python, chạy được trên GitHub Actions.
"""
from __future__ import annotations

import argparse
import csv
import datetime as dt
import io
import json
import re
import sys
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "data" / "xsmb.json"
START_YEAR = 2022
WIDTHS = [5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 3, 3, 3, 2, 2, 2, 2]
STATIONS = ["Hà Nội", "Quảng Ninh", "Bắc Ninh", "Hà Nội", "Hải Phòng", "Nam Định", "Thái Bình"]
CSV_URL = "https://raw.githubusercontent.com/khiemdoan/vietnam-lottery-xsmb-analysis/main/data/xsmb.csv"
RSS_URL = "https://xskt.com.vn/rss-feed/mien-bac-xsmb.rss"
VN_TZ = dt.timezone(dt.timedelta(hours=7))


def http_get(url: str) -> str:
    req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0 (xsmb-iphone-data)"})
    with urllib.request.urlopen(req, timeout=25) as r:
        return r.read().decode("utf-8", "replace")


def norm(nums: list[str]) -> list[str] | None:
    if len(nums) != 27:
        return None
    out = []
    for n, w in zip(nums, WIDTHS):
        n = re.sub(r"\D", "", str(n))
        if not n or len(n) > w:
            return None
        out.append(n.zfill(w))
    return out


def station_for(date_iso: str) -> str:
    return STATIONS[dt.date.fromisoformat(date_iso).weekday()]


def load_existing() -> dict[str, list]:
    if not OUT.exists():
        return {}
    data = json.loads(OUT.read_text(encoding="utf-8"))
    return {d[0]: d for d in data.get("draws", [])}


def from_desktop_dir(folder: Path) -> dict[str, list]:
    keys = ["special", "prize1", "prize2", "prize3", "prize4", "prize5", "prize6", "prize7"]
    res = {}
    for f in sorted(folder.glob("xsmb_*_db.json")):
        year = int(re.findall(r"\d{4}", f.name)[0])
        if year < START_YEAR:
            continue
        for d in json.loads(f.read_text(encoding="utf-8"))["draws"]:
            nums = []
            for k in keys:
                v = d["prizes"][k]
                nums.extend(v if isinstance(v, list) else [v])
            n = norm(nums)
            if n:
                res[d["date"]] = [d["date"], d.get("station") or station_for(d["date"]), " ".join(n)]
    return res


def from_csv() -> dict[str, list]:
    res = {}
    for row in csv.reader(io.StringIO(http_get(CSV_URL))):
        if not row or not re.match(r"\d{4}-\d{2}-\d{2}$", row[0]):
            continue
        if int(row[0][:4]) < START_YEAR:
            continue
        n = norm(row[1:28])
        if n:
            res[row[0]] = [row[0], station_for(row[0]), " ".join(n)]
    return res


def from_rss() -> dict[str, list]:
    xml = http_get(RSS_URL)
    res = {}
    for item in re.findall(r"<item>(.*?)</item>", xml, re.S):
        link = re.search(r"ngay-(\d{1,2})-(\d{1,2})-(\d{4})", item)
        desc = re.search(r"<description>(.*?)</description>", item, re.S)
        if not link or not desc:
            continue
        date_iso = f"{link.group(3)}-{int(link.group(2)):02d}-{int(link.group(1)):02d}"
        nums = []
        for line in desc.group(1).splitlines():
            m = re.match(r"\s*(ĐB|\d)\s*:\s*(.+)", line)
            if m:
                nums.extend(x.strip() for x in m.group(2).split("-") if x.strip())
        n = norm(nums)
        if n:
            res[date_iso] = [date_iso, station_for(date_iso), " ".join(n)]
    return res


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--from-dir", help="thư mục data của app máy tính (xsmb_YYYY_db.json)")
    ap.add_argument("--offline", action="store_true", help="không tải từ Internet")
    args = ap.parse_args()

    draws = load_existing()
    before = len(draws)
    if args.from_dir:
        draws.update(from_desktop_dir(Path(args.from_dir)))
    if not args.offline:
        for name, fn in (("CSV khiemdoan", from_csv), ("RSS xskt", from_rss)):
            try:
                got = fn()
                new = {k: v for k, v in got.items() if k not in draws}
                draws.update(new)
                print(f"{name}: {len(got)} kỳ, mới {len(new)}")
            except Exception as exc:  # noqa: BLE001
                print(f"{name}: lỗi {exc}", file=sys.stderr)

    rows = [draws[k] for k in sorted(draws)]
    if not rows:
        print("Không có dữ liệu", file=sys.stderr)
        return 1
    old_latest = None
    if OUT.exists():
        old_latest = json.loads(OUT.read_text(encoding="utf-8")).get("latest")
    if old_latest == rows[-1][0] and len(rows) == before and not args.from_dir:
        print(f"Không có kỳ mới (mới nhất {old_latest})")
        return 0
    payload = {
        "v": 1,
        "updated": dt.datetime.now(VN_TZ).isoformat(timespec="seconds"),
        "latest": rows[-1][0],
        "count": len(rows),
        "draws": rows,
    }
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(payload, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(f"Đã ghi {len(rows)} kỳ ({rows[0][0]} → {rows[-1][0]})")
    return 0


if __name__ == "__main__":
    sys.exit(main())
