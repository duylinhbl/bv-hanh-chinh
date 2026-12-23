"""LỚP ĐỌC CHỮ trong tệp văn bản (2.18.1): PDF bằng pdftotext (gói poppler-utils), .docx bằng zipfile, .doc bằng antiword/catdoc nếu có.
PDF ảnh quét: nhận dạng chữ tiếng Việt bằng tesseract (2.18.3, gói tesseract-ocr tesseract-ocr-vie).
Không gọi mạng, không gọi CSDL. Thiếu công cụ hoặc không đọc được thì trả None."""
import re, os, shutil, subprocess, tempfile, zipfile, io, html, time

def _chay(lenh, du_lieu=None, tep=None):
    try:
        r = subprocess.run(lenh + ([tep] if tep else []), input=du_lieu, capture_output=True, timeout=90)
    except (FileNotFoundError, subprocess.TimeoutExpired):
        return None
    return r.stdout.decode("utf-8", "replace") if r.returncode == 0 else None

def chu(b, duoi):
    """Chữ trong tệp; None khi không đọc được (không có công cụ, ảnh quét, định dạng khác)."""
    duoi = (duoi or "").lower()
    t = None
    if duoi == "pdf" and shutil.which("pdftotext"):
        t = _chay(["pdftotext", "-layout", "-q", "-", "-"], b)
    elif duoi == "docx":
        try:
            x = zipfile.ZipFile(io.BytesIO(b)).read("word/document.xml").decode("utf-8", "replace")
            t = html.unescape(re.sub(r"<[^>]+>", " ", re.sub(r"</w:p>", "\n", x)))
        except (zipfile.BadZipFile, KeyError):
            t = None
    elif duoi == "doc":
        cong_cu = next((c for c in ("antiword", "catdoc") if shutil.which(c)), None)
        if cong_cu:
            with tempfile.NamedTemporaryFile(suffix=".doc") as f:
                f.write(b); f.flush()
                t = _chay([cong_cu] + (["-w", "0"] if cong_cu == "antiword" else []), tep=f.name)
    if t is None or len(re.sub(r"\s+", "", t)) < 20:
        return None
    return t

DOI_PDF = ("doc", "docx", "xls", "xlsx", "rtf", "odt", "ods")

def sang_pdf(b, duoi):
    """Đổi Word, Excel sang PDF để xem trong app (2.18.2) bằng LibreOffice không giao diện. Không đổi được thì None."""
    lenh = shutil.which("soffice") or shutil.which("libreoffice")
    if not lenh or (duoi or "").lower() not in DOI_PDF:
        return None
    with tempfile.TemporaryDirectory() as d:
        vao = os.path.join(d, "tep." + duoi.lower())
        with open(vao, "wb") as f:
            f.write(b)
        try:
            subprocess.run([lenh, "--headless", "--norestore", "-env:UserInstallation=file://" + os.path.join(d, "hs"),
                            "--convert-to", "pdf", "--outdir", d, vao], capture_output=True, timeout=180, env=dict(os.environ, HOME=d))
        except (FileNotFoundError, subprocess.TimeoutExpired):
            return None
        ra = os.path.join(d, "tep.pdf")
        if not os.path.exists(ra) or os.path.getsize(ra) < 100:
            return None
        with open(ra, "rb") as f:
            return f.read()

def co_ocr():
    """Có tesseract kèm dữ liệu tiếng Việt và pdftoppm."""
    if not (shutil.which("tesseract") and shutil.which("pdftoppm")):
        return False
    ds = _chay(["tesseract", "--list-langs"]) or ""
    return "vie" in ds.split()

def so_trang(tep):
    t = _chay(["pdfinfo", tep]) if shutil.which("pdfinfo") else None
    m = re.search(r"^Pages:\s+(\d+)", t or "", re.M)
    return int(m.group(1)) if m else 1

def nhan_dang(b, trang_cuoi=2):
    """Nhận dạng chữ PDF ảnh quét (2.18.3): tesseract tiếng Việt trên các trang cuối (mục Nơi nhận nằm cuối văn bản).
    Trả chữ theo thứ tự trang; None nếu thiếu công cụ hoặc không ra chữ."""
    if not co_ocr():
        return None
    with tempfile.TemporaryDirectory() as d:
        vao = os.path.join(d, "v.pdf")
        with open(vao, "wb") as f:
            f.write(b)
        n = so_trang(vao)
        dau = max(1, n - trang_cuoi + 1)
        try:
            subprocess.run(["pdftoppm", "-r", "300", "-gray", "-png", "-f", str(dau), "-l", str(n), vao, os.path.join(d, "t")],
                           capture_output=True, timeout=120)
        except (FileNotFoundError, subprocess.TimeoutExpired):
            return None
        anh = sorted(x for x in os.listdir(d) if x.startswith("t") and x.endswith(".png"))
        t = "\n".join(_chay(["tesseract", os.path.join(d, x), "stdout", "-l", "vie"]) or "" for x in anh)
    return t if len(re.sub(r"\s+", "", t)) >= 20 else None

class HetGio(Exception):
    """Hết thời gian nhận dạng chữ cho lần chạy này; văn bản chờ lần sau."""

def chu_day_du(b, duoi, het_luc=None):
    """Chữ để lọc: đọc thẳng; PDF không có chữ (ảnh quét) thì nhận dạng chữ. het_luc (time.time()) giới hạn thời gian cả lượt:
    quá giờ thì báo HetGio để văn bản chờ lần chạy sau, không lọc nhầm thành không đọc được."""
    t = chu(b, duoi)
    if t is not None or (duoi or "").lower() != "pdf" or not co_ocr():
        return t
    if het_luc is not None and time.time() > het_luc:
        raise HetGio()
    return nhan_dang(b)

def co_cong_cu():
    d = {c: bool(shutil.which(c)) for c in ("pdftotext", "soffice", "antiword", "catdoc")}
    d["nhận dạng chữ"] = co_ocr()
    return d
