#!/usr/bin/env python3
"""Tạo mẫu Word báo cáo công tác tháng (có ô {{...}}) từ bản báo cáo tháng đã gửi.

Cách dùng: python3 -I tools/tao_mau_thang.py <bản đã gửi.docx>
  -> mau/bao_cao_thang.docx (xem, sửa được bằng Word) và supabase/functions/bao-cao-thang/mau.ts (chức năng nền dùng).
Sửa mẫu: sửa mau/bao_cao_thang.docx bằng Word (giữ nguyên các ô {{...}}) rồi chạy: python3 -I tools/tao_mau_thang.py --ts
Giữ nguyên đầu trang, Kính gửi, chữ ký, Nơi nhận. Chỉ thay:
  ngày ký -> {{D}} {{M}} {{Y}}; tháng báo cáo -> {{THANG}} {{NAM}}; tháng kế hoạch -> {{THANG_KH}} {{NAM_KH}};
  ngày đầu/cuối tháng -> {{TU}} {{DEN}}; các dòng công tác -> 1 đoạn {{CONG_VIEC}}; các dòng kế hoạch -> 1 đoạn {{KE_HOACH}}.
"""
import base64, os, re, sys, zipfile

GOC = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
MAU = os.path.join(GOC, 'mau', 'bao_cao_thang.docx')
TS = os.path.join(GOC, 'supabase', 'functions', 'bao-cao-thang', 'mau.ts')
O = ['D', 'M', 'Y', 'THANG', 'NAM', 'THANG_KH', 'NAM_KH', 'TU', 'DEN', 'CONG_VIEC', 'KE_HOACH']

def ghi_ts():
    xml = zipfile.ZipFile(MAU).read('word/document.xml').decode('utf8')
    for o in O:
        if '{{' + o + '}}' not in xml: sys.exit('Mẫu thiếu ô {{' + o + '}}')
    b = base64.b64encode(open(MAU, 'rb').read()).decode()
    with open(TS, 'w', encoding='utf8') as f:
        f.write('// TỰ SINH từ mau/bao_cao_thang.docx bằng tools/tao_mau_thang.py — ĐỪNG SỬA TỆP NÀY.\n')
        f.write("export const MAU_B64 = '" + b + "';\n")
    print('Đã ghi', TS)

def chay(nguon, dich):
    zin = zipfile.ZipFile(nguon)
    xml = zin.read('word/document.xml').decode('utf8')
    body = xml[xml.index('<w:body>') + 8:]
    ps = [(m.start() + xml.index('<w:body>') + 8, m.end() + xml.index('<w:body>') + 8)
          for m in re.finditer(r'<w:p[ >].*?</w:p>', body, flags=re.S)]
    chu = lambda a, b: ''.join(re.findall(r'<w:t[^>]*>([^<]*)</w:t>', xml[a:b]))
    tim = lambda dk: [i for i, (a, b) in enumerate(ps) if dk(chu(a, b))]
    i_cv = tim(lambda t: t.startswith('CÔNG TÁC THÁNG'))[0]
    i_kh = tim(lambda t: t.startswith('KẾ HOẠCH THÁNG'))[0]
    i_het = tim(lambda t: t.startswith('Trân trọng'))[0]
    moi, cuoi = [], 0
    for i, (a, b) in enumerate(ps):
        moi.append(xml[cuoi:a]); cuoi = b
        p = xml[a:b]
        if i_cv + 1 < i < i_kh or i_kh + 1 < i < i_het:
            continue  # bỏ các dòng nội dung cũ, chỉ giữ dòng đầu làm khuôn
        if i in (i_cv + 1, i_kh + 1):
            ds = re.findall(r'<w:t[^>]*>[^<]*</w:t>', p)
            p = p.replace(ds[0], '<w:t>{{' + ('CONG_VIEC' if i == i_cv + 1 else 'KE_HOACH') + '}}</w:t>', 1)
            for t in ds[1:]: p = p.replace(t, '<w:t></w:t>', 1)
        p = re.sub(r'ngày \d{1,2} tháng \d{1,2} năm \d{4}', 'ngày {{D}} tháng {{M}} năm {{Y}}', p)
        p = re.sub(r'công việc tháng \d{1,2} năm \d{4}', 'công việc tháng {{THANG}} năm {{NAM}}', p)
        p = re.sub(r'kế hoạch tháng \d{1,2} năm \d{4}', 'kế hoạch tháng {{THANG_KH}} năm {{NAM_KH}}', p)
        p = re.sub(r'trong tháng \d{1,2} năm \d{4}', 'trong tháng {{THANG}} năm {{NAM}}', p)
        p = re.sub(r'CÔNG TÁC THÁNG \d{1,2} NĂM \d{4} TỪ [\d/]+ ĐẾN [\d/]+', 'CÔNG TÁC THÁNG {{THANG}} NĂM {{NAM}} TỪ {{TU}} ĐẾN {{DEN}}', p)
        p = re.sub(r'KẾ HOẠCH THÁNG \d{1,2}/\d{4}', 'KẾ HOẠCH THÁNG {{THANG_KH}}/{{NAM_KH}}', p)
        moi.append(p)
    moi.append(xml[cuoi:])
    xml = ''.join(moi)
    for o in O:
        if '{{' + o + '}}' not in xml: sys.exit('Thiếu ô {{' + o + '}} — bản gốc khác dạng, kiểm lại')
    with zipfile.ZipFile(dich, 'w', zipfile.ZIP_DEFLATED) as zo:
        for n in zin.namelist():
            d = zin.read(n)
            if n == 'word/document.xml': d = xml.encode('utf8')
            if n == 'docProps/core.xml':  # bỏ tên người sửa cuối trong thuộc tính tệp
                d = re.sub(rb'<cp:lastModifiedBy>[^<]*</cp:lastModifiedBy>', b'<cp:lastModifiedBy></cp:lastModifiedBy>', d)
                d = re.sub(rb'<dc:creator>[^<]*</dc:creator>', b'<dc:creator></dc:creator>', d)
            zo.writestr(n, d)
    print('Đã tạo', dich)

if __name__ == '__main__':
    if sys.argv[1:] == ['--ts']: ghi_ts()
    else: chay(sys.argv[1], MAU); ghi_ts()
