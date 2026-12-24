"""LỚP GHI vào app QLHC: gọi hàm SQL (REST) và kho tệp bằng khóa máy chủ. Chỉ tệp này gọi QLHC. Lỗi thì ném ra."""
import json, urllib.request, urllib.parse

class QLHC:
    def __init__(self, url, khoa, thoi_gian=60):
        self._url, self._khoa, self._tg = url.rstrip("/"), khoa, thoi_gian

    def _goi(self, duong, than, loai="application/json", them=None):
        h = {"apikey": self._khoa, "Authorization": "Bearer " + self._khoa, "Content-Type": loai}
        h.update(them or {})
        r = urllib.request.Request(self._url + duong, data=than, headers=h, method="POST")
        with urllib.request.urlopen(r, timeout=self._tg) as kq:
            b = kq.read()
        return json.loads(b) if b and loai == "application/json" else None

    def _ham(self, ten, ts):
        return self._goi("/rest/v1/rpc/" + ten, json.dumps(ts, ensure_ascii=False).encode("utf-8"))

    def nhan(self, nguon, ds):
        return self._ham("van_ban_den_nhan", {"p_nguon": nguon, "p_ds": ds})

    def tep_xong(self, tep_id, duong_dan, kich_thuoc, loi, ten=None, xem=None):
        self._ham("van_ban_den_tep_xong", {"p_tep": tep_id, "p_path": duong_dan, "p_kich_thuoc": kich_thuoc, "p_loi": loi, "p_file_ten": ten, "p_xem_path": xem})

    def tep_can_xem(self, so):
        return self._ham("van_ban_den_tep_can_xem", {"p_so": so})

    def tep_xem(self, tep_id, xem, loi):
        self._ham("van_ban_den_tep_xem", {"p_tep": tep_id, "p_xem_path": xem, "p_loi": loi})

    def ghi_log(self, nguon, doc, moi, tep, loi):
        self._ham("van_ban_den_ghi_log", {"p_nguon": nguon, "p_doc": doc, "p_moi": moi, "p_tep": tep, "p_loi": loi})

    def loc(self, nguon, ds):
        return self._ham("van_ban_den_loc", {"p_nguon": nguon, "p_ds": ds})

    # 2.19.0: lịch công ty
    def lich_can_doc(self, so):
        return self._ham("lich_cong_ty_can_doc", {"p_so": so})

    def lich_ghi(self, vbd_id, lich):
        return self._ham("lich_cong_ty_ghi", {"p_vbd": vbd_id, "p": lich})

    def tai_ve(self, duong_dan):
        """Tải lại một tệp đã lưu trong kho (để đọc Nơi nhận khi tệp tải ở lần trước)."""
        r = urllib.request.Request(self._url + "/storage/v1/object/authenticated/van-ban-den/" + urllib.parse.quote(duong_dan),
                                   headers={"apikey": self._khoa, "Authorization": "Bearer " + self._khoa})
        with urllib.request.urlopen(r, timeout=self._tg) as kq:
            return kq.read()

    def tai_len(self, duong_dan, du_lieu, loai):
        self._goi("/storage/v1/object/van-ban-den/" + urllib.parse.quote(duong_dan), du_lieu, loai, {"x-upsert": "true"})
