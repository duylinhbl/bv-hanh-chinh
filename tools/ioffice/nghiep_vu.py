"""LỚP NGHIỆP VỤ của công cụ lấy văn bản: đổi dòng thô của iOffice thành văn bản đến, lọc theo ngày, nhận dạng tệp.
Không gọi mạng, không gọi CSDL (kiểm thử bằng tools/ioffice/kiem_thu.py)."""
import re, html, datetime, unicodedata

def bo_the(s):
    """Bỏ thẻ HTML, gộp khoảng trắng."""
    if s is None:
        return ""
    s = re.sub(r"<br\s*/?>", " ", str(s), flags=re.I)
    return re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", " ", s))).strip()

def doc_ngay(s):
    """'22/12/2026', '22/12/2026 16:27', '2026-12-22' → date; không đọc được → None."""
    s = bo_the(s)
    m = re.search(r"(\d{1,2})/(\d{1,2})/(\d{4})", s)
    try:
        if m:
            return datetime.date(int(m.group(3)), int(m.group(2)), int(m.group(1)))
        m = re.search(r"(\d{4})-(\d{2})-(\d{2})", s)
        if m:
            return datetime.date(int(m.group(1)), int(m.group(2)), int(m.group(3)))
    except ValueError:
        return None
    return None

def doc_luc(s):
    """'Văn thư 22/12/2026 16:27' → '2026-12-22T16:27:00+07:00'; không có giờ → None."""
    s = bo_the(s)
    m = re.search(r"(\d{1,2})/(\d{1,2})/(\d{4})\s+(\d{1,2}):(\d{2})", s)
    if not m:
        return None
    try:
        d = datetime.datetime(int(m.group(3)), int(m.group(2)), int(m.group(1)), int(m.group(4)), int(m.group(5)))
    except ValueError:
        return None
    return d.strftime("%Y-%m-%dT%H:%M:00+07:00")

DUOI_TEP_DINH_KEM = re.compile(r"\s*\(?\s*\d+\s+(?:tệp|file|tập tin)\s+đính\s+kèm\b.*$", re.I | re.S)

def tach_trich_yeu(s):
    """'Thông báo số 2217/TB-CSDT v/v triển khai ...' → ('Thông báo', '2217/TB-CSDT', 'Triển khai ...')."""
    s = DUOI_TEP_DINH_KEM.sub("", bo_the(s)).strip()
    m = re.match(r"^(.{2,40}?)\s+số\s+(\S+)\s+(?:v/v|V/v|về việc)\s+(.+)$", s)
    if m:
        ty = m.group(3).strip()
        return m.group(1).strip(), m.group(2).strip(" ,;"), ty[:1].upper() + ty[1:]
    m = re.match(r"^(.{2,40}?)\s+số\s+(\S+)\s*(.*)$", s)
    if m and m.group(3):
        return m.group(1).strip(), m.group(2).strip(" ,;"), m.group(3).strip()
    return None, None, s

def ma_trong(dong):
    """Mã văn bản và mã bản gửi: tìm documentoutgoingId/detailId trong mọi trường; thiếu thì dùng id."""
    chuoi = " ".join(str(v) for v in dong.values() if v is not None)
    a = re.search(r"documentoutgoingId[=\"':\\]+(\d+)", chuoi)
    b = re.search(r"documentoutgoingdetailId[=\"':\\]+(\d+)", chuoi)
    ma = a.group(1) if a else (str(dong.get("id")) if dong.get("id") not in (None, "") else None)
    return ma, (b.group(1) if b else None)

def tep_trong(chuoi):
    """Tệp trong một đoạn HTML (ô của danh sách hoặc trang chi tiết): [{ma_nguon, file_ten, url}] không trùng.
    Tên: thuộc tính title của liên kết, rồi chữ của liên kết, rồi tên có đuôi tệp gần đó. url: địa chỉ tải có sẵn (None nếu không thấy)."""
    s = html.unescape(str(chuoi or ""))
    lien, ten_lk = {}, {}
    for m in re.finditer(r"<a\b([^>]*)>(.*?)</a>", s, re.S | re.I):
        tt, chu = m.group(1), bo_the(m.group(2))
        a = re.search(r"documentattachid[=\"':\\]+(\d+)", tt)
        if not a:
            continue
        # Tệp đầu của mỗi văn bản nằm trong onclick="openViewFileMozilla2('…')", các tệp sau nằm trong href (dò 23/12/2026).
        h = re.search(r'href=["\']([^"\']*ViewPDFMozillaController[^"\']*)["\']', tt) or \
            re.search(r"openViewFileMozilla2?\(\s*['\"]([^'\"]*ViewPDFMozillaController[^'\"]*)['\"]", tt)
        if h:
            lien.setdefault(a.group(1), h.group(1))
        tit = re.search(r'(?:title|data-original-title)=["\']([^"\']+)["\']', tt)
        ten = (tit.group(1).strip() if tit else "") or chu
        if ten and not ten_lk.get(a.group(1)):
            ten_lk[a.group(1)] = ten
    for m in re.finditer(r'(?:href=["\']|openViewFileMozilla2?\(\s*[\'"])([^"\']*ViewPDFMozillaController[^"\']*)["\']', s):
        a = re.search(r"documentattachid=(\d+)", m.group(1))
        if a:
            lien.setdefault(a.group(1), m.group(1))
    ra, thay = [], set()
    for m in re.finditer(r"documentattachid[=\"':\\]+(\d+)", s):
        ma = m.group(1)
        if ma in thay:
            continue
        thay.add(ma)
        ten = ten_lk.get(ma)
        if not ten:
            sau = bo_the(s[m.end(): m.end() + 600])
            k = re.search(r"([^<>\"/\\]{1,160}\.(?:pdf|docx?|xlsx?|pptx?|zip|rar|jpe?g|png))", sau, re.I)
            ten = k.group(1).strip() if k else None
        ra.append({"ma_nguon": ma, "file_ten": (ten or "tep-" + ma)[:200], "url": lien.get(ma)})
    return ra

