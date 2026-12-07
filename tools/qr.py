#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Mã hoá QR kiểu byte, phiên bản 1-6. Tự viết vì máy không cài được thư viện QR.
Luôn kiểm chứng bằng cách giải mã ngược (OpenCV) trước khi dùng - xem kiem_chung().
"""

# (ec_moi_khoi, [(so_khoi, so_tu_du_lieu), ...]) theo (phien_ban, muc)
BANG = {
    (1, 'L'): (7, [(1, 19)]),   (1, 'M'): (10, [(1, 16)]),
    (1, 'Q'): (13, [(1, 13)]),  (1, 'H'): (17, [(1, 9)]),
    (2, 'L'): (10, [(1, 34)]),  (2, 'M'): (16, [(1, 28)]),
    (2, 'Q'): (22, [(1, 22)]),  (2, 'H'): (28, [(1, 16)]),
    (3, 'L'): (15, [(1, 55)]),  (3, 'M'): (26, [(1, 44)]),
    (3, 'Q'): (18, [(2, 17)]),  (3, 'H'): (22, [(2, 13)]),
    (4, 'L'): (20, [(1, 80)]),  (4, 'M'): (18, [(2, 32)]),
    (4, 'Q'): (26, [(2, 24)]),  (4, 'H'): (16, [(4, 9)]),
    (5, 'L'): (26, [(1, 108)]), (5, 'M'): (24, [(2, 43)]),
    (5, 'Q'): (18, [(2, 15), (2, 16)]),
    (5, 'H'): (22, [(2, 11), (2, 12)]),
    (6, 'L'): (18, [(2, 68)]),  (6, 'M'): (16, [(4, 27)]),
    (6, 'Q'): (24, [(4, 19)]),  (6, 'H'): (28, [(4, 15)]),
}
CAN_CHINH = {1: [], 2: [6, 18], 3: [6, 22], 4: [6, 26], 5: [6, 30], 6: [6, 34]}
BIT_MUC = {'L': 0b01, 'M': 0b00, 'Q': 0b11, 'H': 0b10}

# ---- số học GF(256) ----
MU, LOG = [0] * 512, [0] * 256
_x = 1
for _i in range(255):
    MU[_i] = _x
    LOG[_x] = _i
    _x <<= 1
    if _x & 0x100:
        _x ^= 0x11D
for _i in range(255, 512):
    MU[_i] = MU[_i - 255]


def _nhan(a, b):
    return 0 if a == 0 or b == 0 else MU[LOG[a] + LOG[b]]


def _da_thuc_sinh(n):
    g = [1]
    for i in range(n):
        g2 = [0] * (len(g) + 1)
        for j, c in enumerate(g):
            g2[j] ^= _nhan(c, 1)
            g2[j + 1] ^= _nhan(c, MU[i])
        g = g2
    return g


def _ecc(du_lieu, n):
    g = _da_thuc_sinh(n)
    du = list(du_lieu) + [0] * n
    for i in range(len(du_lieu)):
        he = du[i]
        if he:
            for j, c in enumerate(g):
                du[i + j] ^= _nhan(c, he)
    return du[len(du_lieu):]


def chon_phien_ban(so_byte, muc):
    for v in range(1, 7):
        tong = sum(k * d for k, d in BANG[(v, muc)][1])
        if so_byte + 2 <= tong:          # 4 bit chế độ + 8 bit độ dài
            return v
    raise ValueError('Chuỗi quá dài cho phiên bản 1-6')


def _bit_du_lieu(noi_dung, v, muc):
    b = noi_dung.encode('utf-8')
    tong_tu = sum(k * d for k, d in BANG[(v, muc)][1])
    bits = [0, 1, 0, 0]                                   # chế độ byte
    bits += [(len(b) >> i) & 1 for i in range(7, -1, -1)]  # độ dài 8 bit
    for x in b:
        bits += [(x >> i) & 1 for i in range(7, -1, -1)]
    bits += [0] * min(4, tong_tu * 8 - len(bits))          # kết thúc
    bits += [0] * ((8 - len(bits) % 8) % 8)
    dem = [int(''.join(map(str, bits[i:i + 8])), 2) for i in range(0, len(bits), 8)]
    dem_bu = [0xEC, 0x11]
    while len(dem) < tong_tu:
        dem.append(dem_bu[(len(dem) - len(bits) // 8) % 2])
    return dem


def _xen_khoi(tu, v, muc):
    so_ec, nhom = BANG[(v, muc)]
    khoi, i = [], 0
    for so_khoi, so_tu in nhom:
        for _ in range(so_khoi):
            khoi.append(tu[i:i + so_tu])
            i += so_tu
    ecs = [_ecc(k, so_ec) for k in khoi]
    ra = []
    for j in range(max(len(k) for k in khoi)):
        for k in khoi:
            if j < len(k):
                ra.append(k[j])
    for j in range(so_ec):
        for e in ecs:
            ra.append(e[j])
    return ra


def _khung(v):
    n = 17 + 4 * v
    m = [[None] * n for _ in range(n)]
    ham = [[False] * n for _ in range(n)]

    def o(r, c, gt):
        m[r][c] = gt
        ham[r][c] = True

    for gr, gc in ((0, 0), (0, n - 7), (n - 7, 0)):          # ô định vị
        for r in range(-1, 8):
            for c in range(-1, 8):
                rr, cc = gr + r, gc + c
                if 0 <= rr < n and 0 <= cc < n:
                    vien = r in (0, 6) and 0 <= c <= 6
                    canh = c in (0, 6) and 0 <= r <= 6
                    loi = 2 <= r <= 4 and 2 <= c <= 4
                    o(rr, cc, 1 if (vien or canh or loi) else 0)
    tam = CAN_CHINH[v]
    for r in tam:                                            # ô căn chỉnh
        for c in tam:
            if ham[r][c]:
                continue
            for dr in range(-2, 3):
                for dc in range(-2, 3):
                    o(r + dr, c + dc, 1 if max(abs(dr), abs(dc)) != 1 else 0)
    for i in range(8, n - 8):                                # vạch nhịp
        o(6, i, 1 - i % 2)
        o(i, 6, 1 - i % 2)
    for i in range(9):                                       # chỗ để mã định dạng
        if not ham[8][i]:
            o(8, i, 0)
        if not ham[i][8]:
            o(i, 8, 0)
    for i in range(8):
        o(8, n - 1 - i, 0)
        o(n - 1 - i, 8, 0)
    o(n - 8, 8, 1)                                           # ô tối cố định
    return m, ham


MAT_NA = [
    lambda i, j: (i + j) % 2 == 0,
    lambda i, j: i % 2 == 0,
    lambda i, j: j % 3 == 0,
    lambda i, j: (i + j) % 3 == 0,
    lambda i, j: (i // 2 + j // 3) % 2 == 0,
    lambda i, j: (i * j) % 2 + (i * j) % 3 == 0,
    lambda i, j: ((i * j) % 2 + (i * j) % 3) % 2 == 0,
    lambda i, j: ((i + j) % 2 + (i * j) % 3) % 2 == 0,
]


def _dat_du_lieu(m, ham, bits):
    n = len(m)
    k, lenb = 0, len(bits)
    c = n - 1
    len_ = -1
    while c > 0:
        if c == 6:
            c -= 1
        r = n - 1 if len_ == -1 else 0
        for _ in range(n):
            for cc in (c, c - 1):
                if not ham[r][cc]:
                    m[r][cc] = bits[k] if k < lenb else 0
                    k += 1
            r += len_ * -1 if False else (-1 if len_ == -1 else 1)
        len_ *= -1
        c -= 2


def _diem_phat(m):
    n, d = len(m), 0
    for hang in list(m) + [list(x) for x in zip(*m)]:        # quy tắc 1
        dem, truoc = 1, hang[0]
        for x in hang[1:]:
            if x == truoc:
                dem += 1
            else:
                if dem >= 5:
                    d += 3 + dem - 5
                dem, truoc = 1, x
        if dem >= 5:
            d += 3 + dem - 5
    for r in range(n - 1):                                   # quy tắc 2
        for c in range(n - 1):
            if m[r][c] == m[r][c + 1] == m[r + 1][c] == m[r + 1][c + 1]:
                d += 3
    mau = [1, 0, 1, 1, 1, 0, 1, 0, 0, 0, 0]
    for hang in list(m) + [list(x) for x in zip(*m)]:        # quy tắc 3
        for i in range(n - 10):
            if hang[i:i + 11] == mau or hang[i:i + 11] == mau[::-1]:
                d += 40
    toi = sum(sum(h) for h in m)                             # quy tắc 4
    return d + abs(toi * 100 // (n * n) - 50) // 5 * 10


def _dinh_dang(muc, mat_na):
    gt = (BIT_MUC[muc] << 3) | mat_na
    x = gt << 10
    for i in range(4, -1, -1):
        if x & (1 << (i + 10)):
            x ^= 0x537 << i
    return ((gt << 10) | x) ^ 0x5412


def _dat_dinh_dang(m, muc, mat_na):
    n = len(m)
    # bits[0] là bit CAO NHẤT — đặt ngược là máy quét dò được ô định vị nhưng không đọc được dữ liệu
    bits = [(_dinh_dang(muc, mat_na) >> (14 - i)) & 1 for i in range(15)]
    for i in range(6):
        m[8][i] = bits[i]
    m[8][7], m[8][8], m[7][8] = bits[6], bits[7], bits[8]
    for i in range(9, 15):
        m[14 - i][8] = bits[i]
    for i in range(7):
        m[n - 1 - i][8] = bits[i]
    m[n - 8][8] = 1
    for i in range(7, 15):
        m[8][n - 15 + i] = bits[i]


def tao(noi_dung, muc='H'):
    """Trả về ma trận 0/1 của mã QR."""
    v = chon_phien_ban(len(noi_dung.encode('utf-8')), muc)
    tu = _xen_khoi(_bit_du_lieu(noi_dung, v, muc), v, muc)
    bits = [(x >> i) & 1 for x in tu for i in range(7, -1, -1)]
    tot = None
    for mn in range(8):
        m, ham = _khung(v)
        _dat_du_lieu(m, ham, bits)
        for r in range(len(m)):
            for c in range(len(m)):
                if not ham[r][c] and MAT_NA[mn](r, c):
                    m[r][c] ^= 1
        _dat_dinh_dang(m, muc, mn)
        d = _diem_phat(m)
        if tot is None or d < tot[0]:
            tot = (d, m)
    return tot[1]


def ra_png(m, duong_dan, o_px=12, le=4, mau='#0B4A36'):
    from PIL import Image, ImageDraw
    n = len(m)
    canh = (n + le * 2) * o_px
    anh = Image.new('RGB', (canh, canh), '#FFFFFF')
    ve = ImageDraw.Draw(anh)
    for r in range(n):
        for c in range(n):
            if m[r][c]:
                x, y = (c + le) * o_px, (r + le) * o_px
                ve.rectangle([x, y, x + o_px - 1, y + o_px - 1], fill=mau)
    anh.save(duong_dan)
    return canh


def kiem_chung(m, mong_doi):
    """Giải mã ngược bằng OpenCV. Không đọc được thì ném lỗi - không bao giờ giao mã QR chưa thử.
    Thử nhiều tỉ lệ vì bộ dò của OpenCV kén cỡ ô; máy quét điện thoại dễ hơn nhiều."""
    import cv2, tempfile, os
    for px, le in ((24, 8), (16, 5), (12, 4), (32, 10), (8, 4)):
        t = tempfile.mktemp(suffix='.png')
        try:
            ra_png(m, t, o_px=px, le=le, mau='#000000')
            if cv2.QRCodeDetector().detectAndDecode(cv2.imread(t))[0] == mong_doi:
                return True
        finally:
            os.path.exists(t) and os.remove(t)
    raise AssertionError('Không đọc lại được mã QR cho %r' % mong_doi)


if __name__ == '__main__':
    import sys
    noi_dung = sys.argv[1]
    ra = sys.argv[2] if len(sys.argv) > 2 else 'qr.png'
    m = tao(noi_dung)
    kiem_chung(m, noi_dung)
    ra_png(m, ra)
    print('đã đọc thử lại được:', noi_dung, '->', ra)
