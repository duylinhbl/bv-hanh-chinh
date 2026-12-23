#!/usr/bin/env python3
"""Thử kết nối iOffice tập đoàn, CHỈ ĐỌC. Không in nội dung văn bản, chỉ in số liệu cấu trúc.
Chạy: sudo python3 -I /srv/qlhc/ioffice/thu_ket_noi.py [--khong-dang-nhap]"""
import sys, re, time, html, http.cookiejar, urllib.request, urllib.parse
GOC = "https://qlvbcs.vrg.vn"
P = "_ittdms_WAR_dmsportlet_INSTANCE_MLQtFtijB3v1_"
PORTLET = "/group/onedoor/quan-ly-ho-so?p_p_id=ittdms_WAR_dmsportlet_INSTANCE_MLQtFtijB3v1&p_p_lifecycle=0&p_p_state=normal&p_p_mode=view"
DS = PORTLET + "&" + P + "action=ViewListDocumentoutgoingForInnerOrgController"
VB_THU = "831956"  # 1 VB đã xử lý (đã đọc) dùng để thử tải tệp

cj = http.cookiejar.CookieJar()
mo = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(cj))
mo.addheaders = [("User-Agent", "Mozilla/5.0 (X11; Linux x86_64) qlhc-thu")]

def lay(url, data=None):
    t = time.time()
    r = mo.open(url if url.startswith("http") else GOC + url,
                urllib.parse.urlencode(data).encode() if data else None, timeout=30)
    b = r.read()
    return r.geturl(), r.status, b, round(time.time() - t, 2)

def doc_env():
    d = {}
    for dong in open("/srv/qlhc/ioffice/bi-mat.env", encoding="utf-8"):
        if "=" in dong:
            k, v = dong.rstrip("\n").split("=", 1); d[k] = v
    return d["IOFFICE_TK"], d["IOFFICE_MK"]

def form_dang_nhap(trang):
    m = re.search(r'<form[^>]*id="_58_fm"[^>]*>(.*?)</form>', trang, re.S) or \
        re.search(r'<form[^>]*action="([^"]*login[^"]*)"[^>]*>(.*?)</form>', trang, re.S)
    the = re.search(r'<form[^>]*id="_58_fm"[^>]*action="([^"]*)"', trang) or \
          re.search(r'<form[^>]*action="([^"]*_58_[^"]*)"', trang)
    an = {}
    for the_in in re.findall(r'<input\b[^>]*>', m.group(0) if m else trang):
        tt = dict(re.findall(r'(\w+)="([^"]*)"', the_in))
        if tt.get("type", "").lower() == "hidden" and tt.get("name"):
            an[tt["name"]] = html.unescape(tt.get("value", ""))
    return html.unescape(the.group(1)) if the else None, an

# 1. Mở trang đăng nhập
u, st, b, s = lay("/web/onedoor/login")
trang = b.decode("utf-8", "replace")
print(f"[1] Trang đăng nhập: HTTP {st}, {s}s, {len(b)} byte")
if "--khong-dang-nhap" in sys.argv:
    hd, an = form_dang_nhap(trang)
    print(f"    form: {'có' if hd else 'KHÔNG thấy'}, ô ẩn: {sorted(an)}, p_auth trong địa chỉ: {'có' if hd and 'p_auth=' in hd else 'không'}")
    sys.exit(0)

# 2. Đăng nhập
tk, mk = doc_env()
hd, an = form_dang_nhap(trang)
if not hd:
    print("[2] Không thấy form đăng nhập"); sys.exit(2)
an.update({"_58_login": tk, "_58_password": mk})
u, st, b, s = lay(hd, an)
trang = b.decode("utf-8", "replace")
ok = "_58_password" not in trang and "Xác thực không thành công" not in trang
print(f"[2] Đăng nhập: {'OK' if ok else 'KHÔNG được'}, HTTP {st}, {s}s")
if not ok:
    sys.exit(3)
print("    cookie:", sorted(c.name for c in cj))

# 3. Danh sách nội bộ từ 01/12/2026
q = {P+"search": "1", P+"searchnew": "1", P+"filterDateBy": "all",
     P+"dateFrom": "01/12/2026", P+"dateTo": "", P+"dtStart": "0", P+"dtLength": "75"}
u, st, b, s = lay(DS + "&" + urllib.parse.urlencode(q))
trang = b.decode("utf-8", "replace")
ids = re.findall(r'documentoutgoingId=(\d+)&amp;' + re.escape(P) + r'documentoutgoingdetailId=(\d+)', trang) or \
      re.findall(r'documentoutgoingId=(\d+)&' + re.escape(P) + r'documentoutgoingdetailId=(\d+)', trang)
