"""LỊCH CÔNG TY (2.19.1): nhận ra văn bản lịch làm việc tuần của Ban lãnh đạo Công ty (từ iOffice tập đoàn) và đọc tuần
của lịch ở dòng "(Từ ngày dd/mm/yyyy đến ngày dd/mm/yyyy)" đầu tệp PDF. App hiện nguyên tệp lịch, không tách bảng
(anh Linh 24/12/2026 12:01). Không gọi mạng, không gọi CSDL."""
import re, os, shutil, subprocess, tempfile, unicodedata, datetime

LICH = re.compile(r"lịch\s+(làm\s+việc|công\s+tác)|chương\s+trình\s+(làm\s+việc|công\s+tác)", re.I)
TU_DEN = re.compile(r"từ\s+ngày\s+(\d{1,2})\s*/\s*(\d{1,2})\s*/\s*(\d{4})\s*đến\s+(?:ngày\s+)?(\d{1,2})\s*/\s*(\d{1,2})\s*/\s*(\d{4})", re.I)


def la_lich(trich_yeu):
    return bool(LICH.search(unicodedata.normalize("NFC", trich_yeu or "")))


def chu_dau(b, so_trang=2):
    """Chữ của các trang đầu tệp PDF (pdftotext). Không có công cụ hoặc tệp hỏng thì None."""
    if not shutil.which("pdftotext"):
        return None
    with tempfile.TemporaryDirectory() as d:
        vao = os.path.join(d, "l.pdf")
        with open(vao, "wb") as f:
            f.write(b)
        try:
            r = subprocess.run(["pdftotext", "-f", "1", "-l", str(so_trang), vao, "-"], capture_output=True, timeout=60)
        except (FileNotFoundError, subprocess.TimeoutExpired):
            return None
        return unicodedata.normalize("NFC", r.stdout.decode("utf-8", "replace")) if r.returncode == 0 else None


def doc_tuan(chu):
    """(từ ngày, đến ngày) của lịch từ chữ đầu tệp; không thấy hoặc ngày sai thì None."""
    m = TU_DEN.search(re.sub(r"\s+", " ", chu or ""))
    if not m:
        return None
    try:
        a = datetime.date(int(m.group(3)), int(m.group(2)), int(m.group(1)))
        z = datetime.date(int(m.group(6)), int(m.group(5)), int(m.group(4)))
    except ValueError:
        return None
    return (a, z) if a <= z <= a + datetime.timedelta(days=13) else None


def doc_lich(b):
    """Tệp PDF lịch -> {tu_ngay, den_ngay} (YYYY-MM-DD) hoặc None."""
    t = doc_tuan(chu_dau(b))
    return {"tu_ngay": t[0].isoformat(), "den_ngay": t[1].isoformat()} if t else None
