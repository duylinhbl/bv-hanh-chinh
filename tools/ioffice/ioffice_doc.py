"""LỚP ĐỌC iOffice tập đoàn (qlvbcs.vrg.vn). Chỉ tệp này gọi trang tập đoàn. CHỈ ĐỌC: một POST đăng nhập,
POST đọc bảng danh sách (trang dùng POST cho bảng), còn lại GET. Không chuyển, không vào sổ, không ký bên tập đoàn.
Lỗi thì ném LoiIoffice. Đã thử thật trên máy chủ 23/12/2026 (thu_ket_noi.py, nhánh thu-ioffice)."""
import re, html, time, json, http.cookiejar, urllib.request, urllib.parse

GOC = "https://qlvbcs.vrg.vn"
P = "_ittdms_WAR_dmsportlet_INSTANCE_MLQtFtijB3v1_"
PORTLET = "/group/onedoor/quan-ly-ho-so?p_p_id=ittdms_WAR_dmsportlet_INSTANCE_MLQtFtijB3v1&p_p_lifecycle=0&p_p_state=normal&p_p_mode=view"
TAI_NGUYEN = "/group/onedoor/quan-ly-ho-so?p_p_id=ittdms_WAR_dmsportlet_INSTANCE_MLQtFtijB3v1&p_p_lifecycle=2&p_p_state=normal&p_p_mode=view&p_p_resource_id={}&p_p_cacheability=cacheLevelPage"
NGUON = {  # nguồn → (trang danh sách, tài nguyên JSON của bảng)
    "vrg_noi_bo": ("ViewListDocumentoutgoingForInnerOrgController", "getListDocumentoutgoingForInnerOrgController"),
}
TEP_TOI_DA = 25 * 1024 * 1024
NGHI = 0.3  # giây nghỉ giữa các lần gọi


class LoiIoffice(Exception):
    pass


