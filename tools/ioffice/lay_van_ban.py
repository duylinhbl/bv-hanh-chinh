#!/usr/bin/env python3
"""Tự lấy văn bản nội bộ từ iOffice tập đoàn vào app QLHC (mục Văn bản đến). Chạy trên máy chủ, mỗi 30 phút (qlhc-ioffice.timer).
Ba lớp: ioffice_doc (đọc trang tập đoàn) → nghiep_vu (đổi, lọc) → qlhc_ghi (ghi vào app). Tệp này chỉ điều phối.
Chạy tay:  sudo python3 -I /srv/qlhc/ioffice/lay_van_ban.py          lấy và ghi
           sudo python3 -I /srv/qlhc/ioffice/lay_van_ban.py --thu    chỉ đọc, đếm, thử lọc 10 văn bản đầu, không ghi
           sudo python3 -I /srv/qlhc/ioffice/lay_van_ban.py --mau    in cấu trúc một dòng (đã che chữ), không ghi
Không in mật khẩu, không in nội dung văn bản."""
import sys, os, re, fcntl, datetime, traceback, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import ioffice_doc, nghiep_vu, qlhc_ghi, doc_tep, lich_cong_ty

THU_MUC = "/srv/qlhc/ioffice"
TU_NGAY = datetime.date(2026, 12, 1)   # anh Linh chốt: lấy từ 01/12/2026
SO_DONG = 75
TRANG_TOI_DA = 40
TEP_MOI_LAN = 30
LO_GUI = 50


def doc_env(ten):
    d = {}
    with open(os.path.join(THU_MUC, ten), encoding="utf-8") as f:
        for dong in f:
            if "=" in dong and not dong.lstrip().startswith("#"):
                k, v = dong.rstrip("\n").split("=", 1)
                d[k.strip()] = v
    return d


def doc_danh_sach(io, nguon):
    """Đọc từng trang tới khi hết văn bản từ TU_NGAY. Trả (số dòng đã đọc, [văn bản], {mã: dòng thô})."""
    ds, tho, doc, bat_dau = [], {}, 0, 0
    for _ in range(TRANG_TOI_DA):
        tong, dong = io.doc_trang(nguon, bat_dau, SO_DONG)
        doc += len(dong)
        vb = [v for v in (nghiep_vu.thanh_van_ban(x) for x in dong) if v]
        for x in dong:
            ma, _ct = nghiep_vu.ma_trong(x)
            if ma:
                tho[ma] = x
        ds += [v for v in vb if nghiep_vu.tu_ngay_tro_ve(v, TU_NGAY)]
        bat_dau += SO_DONG
        if not dong or bat_dau >= tong or nghiep_vu.het_trang_moi(vb, TU_NGAY):
            break
    return doc, ds, tho


def bo_sung_tep(io, ds, tho):
    """Văn bản có tệp mà ô tệp của danh sách không có mã: mở chi tiết một lần (nhớ trong da-mo-ct.txt)."""
    tep_nho = os.path.join(THU_MUC, "da-mo-ct.txt")
    da_mo = set(open(tep_nho).read().split()) if os.path.exists(tep_nho) else set()
    moi = []
    for v in ds:
        if v["tep"] or v["ma_nguon"] in da_mo or not nghiep_vu.co_tep_khong_ma(tho.get(v["ma_nguon"], {}).get("fileInfo")):
            continue
        v["tep"] = nghiep_vu.tep_trong(io.doc_chi_tiet(v["ma_nguon"], v["ma_nguon_ct"]))
        moi.append(v["ma_nguon"])
    if moi:
        with open(tep_nho, "a") as f:
            f.write("\n".join(moi) + "\n")


def tai_tep(io, qlhc, cho, url_biet, nho=None):
    """Tải các tệp còn thiếu (tối đa TEP_MOI_LAN mỗi lần), đưa vào kho van-ban-den/<văn bản>/<tệp>.<đuôi>.
    nho: {đường dẫn: nội dung} giữ tệp vừa tải để đọc Nơi nhận, khỏi tải lại."""
    xong = 0
    for t in cho[:TEP_MOI_LAN]:
        try:
            url = url_biet.get(t["ma_nguon"])
            if not url:
                for x in nghiep_vu.tep_trong(io.doc_chi_tiet(t["ma_nguon_vb"], t["ma_nguon_ct"])):
                    if x["url"]:
                        url_biet[x["ma_nguon"]] = x["url"]
                url = url_biet.get(t["ma_nguon"])
            if not url:
                raise ioffice_doc.LoiIoffice("không thấy địa chỉ tải")
            b, ten_goc = io.tai_tep(url)
            ten = nghiep_vu.ten_tep(ten_goc, t["file_ten"], b[:8])
            duoi = nghiep_vu.duoi_tep(ten, b[:8])
            duong = "%s/%s.%s" % (t["van_ban_den_id"], t["id"], duoi)
            qlhc.tai_len(duong, b, nghiep_vu.loai_tep(duoi))
            if nho is not None:
                nho[duong] = b
            qlhc.tep_xong(t["id"], duong, len(b), None, ten, ban_xem(qlhc, duong, b, duoi, nho))
            xong += 1
        except Exception as e:
            qlhc.tep_xong(t["id"], None, None, "%s: %s" % (type(e).__name__, str(e)[:150]))
    return xong


