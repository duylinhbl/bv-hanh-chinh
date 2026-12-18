# Sinh logo.png, icon*.png, icon.svg từ logo dọc VRG Rubber Dầu Tiếng (2.7.5, 18/12/2026).
# Chỉ lấy hình lá, bỏ chữ VRG RUBBER DAU TIENG vì ở cỡ biểu tượng đọc không ra. Cùng cách làm với app XN 0.4.1.
# Dùng (ở gốc kho): python3 tools/tao_icon.py <logo dọc nền trong .png> .
# Nguồn: tệp "logo copy.png" trong thư mục Drive "Thiết kế ấn phẩm" (765x1024, hình lá nằm ở dòng 185–623).
import sys, base64, io
from PIL import Image
NGUON, RA = sys.argv[1], sys.argv[2]
im = Image.open(NGUON).convert('RGBA')
hinh = im.crop((0, 185, im.width, 624))
hinh = hinh.crop(hinh.getbbox())                      # hình lá, nền trong
print('hình lá', hinh.size)

def dat(nen, cao_ti_le, co):
    c = Image.new('RGBA', (co, co), nen)
    h = round(co * cao_ti_le); w = round(hinh.width * h / hinh.height)
    m = hinh.resize((w, h), Image.LANCZOS)
    c.alpha_composite(m, ((co - w) // 2, (co - h) // 2))
    return c

TRANG = (255, 255, 255, 255)
for co in (192, 512):
    dat(TRANG, 0.70, co).convert('RGB').save(f'{RA}/icon-{co}.png', optimize=True)            # biểu tượng thường, nền trắng
    dat(TRANG, 0.56, co).convert('RGB').save(f'{RA}/icon-maskable-{co}.png', optimize=True)   # Android cắt tròn: nằm trong vùng an toàn 80%
# logo.png: hình lá nền trong, vuông 192 (đầu trang 42px, màn đăng nhập 36px, tờ in 16mm vẫn nét)
dat((0, 0, 0, 0), 0.96, 192).save(f'{RA}/logo.png', optimize=True)
# icon.svg (biểu tượng tab trình duyệt): nhúng sẵn ảnh, không trỏ ra tệp ngoài (giao_dien_chuan.test.js)
b = io.BytesIO(); dat((0, 0, 0, 0), 0.96, 96).save(b, 'PNG', optimize=True)
open(f'{RA}/icon.svg', 'w').write('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96"><image href="data:image/png;base64,'
    + base64.b64encode(b.getvalue()).decode() + '" width="96" height="96"/></svg>\n')
