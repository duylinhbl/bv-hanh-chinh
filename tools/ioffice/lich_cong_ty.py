"""LỊCH CÔNG TY (2.19.0): tách lịch làm việc tuần của Ban lãnh đạo Công ty (PDF từ iOffice tập đoàn) thành từng mục.
Bảng 3 cột: Ngày | Thời gian | Nội dung – Thành phần – Địa điểm; ô Ngày gộp nhiều dòng. Đọc chữ kèm tọa độ (pdftotext -bbox-layout)
và đường kẻ bảng (pdftocairo -svg) để biết mục nào thuộc ngày nào. Không gọi mạng, không gọi CSDL."""
import re, os, html, shutil, subprocess, tempfile, unicodedata, datetime

LICH = re.compile(r"lịch\s+(làm\s+việc|công\s+tác)|chương\s+trình\s+(làm\s+việc|công\s+tác)", re.I)
GIO = re.compile(r"^(\d{1,2})[:hg.](\d{2})$")
NGAY = re.compile(r"(\d{1,2})/(\d{1,2})(?:/(\d{4}))?")
TU_DEN = re.compile(r"từ\s+ngày\s+(\d{1,2})/(\d{1,2})/(\d{4})\s+đến\s+(?:ngày\s+)?(\d{1,2})/(\d{1,2})/(\d{4})", re.I)
THU = re.compile(r"thứ\s+(hai|ba|tư|năm|sáu|bảy)|chủ\s+nhật", re.I)
NHAN_TP = re.compile(r"^\s*(thành\s+phần|tp)\s*:\s*", re.I)
NHAN_DD = re.compile(r"^\s*(đđ|địa\s+điểm)\s*:\s*", re.I)
NHAN_CB = re.compile(r"^\s*(chuẩn\s+bị|cb)\s*:\s*", re.I)


def la_lich(trich_yeu):
    return bool(LICH.search(unicodedata.normalize("NFC", trich_yeu or "")))


# ---------- đọc PDF (công cụ ngoài) ----------
def _chay(lenh):
    try:
        r = subprocess.run(lenh, capture_output=True, timeout=120)
    except (FileNotFoundError, subprocess.TimeoutExpired):
        return None
    return r.stdout.decode("utf-8", "replace") if r.returncode == 0 else None


def doc_pdf(b):
    """(các trang chữ có tọa độ, các trang đường kẻ). Thiếu công cụ thì None."""
    if not (shutil.which("pdftotext") and shutil.which("pdftocairo")):
        return None
    with tempfile.TemporaryDirectory() as d:
        vao = os.path.join(d, "l.pdf")
        with open(vao, "wb") as f:
            f.write(b)
        h = _chay(["pdftotext", "-bbox-layout", vao, "-"])
        if h is None:
            return None
        trang = tach_tu(h)
        ke = []
        for i in range(1, len(trang) + 1):
            ra = os.path.join(d, "t%d.svg" % i)
            if _chay(["pdftocairo", "-svg", "-f", str(i), "-l", str(i), vao, ra]) is None or not os.path.exists(ra):
                ke.append(([], []))
                continue
            with open(ra, encoding="utf-8", errors="replace") as f:
                ke.append(tach_svg(f.read()))
    return trang, ke


def tach_tu(h):
    """HTML của pdftotext -bbox-layout -> mỗi trang: (rộng, cao, [từ (x0, y0, x1, y1, chữ)])."""
    ra = []
    for m in re.finditer(r'<page width="([\d.]+)" height="([\d.]+)">(.*?)</page>', h, re.S):
        tu = [(float(a), float(b), float(c), float(e), unicodedata.normalize("NFC", html.unescape(w)))
              for a, b, c, e, w in re.findall(r'<word xMin="([\d.]+)" yMin="([\d.]+)" xMax="([\d.]+)" yMax="([\d.]+)">([^<]*)</word>', m.group(3))]
        ra.append((float(m.group(1)), float(m.group(2)), tu))
    return ra


def _nhan(a, b):
    return (a[0] * b[0] + a[2] * b[1], a[1] * b[0] + a[3] * b[1], a[0] * b[2] + a[2] * b[3],
            a[1] * b[2] + a[3] * b[3], a[0] * b[4] + a[2] * b[5] + a[4], a[1] * b[4] + a[3] * b[5] + a[5])


