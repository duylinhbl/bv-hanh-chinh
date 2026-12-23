"""LỚP ĐỌC CHỮ trong tệp văn bản (2.18.1): PDF bằng pdftotext (gói poppler-utils), .docx bằng zipfile, .doc bằng antiword/catdoc nếu có.
Không gọi mạng, không gọi CSDL. Thiếu công cụ hoặc tệp là ảnh quét thì trả None (không đọc được)."""
import re, os, shutil, subprocess, tempfile, zipfile, io, html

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

def co_cong_cu():
    return {c: bool(shutil.which(c)) for c in ("pdftotext", "antiword", "catdoc")}