class PhienIoffice:
    def __init__(self, tk, mk, thoi_gian=40):
        self._tk, self._mk, self._tg = tk, mk, thoi_gian
        self._cj = http.cookiejar.CookieJar()
        self._mo = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(self._cj))
        self._mo.addheaders = [("User-Agent", "Mozilla/5.0 (X11; Linux x86_64) qlhc-bv")]
        self._url_bang = {}

    def _goi(self, url, du_lieu=None, toi_da=None):
        time.sleep(NGHI)
        r = self._mo.open(url if url.startswith("http") else GOC + url,
                          urllib.parse.urlencode(du_lieu).encode() if du_lieu is not None else None, timeout=self._tg)
        b = r.read(toi_da + 1) if toi_da else r.read()
        if toi_da and len(b) > toi_da:
            raise LoiIoffice("tệp quá %d MB" % (toi_da // 1048576))
        return b

    def dang_nhap(self):
        trang = self._goi("/web/onedoor/login").decode("utf-8", "replace")
        form = re.search(r'<form[^>]*id="_58_fm"[^>]*>.*?</form>', trang, re.S)
        hd = form and re.search(r'action="([^"]*)"', form.group(0))
        if not hd:
            raise LoiIoffice("không thấy form đăng nhập")
        an = {}
        for o in re.findall(r"<input\b[^>]*>", form.group(0)):
            tt = dict(re.findall(r'(\w+)="([^"]*)"', o))
            if tt.get("type", "").lower() == "hidden" and tt.get("name"):
                an[tt["name"]] = html.unescape(tt.get("value", ""))
        an.update({"_58_login": self._tk, "_58_password": self._mk})
        kq = self._goi(html.unescape(hd.group(1)), an).decode("utf-8", "replace")
        if "_58_password" in kq or "Xác thực không thành công" in kq:
            raise LoiIoffice("đăng nhập không được")

    def doc_trang(self, nguon, bat_dau, so_dong):
        """Một trang bảng danh sách: (tổng, [dòng thô])."""
        trang_ds, tai = NGUON[nguon]
        if nguon not in self._url_bang:  # mở trang danh sách như người dùng, lấy địa chỉ bảng trong trang nếu có
            t = self._goi(PORTLET + "&" + P + "action=" + trang_ds).decode("utf-8", "replace")
            if "_58_password" in t:
                raise LoiIoffice("phiên đăng nhập hết hạn")
            thay = re.findall(r'["\']([^"\'\s]*' + tai + r'[^"\'\s]*)["\']', t)
            self._url_bang[nguon] = html.unescape(thay[0]) if thay and "http" in thay[0] else TAI_NGUYEN.format(tai)
        loc = {P + "search": "1", P + "searchnew": "1", P + "filterDateBy": "all", P + "dateFrom": "", P + "dateTo": "",
               P + "info": "", P + "bookid": "0", P + "signerid": "0", P + "documenttypeid": "0", P + "fieldid": "0",
               "draw": "1", "start": str(bat_dau), "length": str(so_dong), P + "dtStart": str(bat_dau), P + "dtLength": str(so_dong)}
        b = self._goi(self._url_bang[nguon], loc)
        try:
            j = json.loads(b.decode("utf-8", "replace"))
        except ValueError:
            raise LoiIoffice("bảng danh sách không phải JSON (phiên hết hạn?)")
        if not isinstance(j, dict) or not isinstance(j.get("data"), list):
            raise LoiIoffice("bảng danh sách sai dạng")
        return int(j.get("recordsTotal") or 0), j["data"]

    def doc_chi_tiet(self, ma_vb, ma_ct):
        """HTML trang chi tiết một văn bản (để tìm tệp khi danh sách không có)."""
        q = {P + "action": "ViewDocumentoutgoingPopupController", P + "isPage": "1", P + "mydocumentoutgoing": "1",
             P + "documentoutgoingId": ma_vb, P + "documentid": ma_vb, P + "documenttype": "1", P + "pagetype": "6", P + "resourceid": "3"}
        if ma_ct:
            q[P + "documentoutgoingdetailId"] = ma_ct
        return self._goi(PORTLET + "&" + urllib.parse.urlencode(q)).decode("utf-8", "replace")

    def tai_tep(self, url):
        """Tải một tệp theo địa chỉ của trang tập đoàn. Trả (nội dung, tên gốc theo Content-Disposition hoặc None).
        Trang trả về HTML (hết phiên, sai địa chỉ) thì báo lỗi, không lưu nhầm trang web thành tệp."""
        if not (url.startswith("/") or url.startswith(GOC + "/")):
            raise LoiIoffice("địa chỉ tệp lạ")
        time.sleep(NGHI)
        r = self._mo.open(url if url.startswith("http") else GOC + url, timeout=self._tg)
        b = r.read(TEP_TOI_DA + 1)
        if len(b) > TEP_TOI_DA:
            raise LoiIoffice("tệp quá %d MB" % (TEP_TOI_DA // 1048576))
        loai = (r.headers.get("Content-Type") or "").lower()
        if "text/html" in loai or b[:15].lstrip().lower().startswith((b"<!doctype", b"<html")):
            raise LoiIoffice("trang trả về không phải tệp")
        if not b:
            raise LoiIoffice("tệp rỗng")
        return b, ten_trong_dau(r.headers.get("Content-Disposition"))


def ten_trong_dau(cd):
    """Tên tệp trong Content-Disposition: ưu tiên filename*=UTF-8''…, rồi filename="…" (máy chủ Java hay gửi UTF-8 dưới dạng latin-1)."""
    if not cd:
        return None
    m = re.search(r"filename\*\s*=\s*([\w-]+)''([^;]+)", cd, re.I)
    if m:
        try:
            return urllib.parse.unquote(m.group(2).strip().strip('"'), encoding=m.group(1) or "utf-8") or None
        except LookupError:
            pass
    m = re.search(r'filename\s*=\s*"([^"]*)"', cd, re.I) or re.search(r"filename\s*=\s*([^;]+)", cd, re.I)
    if not m:
        return None
    ten = m.group(1).strip()
    if "%" in ten:
        ten = urllib.parse.unquote(ten)
    try:
        ten = ten.encode("latin-1").decode("utf-8")
    except (UnicodeEncodeError, UnicodeDecodeError):
        pass
    return ten or None

    def ten_muc(self):
        """Tên các mục (controller, resource) có trong trang quản lý hồ sơ: để dò mục Văn bản đến. Chỉ trả tên, không nội dung."""
        t = self._goi(PORTLET).decode("utf-8", "replace")
        return sorted(set(re.findall(r"action=(\w+Controller)", t)) | set(re.findall(r"p_p_resource_id=(\w+)", t)))