def _bien(t):
    m = I = (1, 0, 0, 1, 0, 0)
    for k, v in re.findall(r"(matrix|translate|scale)\(([^)]*)\)", t or ""):
        s = [float(x) for x in re.split(r"[\s,]+", v.strip()) if x]
        if k == "matrix" and len(s) == 6:
            n = tuple(s)
        elif k == "translate":
            n = (1, 0, 0, 1, s[0], s[1] if len(s) > 1 else 0)
        elif k == "scale":
            n = (s[0], 0, 0, s[1] if len(s) > 1 else s[0], 0, 0)
        else:
            n = I
        m = _nhan(m, n)
    return m


def tach_svg(s):
    """SVG của pdftocairo -> (đường ngang [(y, x0, x1)], đường dọc [(x, y0, y1)]). Bỏ chữ (glyph trong defs)."""
    s = re.sub(r"<defs>.*?</defs>", "", s, flags=re.S)
    ngang, doc = [], []
    chong = [(1, 0, 0, 1, 0, 0)]
    for the in re.finditer(r"<(/?)(g|path|rect)\b([^>]*?)(/?)>", s):
        dong, ten, thuoc, tu_dong = the.groups()
        if ten == "g":
            if dong:
                if len(chong) > 1:
                    chong.pop()
            else:
                chong.append(_nhan(chong[-1], _bien(re.search(r'transform="([^"]*)"', thuoc).group(1)) if 'transform="' in thuoc else (1, 0, 0, 1, 0, 0)))
                if tu_dong:
                    chong.pop()
            continue
        m = _nhan(chong[-1], _bien(re.search(r'transform="([^"]*)"', thuoc).group(1)) if 'transform="' in thuoc else (1, 0, 0, 1, 0, 0))
        diem = []
        if ten == "rect":
            g = {k: float(v) for k, v in re.findall(r'\b(x|y|width|height)="([-\d.]+)"', thuoc)}
            x, y, w, hh = g.get("x", 0), g.get("y", 0), g.get("width", 0), g.get("height", 0)
            nhom = [[(x, y), (x + w, y), (x + w, y + hh), (x, y + hh), (x, y)]]
        else:
            d = re.search(r'\bd="([^"]*)"', thuoc)
            if not d:
                continue
            nhom, cur, dau = [], [], None
            so = re.findall(r"[MLHVCZmlhvcz]|-?[\d.]+(?:e-?\d+)?", d.group(1))
            i, lenh, p = 0, "M", (0.0, 0.0)
            while i < len(so):
                if so[i].isalpha():
                    lenh = so[i]; i += 1
                    if lenh in "Zz":
                        if cur and dau:
                            cur.append(dau)
                        continue
                    continue
                try:
                    if lenh in "ML":
                        p = (float(so[i]), float(so[i + 1])); i += 2
                        if lenh == "M":
                            if cur:
                                nhom.append(cur)
                            cur, dau = [p], p; lenh = "L"
                        else:
                            cur.append(p)
                    elif lenh == "H":
                        p = (float(so[i]), p[1]); i += 1; cur.append(p)
                    elif lenh == "V":
                        p = (p[0], float(so[i])); i += 1; cur.append(p)
                    elif lenh == "C":
                        p = (float(so[i + 4]), float(so[i + 5])); i += 6; cur.append(p)
                    else:
                        i += 1
                except (IndexError, ValueError):
                    break
            if cur:
                nhom.append(cur)
        for cur in nhom:
            cur = [(m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]) for x, y in cur]
            xs, ys = [p[0] for p in cur], [p[1] for p in cur]
            if len(cur) >= 4 and max(ys) - min(ys) < 2.5 and max(xs) - min(xs) > 15:      # hình chữ nhật mảnh nằm ngang
                ngang.append(((max(ys) + min(ys)) / 2, min(xs), max(xs)))
            elif len(cur) >= 4 and max(xs) - min(xs) < 2.5 and max(ys) - min(ys) > 8:
                doc.append(((max(xs) + min(xs)) / 2, min(ys), max(ys)))
            else:
                for (xa, ya), (xb, yb) in zip(cur, cur[1:]):
                    if abs(ya - yb) < 0.6 and abs(xa - xb) > 15:
                        ngang.append(((ya + yb) / 2, min(xa, xb), max(xa, xb)))
                    elif abs(xa - xb) < 0.6 and abs(ya - yb) > 8:
                        doc.append(((xa + xb) / 2, min(ya, yb), max(ya, yb)))
    return ngang, doc