def co_tep_khong_ma(chuoi):
    """Ô tệp có chữ (có tệp) mà không có mã tệp: phải mở trang chi tiết để lấy tệp."""
    return bo_the(chuoi) != "" and not tep_trong(chuoi)

def do_khan(s):
    s = bo_the(s).lower()
    return "hoa_toc" if "hỏa tốc" in s or "hoả tốc" in s or "hoa_toc" in s else "khan" if "khẩn" in s or "khan" in s else "thuong"

def thanh_van_ban(dong):
    """Dòng thô của danh sách → văn bản cho hàm van_ban_den_nhan. Thiếu mã hoặc trích yếu → None."""
    ma, ma_ct = ma_trong(dong)
    hinh_thuc, so_kh, trich_yeu = tach_trich_yeu(dong.get("summarycontent"))
    so_kh = bo_the(dong.get("booknumber")) or so_kh
    if not ma or not trich_yeu:
        return None
    ngay = doc_ngay(dong.get("issuedate"))
    return {"ma_nguon": ma, "ma_nguon_ct": ma_ct, "so_ky_hieu": so_kh, "hinh_thuc": hinh_thuc, "trich_yeu": trich_yeu[:2000],
            "ngay_ban_hanh": ngay.isoformat() if ngay else None, "don_vi_ban_hanh": bo_the(dong.get("issueorganizationname")) or None,
            "don_vi_soan_thao": bo_the(dong.get("writername")) or None, "do_khan": do_khan(dong.get("emergency")),
            "chuyen_den_luc": doc_luc(dong.get("assignInfo")),
            "tep": tep_trong(str(dong.get("fileInfo") or "") + " " + str(dong.get("summarycontent") or ""))}

def tu_ngay_tro_ve(vb, tu):
    """Giữ văn bản ban hành hoặc chuyển đến từ ngày tu trở về sau (trang tập đoàn không lọc ngày theo yêu cầu)."""
    d = vb.get("ngay_ban_hanh")
    l = (vb.get("chuyen_den_luc") or "")[:10]
    return (d is not None and d >= tu.isoformat()) or (l != "" and l >= tu.isoformat())

def het_trang_moi(ds_vb, tu):
    """Cả trang không còn văn bản nào từ ngày tu: thôi đọc trang sau."""
    return bool(ds_vb) and not any(tu_ngay_tro_ve(v, tu) for v in ds_vb)

def ten_tep(ten_goc, ten_ds, dau):
    """Tên tệp lưu trong app: tên gốc khi tải (Content-Disposition) > tên trong trang (bỏ '...' bị cắt) > tep-<mã>.<đuôi>."""
    for t in (ten_goc, ten_ds):
        t = re.sub(r"[\\/\x00-\x1f]+", " ", (t or "")).strip()
        if t and not t.startswith("tep-") and not re.search(r"(\.\.\.|…)$", t):
            return t[:200]
    t = re.sub(r"\s*(\.\.\.|…)$", "", (ten_ds or "tep").strip()) or "tep"
    return t if re.search(r"\.[A-Za-z0-9]{2,5}$", t) else t + "." + duoi_tep("", dau)

def duoi_tep(ten, dau):
    """Đuôi tệp: theo tên; tên không có đuôi thì theo mấy byte đầu."""
    m = re.search(r"\.([A-Za-z0-9]{2,5})$", ten or "")
    if m:
        return m.group(1).lower()
    if dau[:4] == b"%PDF":
        return "pdf"
    if dau[:4] == b"\xd0\xcf\x11\xe0":
        return "doc"
    if dau[:2] == b"PK":
        return "docx"
    return "bin"