def in_mau(io):
    print("Các mục trong trang (dò mục Văn bản đến):", ", ".join(io.ten_muc()))
    tong, dong = io.doc_trang("vrg_noi_bo", 0, 5)
    print("Tổng trên trang tập đoàn:", tong, "| đọc thử:", len(dong))
    if dong:
        print("Cấu trúc dòng đầu (chữ đã che):")
        for k, v in sorted(nghiep_vu.che_mau(dong[0]).items()):
            print("  %s: %s" % (k, v))
    for i, x in enumerate(dong):
        v = nghiep_vu.thanh_van_ban(x)
        print("  dòng %d: %s, tệp có mã %d (có địa chỉ %d), ô tệp có chữ %s, đổi %s" % (
            i, "ngày " + str(v["ngay_ban_hanh"]) if v else "-", len(v["tep"]) if v else 0,
            sum(1 for t in v["tep"] if t["url"]) if v else 0, "có" if nghiep_vu.bo_the(x.get("fileInfo")) else "không",
            "được" if v else "KHÔNG"))


def chay(thu=False, mau=False):
    # 2.18.3: nhận dạng chữ ảnh quét tốn thời gian; quá 10 phút thì để văn bản còn lại cho lần chạy sau (lịch chặn 15 phút).
    het_luc = time.time() + 600
    bm = doc_env("bi-mat.env")
    io = ioffice_doc.PhienIoffice(bm["IOFFICE_TK"], bm["IOFFICE_MK"])
    io.dang_nhap()
    if mau:
        return in_mau(io)
    doc, ds, tho = doc_danh_sach(io, "vrg_noi_bo")
    bo_sung_tep(io, ds, tho)
    url_biet = {t["ma_nguon"]: t["url"] for v in ds for t in v["tep"] if t["url"]}
    if thu:
        print("Đọc %d dòng, %d văn bản từ %s, %d tệp có mã, %d có địa chỉ." % (
            doc, len(ds), TU_NGAY.strftime("%d/%m/%Y"), sum(len(v["tep"]) for v in ds), len(url_biet)))
        # Thử lọc 10 văn bản đầu (tải vào bộ nhớ, không lưu, không ghi app). Chỉ in số đếm, không in nội dung.
        print("Công cụ đọc chữ:", doc_tep.co_cong_cu())
        dem = {"dinh": 0, "khong_dinh": 0, "khong_doc": 0}
        for v in ds[:10]:
            cac_chu = []
            for t in v["tep"][:3]:
                try:
                    b, ten = io.tai_tep(t["url"]) if t["url"] else (None, None)
                    cac_chu.append(doc_tep.chu_day_du(b, nghiep_vu.duoi_tep(ten or t["file_ten"], b[:8])) if b else None)
                except Exception:
                    cac_chu.append(None)
            dem[nghiep_vu.loc_van_ban(cac_chu)[0]] += 1
        print("Thử lọc 10 văn bản đầu: dính bệnh viện %(dinh)d, không liên quan %(khong_dinh)d, không đọc được (vẫn vào Mới) %(khong_doc)d." % dem)
        return
    q = doc_env("qlhc.env")
    qlhc = qlhc_ghi.QLHC(q["QLHC_URL"], q["QLHC_KHOA"])
    moi, cho = 0, []
    gui = [{k: v for k, v in x.items() if k != "tep"} | {"tep": [{"ma_nguon": t["ma_nguon"], "file_ten": t["file_ten"]} for t in x["tep"]]}
           for x in ds]
    for i in range(0, max(len(gui), 1), LO_GUI):
        kq = qlhc.nhan("vrg_noi_bo", gui[i:i + LO_GUI])
        moi += kq["moi"]
        cho = kq["tep"]
    nho = {}
    so_tep = tai_tep(io, qlhc, cho, url_biet, nho)
    doi_bu(qlhc, nho)
    da_loc = loc(qlhc, "vrg_noi_bo", nho, het_luc)
    so_lich = tach_lich(qlhc, nho)
    qlhc.ghi_log("vrg_noi_bo", doc, moi, so_tep, None)
    print("Đọc %d, mới %d, tải %d tệp, lọc: vào Mới %d, Khác %d, không liên quan %d, lịch %d; đọc lịch công ty %d." % (
        doc, moi, so_tep, da_loc["moi"], da_loc.get("khac", 0), da_loc["khong_lq"], da_loc.get("lich", 0), so_lich))