# ---------- dựng bảng ----------
def _gom(xs, sai=3.0):
    ra = []
    for x in sorted(xs):
        if ra and x - ra[-1][-1] <= sai:
            ra[-1].append(x)
        else:
            ra.append([x])
    return [sum(g) / len(g) for g in ra]


def _cot(tu, doc):
    """Ranh giới 3 cột (x đầu cột giờ, x đầu cột nội dung), theo đường kẻ dọc; thiếu thì theo vị trí chữ giờ."""
    gio = [w for w in tu if GIO.match(w[4])]
    if not gio:
        return None
    x_gio = sorted(w[0] for w in gio)[len(gio) // 2]
    dai = _gom([x for x, y0, y1 in doc if y1 - y0 > 15])
    truoc = [x for x in dai if x < x_gio - 1]
    sau = [x for x in dai if x > x_gio + 5]
    if truoc and sau:
        return truoc[-1], sau[0]
    rong = max(w[2] for w in gio) - x_gio
    return x_gio - 8, x_gio + rong + 8


def _dong(cac_tu):
    """Gom từ thành dòng theo y, mỗi dòng là chuỗi chữ xếp theo x."""
    ra = []
    for w in sorted(cac_tu, key=lambda w: ((w[1] + w[3]) / 2, w[0])):
        yc = (w[1] + w[3]) / 2
        if ra and abs(ra[-1][0] - yc) < 3.5:
            ra[-1][1].append(w)
        else:
            ra.append([yc, [w]])
    return [(y, " ".join(x[4] for x in sorted(ws, key=lambda w: w[0]))) for y, ws in ra]


def _tach_noi_dung(dong):
    """Các dòng của ô nội dung -> (nội dung, thành phần, địa điểm, chuẩn bị)."""
    phan, dang = {"nd": [], "tp": [], "dd": [], "cb": []}, "nd"
    for t in dong:
        for k, re_ in (("tp", NHAN_TP), ("dd", NHAN_DD), ("cb", NHAN_CB)):
            if re_.match(t):
                dang, t = k, re_.sub("", t, count=1)
                break
        phan[dang].append(t.strip())
    nd = re.sub(r"^[-–•]\s*", "", " ".join(x for x in phan["nd"] if x)).strip()
    return nd, " ".join(phan["tp"]).strip(), " ".join(phan["dd"]).strip(), " ".join(phan["cb"]).strip()


def dung_lich(trang, ke):
    """Trang chữ + đường kẻ -> dict(tu_ngay, den_ngay, muc=[...], cach). muc: ngay (date), thu, ghi_chu_ngay, gio, noi_dung, thanh_phan, dia_diem, chuan_bi."""
    chu = " ".join(w[4] for _, _, tu in trang for w in tu)
    m = TU_DEN.search(chu)
    if not m:
        return None
    tu_ngay = datetime.date(int(m.group(3)), int(m.group(2)), int(m.group(1)))
    den_ngay = datetime.date(int(m.group(6)), int(m.group(5)), int(m.group(4)))
    o = []          # các ô theo thứ tự đọc: (loai 'ngay'|'muc', ...)
    cach = "ke_bang"
    for (rong, cao, tu), (ngang, doc) in zip(trang, ke):
        c = _cot(tu, doc)
        if not c:
            continue
        x1, x2 = c
        gio = [w for w in tu if GIO.match(w[4]) and x1 - 2 <= w[0] <= x2]
        if not gio:
            continue
        y_dau = min(w[1] for w in gio) - 4
        # dòng tiêu đề bảng (Ngày | Thời gian) nằm trên mục đầu: bỏ
        ke_nd = sorted(set(round(y, 1) for y, a, b in ngang if a <= x2 + 5 and b >= x2 + 40))
        ke_ngay = sorted(set(round(y, 1) for y, a, b in ngang if a <= x1 - 10 and b >= x1 - 2))
        if len(ke_nd) < 2:
            cach = "uoc_luong"
        trong = [w for w in tu if w[1] >= y_dau - 2 and (w[0] < x1 - 1 or w[0] >= x1 - 2)]
        y_cuoi = max(w[3] for w in gio) + 400
        if ke_nd:
            duoi = [y for y in ke_nd if y > max(w[3] for w in gio)]
            y_cuoi = duoi[-1] if duoi else max(ke_nd)
            y_dau = ke_nd[0]          # viền trên bảng (trang đầu là dòng tiêu đề, bỏ ở dưới; trang sau là phần nối)
        trong = [w for w in tu if y_dau - 1 <= (w[1] + w[3]) / 2 <= y_cuoi + 1]
        # ranh giới mục: đường kẻ cột nội dung; thiếu thì đầu mỗi giờ
        if len(ke_nd) >= 2:
            bien_muc = [y for y in ke_nd if y_dau - 1 <= y <= y_cuoi + 1]
        else:
            bien_muc = sorted(set([y_dau] + [w[1] - 2 for w in gio] + [y_cuoi]))
        if ke_ngay:
            bien_ngay = [y for y in ke_ngay if y_dau - 1 <= y <= y_cuoi + 1]
            if not bien_ngay or bien_ngay[0] > y_dau + 2:
                bien_ngay = [y_dau] + bien_ngay
            if bien_ngay[-1] < y_cuoi - 2:
                bien_ngay.append(y_cuoi)
        else:
            bien_ngay = None
        # ô ngày
        cot1 = [w for w in trong if (w[0] + w[2]) / 2 < x1]
        if bien_ngay:
            for a, b in zip(bien_ngay, bien_ngay[1:]):
                t = " ".join(x for _, x in _dong([w for w in cot1 if a <= (w[1] + w[3]) / 2 < b]))
                if t.strip().lower() == "ngày":       # ô tiêu đề cột
                    continue
                o.append(("ngay", a, b, t))
        else:
            cach = "uoc_luong"
            for y, t in _dong(cot1):
                o.append(("nhan", y, y, t))
        for a, b in zip(bien_muc, bien_muc[1:]):
            g = [w for w in trong if x1 - 2 <= w[0] < x2 - 2 and a <= (w[1] + w[3]) / 2 < b]
            n = [w for w in trong if (w[0] + w[2]) / 2 >= x2 - 2 and a <= (w[1] + w[3]) / 2 < b]
            if not g and not n:
                continue
            if any(w[4].lower() == "thời" for w in g) or (not g and any(w[4].lower() == "nội" for w in n[:1])):
                continue                                   # dòng tiêu đề bảng
            o.append(("muc", a, b, " ".join(w[4] for w in sorted(g, key=lambda w: (w[1], w[0]))), [t for _, t in _dong(n)]))
        o.append(("trang", 0, 0, ""))
    # trong mỗi trang xếp theo chiều dọc: ô ngày đứng trước các mục bắt đầu cùng chỗ
    ra, trang_o = [], []
    for x in o:
        if x[0] == "trang":
            ra += sorted(trang_o, key=lambda x: (round(x[1], 1), 0 if x[0] in ("ngay", "nhan") else 1)) + [x]
            trang_o = []
        else:
            trang_o.append(x)
    return _gan_ngay(ra, tu_ngay, den_ngay, cach)


def _ngay_tu_nhan(t, tu_ngay):
    m = NGAY.search(t or "")
    if not m:
        return None
    d, th = int(m.group(1)), int(m.group(2))
    nam = int(m.group(3)) if m.group(3) else (tu_ngay.year + (1 if th < tu_ngay.month else 0))
    try:
        return datetime.date(nam, th, d)
    except ValueError:
        return None


THU_SO = {"hai": 0, "ba": 1, "tư": 2, "năm": 3, "sáu": 4, "bảy": 5}

def _doc_o_ngay(t, tu_ngay):
    th = THU.search(t or "")
    thu = th.group(0).capitalize() if th else ""
    ngay = _ngay_tu_nhan(t, tu_ngay)
    gc = re.search(r"\(([^)]{1,20})\)", t or "")
    return [thu, ngay, gc.group(1).strip() if gc else ""]

def _ngay_theo_thu(thu, tu_ngay):
    m = THU.search(thu or "")
    if not m:
        return None
    so = 6 if m.group(0).lower().startswith("chủ") else THU_SO[m.group(1).lower()]
    return tu_ngay + datetime.timedelta(days=so - tu_ngay.weekday())

def _gan_ngay(o, tu_ngay, den_ngay, cach):
    # ô ngày bị cắt qua trang: "Thứ sáu" ở trang trước, "25/12" ở trang sau là một ngày
    o_ngay = [x for x in o if x[0] == "ngay" and x[3].strip()]
    doc = [_doc_o_ngay(x[3], tu_ngay) for x in o_ngay]
    for i in range(len(doc) - 1):
        a, b = doc[i], doc[i + 1]
        if a[0] and not a[1] and b[1] and not b[0]:
            a[1], b[0], b[2] = b[1], a[0], b[2] or a[2]
        elif a[1] and not a[0] and b[0] and not b[1] and i == 0:
            pass
    for d in doc:
        if not d[1]:
            d[1] = _ngay_theo_thu(d[0], tu_ngay)
    da_doc = {id(x): d for x, d in zip(o_ngay, doc)}
    muc, ngay_hien, nhan_hien, ghi_hien = [], None, "", ""
    nhan_ds = [(x[1], x[3]) for x in o if x[0] == "nhan"]
    for x in o:
        if x[0] == "trang":
            continue
        if x[0] == "ngay":
            t = x[3].strip()
            if t:                                        # ô ngày mới; ô trống đầu trang là phần nối của ngày trước
                nhan_hien, ngay_hien, ghi_hien = da_doc[id(x)][0], da_doc[id(x)][1] or ngay_hien, da_doc[id(x)][2]
            continue
        if x[0] == "nhan":
            continue
        if x[0] == "muc":
            ngay, thu, ghi = ngay_hien, nhan_hien, ghi_hien
            if cach == "uoc_luong" and nhan_ds:              # không có kẻ ô ngày: lấy nhãn ngày gần tâm mục nhất
                yc = (x[1] + x[2]) / 2
                gan = min(nhan_ds, key=lambda n: abs(n[0] - yc))
                ngay = _ngay_tu_nhan(gan[1], tu_ngay) or ngay
                th = THU.search(gan[1] or "")
                thu = th.group(0).capitalize() if th else thu
            gio = x[3].strip()
            nd, tp, dd, cb = _tach_noi_dung(x[4])
            if not gio and muc and not nd.startswith(("-", "–")) and not x[4][0].lstrip().startswith(("-", "–")):
                # nối sang trang sau của mục trước
                p = muc[-1]
                for k, v in (("noi_dung", nd), ("thanh_phan", tp), ("dia_diem", dd), ("chuan_bi", cb)):
                    if v:
                        p[k] = (p[k] + " " + v).strip()
                continue
            muc.append({"ngay": ngay, "thu": thu, "ghi_chu_ngay": ghi, "gio": _gio(gio), "noi_dung": nd,
                        "thanh_phan": tp, "dia_diem": dd, "chuan_bi": cb})
    return {"tu_ngay": tu_ngay, "den_ngay": den_ngay, "muc": muc, "cach": cach}


def _gio(t):
    m = re.search(r"(\d{1,2})[:hg.](\d{2})", t or "")
    return "%02d:%02d" % (int(m.group(1)), int(m.group(2))) if m else (t or "").strip()


def doc_lich(b):
    """PDF lịch tuần -> dict như dung_lich, hoặc None nếu không đọc được."""
    r = doc_pdf(b)
    return dung_lich(*r) if r else None


def sang_json(kq):
    """Kết quả tách -> dict gửi máy chủ (ngày dạng YYYY-MM-DD)."""
    d = lambda x: x.isoformat() if x else None
    return {"tu_ngay": d(kq["tu_ngay"]), "den_ngay": d(kq["den_ngay"]), "cach": kq["cach"],
            "muc": [dict(m, ngay=d(m["ngay"])) for m in kq["muc"]]}
