#!/bin/bash
# Dựng tờ hướng dẫn cài app (A4 in giấy + ảnh vuông gửi Zalo).
# Đổi địa chỉ app thì sửa biến URL rồi chạy lại: bash tools/qr/dung.sh
set -e
URL="https://hanhchinh.benhviencaosudautieng.vn/"
RA="${1:-/tmp/qrto}"
cd "$(dirname "$0")/../.."
mkdir -p "$RA"
python3 - "$URL" "$RA" <<'PY'
import sys, base64, json
sys.path.insert(0, 'tools')
import qr
u, ra = sys.argv[1], sys.argv[2]
m = qr.tao(u, 'H')
qr.kiem_chung(m, u)                      # đọc lại được mới đi tiếp
qr.ra_png(m, ra + '/qr.png', o_px=24, le=4, mau='#0B4A36')
d = lambda p: 'data:image/png;base64,' + base64.b64encode(open(p, 'rb').read()).decode()
json.dump({'qr': d(ra + '/qr.png'), 'logo': d('logo.png'), 'url': u},
          open(ra + '/a.json', 'w'))
PY
node tools/qr/to-a4.js
node tools/qr/to-zalo.js
python3 - "$URL" "$RA" <<'PY'
import sys, cv2
u, ra = sys.argv[1], sys.argv[2]
for f in ('/Cai-app-BV-Hanh-chinh-zalo.png', '/qr.png'):
    assert cv2.QRCodeDetector().detectAndDecode(cv2.imread(ra + f))[0] == u, f
print('Đã đọc thử lại mã QR trên từng tệp xuất ra:', u)
PY
