// Bộ vẽ PDF dùng chung cho các màn (giao diện, 2.19.1): pdf.js vẽ từng trang khi cuộn tới; tô vàng dòng chữ khớp mẫu.
// Không gọi máy chủ: nhận nội dung tệp (ArrayBuffer) do lớp dữ liệu của màn tải về.
let pdfP = null;
const PDFJS = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/';
const napJs = src => new Promise((ok, no) => { const t = document.createElement('script'); t.src = src; t.onload = ok; t.onerror = () => no(new Error('Không tải được bộ xem tệp, kiểm tra mạng')); document.head.appendChild(t); });
export const taiPdfJs = () => pdfP || (pdfP = napJs(PDFJS + 'pdf.min.js').then(() => { window.pdfjsLib.GlobalWorkerOptions.workerSrc = PDFJS + 'pdf.worker.min.js'; }).catch(e => { pdfP = null; throw e; }));

// Gom chữ của trang thành dòng (cùng hàng ngang), trả [{chu, hop: [x0, y0, x1, y1] theo tọa độ PDF}].
function dongChu(items) {
  const ds = items.filter(i => i.str && i.str.trim()).map(i => ({ s: i.str, x: i.transform[4], y: i.transform[5], w: i.width, h: i.height || Math.abs(i.transform[3]) || 10 }));
  ds.sort((a, b) => b.y - a.y || a.x - b.x);
  const dong = [];
  for (const i of ds) {
    const d = dong.find(x => Math.abs(x.y - i.y) <= Math.max(2, i.h * 0.35));
    if (d) { d.ds.push(i); } else dong.push({ y: i.y, ds: [i] });
  }
  return dong.map(d => {
    d.ds.sort((a, b) => a.x - b.x);
    const x0 = Math.min(...d.ds.map(i => i.x)), x1 = Math.max(...d.ds.map(i => i.x + i.w)), h = Math.max(...d.ds.map(i => i.h));
    return { chu: d.ds.map(i => i.s).join(' '), hop: [x0, d.y - h * 0.25, x1, d.y + h * 0.95] };
  });
}

// Vẽ tệp vào khung `o`. tuyChon: { cuon: phần tử cuộn (mặc định trang), to: hàm(chuỗi) → true nếu dòng cần tô vàng }.
// Trả hàm dừng (ngắt theo dõi cuộn). Lỗi thì ném ra để màn báo.
export async function vePdf(o, buf, tuyChon = {}) {
  await taiPdfJs();
  const pdf = await window.pdfjsLib.getDocument({ data: buf }).promise;
  o.innerHTML = '';
  const rong = () => Math.max(280, (o.clientWidth || 320) - (tuyChon.cuon ? 20 : 0));
  const trang = [];
  for (let i = 1; i <= pdf.numPages; i++) {
    const k = document.createElement('div');
    k.className = 'vbd-trang'; k.dataset.so = i; k.style.aspectRatio = '1 / 1.414';
    o.appendChild(k); trang.push(k);
  }
  const ve = async k => {
    if (k.dataset.ve) return;
    k.dataset.ve = '1';
    const pg = await pdf.getPage(+k.dataset.so), v0 = pg.getViewport({ scale: 1 });
    const dpr = Math.min(2, window.devicePixelRatio || 1), vp = pg.getViewport({ scale: rong() / v0.width * dpr });
    const c = document.createElement('canvas');
    c.width = Math.round(vp.width); c.height = Math.round(vp.height); c.style.width = '100%';
    c.setAttribute('aria-label', 'Trang ' + k.dataset.so);
    k.style.aspectRatio = v0.width + ' / ' + v0.height; k.appendChild(c);
    const g = c.getContext('2d');
    await pg.render({ canvasContext: g, viewport: vp }).promise;
    if (!tuyChon.to) return;
    const L = dongChu((await pg.getTextContent()).items), danh = new Set();
    L.forEach((d, i) => {
      if (tuyChon.to(d.chu)) danh.add(i);
      else if (L[i + 1] && !tuyChon.to(L[i + 1].chu) && tuyChon.to(d.chu + ' ' + L[i + 1].chu)) { danh.add(i); danh.add(i + 1); }   // cụm từ vắt qua 2 dòng
    });
    g.save(); g.globalCompositeOperation = 'multiply'; g.fillStyle = 'rgba(255, 213, 0, 0.55)';
    danh.forEach(i => {
      const [a, b, x, y] = vp.convertToViewportRectangle(L[i].hop);
      g.fillRect(Math.min(a, x) - 2 * dpr, Math.min(b, y), Math.abs(x - a) + 4 * dpr, Math.abs(y - b));
    });
    g.restore();
    k.dataset.to = danh.size;
  };
  const tl = new IntersectionObserver(es => es.forEach(x => { if (x.isIntersecting) ve(x.target).catch(() => {}); }), { root: tuyChon.cuon || null, rootMargin: '600px 0px' });
  trang.forEach(k => tl.observe(k));
  return () => tl.disconnect();
}
