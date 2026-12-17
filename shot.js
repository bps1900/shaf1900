// Tombol kamera: unduh jadwal SATU BULAN penuh sebagai PDF A4 landscape, tanpa bingkai/margin
// Tampilan mengikuti kalender di web.
// Memakai fungsi & data dari app.js (susunMinggu, cur, esc, urutSlot, parse, BULAN, $, hijri, arab, pasaran, rentangHijri)
(function(){
  const W = 2400;                       // lebar kanvas (px); tinggi mengikuti rasio A4 landscape
  const H = Math.round(W * 210 / 297);  // 1697 px
  const SCALE = 1.5;                    // ketajaman (~300 dpi di A4)

  const css = `
  .snap{flex:none;width:38px;height:38px;border:1px solid var(--line);border-radius:12px;background:#fff;color:var(--navy);cursor:pointer;display:flex;align-items:center;justify-content:center;padding:0}
  .snap:hover{background:#eef3fd}
  .snap:disabled{opacity:.5;cursor:wait}
  .snap svg{width:20px;height:20px}
  #shotRoot{position:absolute;left:-10000px;top:0;width:${W}px;min-height:${H}px;display:flex;flex-direction:column;background:#f3f7fb;font-family:'Poppins',system-ui,sans-serif;color:#0f172a;line-height:1.2}
  #shotRoot *{box-sizing:border-box;margin:0;padding:0}
  #shotRoot .s-top{background:linear-gradient(135deg,#0f3d8f,#2a7de1);color:#fff;padding:14px 36px;display:flex;align-items:center;justify-content:space-between}
  #shotRoot .s-brand{display:flex;align-items:center;gap:22px}
  #shotRoot .s-brand img{height:80px;width:auto;flex:none}
  #shotRoot .s-top h1{font-size:46px;font-weight:800}
  #shotRoot .s-url{font-size:40px;font-weight:800;color:#fde68a;margin-left:12px}
  #shotRoot .s-leg{display:flex;gap:26px;font-size:28px;font-weight:600}
  #shotRoot .s-leg i{display:inline-block;width:28px;height:28px;border-radius:8px;margin-right:10px;vertical-align:-4px}
  #shotRoot .s-body{flex:1;display:flex;flex-direction:column;gap:8px;padding:8px}

  /* header bulan */
  #shotRoot .mh{display:flex;align-items:stretch;background:#0ea5e9;border-radius:16px;overflow:hidden;min-height:80px}
  #shotRoot .mh-l{background:#0f3d8f;color:#fff;font-size:50px;font-weight:800;letter-spacing:.02em;padding:6px 110px 6px 36px;display:flex;align-items:center;clip-path:polygon(0 0,100% 0,calc(100% - 60px) 100%,0 100%);margin-right:-40px}
  #shotRoot .mh-r{flex:1;color:#fff;font-weight:700;font-size:36px;display:flex;align-items:center;justify-content:flex-end;padding:0 36px;text-align:right}

  /* nama hari + kotak */
  #shotRoot .s-hd,#shotRoot .s-wk{display:grid;grid-template-columns:repeat(5,1fr);gap:8px}
  #shotRoot .s-wk{flex:1}
  #shotRoot .s-hd div{background:#0ea5e9;color:#fff;border-radius:12px;display:flex;align-items:center;justify-content:center;height:52px;font-weight:700;font-size:28px;line-height:1;letter-spacing:.05em;text-transform:uppercase}
  #shotRoot .s-hd div:nth-child(5){background:#16a34a}
  #shotRoot .c{background:#fff;border-radius:14px;padding:6px 8px 8px;display:flex;flex-direction:column;gap:5px;border:2px solid #e3e8f2}
  #shotRoot .c.blank{background:transparent;border-color:transparent}
  #shotRoot .c.off{background:#f6f7fb}
  #shotRoot .c.off .dh b{color:#dc2626}
  #shotRoot .c.off .lb{font-size:24px;color:#64748b;margin-top:4px}
  #shotRoot .dh{display:flex;align-items:center;flex-wrap:wrap;gap:0 12px}
  #shotRoot .dh b{font-size:46px;font-weight:800;color:#0f172a;line-height:1}
  #shotRoot .c.fri:not(.off) .dh b{color:#16a34a}
  #shotRoot .pas{font-size:19px;font-weight:700;letter-spacing:.03em;text-transform:uppercase;color:#dc2626}
  #shotRoot .c.fri .pas{color:#16a34a}
  #shotRoot .tm{display:flex;flex-direction:column;justify-content:center;align-items:center;font-size:32px;font-weight:700;color:#16a34a;line-height:1.05}
  #shotRoot .tm small{font-size:17px;font-weight:600;color:#64748b;text-transform:uppercase}
  #shotRoot .hj{display:flex;align-items:baseline;gap:8px;margin-left:auto;font-size:40px;font-weight:700;color:#dc2626;line-height:1}
  #shotRoot .hj small{font-size:17px;font-weight:700;letter-spacing:.03em;text-transform:uppercase}
  #shotRoot .sl{display:grid;grid-template-columns:104px 1fr 1fr;gap:6px;align-items:stretch}
  #shotRoot .im,#shotRoot .mu{border-radius:9px;padding:4px 8px;font-size:24px;font-weight:600;display:flex;align-items:center;word-break:break-word}
  #shotRoot .im{background:#c6efd3}
  #shotRoot .mu{background:#ffddb3}
  `;
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  const ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>';
  const btn = document.createElement('button');
  btn.className = 'snap'; btn.id = 'bShot'; btn.type = 'button';
  btn.title = 'Unduh jadwal sebulan (PDF A4, untuk dicetak)'; btn.setAttribute('aria-label', 'Unduh jadwal sebulan sebagai PDF A4');
  btn.innerHTML = ICON;
  document.querySelector('.bar').appendChild(btn);

  const muat = (cek, src, galat) => cek() ? Promise.resolve() : new Promise((ok, no) => {
    const s = document.createElement('script');
    s.src = src; s.onload = ok; s.onerror = () => no(new Error(galat));
    document.head.appendChild(s);
  });
  const muatLib = () => Promise.all([
    muat(() => window.html2canvas, 'https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js', 'Gagal memuat pustaka gambar'),
    muat(() => window.jspdf, 'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js', 'Gagal memuat pustaka PDF'),
  ]);

  function bangun(key){
    const by = {};
    cur.forEach(r => (by[r.tanggal] ||= []).push(r));
    const y = +key.slice(0,4), m = +key.slice(5,7);
    const cell = (tgl, col) => {
      if(!tgl) return '<div class="c blank"></div>';
      const d = parse(tgl), items = by[tgl];
      const fri = col === 4 ? ' fri' : '';
      let hj = '';
      try{ const h = hijri(d); hj = `<small>${BULAN_H[h.m-1]}</small>${arab(h.d)}`; }catch(e){}
      const num = `<b>${d.getDate()}</b><span class="pas">${pasaran(d)}</span>`;
      const hjH = `<span class="hj">${hj}</span>`;
      if(!items) return `<div class="c off${fri}"><div class="dh">${num}${hjH}</div><div class="lb">Tidak ada jadwal</div></div>`;
      if(items[0].wfa) return `<div class="c off${fri}"><div class="dh">${num}${hjH}</div><div class="lb">WFA · jadwal kosong</div></div>`;
      const slots = urutSlot(items);
      const names = slots.map(it => `<div class="sl"><div class="tm"><small>${esc(it.salat)}</small>${esc(it.jam||'-')}</div><div class="im">${esc(it.imam)}</div><div class="mu">${esc(it.muazin)}</div></div>`).join('');
      return `<div class="c${fri}"><div class="dh">${num}${hjH}</div>${names}</div>`;
    };
    const weeks = susunMinggu(key).map(w => `<div class="s-wk">${w.map((t,i) => cell(t,i)).join('')}</div>`).join('');
    return `<div class="s-top"><div class="s-brand"><img src="icon.png" alt="" onerror="this.style.display='none'"><h1>Jadwal Petugas Mushola Asyakirin</h1><span class="s-url">s.bps.go.id/shaf1900</span></div>` +
      `<div class="s-leg"><span><i style="background:#4ade80"></i>Imam</span><span><i style="background:#fb923c"></i>Muazin</span></div></div>` +
      `<div class="s-body"><div class="mh"><div class="mh-l">${BULAN[m-1].toUpperCase()} ${y}</div><div class="mh-r">${esc(rentangHijri(key))}</div></div>` +
      `<div class="s-hd"><div>Senin</div><div>Selasa</div><div>Rabu</div><div>Kamis</div><div>Jumat</div></div>${weeks}</div>`;
  }

  btn.onclick = async () => {
    const key = $('bulan').value;
    if(!key || !cur.length){ alert('Belum ada jadwal di bulan ini.'); return; }
    btn.disabled = true;
    let root;
    try{
      await muatLib();
      if(document.fonts && document.fonts.ready) await document.fonts.ready;
      root = document.createElement('div');
      root.id = 'shotRoot';
      root.innerHTML = bangun(key);
      document.body.appendChild(root);
      // pastikan logo sudah termuat sebelum difoto
      await Promise.all([...root.querySelectorAll('img')].map(im => im.complete ? 0 : new Promise(r => { im.onload = im.onerror = r; })));
      const canvas = await html2canvas(root, {
        scale: SCALE, backgroundColor: '#f3f7fb', useCORS: true,
        windowWidth: W, width: W, scrollX: 0, scrollY: 0,
        onclone: doc => { const r = doc.getElementById('shotRoot'); r.style.left = '0'; r.style.top = '0'; },
      });

      // PDF A4 landscape, gambar memenuhi halaman (tanpa margin).
      // Kalau bulan itu 6 minggu & isi lebih tinggi dari A4, gambar diperkecil agar muat (sisa diisi warna latar).
      const { jsPDF } = window.jspdf;
      const pdf = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
      const pw = 297, ph = 210;
      pdf.setFillColor(243, 247, 251);
      pdf.rect(0, 0, pw, ph, 'F');
      let w = pw, h = w * canvas.height / canvas.width;
      if(h > ph){ h = ph; w = h * canvas.width / canvas.height; }
      pdf.addImage(canvas.toDataURL('image/jpeg', 0.95), 'JPEG', (pw - w) / 2, 0, w, h);
      pdf.save('jadwal-mushola-' + key + '.pdf');
    }catch(e){
      alert(e.message || 'Gagal membuat PDF');
    }finally{
      if(root) root.remove();
      btn.disabled = false;
    }
  };
})();