def ban_xem(qlhc, duong, b, duoi, nho):
    """Bản PDF để xem trong app: PDF gốc là chính nó; Word, Excel đổi sang <tệp>.xem.pdf cùng thư mục. Không đổi được thì None."""
    if duoi == "pdf":
        return duong
    pdf = doc_tep.sang_pdf(b, duoi)
    if not pdf:
        return None
    xem = re.sub(r"\.[A-Za-z0-9]+$", "", duong) + ".xem.pdf"
    qlhc.tai_len(xem, pdf, "application/pdf")
    nho[xem] = pdf
    return xem


def doi_bu(qlhc, nho, so=20):
    """Tệp tải trước 2.18.2 chưa có bản xem: đổi bù mỗi lần so tệp."""
    n = 0
    for t in qlhc.tep_can_xem(so):
        try:
            b = qlhc.tai_ve(t["file_path"])
            duoi = nghiep_vu.duoi_tep(t["file_path"], b[:8])
            xem = ban_xem(qlhc, t["file_path"], b, duoi, nho)
            qlhc.tep_xem(t["id"], xem, None if xem else "không đổi được sang PDF")
            n += 1 if xem else 0
        except Exception as e:
            qlhc.tep_xem(t["id"], None, "%s: %s" % (type(e).__name__, str(e)[:120]))
    return n


def loc(qlhc, nguon, nho, het_luc=None):
    """Lọc văn bản đang chờ (cho_loc) đã đủ tệp: đọc Nơi nhận trong tệp (ảnh quét thì nhận dạng chữ), gửi kết quả.
    Văn bản còn tệp chưa tải, hoặc hết giờ nhận dạng chữ của lượt này, thì chờ lần sau."""
    cho = qlhc.nhan(nguon, [])["cho_loc"]
    ds = []
    for v in cho:
        if not v["tep_xong"]:
            continue
        cac_chu, het = [], False
        for t in v["tep"]:
            try:
                p = t.get("xem_path") or t["file_path"]   # bản PDF đổi sẵn đọc được cả Word cũ
                b = nho.get(p) or qlhc.tai_ve(p)
                cac_chu.append(doc_tep.chu_day_du(b, nghiep_vu.duoi_tep(p, b[:8]), het_luc))
            except doc_tep.HetGio:
                het = True; break
            except Exception:
                cac_chu.append(None)
        if het:
            continue
        kq, doan = nghiep_vu.loc_van_ban(cac_chu)
        ds.append({"id": v["id"], "loc": kq, "noi_nhan": doan})
    return qlhc.loc(nguon, ds) if ds else {"moi": 0, "khac": 0, "khong_lq": 0, "lich": 0}


def tach_lich(qlhc, nho, so=10):
    """2.19.1: văn bản lịch làm việc tuần của Công ty chưa ghi thì đọc tuần (đầu tệp PDF), ghi vào Lịch công ty
    cùng tệp để app hiện. Không đọc được tuần thì bỏ qua, lần sau thử lại (tối đa `so` văn bản mỗi lần)."""
    n = 0
    for v in qlhc.lich_can_doc(so):
        for t in v["tep"]:
            p = t.get("xem_path") or t.get("file_path")
            if not p or not p.lower().endswith(".pdf"):
                continue
            try:
                kq = lich_cong_ty.doc_lich(nho.get(p) or qlhc.tai_ve(p))
            except Exception:
                kq = None
            if kq:
                qlhc.lich_ghi(v["id"], dict(kq, tep_id=t["id"]))
                n += 1
                break
    return n


def main():
    thu, mau = "--thu" in sys.argv, "--mau" in sys.argv
    khoa = open("/run/qlhc-ioffice.lock", "w")
    try:
        fcntl.flock(khoa, fcntl.LOCK_EX | fcntl.LOCK_NB)
    except OSError:
        print("Đang chạy ở lần khác."); return 0
    try:
        chay(thu, mau)
        return 0
    except Exception as e:
        loi = "%s: %s" % (type(e).__name__, str(e)[:300])
        print("Lỗi:", loi)
        traceback.print_exc(limit=3)
        if not (thu or mau):
            try:
                q = doc_env("qlhc.env")
                qlhc_ghi.QLHC(q["QLHC_URL"], q["QLHC_KHOA"]).ghi_log("vrg_noi_bo", 0, 0, 0, loi)
            except Exception:
                pass
        return 1


if __name__ == "__main__":
    sys.exit(main())