ids = list(dict.fromkeys(ids))
print(f"[3] Danh sách: HTTP {st}, {s}s, {len(b)} byte, {len(ids)} văn bản trên trang đầu (dtLength=75)")
if "_58_password" in trang:
    print("    !! Bị đẩy về trang đăng nhập")
if not ids:
    print("    (Có thể danh sách nạp bằng AJAX: tìm url dữ liệu)")
    for m in sorted(set(re.findall(r'p_p_resource_id=([A-Za-z]+)', trang)))[:20]:
        print("    resource:", m)

# 3b. Danh sách nạp bằng AJAX: thử 2 resource tìm thấy trong trang (tối đa 4 yêu cầu, chỉ đọc)
import json
loc = {P+"search": "1", P+"searchnew": "1", P+"filterDateBy": "all", P+"dateFrom": "01/12/2026",
       P+"dateTo": "", P+"info": "", P+"bookid": "0", P+"signerid": "0", P+"documenttypeid": "0", P+"fieldid": "0",
       "draw": "1", "start": "0", "length": "75", P+"dtStart": "0", P+"dtLength": "75"}
for ten in ("getListDocumentoutgoingForInnerOrgController", "GetMyDocumentoutgoingsForInnerOrg"):
    thay = re.findall(r'["\']([^"\'\s]*' + ten + r'[^"\'\s]*)["\']', trang)
    url = html.unescape(thay[0]) if thay and "http" in thay[0] else \
        "/group/onedoor/quan-ly-ho-so?p_p_id=ittdms_WAR_dmsportlet_INSTANCE_MLQtFtijB3v1&p_p_lifecycle=2&p_p_state=normal&p_p_mode=view&p_p_resource_id=" + ten + "&p_p_cacheability=cacheLevelPage"
    print(f"[3b] {ten}: {'thấy địa chỉ đầy đủ trong trang' if thay and 'http' in thay[0] else 'tự ghép địa chỉ'} ({len(thay)} chỗ)")
    for kieu in ("POST", "GET"):
        try:
            if kieu == "POST":
                u2, st2, b2, s2 = lay(url, loc)
            else:
                u2, st2, b2, s2 = lay(url + ("&" if "?" in url else "?") + urllib.parse.urlencode(loc))
        except Exception as e:
            print(f"    {kieu}: lỗi {type(e).__name__} {getattr(e, 'code', '')}"); continue
        t2 = b2.decode("utf-8", "replace").strip()
        so_id = len(set(re.findall(r'documentoutgoingId[=":\\]+(\d+)', t2)))
        mo_ta = ""
        try:
            j = json.loads(t2)
            if isinstance(j, dict):
                ds = next((v for v in j.values() if isinstance(v, list)), [])
                mo_ta = f"JSON khoá {sorted(j)[:12]}, tổng {j.get('recordsTotal', j.get('iTotalRecords', '?'))}, {len(ds)} dòng"
                if ds and isinstance(ds[0], dict):
                    mo_ta += f", trường dòng đầu {sorted(ds[0])[:30]}"
                elif ds:
                    mo_ta += f", dòng đầu là {type(ds[0]).__name__} {len(ds[0]) if hasattr(ds[0], '__len__') else ''} phần tử"
            else:
                mo_ta = f"JSON {type(j).__name__} {len(j)} phần tử"
        except Exception:
            mo_ta = f"không phải JSON, ký tự đầu {t2[:1]!r}"
        print(f"    {kieu}: HTTP {st2}, {s2}s, {len(b2)} byte, {so_id} mã văn bản; {mo_ta}")
        if so_id:
            break

# 4. Tải thử 1 tệp của VB đã đọc
dt = dict(ids).get(VB_THU)
url_ct = PORTLET + "&" + urllib.parse.urlencode({P+"action": "ViewDocumentoutgoingPopupController", P+"isPage": "1",
    P+"mydocumentoutgoing": "1", P+"documentoutgoingId": VB_THU, P+"documentid": VB_THU,
    P+"documenttype": "1", P+"pagetype": "6", P+"resourceid": "3", **({P+"documentoutgoingdetailId": dt} if dt else {})})
u, st, b, s = lay(url_ct)
trang = b.decode("utf-8", "replace")
tep = re.findall(r'documentattachid=(\d+)', trang)
print(f"[4] Chi tiết VB thử: HTTP {st}, {s}s, {len(set(tep))} tệp")
if tep:
    lien = re.search(r'href="([^"]*p_p_resource_id=ViewPDFMozillaController[^"]*)"', trang)
    if lien:
        u, st, b, s = lay(html.unescape(lien.group(1)))
        print(f"    Tải tệp: HTTP {st}, {s}s, {len(b)} byte, đầu tệp {b[:8]!r}")
print("Xong. Không ghi gì lên trang tập đoàn.")
