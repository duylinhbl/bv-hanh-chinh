// LỚP GIAO DIỆN — Chấm công: bản in PDF dựng từ đúng trang Excel (3.0.1), để bản in và tệp Excel luôn cùng một mẫu giấy.
// Trang = { ten, rows: [[{ v, s } | null]], merges: ['A1:V1'], cols: [độ rộng] } do nghiep_vu.js dựng (trangLamThem, trangAbc).
// Kiểu ô s theo bảng kiểu Excel: 1 đầu cột, 2 ô giữa, 3 ô trái, 4 tiêu đề đậm trái, 5 ô ngày nghỉ, 6 tên bảng, 7 dòng nghiêng, 8 đầu cột ngày nghỉ, 9 chữ ký.

const CSS = {
  1: 'b k g', 2: 'k g', 3: 'k', 4: 'b', 5: 'k g n', 6: 'b g to', 7: 'i g', 8: 'b k g n', 9: 'b g ky',
};
const escH = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const soCot = chu => [...chu].reduce((n, c) => n * 26 + c.charCodeAt(0) - 64, 0) - 1;
const oTen = ten => { const m = /^([A-Z]+)(\d+)$/.exec(ten); return [+m[2] - 1, soCot(m[1])]; };
const so = v => typeof v === 'number' ? String(Math.round(v * 10) / 10).replace('.', ',') : v;

// Bảng HTML: ô gộp theo merges; ô tiêu đề không khung (kiểu 4) trải tới ô có chữ kế tiếp như Excel.
export function bangHtml(trang) {
  const gop = new Map(), che = new Set();
  trang.merges.forEach(m => {
    const [a, b] = m.split(':').map(oTen);
    gop.set(a[0] + '|' + a[1], [b[0] - a[0] + 1, b[1] - a[1] + 1]);
    for (let r = a[0]; r <= b[0]; r++) for (let c = a[1]; c <= b[1]; c++) if (r !== a[0] || c !== a[1]) che.add(r + '|' + c);
  });
  const w = trang.cols.length, tong = trang.cols.reduce((x, y) => x + y, 0);
  const cot = trang.cols.map(x => `<col style="width:${(x * 100 / tong).toFixed(2)}%">`).join('');
  const dong = trang.rows.map((row, r) => {
    let html = '';
    for (let c = 0; c < w; c++) {
      if (che.has(r + '|' + c)) continue;
      const o = row[c], g = gop.get(r + '|' + c);
      let cs = g ? g[1] : 1, rs = g ? g[0] : 1;
      if (!g && o && o.s === 4) { while (c + cs < w && !row[c + cs] && !che.has(r + '|' + (c + cs))) cs++; }
      const lop = o ? CSS[o.s] || '' : '';
      html += `<td${cs > 1 ? ` colspan="${cs}"` : ''}${rs > 1 ? ` rowspan="${rs}"` : ''}${lop ? ` class="${lop}"` : ''}>${o ? escH(so(o.v)) : ''}</td>`;
      c += cs - 1;
    }
    return `<tr>${html}</tr>`;
  }).join('');
  return `<table><colgroup>${cot}</colgroup>${dong}</table>`;
}

// Các dòng đầu chỉ có tên đơn vị (bệnh viện, khoa/phòng) in thành khối canh giữa ở góc trái như bảng chấm công.
export function tachDau(trang) {
  let k = 0;
  while (k < trang.rows.length && trang.rows[k].every((o, c) => c === 0 ? o && o.s === 4 : !o)) k++;
  const doi = m => m.replace(/\d+/g, d => +d - k);
  return { dau: trang.rows.slice(0, k).map(r => r[0].v), than: Object.assign({}, trang, { rows: trang.rows.slice(k), merges: trang.merges.map(doi) }) };
}
// Cả trang in: khổ A4 ngang, chữ Times New Roman như bản giấy; tự mở hộp in.
export function trangHtml(trang, tieuDe) {
  const { dau, than } = tachDau(trang);
  return `<!doctype html><meta charset="utf-8"><title>${escH(tieuDe)}</title><style>
  @page{size:A4 landscape;margin:8mm}body{font:11px 'Times New Roman',serif;color:#000;margin:0}
  table{border-collapse:collapse;width:100%;table-layout:fixed}td{padding:2px 2px;font-size:10px;vertical-align:middle;overflow-wrap:anywhere}
  td.k{border:1px solid #000}td.g{text-align:center}td.b{font-weight:bold}td.i{font-style:italic}td.to{font-size:14px;padding:4px 0}
  td.n{background:#e6e6e6;-webkit-print-color-adjust:exact;print-color-adjust:exact}td.ky{height:70px;vertical-align:top;white-space:nowrap;overflow:visible}
  .dv{font-weight:bold;text-align:center;display:inline-block;margin-bottom:4px}</style>${dau.length ? `<div class="dv">${dau.map(escH).join('<br>')}</div>` : ''}${bangHtml(than)}<script>setTimeout(()=>print(),300)<\/script>`;
}