LOAI = {"pdf": "application/pdf", "doc": "application/msword", "xls": "application/vnd.ms-excel",
        "docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        "xlsx": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"}

def loai_tep(duoi):
    return LOAI.get(duoi, "application/octet-stream")

def che_mau(dong):
    """Che nội dung một dòng để in mẫu cấu trúc (chữ → x, giữ số, dấu, độ dài tối đa 120)."""
    def che(v):
        s = str(v)
        s = re.sub(r"[^\W\d_]", "x", s)
        return s[:120] + ("…" if len(s) > 120 else "")
    return {k: (che(v) if v is not None else None) for k, v in dong.items()}


# ---------- Lọc văn bản dính bệnh viện (2.18.1, anh Linh chọn cách 1: đọc mục "Nơi nhận" trong tệp) ----------
# Có tên bệnh viện trong Nơi nhận → dính (vào Mới). 3.1.0 (anh Linh 30/12): "Các đơn vị (trực thuộc)" gửi chung → chung (thẻ Khác, không báo).
# Văn bản cũ hay dùng phông TCVN3 (.VnTime) hoặc VNI: chữ đọc ra là mã cũ ("N¬i nhËn", "Nôi nhaän"), nên so cả mã cũ.
DINH_BV = re.compile(r"bệnh\s*viện|\bbv\b|\bbvđk\b|\bbvcs\b|bÖnh\s*viÖn|beänh\s*vieän", re.I)
DINH_CHUNG = re.compile(r"các\s+đơn\s+vị|đơn\s+vị\s+trực\s+thuộc|đơn\s+vị\s+thành\s+viên"
                        r"|c¸c\s+®¬n\s+vÞ|®¬n\s+vÞ\s+trùc\s+thuéc|caùc\s+ñôn\s+vò|ñôn\s+vò\s+tröïc\s+thuoäc", re.I)
# 2.18.3: chữ "Nơi nhận" phải đứng đầu dòng (mục Nơi nhận), tránh câu trong bài có "nơi nhận hồ sơ".
NOI_NHAN = re.compile(r"^[ \t]*(?:n\s*ơ\s*i\s+nh\s*ậ\s*n|n¬i\s+nhËn|nôi\s+nhaän)\s*:?", re.I | re.M)

# 2.18.3: chữ nhận dạng từ ảnh quét hay sai dấu: so thêm trên chữ bỏ dấu (giữ nguyên độ dài để cắt đúng đoạn gốc).
NOI_NHAN_KD = re.compile(r"^[ \t]*n\s*o\s*i\s+nh\s*a\s*n\b\s*:?", re.I | re.M)
DINH_BV_KD = re.compile(r"benh\s*vien|\bbv\b|\bbvdk\b|\bbvcs\b", re.I)
DINH_CHUNG_KD = re.compile(r"cac\s+don\s+vi|don\s+vi\s+truc\s+thuoc|don\s+vi\s+thanh\s+vien", re.I)

def bo_dau(t):
    """Bỏ dấu từng ký tự (đ → d), cùng độ dài với chuỗi NFC vào."""
    return "".join("d" if c == "đ" else "D" if c == "Đ" else (unicodedata.normalize("NFD", c)[0] if c.isalpha() else c) for c in t)

def doan_noi_nhan(chu):
    """Đoạn sau chữ "Nơi nhận" cuối cùng trong văn bản (tối đa 600 ký tự), None nếu không có."""
    if not chu:
        return None
    t = unicodedata.normalize("NFC", chu)
    m = list(NOI_NHAN.finditer(t)) or list(NOI_NHAN_KD.finditer(bo_dau(t)))
    if not m:
        return None
    doan = t[m[-1].end(): m[-1].end() + 600]
    doan = re.split(r"\n\s*\n\s*\n", doan)[0]
    return re.sub(r"[ \t]+", " ", doan).strip() or None

def loc_van_ban(cac_chu):
    """cac_chu: chữ của từng tệp (None = không đọc được). Trả (loc, noi_nhan):
    dinh nếu một tệp có Nơi nhận ghi tên bệnh viện; chung nếu chỉ gửi chung các đơn vị (trực thuộc, thành viên);
    khong_dinh nếu có Nơi nhận mà không dính; khong_doc nếu không đọc được Nơi nhận."""
    doan = [d for d in (doan_noi_nhan(c) for c in cac_chu) if d]
    if not doan:
        return "khong_doc", None
    for d in doan:
        if DINH_BV.search(d) or DINH_BV_KD.search(bo_dau(d)):
            return "dinh", d
    for d in doan:
        if DINH_CHUNG.search(d) or DINH_CHUNG_KD.search(bo_dau(d)):
            return "chung", d
    return "khong_dinh", doan[0]
